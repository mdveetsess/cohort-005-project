import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  noteEditorState,
  type NoteEditorStatus,
} from "~/modules/lesson-note-editor";

export type SavedNote = { body: string; updatedAt: string } | null;

/**
 * The Student's private note on a lesson. Its chrome matches the
 * Questions & Discussion card so the two read as one family on the page.
 */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  // The draft the last save sent, so its error can be matched to it.
  const [sentDraft, setSentDraft] = useState(draft);
  const error = fetcher.data?.error;
  const state = noteEditorState({
    draft,
    savedBody: note?.body ?? null,
    saving: fetcher.state !== "idle",
    failedSave: error ? { draft: sentDraft, error } : undefined,
  });

  return (
    <Card className="mb-8">
      <CardContent>
        <NoteHeader />

        <fetcher.Form
          method="post"
          className="space-y-2"
          onSubmit={() => setSentDraft(draft)}
        >
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={5}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-label="Your notes"
            className="resize-y"
          />

          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={!state.canSave}>
              {state.status.kind === "saving" ? "Saving..." : "Save note"}
            </Button>
            <NoteStatus status={state.status} note={note} />
            <span
              className={cn(
                "ml-auto text-xs",
                state.tooLong ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {state.length} / {state.maxLength}
            </span>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader() {
  return (
    <div className="mb-4 flex items-center gap-2">
      <NotebookPen className="size-5 text-primary" />
      <h2 className="text-xl font-semibold">Your Notes</h2>
      <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
        <Lock className="size-3" />
        Only you can see these
      </span>
    </div>
  );
}

function NoteStatus({
  status,
  note,
}: {
  status: NoteEditorStatus;
  note: SavedNote;
}) {
  switch (status.kind) {
    case "error":
      return (
        <span role="alert" className="text-sm text-destructive">
          {status.message}
        </span>
      );
    case "too-long":
      return (
        <span className="text-xs text-destructive">
          Too long to save. Trim it down a little.
        </span>
      );
    case "unsaved":
      return (
        <span className="text-xs text-muted-foreground">Unsaved changes</span>
      );
    case "saved":
      return note ? (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          Saved · last edited {formatRelativeTime(note.updatedAt)}
        </span>
      ) : null;
    default:
      return null;
  }
}
