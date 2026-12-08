# Highlight a course's percentage once it is more than half complete

On a course card in the catalog, an enrolled Student's progress percentage turns yellow once the course is more than half complete, and stays yellow at 100%. At exactly 50% it is not highlighted. Ticket #38 asked for this: "is above 50% complete … the percentage is in yellow."

The yellow is a fixed Tailwind yellow with a dark-mode variant, not a theme chart token. The chart tokens change hue between themes: `--chart-4` is yellow in the light theme and purple in the dark one.

## Considered Options

- **Use `text-chart-4`.** The first version did this. It was rejected because the percentage showed purple in dark mode.

## Consequences

Course percentages elsewhere, such as the dashboard, the sidebar and the course page, are not highlighted.
