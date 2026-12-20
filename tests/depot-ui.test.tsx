import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { DepotDialog, type DepotProps, type DepotSection } from "../src/components/DepotDialog";
import { changeLocker } from "../src/game/locker";
import { emptyRpgState, localDateKey } from "../src/game/rpg";

function depot(initialSection: DepotSection, props: Partial<DepotProps> = {}) {
  return renderToStaticMarkup(
    <DepotDialog open initialSection={initialSection} rpg={emptyRpgState()} dueMaintenanceCount={0}
      onClose={() => {}} onLocker={() => {}} onClaimOrder={() => {}} onBuyItem={() => {}}
      onOpenCrate={() => {}} lastLoot={null} {...props} />,
  );
}

test("the daily ledger counts only unclaimed rewards and shows the current maintenance objective", () => {
  const rpg = emptyRpgState(true);
  rpg.daily = {
    date: localDateKey(), missionsCompleted: 2, cleanMissions: 2, maintenanceCompleted: 0,
    enduranceUsesMaintenance: false, claimed: { checkin: true, clean: false, endurance: false },
  };
  const html = depot("orders", { rpg, dueMaintenanceCount: 1 });
  expect(html).toContain("Orders, 1 ready to claim");
  expect(html).toContain("2 of 3 complete");
  expect(html).toContain("Claim Clean Deploy");
  expect(html).not.toContain("Claim Shift Check-In");
  expect(html).toContain("Retention Watch");
  expect(html).toContain("Complete 1 spaced maintenance call today");
});

test("empty crates show the correct next spree milestone across a cycle", () => {
  for (const [spree, remaining, tier] of [[4, 1, "common"], [5, 5, "rare"], [18, 2, "epic"], [24, 1, "mythic"], [25, 5, "common"]] as const) {
    const html = depot("crates", { rpg: { ...emptyRpgState(), spree } });
    expect(html).toContain(`${remaining} clean ${remaining === 1 ? "clear" : "clears"} to next ${tier} crate`);
    expect(html).toContain(`/art/crates/${tier}.webp`);
    expect(html).toContain("View daily orders");
    expect(html).not.toContain("Crack crate");
  }
});

test("supplies distinguish full stock, insufficient salvage and affordable items", () => {
  const rpg = emptyRpgState();
  rpg.shields = rpg.maxShields;
  rpg.salvage = 35;
  const html = depot("supplies", { rpg });
  expect(html).toContain("Surge Shield fully stocked");
  expect(html).toContain("Buy Cryo Cell for 45 salvage, need 10 more");
  expect(html).toContain("Buy Diagnostic Scan for 35 salvage");
  expect(html.match(/disabled=""/g)).toHaveLength(3);
});

test("the locker distinguishes equipped, owned and locked finishes and reports the current tool", () => {
  const rpg = emptyRpgState();
  rpg.badges["first-light"] = localDateKey();
  rpg.salvage = 150;
  const owned = changeLocker(rpg, { type: "buy-finish", finish: "glacier" });
  const html = depot("locker", { rpg: changeLocker(owned, { type: "equip-tool", tool: "collector" }) });
  expect(html).toContain("Glacier blue, equipped");
  expect(html).toContain("Ridge brass, owned");
  expect(html).toContain("Kiln copper, 300 salvage");
  expect(html).toContain("Remove Salvage magnet");
  expect(html).toContain("1 of 3 unlocked");
  expect(html).toContain("Restore one system to unlock.");
});
