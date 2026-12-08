import { beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "~/db";
import * as schema from "~/db/schema";
import { seedBaseData } from "~/test/setup";
import { loadLessonPage } from "../index.server";

// The module reads the app database, so the app database is an in-memory one.
vi.mock("~/db", async () => {
  const { createTestDb } = await import("~/test/setup");
  return { db: createTestDb() };
});

// Nobody is signed in.
vi.mock("~/lib/session", () => ({
  getCurrentUserId: vi.fn(async () => null),
}));

const request = () => new Request("http://localhost/courses/test-course");

let slug: string;
let lessonId: number;

beforeAll(() => {
  const { course } = seedBaseData(db as never);
  slug = course.slug;
  const mod = db
    .insert(schema.modules)
    .values({ courseId: course.id, title: "Basics", position: 1 })
    .returning()
    .get();
  lessonId = db
    .insert(schema.lessons)
    .values({ moduleId: mod.id, title: "Hello", position: 1 })
    .returning()
    .get().id;
});

async function thrownStatus(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return (error as { init?: { status?: number } }).init?.status;
  }
  return undefined;
}

describe("loadLessonPage", () => {
  it("is a 404 for a course that does not exist", async () => {
    const status = await thrownStatus(
      loadLessonPage(request(), { slug: "no-such-course", lessonId: "1" })
    );
    expect(status).toBe(404);
  });

  it("is a 404 for a malformed lesson id", async () => {
    const status = await thrownStatus(
      loadLessonPage(request(), { slug, lessonId: "abc" })
    );
    expect(status).toBe(404);
  });

  it("shows a signed-out visitor the locked view: title and outline, no content", async () => {
    const page = await loadLessonPage(request(), {
      slug,
      lessonId: String(lessonId),
    });

    expect(page.view).toBe("locked");
    expect(page.lesson).toEqual({ id: lessonId, title: "Hello" });
    expect(page.curriculum[0]?.lessons.map((l) => l.title)).toEqual(["Hello"]);
  });
});
