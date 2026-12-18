import { Locker } from "./Locker";
import { crateFinish, type FinishId, type LockerAction } from "../game/locker";
import { useEffect, useRef, useState } from "react";
import {
  dailyOrderStatuses,
  levelFromXp,
  SPREE_CRATE_INTERVAL,
  DEPOT_COSTS,
  MAX_CRYO_CELLS,
  MAX_DIAGNOSTIC_SCANS,
  MAX_SHIELDS,
  type CrateOpenResult,
  type DepotItemId,
  type OrderId,
  type RpgState,
} from "../game/rpg";

import { practiceWeek } from "../game/activity";
import type { Assignment } from "../game/shift";
import { regionOf } from "../content";
import { trackMeta, trackOfRegion } from "../content/regions";

interface Shift {
  assignments: Assignment[];
  onSelect(assignment: Assignment): void;
}

export interface DepotProps {
  shift?: Shift;
  initialSection?: DepotSection;
  onLocker(action: LockerAction): void;
  open: boolean;
  rpg: RpgState;
  dueMaintenanceCount: number;
  lastLoot: CrateOpenResult | null;
  onClose(): void;
  onOpenCrate(crateId: string): void;
  onBuyItem(item: DepotItemId): void;
  onClaimOrder(orderId: OrderId): void;
}

export type DepotSection = "locker" | "crates" | "supplies" | "orders";

interface BuyableDef {
  id: DepotItemId;
  name: string;
  src: string;
  cost: number;
  summary: string;
  stockText: (rpg: RpgState) => string;
  full: (rpg: RpgState) => boolean;
}

const BUYABLES: readonly BuyableDef[] = [
  {
    id: "shield",
    name: "Surge Shield",
    src: "/art/items/surge-shield.webp",
    cost: DEPOT_COSTS.shield,
    summary: "Protects your clean spree on one failed submission.",
    stockText: (rpg) => `${rpg.shields}/${MAX_SHIELDS} stocked`,
    full: (rpg) => rpg.shields >= rpg.maxShields,
  },
  {
    id: "overclock",
    name: "Overclock Cell",
    src: "/art/items/overclock-cell.webp",
    cost: DEPOT_COSTS.overclock,
    summary: "Doubles base XP on your next five rewarded clears.",
    stockText: (rpg) => `${rpg.overclockCharges} charges ready`,
    full: () => false,
  },
  {
    id: "cryo",
    name: "Cryo Cell",
    src: "/art/items/cryo-cell.webp",
    cost: DEPOT_COSTS.cryo,
    summary: "Automatically freezes your streak if you miss a calendar day.",
    stockText: (rpg) => `${rpg.inventory.cryoCells}/${MAX_CRYO_CELLS} stocked`,
    full: (rpg) => rpg.inventory.cryoCells >= MAX_CRYO_CELLS,
  },
  {
    id: "scan",
    name: "Diagnostic Scan",
    src: "/art/items/diagnostic-scan.webp",
    cost: DEPOT_COSTS.scan,
    summary: "Use a clue while protecting your clean clear.",
    stockText: (rpg) => `${rpg.inventory.diagnosticScans}/${MAX_DIAGNOSTIC_SCANS} stocked`,
    full: (rpg) => rpg.inventory.diagnosticScans >= MAX_DIAGNOSTIC_SCANS,
  },
];

