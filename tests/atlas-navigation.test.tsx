import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { AtlasDialog, searchAtlas } from "../src/components/AtlasDialog";
import { ProjectPlan } from "../src/components/ProjectPlan";
import { missions, reviewMissions } from "../src/content";
import { TRACKS } from "../src/content/regions";
import { projectPlan } from "../src/game/projects";
import { emptySave } from "../src/game/save";

test("the current path owns the Atlas panel and is the only path in the tab order", () => {
  const current = missions.find(m => m.language === "sql")!;
  const html = renderToStaticMarkup(
    <AtlasDialog open currentRegion={current.region} currentMissionId={current.id} missions={missions}
      save={emptySave()} onClose={() => {}} onOpen={() => {}} />,
  );
  const tabs = html.match(/<button[^>]+role="tab"[^>]*>/g) ?? [];
  expect(tabs).toHaveLength(TRACKS.length);
  const reachable = tabs.filter(tab => /tabindex="0"/i.test(tab));
  expect(reachable).toHaveLength(1);
  expect(reachable[0]).toContain('id="atlas-track-sql"');
  expect(reachable[0]).toContain('aria-selected="true"');
  expect(reachable[0]).toContain('aria-controls="atlas-track-panel"');
  expect(html).toContain('role="tabpanel" aria-labelledby="atlas-track-sql"');
  expect(html).toContain('aria-current="location"');
  expect(html).toContain("View repairs");
});

test("notebook results keep pins first and search only saved entries across paths", () => {
  const save = emptySave();
  const [note, unsaved] = missions;
  const pin = missions.find(m => m.language === "sql")!;
  save.notebook = {
    [note.id]: { pinned: false, text: "Try this again" },
    [pin.id]: { pinned: true, text: "Review next week" },
  };
  const find = (query: string) => searchAtlas(missions, save, query, true, false).map(row => row.mission.id);
  expect(find("")).toEqual([pin.id, note.id]);
  expect(find("again")).toEqual([note.id]);
  expect(find("week sql")).toEqual([pin.id]);
  expect(find(unsaved.id)).toEqual([]);
});

test("the project view offers the next repair and separates evidence from project completion", () => {
  const options = { missions, save: emptySave(), region: "act1" };
  const plan = projectPlan({ ...options, reviews: reviewMissions })!;
  const html = renderToStaticMarkup(<ProjectPlan {...options} onOpen={() => {}} />);
  expect(html).toContain(`Next repair · ${plan.next!.title}`);
  expect(html).toContain(`max="${plan.skills.length}" value="0"`);
  expect(html).toContain("How to demonstrate a skill");
  expect(html).toContain("Practice links appear when you unlock a related repair.");
  expect(html).not.toContain("Review project");
});
