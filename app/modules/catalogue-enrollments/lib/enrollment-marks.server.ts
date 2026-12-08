import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, eq, inArray, sql } from "drizzle-orm";
import * as schema from "~/db/schema";
import {
  modules,
  lessons,
  enrollments,
  lessonProgress,
  LessonProgressStatus,
} from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

/** What the catalogue shows about one course for the person browsing it. */
export type EnrollmentMark = {
  isEnrolled: boolean;
  progress: number | null;
  completedLessons: number | null;
};

const NOT_ENROLLED: EnrollmentMark = {
  isEnrolled: false,
  progress: null,
  completedLessons: null,
};

export function getEnrollmentMarks(
  db: Db,
  userId: number | null
): (courseId: number) => EnrollmentMark {
  const marks = new Map<number, EnrollmentMark>();
  if (userId) {
    const courseIds = getEnrolledCourseIds(db, userId);
    const lessonCounts = countLessonsByCourse(db, courseIds);
    const completedCounts = countCompletedLessonsByCourse(
      db,
      userId,
      courseIds
    );
    for (const courseId of courseIds) {
      const lessonCount = lessonCounts.get(courseId) ?? 0;
      const completedLessons =
        lessonCount === 0 ? 0 : (completedCounts.get(courseId) ?? 0);
      marks.set(courseId, {
        isEnrolled: true,
        progress: percentOf(completedLessons, lessonCount),
        completedLessons,
      });
    }
  }
  return (courseId) => marks.get(courseId) ?? NOT_ENROLLED;
}

function percentOf(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

function getEnrolledCourseIds(db: Db, userId: number): number[] {
  return db
    .select({ courseId: enrollments.courseId })
    .from(enrollments)
    .where(eq(enrollments.userId, userId))
    .all()
    .map((row) => row.courseId);
}

function countLessonsByCourse(db: Db, courseIds: number[]) {
  if (courseIds.length === 0) return new Map<number, number>();
  const rows = db
    .select({ courseId: modules.courseId, count: sql<number>`count(*)` })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.count]));
}

function countCompletedLessonsByCourse(
  db: Db,
  userId: number,
  courseIds: number[]
) {
  if (courseIds.length === 0) return new Map<number, number>();
  const rows = db
    .select({ courseId: modules.courseId, count: sql<number>`count(*)` })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessonProgress.lessonId, lessons.id))
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(
      and(
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.status, LessonProgressStatus.Completed),
        inArray(modules.courseId, courseIds)
      )
    )
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.count]));
}
