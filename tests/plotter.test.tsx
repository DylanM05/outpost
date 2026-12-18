import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SurveyPlotter } from "../src/components/SurveyPlotter";

test("the stroke control counts only valid public strokes", () => {
  const html = renderToStaticMarkup(<SurveyPlotter events={[
    { kind: "plot", data: { hidden: false, lines: [[0, 0, 40, 0, "#c5dfd9", 2], [0, 1, 4, 5, "url(x)", 1]] } },
    { kind: "plot", data: { hidden: true, lines: [[33, 0, 40, 0, "#abcdef", 1]] } },
  ]} />);
  expect(html).toContain('max="1"');
  expect(html).toContain('x2="40"');
  expect(html).not.toContain("url(x)");
  expect(html).not.toContain("#abcdef");
});
