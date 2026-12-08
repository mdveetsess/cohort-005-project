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

function titleElement(html: string, title: string) {
  const match = html.match(
    new RegExp(`<div class="([^"]*)" title="${title}">([^<]*)</div>`)
  );
  if (!match) throw new Error(`No element titled "${title}" in:\n${html}`);
  return { classes: match[1].split(" "), text: match[2] };
}

describe("Sidebar recent courses", () => {
  it("lets a long course title wrap to two lines rather than cutting it to one", () => {
    const title = "Design Systems with Tailwind";
    const el = titleElement(renderRecentCourse(title), title);

    expect(el.classes).toContain("line-clamp-2");
    expect(el.classes).not.toContain("truncate");
  });

  it("gives the full title as a tooltip", () => {
    const title = "Building REST APIs with Node.js";
    const el = titleElement(renderRecentCourse(title), title);

    expect(el.text).toBe(title);
  });
});
