import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { DossierDialog } from "../src/components/DossierDialog";
import { SkillsDialog } from "../src/components/SkillsDialog";
import { missions, reviewMissions } from "../src/content";
import { emptySave } from "../src/game/save";

const shared = { open: true, save: emptySave(), missions, reviews: reviewMissions, onClose() {} };

test("the dossier opens on field activity and directly links to the editor, titles and empty portfolio", () => {
  const html = renderToStaticMarkup(
    <DossierDialog {...shared} onSaveIdentity={() => {}} onWeeklyGoal={() => {}} />,
  );
  expect(html).toContain('aria-pressed="true" aria-controls="dossier-Overview"');
  expect(html).toContain('id="dossier-Overview">');
  expect(html).toContain("0 of 84 days active");
  expect(html).toContain("Weekly goal");
  for (const name of ["Identity", "Badges", "Portfolio"]) {
    expect(html).toContain(`aria-controls="dossier-${name}"`);
    expect(html).toContain(`id="dossier-${name}" hidden=""`);
  }
  expect(html).toContain("Pass a coding project");
});

test("the Skills list starts with collapsed mission lists and keeps the optional records separate", () => {
  const html = renderToStaticMarkup(<SkillsDialog {...shared} onOpen={() => {}} />);
  expect(html).toContain('aria-pressed="true" aria-controls="skills-List"');
  expect(html).toContain('id="skills-List">');
  expect(html).toContain('<details><summary><span class="skill-title-group">');
  expect(html).toContain("(locked)");
  expect(html).toContain('aria-label="Evidence"');
  expect(html).toContain('id="skills-Practice" hidden=""');
  expect(html).toContain('id="skills-Guide" hidden=""');
  expect(html).toContain("Select No help beside Support");
});
