import { RouteMeter } from "../src/components/RouteMeter";
import { JOB_READY_ROUTE } from "../src/content/route";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { AtlasDialog, searchAtlas } from "../src/components/AtlasDialog";
import { Brief } from "../src/components/Brief";
import { CrisisBossCard } from "../src/components/CrisisBossCard";
import { DepotDialog } from "../src/components/DepotDialog";
import { DossierDialog } from "../src/components/DossierDialog";
import { RestoredBanner } from "../src/components/Results";
import { bossForRegion } from "../src/content/bosses";
import { systemOf } from "../src/content";
import { emptyRpgState, localDateKey } from "../src/game/rpg";
import { ControlRoomTour, TOUR_STEPS, tourStepsFor } from "../src/components/ControlRoomTour";
import { Onboarding } from "../src/components/Onboarding";
import { Game } from "../src/components/Game";
import { Plant } from "../src/components/Plant";
import { Output, Tests } from "../src/components/Results";
import { SkillsDialog } from "../src/components/SkillsDialog";
import { missions, reviewMissions, systemsIn } from "../src/content";
import { regionMeta, regionsInTrack, TRACKS } from "../src/content/regions";
import { emptySave } from "../src/game/save";

test("topbar uses a compact region switcher and track switcher instead of inline region buttons", () => {
  const save = emptySave();
  save.profile = { experience: "experienced", background: [], support: "challenge" };
  save.currentMission = missions[0].id;
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);

  expect(html).toContain("track-switcher");
  expect(html).toContain("Python");
  expect(html).toContain("JS");
  expect(html).toContain("TS");
  expect(html).toContain("SQL");
  expect(html).toContain("region-switcher");
  expect(html).toContain("Act I");
  expect(html).toContain("Kestrel Ridge");
  expect(html).toContain("Mission 1 of");
  expect(html).toContain("mobile-tabs");
  expect(html).toContain("Display shift");
});

test.each([false, true])("GitHub stays between station and player controls, including focus mode (%s)", quiet => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} initialQuietHud={quiet} />);
  const header = html.split('<header class="topbar">')[1].split("</header>")[0];
  expect(header.match(/class="repo-link"/g)).toHaveLength(1);
  expect(header).toMatch(/class="region-switcher".*<\/div><a class="repo-link".*<\/a><div class="topbar-actions"/);
  expect(header).toContain("<span>GitHub</span>");
  expect(header).toContain('href="https://github.com/DylanM05/outpost" target="_blank" rel="noopener noreferrer"');
  expect(header).toContain("Outpost source code on GitHub (opens in a new tab)");
  expect(header).toContain('aria-label="Progress and settings"');
  expect(header).toContain('aria-label="Close progress and settings"');
  expect(header).toContain("Download a backup");
  expect(header).toContain("Restore from a backup");
  expect(header).toContain(`class="menu-toggle" aria-pressed="${quiet}"`);
});

