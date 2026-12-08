import { describe, it, expect } from "vitest";
import { noteEditorState } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

const idle = { saving: false } as const;

describe("noteEditorState", () => {
  it("is empty and cannot save when there is no note and no draft", () => {
    const state = noteEditorState({ ...idle, draft: "", savedBody: null });
    expect(state.status).toEqual({ kind: "empty" });
    expect(state.canSave).toBe(false);
  });

  it("is unsaved and can save once the student types a new note", () => {
    const state = noteEditorState({ ...idle, draft: "a", savedBody: null });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("is saved and cannot save again when the draft matches the note", () => {
    const state = noteEditorState({ ...idle, draft: "x", savedBody: "x" });
    expect(state.status).toEqual({ kind: "saved" });
    expect(state.canSave).toBe(false);
  });

  it("treats whitespace at the ends as no change, since the server trims", () => {
    const state = noteEditorState({ ...idle, draft: "x\n ", savedBody: "x" });
    expect(state.status).toEqual({ kind: "saved" });
    expect(state.canSave).toBe(false);
  });

  it("is unsaved when the draft differs from the saved note", () => {
    const state = noteEditorState({ ...idle, draft: "xy", savedBody: "x" });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("cannot save a blank draft, even over an existing note", () => {
    const state = noteEditorState({ ...idle, draft: "   ", savedBody: "x" });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(false);
  });

  it("cannot save while a save is in flight", () => {
    const state = noteEditorState({
      draft: "xy",
      savedBody: "x",
      saving: true,
    });
    expect(state.status).toEqual({ kind: "saving" });
    expect(state.canSave).toBe(false);
  });

  it("shows the error from a failed save over the unsaved status", () => {
    const state = noteEditorState({
      ...idle,
      draft: "xy",
      savedBody: "x",
      failedSave: { draft: "xy", error: "Nope" },
    });
    expect(state.status).toEqual({ kind: "error", message: "Nope" });
    expect(state.canSave).toBe(true);
  });

  it("drops a failed save's error once the student edits the draft", () => {
    const state = noteEditorState({
      ...idle,
      draft: "xyz",
      savedBody: "x",
      failedSave: { draft: "xy", error: "Nope" },
    });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("counts characters against the limit", () => {
    const state = noteEditorState({ ...idle, draft: "abc", savedBody: null });
    expect(state.length).toBe(3);
    expect(state.maxLength).toBe(MAX_NOTE_LENGTH);
    expect(state.tooLong).toBe(false);
  });

  it("allows a draft exactly at the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH);
    const state = noteEditorState({ ...idle, draft, savedBody: null });
    expect(state.tooLong).toBe(false);
    expect(state.canSave).toBe(true);
  });

  it("refuses a draft one character over the limit", () => {
    const draft = "a".repeat(MAX_NOTE_LENGTH + 1);
    const state = noteEditorState({
      ...idle,
      draft,
      savedBody: null,
      failedSave: { draft, error: "old error" },
    });
    expect(state.tooLong).toBe(true);
    expect(state.status).toEqual({ kind: "too-long" });
    expect(state.canSave).toBe(false);
  });
});
