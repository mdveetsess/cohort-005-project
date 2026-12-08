import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, eq, or, sql } from "drizzle-orm";
import * as schema from "~/db/schema";
import {
  courses as coursesTable,
  modules,
  lessons,
  enrollments as enrollmentsTable,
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
    const enrollments = getUserEnrolledCourses(db, userId);
    for (const enrollment of enrollments) {
      marks.set(enrollment.courseId, {
        isEnrolled: true,
        progress: calculateProgress(db, userId, enrollment.courseId),
        completedLessons: getCompletedLessonCount(
          db,
          userId,
          enrollment.courseId
        ),
      });
    }
  }
  return (courseId) => marks.get(courseId) ?? NOT_ENROLLED;
}

function getUserEnrolledCourses(db: Db, userId: number) {
  return db
    .select({
      enrollmentId: enrollmentsTable.id,
      courseId: enrollmentsTable.courseId,
      enrolledAt: enrollmentsTable.enrolledAt,
      completedAt: enrollmentsTable.completedAt,
      courseTitle: coursesTable.title,
      courseSlug: coursesTable.slug,
      courseDescription: coursesTable.description,
      coverImageUrl: coursesTable.coverImageUrl,
    })
    .from(enrollmentsTable)
    .innerJoin(coursesTable, eq(enrollmentsTable.courseId, coursesTable.id))
    .where(eq(enrollmentsTable.userId, userId))
    .all();
}

function getCourseLessonIds(db: Db, courseId: number): number[] {
  const courseModules = db
    .select({ id: modules.id })
    .from(modules)
    .where(eq(modules.courseId, courseId))
    .all();

  if (courseModules.length === 0) return [];

  const courseLessons = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(or(...courseModules.map((m) => eq(lessons.moduleId, m.id))))
    .all();

  return courseLessons.map((l) => l.id);
}

function calculateProgress(db: Db, userId: number, courseId: number) {
  const lessonIds = getCourseLessonIds(db, courseId);

  if (lessonIds.length === 0) return 0;

  const completedCount = db
    .select({ count: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.status, LessonProgressStatus.Completed),
        or(...lessonIds.map((id) => eq(lessonProgress.lessonId, id)))
      )
    )
    .get();

  return Math.round(((completedCount?.count ?? 0) / lessonIds.length) * 100);
}

function getCompletedLessonCount(db: Db, userId: number, courseId: number) {
  const lessonIds = getCourseLessonIds(db, courseId);
  if (lessonIds.length === 0) return 0;

  const result = db
    .select({ count: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.status, LessonProgressStatus.Completed),
        or(...lessonIds.map((id) => eq(lessonProgress.lessonId, id)))
      )
    )
    .get();

  return result?.count ?? 0;
}