test("AtlasDialog scopes regions by learning track and exposes track tabs", () => {
  const save = emptySave();
  save.profile = { experience: "experienced", background: [], support: "challenge" };
  const pyHtml = renderToStaticMarkup(
    <AtlasDialog
      open
      currentRegion="act14"
      currentMissionId={missions[0].id}
      missions={missions}
      save={save}
      onClose={() => {}}
      onOpen={() => {}}
    />,
  );

  expect(pyHtml).toContain("Station atlas");
  expect(pyHtml).toContain("Python &amp; Systems");
  expect(pyHtml).toContain("JavaScript");
  for (const region of regionsInTrack("python")) {
    expect(pyHtml).toContain(region.act);
    expect(pyHtml).toContain(region.name);
    expect(pyHtml).toContain(region.summary);
  }
  expect(pyHtml).toContain("Journal desk");
  expect(pyHtml).toContain("Vault audit");

  const jsRegion = regionsInTrack("javascript")[0];
  const jsHtml = renderToStaticMarkup(
    <AtlasDialog
      open
      currentRegion={jsRegion.id}
      currentMissionId={missions.find((m) => m.region === jsRegion.id)!.id}
      missions={missions}
      save={save}
      onClose={() => {}}
      onOpen={() => {}}
    />,
  );
  expect(jsHtml).toContain("JS I");
  expect(jsHtml).toContain("The script annex");

  const sqlRegion = regionsInTrack("sql")[0];
  const sqlHtml = renderToStaticMarkup(
    <AtlasDialog
      open
      currentRegion={sqlRegion.id}
      currentMissionId={missions.find((m) => m.region === sqlRegion.id)!.id}
      missions={missions}
      save={save}
      onClose={() => {}}
      onOpen={() => {}}
    />,
  );
  expect(sqlHtml).toContain("SQL &amp; Databases");
  expect(sqlHtml).toContain("SQL I");
  expect(sqlHtml).toContain("The query vault");

  const tsRegion = regionsInTrack("typescript")[0];
  const tsHtml = renderToStaticMarkup(
    <AtlasDialog
      open
      currentRegion={tsRegion.id}
      currentMissionId={missions.find((m) => m.region === tsRegion.id)!.id}
      missions={missions}
      save={save}
      onClose={() => {}}
      onOpen={() => {}}
    />,
  );
  expect(tsHtml).toContain("TypeScript");
  expect(tsHtml).toContain("TS I");
  expect(tsHtml).toContain("The type foundry");
});

test("SkillsDialog renders status filter pills with counts and act plates", () => {
  const save = emptySave();
  save.profile = { experience: "tutorials", background: [], support: "standard" };
  save.completions["restore-power"] = [
    { at: "2026-11-20T10:00:00Z", support: "standard", hintsUsed: 0, submits: 1, viaAssessment: false },
  ];
  const html = renderToStaticMarkup(
    <SkillsDialog open missions={missions} reviews={reviewMissions} save={save} onClose={() => {}} onOpen={() => {}} />,
  );

  expect(html).toContain("Filter skills by status");
  expect(html).toContain("Demonstrated");
  expect(html).toContain("Retained");
  expect(html).toContain("Act I");
  expect(html).toContain("Act XIV");
});

test("Station opens live tools for interactive missions and the board for standard missions", () => {
  const save = emptySave();
  save.profile = { experience: "experienced", background: [], support: "challenge" };

  const gridMission = missions.find((m) => m.scene === "grid")!;
  const gridHtml = renderToStaticMarkup(
    <Plant
      missions={missions}
      systems={systemsIn(gridMission.region)}
      region={regionMeta(gridMission.region)}
      save={save}
      mission={gridMission}
      energized={null}
      run={null}
      onOpen={() => {}}
    />,
  );
  expect(gridHtml).toContain('id="station-live"><section class="ridge"');
  expect(gridHtml).toContain('id="station-board" hidden=""');
  expect(gridHtml).toContain('aria-pressed="true" aria-controls="station-live"');

  const codeMission = missions.find((m) => m.scene === "tests")!;
  const codeHtml = renderToStaticMarkup(
    <Plant
      missions={missions}
      systems={systemsIn(codeMission.region)}
      region={regionMeta(codeMission.region)}
      save={save}
      mission={codeMission}
      energized={null}
      run={null}
      onOpen={() => {}}
    />,
  );
  expect(codeHtml).not.toContain('id="station-live"');
  expect(codeHtml).toContain('id="station-board"><figure class="mimic"');
  expect(codeHtml).toContain('aria-pressed="true" aria-controls="station-board"');
  expect(codeHtml).toContain('id="station-log" hidden=""');
  expect(codeHtml).toContain('id="station-systems" aria-label="System repairs" hidden=""');
});


test("ControlRoomTour renders step guidance and Game exposes Guide trigger and data-tour targets", () => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  save.currentMission = missions[0].id;
  const gameHtml = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);

  expect(gameHtml).toContain("Guide");
  expect(gameHtml).toContain("Replay control room guide");
  for (const step of TOUR_STEPS) {
    expect(gameHtml).toContain(`data-tour="${step.target}"`);
  }

  const tourHtml = renderToStaticMarkup(<ControlRoomTour open onClose={() => {}} />);
  expect(tourHtml).toContain(`Step 1 of ${TOUR_STEPS.length}`);
  expect(tourHtml).toContain(TOUR_STEPS[0].title);
  expect(tourHtml).toContain("Skip tour");
});


