import { useEffect, useRef, useState } from "react";
import {
  dailyOrderStatuses,
  DEPOT_COSTS,
  MAX_CRYO_CELLS,
  MAX_DIAGNOSTIC_SCANS,
  MAX_SHIELDS,
  type CrateOpenResult,
  type DepotItemId,
  type OrderId,
  type RpgState,
} from "../game/rpg";

export interface DepotProps {
  open: boolean;
  rpg: RpgState;
  dueMaintenanceCount: number;
  lastLoot: CrateOpenResult | null;
  onClose(): void;
  onOpenCrate(crateId: string): void;
  onBuyItem(item: DepotItemId): void;
  onClaimOrder(orderId: OrderId): void;
}

type DepotSectionFilter = "all" | "crates" | "depot" | "orders";

interface BuyableDef {
  id: DepotItemId;
  name: string;
  src: string;
  cost: number;
  summary: string;
  stockText: (rpg: RpgState) => string;
  disabled: (rpg: RpgState) => boolean;
}

const BUYABLES: readonly BuyableDef[] = [
  {
    id: "shield",
    name: "Surge Shield",
    src: "/art/items/surge-shield.webp",
    cost: DEPOT_COSTS.shield,
    summary: "Absorbs one clean-spree crack so two failed submits do not wipe your spree.",
    stockText: (rpg) => `${rpg.shields}/${MAX_SHIELDS} stocked`,
    disabled: (rpg) => rpg.salvage < DEPOT_COSTS.shield || rpg.shields >= rpg.maxShields,
  },
  {
    id: "overclock",
    name: "Overclock Cell",
    src: "/art/items/overclock-cell.webp",
    cost: DEPOT_COSTS.overclock,
    summary: "Grants +5 Overclock charges (+50% Salvage payout on your next 5 passes).",
    stockText: (rpg) => `${rpg.overclockCharges} charges ready`,
    disabled: (rpg) => rpg.salvage < DEPOT_COSTS.overclock,
  },
  {
    id: "cryo",
    name: "Cryo Cell",
    src: "/art/items/cryo-cell.webp",
    cost: DEPOT_COSTS.cryo,
    summary: "Automatically freezes your streak if you miss a calendar day.",
    stockText: (rpg) => `${rpg.inventory.cryoCells}/${MAX_CRYO_CELLS} stocked`,
    disabled: (rpg) => rpg.salvage < DEPOT_COSTS.cryo || rpg.inventory.cryoCells >= MAX_CRYO_CELLS,
  },
  {
    id: "scan",
    name: "Diagnostic Scan",
    src: "/art/items/diagnostic-scan.webp",
    cost: DEPOT_COSTS.scan,
    summary: "Unlocks a first-pass diagnostic clue directly inside a mission brief.",
    stockText: (rpg) => `${rpg.inventory.diagnosticScans}/${MAX_DIAGNOSTIC_SCANS} stocked`,
    disabled: (rpg) =>
      rpg.salvage < DEPOT_COSTS.scan || rpg.inventory.diagnosticScans >= MAX_DIAGNOSTIC_SCANS,
  },
];

export function DepotDialog({
  open,
  rpg,
  dueMaintenanceCount,
  lastLoot,
  onClose,
  onOpenCrate,
  onBuyItem,
  onClaimOrder,
}: DepotProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<DepotSectionFilter>("all");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setSection("all");
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const orders = dailyOrderStatuses(rpg, dueMaintenanceCount);
  const readyOrdersCount = orders.filter((o) => o.complete && !o.claimed).length;
  const crateCount = rpg.crates.length;

  const showCrates = section === "all" || section === "crates";
  const showDepot = section === "all" || section === "depot";
  const showOrders = section === "all" || section === "orders";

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
          <h2 id="depot-title">Supply depot &amp; orders</h2>
          <span className="salvage-pill">◆ {rpg.salvage} Salvage</span>
        </div>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="dialog-body depot-body">
        <div className="depot-tabs" role="group" aria-label="Depot sections">
          {(
            [
              { id: "all", label: "All", count: null },
              { id: "crates", label: "Crates", count: crateCount > 0 ? crateCount : null },
              { id: "depot", label: "Supply Depot", count: null },
              { id: "orders", label: "Daily Orders", count: readyOrdersCount > 0 ? readyOrdersCount : null },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-pill${section === tab.id ? " active" : ""}`}
              aria-pressed={section === tab.id}
              onClick={() => setSection(tab.id)}
            >
              {tab.label}
              {tab.count !== null && <span className="filter-count">{tab.count}</span>}
            </button>
          ))}
        </div>

        {showCrates && (
          <section className="depot-section" aria-labelledby="depot-crates-heading">
            <div className="dossier-section-head">
              <h3 id="depot-crates-heading">Supply Crates ({crateCount})</h3>
              <span className="muted">Earned every 5 Clean Spree steps, at act clears, or from orders</span>
            </div>

            {lastLoot && (
              <div className="loot-reveal" role="status" aria-live="polite">
                <img
                  src={`/art/crates/${lastLoot.crate.tier}.webp`}
                  alt={`${lastLoot.crate.tier} supply crate`}
                  width={48}
                  height={48}
                  className="loot-crate-img"
                />
                <div className="loot-reveal-body">
                  <strong>
                    Opened {lastLoot.crate.tier.toUpperCase()} crate: +{lastLoot.salvage} ◆ Salvage
                  </strong>
                  {lastLoot.items.length > 0 && <p>{lastLoot.items.join(" · ")}</p>}
                  {lastLoot.overflowSalvage > 0 && (
                    <p className="muted">
                      Inventory cap overflow converted to +{lastLoot.overflowSalvage} ◆ Salvage.
                    </p>
                  )}
                </div>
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
                      <strong>{crate.tier.toUpperCase()} SUPPLY CRATE</strong>
                      <p className="muted">{crate.source}</p>
                    </div>
                    <button type="button" className="primary" onClick={() => onOpenCrate(crate.id)}>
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
              <h3 id="depot-gear-heading">Field Gear &amp; Supplies</h3>
              <span className="muted">Purely optional tactical gear earned from Salvage</span>
            </div>

            <ul className="depot-grid">
              {BUYABLES.map((item) => {
                const blocked = item.disabled(rpg);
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
                      disabled={blocked}
                      onClick={() => onBuyItem(item.id)}
                    >
                      Buy · ◆ {item.cost}
                    </button>
                  </li>
                );
              })}

              <li className="depot-item-card dormant">
                <span className="depot-item-art">
                  <img
                    src="/art/items/neural-ration.webp"
                    alt="UNIT-04 Neural Ration"
                    width={48}
                    height={48}
                  />
                </span>
                <div className="depot-item-body">
                  <div className="depot-item-top">
                    <strong>UNIT-04 Neural Ration</strong>
                    <span className="stock-note">Dormant</span>
                  </div>
                  <p className="muted">Reserved for Phase 2 local/BYO-key AI Field Tutor bay.</p>
                </div>
                <button type="button" className="quiet" disabled>
                  Phase 2 offline
                </button>
              </li>
            </ul>
          </section>
        )}

        {showOrders && (
          <section className="depot-section" aria-labelledby="depot-orders-heading">
            <div className="dossier-section-head">
              <h3 id="depot-orders-heading">Daily Orders</h3>
              <span className="muted">Reset at local midnight</span>
            </div>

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
      </div>
    </dialog>
  );
}
