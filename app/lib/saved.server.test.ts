import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";
import { UserRole } from "~/db/schema";
import {
  isBookmarked,
  listBookmarksForUser,
  toggleBookmark,
} from "./bookmarks.server";
import { getNote, listNotesForUser, saveNote } from "./notes.server";
import { MAX_NOTE_LENGTH } from "./notes";
import { approveRefundRequest, raiseRefundRequest } from "./refunds.server";
import { fakeNotifications } from "./notifications.fake.server";

type TestDb = ReturnType<typeof createTestDb>;

const NOW = new Date(2026, 9, 6, 12, 0, 0);

function minutesAfter(minutes: number) {
  return new Date(NOW.getTime() + minutes * 60_000);
}

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;
let moduleId: number;
let lessonIds: number[];

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);

  moduleId = db
    .insert(schema.modules)
    .values({ courseId: base.course.id, title: "Basics", position: 1 })
    .returning()
    .get().id;

  lessonIds = [1, 2, 3].map(
    (position) =>
      db
        .insert(schema.lessons)
        .values({ moduleId, title: `Lesson ${position}`, position })
        .returning()
        .get().id
  );
});

function addStudent(name: string) {
  return db
    .insert(schema.users)
    .values({
      name,
      email: `${name.toLowerCase()}@example.com`,
      role: UserRole.Student,
    })
    .returning()
    .get();
}

describe("bookmarking a Lesson", () => {
  it("flags a Lesson with no Bookmark, and un-flags it when toggled again", () => {
    expect(isBookmarked(db, base.user.id, lessonIds[0])).toBe(false);

    expect(toggleBookmark(db, base.user.id, lessonIds[0], NOW)).toBe(true);
    expect(isBookmarked(db, base.user.id, lessonIds[0])).toBe(true);

    expect(toggleBookmark(db, base.user.id, lessonIds[0], NOW)).toBe(false);
    expect(isBookmarked(db, base.user.id, lessonIds[0])).toBe(false);
  });

  it("never leaves a Student with two Bookmarks on one Lesson", () => {
    toggleBookmark(db, base.user.id, lessonIds[0], NOW);

    expect(() =>
      db
        .insert(schema.bookmarks)
        .values({ userId: base.user.id, lessonId: lessonIds[0] })
        .run()
    ).toThrow();
    expect(listBookmarksForUser(db, base.user.id)).toHaveLength(1);
  });

  it("keeps one Student's Bookmark out of another Student's view", () => {
    const other = addStudent("Other");
    toggleBookmark(db, base.user.id, lessonIds[0], NOW);

    expect(isBookmarked(db, other.id, lessonIds[0])).toBe(false);
    expect(listBookmarksForUser(db, other.id)).toEqual([]);
  });
});

describe("listing Bookmarks for the Saved page", () => {
  it("lists only the Student's own, newest first, with Lesson and Course", () => {
    const other = addStudent("Other");
    toggleBookmark(db, base.user.id, lessonIds[0], NOW);
    toggleBookmark(db, base.user.id, lessonIds[1], minutesAfter(5));
    toggleBookmark(db, other.id, lessonIds[2], minutesAfter(10));

    const list = listBookmarksForUser(db, base.user.id);

    expect(list.map((row) => row.lessonTitle)).toEqual(["Lesson 2", "Lesson 1"]);
    expect(list[0]).toMatchObject({
      lessonId: lessonIds[1],
      moduleTitle: "Basics",
      courseTitle: "Test Course",
      courseSlug: "test-course",
    });
  });
});