test("debug mode unlocks every act and renders the Debug control strip with act jumper and helpers", () => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  save.currentMission = missions[0].id;

  const normalHtml = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} initialDebugMode={false} />);
  expect(normalHtml).not.toContain('aria-label="Debug controls"');
  expect(normalHtml).toContain("Debug mode: Off");

  const debugHtml = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} initialDebugMode={true} />);
  expect(debugHtml).toContain('aria-label="Debug controls"');
  expect(debugHtml).toContain("Debug mode: On");
  expect(debugHtml).toContain("Fill solution");
  expect(debugHtml).toContain("Pass mission");
  expect(debugHtml).toContain("Complete act");
  expect(debugHtml).toContain("Act XV: The signal tower");
});

test("ControlRoomTour names the active mission file per language and SkillsDialog exposes track filter pills", () => {
  expect(tourStepsFor("python")[1].body).toContain("main.py");
  expect(tourStepsFor("javascript")[1].body).toContain("main.js");
  expect(tourStepsFor("typescript")[1].body).toContain("main.ts");
  expect(tourStepsFor("sql")[1].body).toContain("query.sql");

  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  const skillsHtml = renderToStaticMarkup(
    <SkillsDialog open missions={missions} reviews={reviewMissions} save={save} onClose={() => {}} onOpen={() => {}} />,
  );
  expect(skillsHtml).toContain("skills-track-filters");
  expect(skillsHtml).toContain("All tracks");
  expect(skillsHtml).toContain("Python");
  expect(skillsHtml).toContain("JS");
  expect(skillsHtml).toContain("TS");
  expect(skillsHtml).toContain("SQL");
  // Shared skills like reading-code are counted in every track where they appear (e.g. TS >= 4: 3 TS skills + reading-code).
  expect(skillsHtml).toMatch(/TS <span class="filter-count">([4-9]|\d{2,})<\/span>/);

  // Per-track trackSupport starting levels should not falsely report adaptive drift before any completion.
  const partialExpSave = emptySave();
  partialExpSave.profile = {
    experience: "experienced",
    background: ["python"],
    support: "challenge",
    trackSupport: { python: "challenge", javascript: "standard", typescript: "standard", sql: "standard" },
  };
  const noDriftHtml = renderToStaticMarkup(
    <SkillsDialog open missions={missions} reviews={reviewMissions} save={partialExpSave} onClose={() => {}} onOpen={() => {}} />,
  );
  expect(noDriftHtml).not.toContain("Missions for this skill now start at");
});

test("Output renders sql_table events as HTML tables with empty/truncated/multi-table states and Tests formats diffs safely", () => {
  const sqlResult = {
    stdout: "id | note\nN-1 | NULL\n",
    stdoutTruncated: true,
    error: null,
    checks: [
      { label: "matches pairs", passed: false, detail: "Expected [1, 2], got [1, 3]. Check loop bounds", hidden: false },
      { label: "js assertion", passed: false, detail: "expected 42, got 99", hidden: false },
      { label: "apostrophe", passed: false, detail: "Expected player's score 10, got 0", hidden: false },
      { label: "ellipsis", passed: false, detail: "Expected 'ok', got ...", hidden: false },
      { label: "passed check", passed: true, detail: "Expected 1, got 1", hidden: false },
    ],
    events: [
      {
        kind: "sql_table",
        data: { columns: ["id", "note"], rows: [["N-1", null]], totalRows: 205, truncated: true, hidden: false },
      },
      {
        kind: "sql_table",
        data: { columns: ["id"], rows: [], totalRows: 0, truncated: false, hidden: false },
      },
    ],
  };

  const outHtml = renderToStaticMarkup(<Output result={sqlResult} />);
  expect(outHtml).toContain("sql-table-wrap");
  expect(outHtml).toContain("sql-result-table");
  expect(outHtml).toContain("sql-table-meta");
  expect(outHtml).toContain("Showing 1 of 205 rows");
  expect(outHtml).toContain("0 rows returned");
  expect(outHtml).toContain('aria-label="Output table 1"');
  expect(outHtml).toContain('aria-label="Output table 2"');
  expect(outHtml).toContain("sql-null");
  expect(outHtml).toContain("NULL");
  expect(outHtml).not.toContain("20,000 characters");

  const plainHtml = renderToStaticMarkup(<Output result={sqlResult} title="The program printed" plain />);
  expect(plainHtml).not.toContain("sql-result-table");
  expect(plainHtml).toContain("<pre>id | note");
  expect(plainHtml).toContain("20,000 characters");

  const testsHtml = renderToStaticMarkup(<Tests result={sqlResult} />);
  expect(testsHtml).toContain("test-diff");
  expect(testsHtml).toContain("<dt>Expected</dt><dd><code>[1, 2]</code></dd>");
  expect(testsHtml).toContain("<dt>Got</dt><dd><code>[1, 3]</code></dd>");
  expect(testsHtml).toContain("Check loop bounds");
  expect(testsHtml).toContain("<dt>Expected</dt><dd><code>42</code></dd>");
  expect(testsHtml).toContain("<dt>Got</dt><dd><code>99</code></dd>");
  expect(testsHtml).toContain("<dt>Expected</dt><dd><code>player&#x27;s score 10</code></dd>");
  expect(testsHtml).toContain("<dt>Got</dt><dd><code>...</code></dd>");
  expect(testsHtml).not.toContain("<dt>Expected</dt><dd><code>1</code></dd>");
});

