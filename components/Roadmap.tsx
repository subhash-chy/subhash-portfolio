/**
 * Project timeline.
 *
 * Replaces the previous SVG connector implementation (react-xarrows) with a
 * CSS-only timeline: no layout measuring, no client-side JavaScript, and it
 * reflows correctly with zoom and long translations.
 */
import type { Project } from "../types/domain";

interface RoadmapProps {
  data?: Project[];
}

export default function Roadmap({ data = [] }: RoadmapProps) {
  return (
    <ol
      role="list"
      className="relative flex flex-col gap-10 before:absolute before:inset-y-0 before:left-3 before:w-px before:bg-line md:before:left-1/2"
    >
      {data.map((project, index) => (
        <li
          key={project.title}
          className="relative pl-12 md:grid md:grid-cols-2 md:gap-12 md:pl-0"
        >
          <span
            aria-hidden="true"
            className="absolute left-0 top-3 size-6 rounded-full border-4 border-canvas bg-accent md:left-1/2 md:-translate-x-1/2"
          />

          <div
            className={
              index % 2 === 0
                ? "md:col-start-1 md:row-start-1 md:text-right"
                : "md:col-start-2"
            }
          >
            <div className="card flex flex-col gap-3 p-6 md:p-8">
              <p className="text-3xl font-bold text-accent">
                {String(index + 1).padStart(2, "0")}
              </p>
              {/* The list is introduced by an <h2> on the page, so each project
                  is an <h3>: the heading outline stays h1 → h2 → h3. */}
              <h3 className="text-subsection font-semibold">{project.title}</h3>
              <p className="text-muted">{project.description}</p>

              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline">
                  Live view
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