describe("saving a Note", () => {
  it("creates a Note on a Lesson that has none", () => {
    expect(getNote(db, base.user.id, lessonIds[0])).toBeUndefined();

    const result = saveNote(db, base.user.id, lessonIds[0], "First thoughts", NOW);

    expect(result).toEqual({ ok: true });
    expect(getNote(db, base.user.id, lessonIds[0])).toEqual({
      body: "First thoughts",
      updatedAt: NOW.toISOString(),
    });
  });

  it("replaces the body and moves 'last edited' on, keeping one Note", () => {
    saveNote(db, base.user.id, lessonIds[0], "First thoughts", NOW);
    saveNote(db, base.user.id, lessonIds[0], "Second thoughts", minutesAfter(30));

    expect(getNote(db, base.user.id, lessonIds[0])).toEqual({
      body: "Second thoughts",
      updatedAt: minutesAfter(30).toISOString(),
    });
    expect(listNotesForUser(db, base.user.id)).toHaveLength(1);
  });

  it("does not change when the Note was created on a re-save", () => {
    saveNote(db, base.user.id, lessonIds[0], "First thoughts", NOW);
    saveNote(db, base.user.id, lessonIds[0], "Second thoughts", minutesAfter(30));

    const row = db
      .select()
      .from(schema.notes)
      .where(eq(schema.notes.userId, base.user.id))
      .get();
    expect(row?.createdAt).toBe(NOW.toISOString());
  });

  it("trims the body", () => {
    saveNote(db, base.user.id, lessonIds[0], "  padded \n", NOW);

    expect(getNote(db, base.user.id, lessonIds[0])?.body).toBe("padded");
  });

  it("keeps the text exactly as typed, Markdown characters and line breaks included", () => {
    const typed = "# not a heading\n* not a bullet";
    saveNote(db, base.user.id, lessonIds[0], typed, NOW);

    expect(getNote(db, base.user.id, lessonIds[0])?.body).toBe(typed);
  });

  it("accepts a Note of exactly 2,000 characters and refuses 2,001", () => {
    expect(MAX_NOTE_LENGTH).toBe(2000);

    const atCap = saveNote(
      db,
      base.user.id,
      lessonIds[0],
      "a".repeat(2000),
      NOW
    );
    const overCap = saveNote(
      db,
      base.user.id,
      lessonIds[1],
      "a".repeat(2001),
      NOW
    );

    expect(atCap).toEqual({ ok: true });
    expect(overCap).toMatchObject({ ok: false });
    expect(getNote(db, base.user.id, lessonIds[1])).toBeUndefined();
  });

  it("leaves the existing Note alone when an over-long one is refused", () => {
    saveNote(db, base.user.id, lessonIds[0], "Keep me", NOW);

    const result = saveNote(
      db,
      base.user.id,
      lessonIds[0],
      "a".repeat(2001),
      minutesAfter(5)
    );

    expect(result).toMatchObject({ ok: false });
    expect(getNote(db, base.user.id, lessonIds[0])).toEqual({
      body: "Keep me",
      updatedAt: NOW.toISOString(),
    });
  });

  it("removes the Note when it is saved empty", () => {
    saveNote(db, base.user.id, lessonIds[0], "Something", NOW);

    const result = saveNote(db, base.user.id, lessonIds[0], "   ", minutesAfter(5));

    expect(result).toEqual({ ok: true });
    expect(getNote(db, base.user.id, lessonIds[0])).toBeUndefined();
  });

  it("never leaves a Student with two Notes on one Lesson", () => {
    saveNote(db, base.user.id, lessonIds[0], "One", NOW);

    expect(() =>
      db
        .insert(schema.notes)
        .values({ userId: base.user.id, lessonId: lessonIds[0], body: "Two" })
        .run()
    ).toThrow();
  });

  it("keeps one Student's Note out of another Student's view", () => {
    const other = addStudent("Other");
    saveNote(db, base.user.id, lessonIds[0], "Private", NOW);

    expect(getNote(db, other.id, lessonIds[0])).toBeUndefined();
    expect(listNotesForUser(db, other.id)).toEqual([]);
  });
});

describe("listing Notes for the Saved page", () => {
  it("lists only the Student's own, last edited first, with Lesson and Course", () => {
    const other = addStudent("Other");
    saveNote(db, base.user.id, lessonIds[0], "Oldest", NOW);
    saveNote(db, base.user.id, lessonIds[1], "Middle", minutesAfter(5));
    saveNote(db, other.id, lessonIds[2], "Not mine", minutesAfter(10));
    // Editing the oldest Note moves it to the top.
    saveNote(db, base.user.id, lessonIds[0], "Oldest, edited", minutesAfter(15));

    const list = listNotesForUser(db, base.user.id);

    expect(list.map((row) => row.body)).toEqual(["Oldest, edited", "Middle"]);
    expect(list[0]).toMatchObject({
      lessonId: lessonIds[0],
      lessonTitle: "Lesson 1",
      courseTitle: "Test Course",
      courseSlug: "test-course",
    });
  });
});

describe("approving a Refund Request", () => {
  it("keeps the Student's Bookmarks and Notes", async () => {
    const notifications = fakeNotifications();
    const admin = db
      .insert(schema.users)
      .values({ name: "Pat Admin", email: "pat@example.com", role: UserRole.Admin })
      .returning()
      .get();
    const purchase = db
      .insert(schema.purchases)
      .values({
        userId: base.user.id,
        courseId: base.course.id,
        amountPaid: 7900,
        createdAt: new Date(NOW.getTime() - 3 * 86_400_000).toISOString(),
      })
      .returning()
      .get();
    db.insert(schema.enrollments)
      .values({ userId: base.user.id, courseId: base.course.id })
      .run();
    toggleBookmark(db, base.user.id, lessonIds[0], NOW);
    saveNote(db, base.user.id, lessonIds[0], "Worth keeping", NOW);

    const raised = await raiseRefundRequest(
      db,
      purchase.id,
      base.user.id,
      "It was not what I expected.",
      NOW,
      notifications
    );
    if (!raised.ok) throw new Error(raised.error);
    const approved = await approveRefundRequest(
      db,
      raised.refundRequestId,
      admin.id,
      null,
      NOW,
      notifications
    );

    expect(approved.ok).toBe(true);
    expect(
      db
        .select()
        .from(schema.enrollments)
        .where(eq(schema.enrollments.userId, base.user.id))
        .all()
    ).toHaveLength(0);
    expect(isBookmarked(db, base.user.id, lessonIds[0])).toBe(true);
    expect(getNote(db, base.user.id, lessonIds[0])?.body).toBe("Worth keeping");
  });
});