test("DossierDialog renders identity, 6 avatars, 84 heatmap cells, 12 commendations, title toggle, and honest mastery counts", () => {
    const save = {
      ...emptySave(),
      rpg: {
        ...emptyRpgState(false, "2026-11-26T10:00:00.000Z"),
        callsign: "KESTREL-9",
        avatarId: "cartographer" as const,
        activeTitle: "first-light",
        xp: 260,
        salvage: 120,
        activityDays: { "2026-11-26": 3 },
        badges: { "first-light": "2026-11-25T12:00:00.000Z" },
      },
    };
    const html = renderToStaticMarkup(
      <DossierDialog
        open
        save={save}
        missions={[]}
        reviews={[]}
        onClose={() => {}}
        onSaveIdentity={() => {}}
      />,
    );

    expect(html).toContain("Engineer dossier");
    expect(html).toContain("KESTREL-9");
    expect(html).toContain("Ridge Mechanic");
    expect(html).toContain("Cryo Tech");
    expect((html.match(/class="avatar-option(?: selected)?"/g) ?? []).length).toBe(6);
    expect((html.match(/class="heatmap-cell/g) ?? []).length).toBe(84);
    expect(html).toContain("First Light");
    expect(html).toContain("Four-Stack Engineer");
    expect(html).toContain("Veteran of the Ridge");
    expect((html.match(/class="commendation-card/g) ?? []).length).toBe(12);
    expect(html).toContain("Spark Starter");
    expect(html).toContain("Demonstrated");
    expect(html).toContain("Retained");
    expect(html).toMatch(/width="\d+"\s+height="\d+"/);
  });

  test("DepotDialog renders crates, loot reveal, all 4 supplies, the locker, and a ready daily order claim", () => {
    const rpg = {
      ...emptyRpgState(true, "2026-11-26T10:00:00.000Z"),
      salvage: 150,
      shields: 2,
      daily: {
        date: localDateKey(),
        missionsCompleted: 1,
        cleanMissions: 0,
        maintenanceCompleted: 0,
        enduranceUsesMaintenance: false,
        claimed: { checkin: false, clean: false, endurance: false },
      },
    };
    const lastLoot = {
      crate: { id: "c1", tier: "common" as const, source: "Spree", earnedAt: "2026-11-26T10:00:00.000Z" },
      salvage: 25,
      items: ["+1 Diagnostic Scan"],
      overflowSalvage: 0,
    };

    const html = (["orders", "crates", "supplies", "locker"] as const).map((section) => renderToStaticMarkup(
      <DepotDialog
        initialSection={section}
        onLocker={() => {}}
        open
        rpg={rpg}
        dueMaintenanceCount={0}
        lastLoot={lastLoot}
        onClose={() => {}}
        onOpenCrate={() => {}}
        onBuyItem={() => {}}
        onClaimOrder={() => {}}
      />,
    )).join("");

    expect(html).toContain("Supply depot");
    expect(html).toContain("Crack crate");
    expect(html).toContain("+25");
    expect(html).toContain("+1 Diagnostic Scan");
    expect(html).toContain("Surge Shield");
    expect(html).toContain("40");
    expect(html).toContain("Overclock Cell");
    expect(html).toContain("60");
    expect(html).toContain("Cryo Cell");
    expect(html).toContain("45");
    expect(html).toContain("Diagnostic Scan");
    expect(html).toContain("35");
    expect(html).toContain("Portrait finish");
    expect(html).toContain("Salvage magnet");
    expect(html).toContain("Shift Check-In");
    expect(html).toContain(">Claim<");
  });

test("AtlasDialog renders every region on each track’s default frontier map", () => {
  for (const { id } of TRACKS) {
    const path = regionsInTrack(id);
    const region = path[0].id;
    const expectedNodes = path.length;
    const html = renderToStaticMarkup(
      <AtlasDialog
        open
        missions={missions}
        save={emptySave()}
        currentMissionId={missions[0].id}
        currentRegion={region}
        unlockAll
        onClose={() => {}}
        onOpen={() => {}}
      />,
    );
    expect(html).toContain("frontier-map");
    expect(html).toContain("/art/map-terrain.webp");
    expect(html).toContain(">Map<");
    expect(html).toContain(">List<");
    expect((html.match(/class="frontier-node (?:locked|ready|open|online)/g) ?? []).length).toBe(expectedNodes);
  }
});

test("CrisisBossCard shows threat integrity across unrun, partial checks, contained, and quiet HUD", () => {
  const boss = bossForRegion("act1")!;
  const beforeHtml = renderToStaticMarkup(
    <CrisisBossCard
      regionId="act1"
      missionId="act1-boss"
      run={null}
      restored={false}
      quiet={false}
    />,
  );
  expect(beforeHtml).toContain(boss.threatName);
  expect(beforeHtml).toContain("100%");
  expect(beforeHtml).toContain("/art/bosses/python-crisis.webp");

  const partialHtml = renderToStaticMarkup(
    <CrisisBossCard
      regionId="act1"
      missionId="act1-boss"
      run={{
        missionId: "act1-boss",
        mode: "run",
        key: 1,
        outcome: {
          kind: "finished",
          result: {
            stdout: "",
            stdoutTruncated: false,
            error: null,
            events: [],
            checks: [
              { label: "a", passed: true, detail: "", hidden: false },
              { label: "b", passed: true, detail: "", hidden: false },
              { label: "c", passed: true, detail: "", hidden: false },
              { label: "d", passed: false, detail: "", hidden: false },
            ],
          },
        },
      }}
      restored={false}
      quiet={false}
    />,
  );
  expect(partialHtml).toContain("25%");

  const containedHtml = renderToStaticMarkup(
    <CrisisBossCard
      regionId="act1"
      missionId="act1-boss"
      run={null}
      restored
      quiet={false}
    />,
  );
  expect(containedHtml).toContain("0%");
  expect(containedHtml).toContain("CONTAINED");

  const quietHtml = renderToStaticMarkup(
    <CrisisBossCard
      regionId="act1"
      missionId="act1-boss"
      run={null}
      restored={false}
      quiet
    />,
  );
  expect(quietHtml).toBe("");
});

test("Game renders RPG topbar triggers and ProgressMenu RPG toggles by default", () => {
  const save = {
    ...emptySave(),
    profile: { background: [], experience: "tutorials" as const, support: "standard" as const },
  };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);
  expect(html).toContain("dossier-trigger");
  expect(html).toContain("LVL 1");
  expect(html).toContain("depot-trigger");
  expect(html).toContain("◆");
  expect(html).toContain("locker-trigger");
  expect(html).toContain("level-line");
  expect(html).toContain("Focus mode: Off");
  expect(html).toContain("Sound effects: On");
});

test("Game with initialQuietHud hides RPG triggers and CrisisBossCard while keeping core controls", () => {
  const bossMission = missions.find((m) => m.assessment)!;
  const save = {
    ...emptySave(),
    currentMission: bossMission.id,
    profile: { background: [], experience: "tutorials" as const, support: "challenge" as const },
  };
  const html = renderToStaticMarkup(
    <Game save={save} profile={save.profile} dispatch={() => {}} initialDebugMode initialQuietHud />,
  );
  expect(html).toContain("Exit focus");
  expect(html).toContain("Engineer dossier");
  expect(html).toContain("Orders and supply depot");
  expect(html).toContain("Sound effects: On (muted)");
  expect(html).not.toContain("dossier-trigger");
  expect(html).not.toContain("depot-trigger");
  expect(html).not.toContain("crisis-boss-card");
  expect(html).toContain("track-switcher");
  expect(html).toContain("region-switcher");
  expect(html).toContain(">Skills");
  expect(html).toContain(">Guide<");
  expect(html).toContain(">Progress<");
});

test("RestoredBanner renders rpg-reward-line only when provided and not quiet", () => {
  const mission = missions[0];
  const withReward = renderToStaticMarkup(
    <RestoredBanner
      mission={mission}
      systemOnline={false}
      next={null}
      onOpen={() => {}}
      rpgReward={{ xpGained: 60, salvageGained: 20 }}
    />,
  );
  expect(withReward).toContain("rpg-reward-line");
  expect(withReward).toContain("+60 XP");
  expect(withReward).toContain("+20 ◆");

  const withoutReward = renderToStaticMarkup(
    <RestoredBanner mission={mission} systemOnline={false} next={null} onOpen={() => {}} />,
  );
  expect(withoutReward).not.toContain("rpg-reward-line");
});

test.each(["guided", "standard", "challenge"] as const)("the objective opens first at %s support", support => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support, fixedSupport: support };
  save.currentMission = missions[0].id;
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);

  expect(html).toContain('aria-controls="brief-objective" aria-pressed="true"');
  expect(html).toContain('id="brief-lesson" hidden=""');
  expect(html.includes('class="lesson-link"')).toBe(support !== "challenge");
});

test("the airlock tests show the working function in the initial objective", () => {
  const save = emptySave();
  save.profile = { experience: "new", background: [], support: "guided" };
  save.currentMission = "prove-the-interlock";
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);
  const objective = html.slice(html.indexOf('id="brief-objective"'), html.indexOf('id="brief-lesson"'));
  expect(objective).toContain("def can_open(pressure_ok, crew_inside, override):");
  expect(objective).toContain("return (pressure_ok and not crew_inside) or override");
  expect(objective).not.toContain("assert can_open");
});

test("Brief renders CrisisBossCard on assessments and Diagnostic Scan button when stocked", () => {
  const bossMission = missions.find((m) => m.assessment && m.region === "act1")!;
  const save = {
    ...emptySave(),
    rpg: {
      ...emptyRpgState(false),
      inventory: { cryoCells: 0, diagnosticScans: 2 },
    },
  };
  const html = renderToStaticMarkup(
    <Brief
      mission={bossMission}
      missions={missions}
      system={systemOf(bossMission)}
      save={save}
      support={{ level: "challenge", source: "assessment", step: null }}
      assessment={bossMission}
      dispatch={() => {}}
      onOpen={() => {}}
      onOpenAtlas={() => {}}
      onReplay={() => {}}
      run={null}
      quietHud={false}
    />,
  );
  expect(html).toContain("crisis-boss-card");
  expect(html.indexOf('id="brief-objective"')).toBeLessThan(html.indexOf('id="brief-lesson"'));
  for (const section of ["objective", "lesson", "hints", "field-tools"]) {
    expect(html).toContain(`aria-controls="brief-${section}"`);
    expect(html).toContain(`id="brief-${section}"`);
  }
  expect(html).toContain("Run diagnostic scan");
});

test("Brief renders Diagnostic Scan button on active maintenance calls when stocked", () => {
  const maintMission = reviewMissions[0];
  const activeSave = {
    ...emptySave(),
    reviews: {
      [maintMission.reviewSkill!]: {
        round: 0,
        step: 0,
        dueAt: "2026-11-26T00:00:00.000Z",
        active: true,
        missionId: maintMission.id,
      },
    },
    rpg: {
      ...emptyRpgState(false),
      inventory: { cryoCells: 0, diagnosticScans: 1 },
    },
  };
  const html = renderToStaticMarkup(
    <Brief
      mission={maintMission}
      missions={missions}
      system={systemOf(missions[0])}
      save={activeSave}
      support={{ level: "challenge", source: "maintenance", step: null }}
      assessment={undefined}
      dispatch={() => {}}
      onOpen={() => {}}
      onOpenAtlas={() => {}}
      onReplay={() => {}}
      quietHud={false}
    />,
  );
  expect(html).toContain("Run diagnostic scan");
});

test("passing examples calls for submission and never marks a boss contained", () => {
  const card = (hiddenFailure: boolean) => renderToStaticMarkup(
    <CrisisBossCard regionId="act1" missionId="restart-outpost" restored={false} submits={hiddenFailure ? 1 : 0}
      run={{
        missionId: "restart-outpost", mode: hiddenFailure ? "submit" : "run", key: 1,
        outcome: { kind: "finished", result: {
          stdout: "", stdoutTruncated: false, error: null, events: [],
          checks: [
            { label: "example", passed: true, detail: "", hidden: false },
            ...(hiddenFailure ? [{ label: "private case", passed: false, detail: "", hidden: true }] : []),
          ],
        } },
      }}
    />,
  );
  expect(card(false)).toContain("Ready to submit");
  expect(card(false)).not.toContain("0%");
  expect(card(false)).not.toContain("CONTAINED");
  expect(card(true)).toContain("50%");
  expect(card(true)).toContain("1 more submission");
  expect(card(true)).not.toContain("private case");
});

test("the tour describes the controls available for each mission", () => {
  expect(tourStepsFor("javascript", "predict")[1].tip).toContain("Check prediction");
  expect(tourStepsFor("python", "terminal")[1].body).toContain("Linux terminal");
  expect(tourStepsFor("sql", "code", true).at(-1)?.body).not.toContain("Orders");
  expect(tourStepsFor("python", "code", false, true)[0].body).toContain("maintenance call");
});

test("the Atlas lights restored routes and shows the region's final report only after repairs", () => {
  const act = missions.filter((mission) => mission.region === "act1");
  const atlas = (count: number) => {
    const save = emptySave();
    for (const mission of act.slice(0, count)) {
      save.completions[mission.id] = [{
        at: "2026-01-01T00:00:00Z", viaAssessment: false, hintsUsed: 0, submits: 1, support: "standard",
      }];
    }
    return renderToStaticMarkup(
      <AtlasDialog open missions={missions} save={save} currentMissionId={act[0].id} currentRegion="act1"
        unlockAll onClose={() => {}} onOpen={() => {}} />,
    );
  };
  expect(atlas(0)).toContain(bossForRegion("act1").title);
  expect(atlas(0)).not.toContain("frontier-edge active");
  expect(atlas(1)).toContain(`Last repair · ${act[0].title}`);
  expect(atlas(act.length)).toContain("Region online · Kestrel Ridge");
  expect(atlas(act.length)).toContain("frontier-edge active");
});

test("first-time engineers can personalize their portrait without repeating setup on profile changes", () => {
  const render = (save: ReturnType<typeof emptySave>) => renderToStaticMarkup(
    <Onboarding missions={missions} save={save} onStart={() => {}} />,
  );
  const first = render(emptySave());
  expect(first).toContain("Your engineer");
  expect(first.match(/class="avatar-option(?: selected)?"/g)).toHaveLength(6);
  expect(render({ ...emptySave(), rpg: emptyRpgState() })).not.toContain("Your engineer");
});

test("Atlas ranks the exact freight project title ahead of partial region matches", () => {
  const results = searchAtlas(missions, emptySave(), "Build a replayable freight ledger", false, true);
  expect(results.map(result => result.mission.id)).toContain("ts-replay-load");
  expect(results[0].mission.id).toBe("ts-freight-ledger");
});

test("the atlas labels main road, including SQL I, and recommends side trips", () => {
  const atlas = (region: string) => renderToStaticMarkup(
    <AtlasDialog open currentRegion={region} currentMissionId={missions.find(m => m.region === region)!.id}
      missions={missions} save={emptySave()} onClose={() => {}} onOpen={() => {}} />,
  );
  const python = atlas("act1");
  expect(python).toContain("Main road");
  expect(python).toContain("Side trip");
  expect(python).toContain(JOB_READY_ROUTE[0].why);
  expect(atlas("act28")).toContain(JOB_READY_ROUTE.find(stop => stop.region === "act28")!.why);
  expect(atlas("act55")).toContain("Recommended after Job I");
});

test("the route meter follows the first unfinished stop and hides counts when off", () => {
  const save = emptySave();
  save.profile = { experience: "experienced", background: [], support: "challenge" };
  const meter = () => renderToStaticMarkup(<RouteMeter missions={missions} save={save} dispatch={() => {}} />);
  expect(meter()).toContain("stop 1 of " + JOB_READY_ROUTE.length);
  expect(meter()).toContain("Follow the route");
  const done = { support: "standard" as const, hintsUsed: 0, submits: 1, at: "2026-01-01", viaAssessment: false };
  for (const mission of missions.filter(m => m.region === "act2")) save.completions[mission.id] = [done];
  expect(meter()).toContain("stop 1 of " + JOB_READY_ROUTE.length);
  for (const mission of missions) save.completions[mission.id] = [done];
  expect(meter()).toContain("Route complete");
  save.profile.route = "off";
  expect(meter()).toContain("Follow the route");
  expect(meter()).not.toContain("Route complete");
  expect(meter()).not.toContain("missions");
});

test("leaving a side trip does not announce the whole language track is complete", () => {
  const mission = missions.filter(m => m.region === "act28").at(-1)!;
  const html = renderToStaticMarkup(
    <RestoredBanner mission={mission} systemOnline next={missions[0]} onOpen={() => {}} />,
  );
  expect(html).toContain("Switch to Python");
  expect(html).not.toContain("All repairs in SQL");
});

test("Atlas finds missions by ID and language across tracks", () => {
  const exact = searchAtlas(missions, emptySave(), " TS-FREIGHT-LEDGER ", false, true);
  expect(exact[0].mission.id).toBe("ts-freight-ledger");
  const track = searchAtlas(missions, emptySave(), "typescript freight ledger", false, true);
  expect(track.map(result => result.mission.id)).toContain("ts-freight-ledger");
});

test("setup offers every path and backup recovery before creating a profile", () => {
  const html = renderToStaticMarkup(
    <Onboarding missions={missions} save={emptySave()} onStart={() => {}} onRestore={() => {}} />,
  );
  expect(html.match(/name="track"/g)).toHaveLength(TRACKS.length);
  expect(html).toContain('aria-current="step"');
  expect(html).toContain('accept=".json,application/json"');
  expect(html).toContain('<button type="button" class="link">Load a backup</button>');
});

test("Ship it warns that skipping the review earns it no XP", () => {
  const ship = missions.find(m => m.id === "ship-it")!;
  const done = { support: "standard" as const, hintsUsed: 0, submits: 1, at: "2026-01-01T00:00:00Z", viaAssessment: false };
  const render = (reviewed: boolean) => {
    const save = emptySave();
    save.profile = { experience: "new", background: [], support: "standard" };
    save.currentMission = ship.id;
    if (reviewed) save.completions["review-a-teammates-change"] = [done];
    return renderToStaticMarkup(
      <Brief mission={ship} missions={missions} system={systemOf(ship)} save={save}
        support={{ level: "challenge", source: "assessment", step: null }} assessment={ship}
        dispatch={() => {}} onOpen={() => {}} onOpenAtlas={() => {}} onReplay={() => {}} run={null} quietHud={false} />,
    );
  };
  expect(render(false)).toContain("You haven&#x27;t done Review a teammate&#x27;s change yet");
  expect(render(true)).not.toContain("You haven&#x27;t done");
});