export function DepotDialog({
  open,
  shift,
  initialSection = "orders",
  onLocker,
  rpg,
  dueMaintenanceCount,
  lastLoot,
  onClose,
  onOpenCrate,
  onBuyItem,
  onClaimOrder,
}: DepotProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<DepotSection>(initialSection);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setSection(initialSection);
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open, initialSection]);

  const orders = dailyOrderStatuses(rpg, dueMaintenanceCount);
  const readyOrdersCount = orders.filter((o) => o.complete && !o.claimed).length;
  const crateCount = rpg.crates.length;

  const showCrates = section === "crates";
  const showDepot = section === "supplies";
  const showOrders = section === "orders";

  const nextFinish = crateFinish(rpg);
  const body = useRef<HTMLDivElement>(null);
  const [purchase, setPurchase] = useState("");
  const [preview, setPreview] = useState<FinishId>();
  const select = (section: DepotSection, finish?: FinishId) => {
    setPreview(finish);
    setSection(section);
    setPurchase("");
    body.current?.scrollTo(0, 0);
  };

  return (
    <dialog
      ref={dialog}
      className="rpg-dialog depot-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="depot-title"
    >
      <div className="dialog-head">
        <div className="depot-head-title">
          <h2 id="depot-title">Supply depot</h2>
          <span className="salvage-pill">◆ {rpg.salvage} Salvage</span>
        </div>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="depot-tabs" role="group" aria-label="Depot sections">
        {(
          [
            { id: "orders", label: "Orders", count: readyOrdersCount || null },
            { id: "crates", label: "Crates", count: crateCount || null },
            { id: "supplies", label: "Supplies", count: null },
            { id: "locker", label: "Locker", count: null },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`filter-pill${section === tab.id ? " active" : ""}`}
            aria-pressed={section === tab.id}
            onClick={() => select(tab.id)}
          >
            {tab.label}
            {tab.count !== null && <span className="filter-count">{tab.count}</span>}
          </button>
        ))}
      </div>

      <div ref={body} className="dialog-body depot-body">
        {section === "locker" && <Locker rpg={rpg} initialFinish={preview} onChange={onLocker} />}
        {showOrders && (
          <section className="depot-section" aria-labelledby="depot-orders-heading">
            <div className="dossier-section-head">
              <h3 id="depot-orders-heading">Daily orders</h3>
              <span className="muted">{orders.filter((order) => order.complete).length} of {orders.length} complete · Resets at local midnight</span>
            </div>

            {shift && <ShiftBoard shift={shift} rpg={rpg} />}
            <ul className="orders-list">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className={`order-row${order.claimed ? " claimed" : order.complete ? " ready" : ""}`}
                >
                  <div className="order-meta">
                    <strong>{order.label}</strong>
                    <p className="muted">
                      Progress: {order.progress}/{order.target} · Reward: {order.rewardText}
                    </p>
                  </div>
                  {order.claimed ? (
                    <span className="order-badge claimed">Claimed</span>
                  ) : order.complete ? (
                    <button type="button" className="primary" onClick={() => onClaimOrder(order.id)}>
                      Claim
                    </button>
                  ) : (
                    <span className="order-badge">In progress</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {showCrates && (
          <section className="depot-section" aria-labelledby="depot-crates-heading">
            <div className="dossier-section-head">
              <h3 id="depot-crates-heading">Supply crates ({crateCount})</h3>
              <span className="muted">Earn crates from clean clears, projects and daily orders.</span>
            </div>

            <p className="crate-guarantee">
              {nextFinish ? `Your next Epic or Mythic crate includes the ${nextFinish.name} finish.` : "Your collection is complete. Epic and Mythic crates include 50 extra salvage."}
            </p>
            {lastLoot && (
              <div key={lastLoot.crate.id} className="loot-reveal" role="status" aria-live="polite">
                <img
                  src={`/art/crates/${lastLoot.crate.tier}.webp`}
                  alt={`${lastLoot.crate.tier} supply crate`}
                  width={48}
                  height={48}
                  className="loot-crate-img"
                />
                <div className="loot-reveal-body">
                  <strong>
                    Opened {lastLoot.crate.tier} crate · +{lastLoot.salvage + lastLoot.overflowSalvage} salvage
                  </strong>
                  {lastLoot.items.length > 0 && <p>{lastLoot.items.join(" · ")}</p>}
                  {lastLoot.overflowSalvage > 0 && (
                    <p className="muted">
                      Includes {lastLoot.overflowSalvage} salvage for duplicate or excess items.
                    </p>
                  )}
                </div>
                {lastLoot.finish &&
                  <button className="quiet" onClick={() => select("locker", lastLoot.finish)}>Preview finish</button>}
              </div>
            )}

            {crateCount === 0 ? (
              <p className="muted">
                No unopened crates right now. Build a 5-mission Clean Spree or complete Endurance Daily
                Orders to earn Supply Crates.
              </p>
            ) : (
              <ul className="crate-list">
                {rpg.crates.map((crate) => (
                  <li key={crate.id} className={`crate-row tier-${crate.tier}`}>
                    <span className="crate-art-frame">
                      <img
                        src={`/art/crates/${crate.tier}.webp`}
                        alt={`${crate.tier} supply crate`}
                        width={56}
                        height={56}
                      />
                    </span>
                    <div className="crate-info">
                      <strong>{crate.tier} supply crate</strong>
                      <p className="muted">{crate.source}</p>
                    </div>
                    <button type="button" className="primary" onClick={() => { onOpenCrate(crate.id); body.current?.scrollTo(0, 0); }}>
                      Crack crate
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {showDepot && (
          <section className="depot-section" aria-labelledby="depot-gear-heading">
            <div className="dossier-section-head">
              <h3 id="depot-gear-heading">Field supplies</h3>
              <span className="muted">Consumables apply automatically, except scans. Activate scans in the briefing.</span>
            </div>

            {purchase && <p role="status" className="supply-receipt">{purchase}</p>}
            <ul className="depot-grid">
              {BUYABLES.map((item) => {
                const full = item.full(rpg);
                const shortfall = item.cost - rpg.salvage;
                return (
                  <li key={item.id} className="depot-item-card">
                    <span className="depot-item-art">
                      <img src={item.src} alt={item.name} width={48} height={48} />
                    </span>
                    <div className="depot-item-body">
                      <div className="depot-item-top">
                        <strong>{item.name}</strong>
                        <span className="stock-note">{item.stockText(rpg)}</span>
                      </div>
                      <p className="muted">{item.summary}</p>
                    </div>
                    <button
                      type="button"
                      className="quiet"
                      disabled={full || shortfall > 0}
                      onClick={() => { onBuyItem(item.id); setPurchase(`${item.name} purchased. ${rpg.salvage - item.cost} salvage left.`); }}
                    >
                      {full ? "Fully stocked" : shortfall > 0 ? `Need ◆ ${shortfall} more` : `Buy · ◆ ${item.cost}`}
                    </button>
                  </li>
                );
              })}

            </ul>
          </section>
        )}

      </div>
    </dialog>
  );
}

function ShiftBoard({ shift, rpg }: { shift: Shift; rpg: RpgState }) {
  const { level, xpIntoLevel, xpToNextLevel } = levelFromXp(rpg.xp);
  const week = practiceWeek(rpg);
  const remaining = SPREE_CRATE_INTERVAL - rpg.spree % SPREE_CRATE_INTERVAL;
  return (
    <div className="shift-board">
      <div className="shift-meter">
        <strong>Level {level}</strong>
        <progress aria-label="Level progress" value={xpIntoLevel} max={xpToNextLevel} />
        <span>{xpToNextLevel - xpIntoLevel} XP to level {level + 1}</span>
        <span>{remaining} clean {remaining === 1 ? "clear" : "clears"} to next crate</span>
      </div>
      {week.goal > 0 && (
        <p className="week-summary">{week.achieved ? "Weekly goal reached" : "Weekly goal"} · {week.active} of {week.goal} days</p>
      )}
      <ul aria-label="Suggested missions">
        {shift.assignments.map((assignment) => {
          const { kind } = assignment;
          const mission = kind === "maintenance" ? assignment.call.mission : assignment.mission;
          const track = trackMeta(trackOfRegion(regionOf(mission)));
          const label = kind === "maintenance" ? (assignment.call.state.active ? "Resume call" : "Start call")
            : kind === "campaign" ? "Continue" : "View repair";
          return (
            <li key={mission.id}>
              <div>
                <span className="shift-track">{track.shortName} · {mission.system}</span>
                <strong>{mission.title}</strong>
                <p>{kind === "maintenance" ? "Due for review. Pass within two submits without hints for a clean clear."
                  : kind === "campaign" ? "Finish this repair to advance the campaign."
                  : kind === "mastery" ? "Choose Replay on Challenge and solve without help to earn clean credit."
                  : "Campaign complete. A clean replay can keep your streak going on days without calls."}</p>
              </div>
              <button type="button" className="primary" onClick={() => shift.onSelect(assignment)}>{label}</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
