import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteEditorInput = {
  /** What is in the textarea right now. */
  draft: string;
  /** The body last saved to the server, or null when there is no note yet. */
  savedBody: string | null;
  saving: boolean;
  /** The last save, if it failed: the draft it sent and the reason. */
  failedSave?: { draft: string; error: string };
};

export type NoteEditorStatus =
  | { kind: "saving" }
  | { kind: "error"; message: string }
  | { kind: "too-long" }
  | { kind: "unsaved" }
  | { kind: "saved" }
  | { kind: "empty" };

export type NoteEditorState = {
  status: NoteEditorStatus;
  canSave: boolean;
  length: number;
  maxLength: number;
  tooLong: boolean;
};

export function noteEditorState(input: NoteEditorInput): NoteEditorState {
  const length = input.draft.length;
  const tooLong = length > MAX_NOTE_LENGTH;
  const blank = input.draft.trim().length === 0;
  // The server stores the body trimmed, so whitespace at the ends of the
  // draft is not a change.
  const changed = input.draft.trim() !== (input.savedBody ?? "");

  return {
    status: statusOf(input, { tooLong, changed }),
    // The server refuses a blank note, so there is nothing to send.
    canSave: !input.saving && changed && !blank && !tooLong,
    length,
    maxLength: MAX_NOTE_LENGTH,
    tooLong,
  };
}

function statusOf(
  input: NoteEditorInput,
  { tooLong, changed }: { tooLong: boolean; changed: boolean }
): NoteEditorStatus {
  if (input.saving) return { kind: "saving" };
  if (tooLong) return { kind: "too-long" };
  // A failed save leaves the draft unsaved, so the reason outranks "unsaved",
  // but only until the student edits the draft it was about.
  if (input.failedSave && input.failedSave.draft === input.draft) {
    return { kind: "error", message: input.failedSave.error };
  }
  if (changed) return { kind: "unsaved" };
  if (input.savedBody !== null) return { kind: "saved" };
  return { kind: "empty" };
}
