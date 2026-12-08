import {
  loadLessonPage as load,
  type LessonParams,
} from "./lib/load-lesson.server";
import { handleLessonAction as act } from "./lib/lesson-action.server";

export type { LessonParams } from "./lib/load-lesson.server";

/**
 * Everything the lesson page shows, already cut down to what this person may
 * see: a locked view (title and outline only) when they cannot view the
 * content, the full lesson otherwise. Throws 404 for an unknown lesson.
 */
export function loadLessonPage(request: Request, params: LessonParams) {
  return load(request, params);
}

export type LessonPageData = Awaited<ReturnType<typeof load>>;
export type LockedLessonData = Extract<LessonPageData, { view: "locked" }>;
export type FullLessonData = Extract<LessonPageData, { view: "full" }>;

/**
 * Runs one lesson page intent (comments, bookmark, note, completion, quiz)
 * after checking the capability that intent needs.
 */
export function handleLessonAction(request: Request, params: LessonParams) {
  return act(request, params);
}
