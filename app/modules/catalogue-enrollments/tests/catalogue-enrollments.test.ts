import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "~/db/schema";
import { LessonProgressStatus, UserRole } from "~/db/schema";
import { enrollStudentInTransaction } from "~/lib/enrollments.server";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { createCatalogueEnrollments } from "../index.server";

const NOW = new Date("2026-12-08T12:00:00.000Z");

let db: TestDb;
let student: typeof schema.users.$inferSelect;
let course: typeof schema.courses.$inferSelect;
let firstLessonId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  student = base.user;
  course = base.course;
  const mod = db
    .insert(schema.modules)
    .values({ courseId: course.id, title: "Basics", position: 1 })
    .returning()
    .get();
  const lessonIds = [1, 2, 3, 4].map(
    (position) =>
      db
        .insert(schema.lessons)
        .values({ moduleId: mod.id, title: `Lesson ${position}`, position })
        .returning()
        .get().id
  );
  firstLessonId = lessonIds[0] ?? 0;
});

function enrol(userId: number, courseId: number) {
  const result = enrollStudentInTransaction(db, userId, courseId, NOW);
  if (!result.ok) throw new Error(result.error);
}

function complete(userId: number, lessonId: number) {
  db.insert(schema.lessonProgress)
    .values({ userId, lessonId, status: LessonProgressStatus.Completed })
    .run();
}

function markFor(userId: number | null, courseId: number) {
  return createCatalogueEnrollments(db).marksFor(userId)(courseId);
}

describe("catalogueEnrollments.marksFor", () => {
  it("leaves every course unmarked for a signed-out visitor", () => {
    expect(markFor(null, course.id)).toEqual({
      isEnrolled: false,
      progress: null,
      completedLessons: null,
    });
  });

  it("leaves a course unmarked when the Student has no Enrollment on it", () => {
    expect(markFor(student.id, course.id).isEnrolled).toBe(false);
  });

  it("marks a course enrolled before the Student has started it", () => {
    enrol(student.id, course.id);

    expect(markFor(student.id, course.id)).toEqual({
      isEnrolled: true,
      progress: 0,
      completedLessons: 0,
    });
  });

  it("carries the Student's progress on an enrolled course", () => {
    enrol(student.id, course.id);
    complete(student.id, firstLessonId);

    expect(markFor(student.id, course.id)).toEqual({
      isEnrolled: true,
      progress: 25,
      completedLessons: 1,
    });
  });

  it("does not count another Student's Enrollment or progress", () => {
    const other = db
      .insert(schema.users)
      .values({ name: "Other", email: "o@example.com", role: UserRole.Student })
      .returning()
      .get();
    enrol(other.id, course.id);
    complete(other.id, firstLessonId);
    enrol(student.id, course.id);

    expect(markFor(student.id, course.id)).toMatchObject({
      isEnrolled: true,
      progress: 0,
      completedLessons: 0,
    });
  });

  it("marks only the courses the Student is enrolled on", () => {
    const second = db
      .insert(schema.courses)
      .values({ ...course, id: undefined, slug: "second", title: "Second" })
      .returning()
      .get();
    enrol(student.id, second.id);

    const markOf = createCatalogueEnrollments(db).marksFor(student.id);
    expect(markOf(second.id).isEnrolled).toBe(true);
    expect(markOf(course.id).isEnrolled).toBe(false);
  });

  it("marks an enrolled course with no lessons at zero progress", () => {
    const empty = db
      .insert(schema.courses)
      .values({ ...course, id: undefined, slug: "empty", title: "Empty" })
      .returning()
      .get();
    enrol(student.id, empty.id);

    expect(markFor(student.id, empty.id)).toEqual({
      isEnrolled: true,
      progress: 0,
      completedLessons: 0,
    });
  });

  it("does not count progress on another course's lessons", () => {
    const second = db
      .insert(schema.courses)
      .values({ ...course, id: undefined, slug: "second", title: "Second" })
      .returning()
      .get();
    const secondModule = db
      .insert(schema.modules)
      .values({ courseId: second.id, title: "Intro", position: 1 })
      .returning()
      .get();
    const secondLesson = db
      .insert(schema.lessons)
      .values({ moduleId: secondModule.id, title: "Elsewhere", position: 1 })
      .returning()
      .get();
    enrol(student.id, course.id);
    enrol(student.id, second.id);
    complete(student.id, secondLesson.id);

    const markOf = createCatalogueEnrollments(db).marksFor(student.id);
    expect(markOf(course.id)).toMatchObject({
      progress: 0,
      completedLessons: 0,
    });
    expect(markOf(second.id)).toMatchObject({
      progress: 100,
      completedLessons: 1,
    });
  });

  it("keeps a lessonless course at zero when the Student has progress elsewhere", () => {
    const empty = db
      .insert(schema.courses)
      .values({ ...course, id: undefined, slug: "empty", title: "Empty" })
      .returning()
      .get();
    enrol(student.id, course.id);
    enrol(student.id, empty.id);
    complete(student.id, firstLessonId);

    expect(markFor(student.id, empty.id)).toEqual({
      isEnrolled: true,
      progress: 0,
      completedLessons: 0,
    });
  });
});
