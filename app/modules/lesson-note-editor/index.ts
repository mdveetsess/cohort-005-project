import { noteEditorState as computeNoteEditorState } from "./lib/editor-state";
import type { NoteEditorInput, NoteEditorState } from "./lib/editor-state";

export type {
  NoteEditorInput,
  NoteEditorState,
  NoteEditorStatus,
} from "./lib/editor-state";

/**
 * What the lesson note editor shows for a draft: its status line, whether
 * Save is live, and the character count against the limit.
 */
export function noteEditorState(input: NoteEditorInput): NoteEditorState {
  return computeNoteEditorState(input);
}
