import { db } from "~/db";
import { getEnrollmentMarks, type Db } from "./lib/enrollment-marks.server";

export type { EnrollmentMark } from "./lib/enrollment-marks.server";

/**
 * What the course catalogue shows about the browsing Student's Enrollments,
 * bound to a database. The app uses `catalogueEnrollments`; tests build their
 * own against a test database.
 */
export function createCatalogueEnrollments(database: Db) {
  return {
    /**
     * Looks up the person's Enrollments once and returns a lookup by course
     * id. A course they have an Enrollment on is marked enrolled, with its
     * progress, even before they start it. Every other course, and every
     * course for a signed-out visitor, is unmarked.
     */
    marksFor(userId: number | null) {
      return getEnrollmentMarks(database, userId);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const catalogueEnrollments =
  /* @__PURE__ */ createCatalogueEnrollments(db);
