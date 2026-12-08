import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { Sidebar } from "~/components/sidebar";

function renderRecentCourse(title: string) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <Sidebar
        currentUser={null}
        recentCourses={[
          {
            courseId: 1,
            title,
            slug: "a-course",
            coverImageUrl: null,
            completedLessons: 7,
            totalLessons: 9,
            progress: 78,
          },
        ]}
      />
    </MemoryRouter>
  );
}

function courseTitleElement(html: string, text: string) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = html.match(
    new RegExp(`<div class="([^"]*)"(?: title="([^"]*)")?>${escaped}</div>`)
  );
  if (!match) throw new Error(`No element showing "${text}" in:\n${html}`);
  return { classes: match[1].split(" "), tooltip: match[2] };
}

describe("Sidebar recent courses", () => {
  it("lets a long course title wrap to two lines rather than cutting it to one", () => {
    const title = "Design Systems with Tailwind";
    const el = courseTitleElement(renderRecentCourse(title), title);

    expect(el.classes).toContain("line-clamp-2");
    expect(el.classes).not.toContain("truncate");
  });

  it("gives the full title as a tooltip", () => {
    const title = "Building REST APIs with Node.js";
    const el = courseTitleElement(renderRecentCourse(title), title);

    expect(el.tooltip).toBe(title);
  });
});
