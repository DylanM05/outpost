import { REGIONS, type TrackId } from "./regions";

export interface BossDef {
  regionId: string;
  title: string;
  threatName: string;
  subtitle: string;
  track: TrackId;
  emblemSrc: string;
}

const RAW_BOSSES: Record<string, { title: string; threatName: string; subtitle: string }> = {
  act1: {
    title: "Blackout on Kestrel Ridge",
    threatName: "Cold-Start Cascade",
    subtitle: "The main bus refuses to hold load until every subsystem responds in sequence.",
  },
  act2: {
    title: "Survey Grid Stall",
    threatName: "Runaway Scan Storm",
    subtitle: "Brute-force terrain sweeps are exhausting compute budgets across the ridge.",
  },
  act3: {
    title: "Silent Relay Trunk",
    threatName: "Severed Shell Link",
    subtitle: "Orphaned daemons and misrouted pipes block the Valley telemetry feed.",
  },
  act4: {
    title: "Fractured Archive",
    threatName: "Dangling Commit Fault",
    subtitle: "Divergent branches and lost history threaten the outpost release ledger.",
  },
  act5: {
    title: "Grounded Drone Fleet",
    threatName: "Desynced Flight Controller",
    subtitle: "Broken class contracts leave the workshop fleet locked on the hangar pads.",
  },
  act6: {
    title: "Ridge Fuel Crisis",
    threatName: "Suboptimal Route Lock",
    subtitle: "Slow graph planners leave alpine supply drones stranded short of target.",
  },
  act7: {
    title: "Valley Exchange Rift",
    threatName: "Unverified Settlement API",
    subtitle: "Spoofed tokens and stale caches threaten cross-station trade integrity.",
  },
  act8: {
    title: "Grid Outage Incident",
    threatName: "Cascading Gateway Failure",
    subtitle: "Live production containers are dropping 5xx traffic under burst load.",
  },
  act9: {
    title: "Autonomous Alert Storm",
    threatName: "Backpressure Deadlock",
    subtitle: "Unbounded event queues are starving downstream outpost subscribers.",
  },
  act10: {
    title: "Compromised Radio Link",
    threatName: "Unauthenticated Cipher Stream",
    subtitle: "Malleable frames expose ridge commands without integrity verification.",
  },
  act11: {
    title: "Saturated Wire Switch",
    threatName: "Head-of-Line Socket Jam",
    subtitle: "Malformed HTTP/1.1 framing stalls concurrent crawler pipelines.",
  },
  act12: {
    title: "Split-Brain Cluster",
    threatName: "Stale Leader Lease",
    subtitle: "Partitioned worker nodes fight over stale scheduling state during rollout.",
  },
  act13: {
    title: "Runtime Heap Leak",
    threatName: "Fragmented VM Arena",
    subtitle: "Uncollected closures and unpatched jumps stall the station script VM.",
  },
  act14: {
    title: "Corrupted Storage Vault",
    threatName: "Torn WAL Tail",
    subtitle: "Crash-recovery must replay valid transactions and compact stale tombstones.",
  },
  act15: {
    title: "Signal Tower Hallucination",
    threatName: "Ungrounded Prompt Drift",
    subtitle: "Injected instructions and runaway tool loops compromise station triage.",
  },
  act16: {
    title: "Congested Packet Floor",
    threatName: "Edge Buffer Collapse",
    subtitle: "Out-of-order segments and failing upstreams overwhelm edge routing.",
  },
  act17: {
    title: "Backlogged Telemetry Lab",
    threatName: "Late-Event Drift",
    subtitle: "Out-of-order sensor streams break window bounds and schema validation.",
  },
  act18: {
    title: "Kernel Starvation Trap",
    threatName: "Priority Inversion Lock",
    subtitle: "Unchecked page faults and lock contention freeze the outpost kernel.",
  },
  act19: {
    title: "Unbalanced Ledger House",
    threatName: "Double-Spend Race",
    subtitle: "Retry storms and float drift threaten clearing-house settlement invariants.",
  },
  act20: {
    title: "Blind Observatory Nav",
    threatName: "Collision Tunneling Fault",
    subtitle: "Spatial drift sends simulated rovers straight through ridge barriers.",
  },
  act21: {
    title: "Origin Thundering Herd",
    threatName: "Cold Edge Stampede",
    subtitle: "Simultaneous range misses flood the media origin without singleflight shielding.",
  },
  act22: {
    title: "Cloud Foundry Drift",
    threatName: "IAM Privilege Leak",
    subtitle: "Unplanned resource drift and unlocked state threaten multi-wave provisioning.",
  },
  act23: {
    title: "Skewed Analytics Hall",
    threatName: "Confounded Cohort Signal",
    subtitle: "Simpsons-paradox distortions mask real station experiment outcomes.",
  },
  act24: {
    title: "Shattered Protocol Spire",
    threatName: "Cross-Codec Desync",
    subtitle: "Mixed WebSocket, gRPC, and GraphQL clients drop frames under load.",
  },
  act25: {
    title: "Stalled Script Annex",
    threatName: "Microtask Queue Jam",
    subtitle: "Uncapped promise bursts and prototype leaks block the JS worker deck.",
  },
  act26: {
    title: "Untamed Module Bay",
    threatName: "Stale Reactive Graph",
    subtitle: "Mismatched routes and unvalidated payloads break full-stack dispatch.",
  },
  act27: {
    title: "Overrun Runtime Deck",
    threatName: "Cyclic Dependency Trap",
    subtitle: "Corrupted binary frames and loader cycles halt the custom JS runtime.",
  },
  act28: {
    title: "Locked Query Vault",
    threatName: "Orphaned Manifest Joins",
    subtitle: "Unfiltered NULL aggregates hide failing supplies across outpost tables.",
  },
  act29: {
    title: "Fractured Ledger Schema",
    threatName: "Full-Table Scan Spike",
    subtitle: "Missing covering indexes and audit triggers slow relational ledgers to a crawl.",
  },
  act30: {
    title: "Contested Transaction Hall",
    threatName: "Dirty Warehouse Migration",
    subtitle: "Non-strict columns and broken savepoints risk live FTS5 warehouse corruption.",
  },
  act31: {
    title: "Unchecked Type Foundry",
    threatName: "Exhaustiveness Breach",
    subtitle: "Unhandled union variants slip past strict compile guards at command dispatch.",
  },
  act32: {
    title: "Dispatch out of sequence",
    threatName: "Stale Reply Cascade",
    subtitle: "A delayed meter report keeps replacing the latest reading on the dispatch board.",
  },
  act33: {
    title: "Freight yard blackout",
    threatName: "Duplicate Delivery",
    subtitle: "Both bays are replaying their receipts. A repeated delivery could double the recorded load.",
  },
  act34: {
    title: "Records office backlog",
    threatName: "Phantom Fuel Bill",
    subtitle: "Resent readings, misspelled callsigns and an old price are all inflating the month's bill.",
  },
  act35: {
    title: "Chart room scramble",
    threatName: "Runaway Redo",
    subtitle: "Garbled radio lines and stale redo steps are pushing the survey route off the map.",
  },
  act36: {
    title: "Freight lift overload",
    threatName: "Duplicate Cargo",
    subtitle: "Repeated scans and an overweight crate threaten the last dispatch before the pass closes.",
  },
  act39: {
    title: "Black box recovery",
    threatName: "The Last Recording",
    subtitle: "Recover a growing stream of samples without losing the last good recording when memory runs short.",
  },
  act40: {
    title: "Memory exchange lockdown",
    threatName: "The Orphan Loop",
    subtitle: "Old recordings point to one another in a loop. Reclaim abandoned groups without erasing a live recording.",
  },
  act41: {
    title: "The lost field notes",
    threatName: "Paper Avalanche",
    subtitle: "Decades of handwritten notes have arrived as text files. Give the librarian a command that works on any volume.",
  },
  act42: {
    title: "Ice tunnel rescue",
    threatName: "Whiteout",
    subtitle: "The storm erased the survey stakes. Rebuild a connected tunnel map and guide the rescue team to the far exit.",
  },
  act43: {
    title: "Field manual release",
    threatName: "The Missing Edition",
    subtitle: "The librarians are waiting for a complete field manual with nested pages and illustrations that travel with it.",
  },
  act44: {
    title: "Ice drift",
    threatName: "Breakup",
    subtitle: "The ice sheet is breaking apart. Guide a rescue skiff through the channel and collect the drifting beacons.",
  },
  act45: {
    title: "The return ledger",
    threatName: "Inflated counts",
    subtitle: "Dispatch needs a weekly retention report. Reconcile duplicate visits before the next shipment leaves.",
  },
  act46: {
    title: "Gale watch",
    threatName: "Silent alarms",
    subtitle: "A gale is approaching. Build a wind monitor that keeps faulty sensors visible and never discards a valid zero.",
  },
  act47: {
    title: "Coastal forecast",
    threatName: "Missing forecast",
    subtitle: "A supply run is waiting for wave conditions. Query the forecast service and distinguish an empty response from calm water.",
  },
  act48: {
    title: "Low tide survey",
    threatName: "Rising water",
    subtitle: "The survey crew has one tide to explore the shore. Connect the field guide, its cache and the specimen journal.",
  },
  act38: {
    title: "Switchyard blackout",
    threatName: "The Cascade",
    subtitle: "One overloaded line could bring down the entire yard. Isolate every fault before the next train arrives.",
  },
  act53: {
    title: "Reorder desk rush",
    threatName: "Empty Shelves",
    subtitle: "Stores are running low and nobody can list what to reorder. Extend a service you didn't write.",
  },
  act54: {
    title: "The take-home exercise",
    threatName: "Unstated Assumption",
    subtitle: "The spec leaves one question open. Decide, write down why and hand in work you can explain.",
  },
  act55: {
    title: "First assignment",
    threatName: "Vague Request",
    subtitle: "A crew member wants a small change. Turn a loose request into a brief an agent can finish and you can check.",
  },
  act56: {
    title: "Final inspection",
    threatName: "Confident Claim",
    subtitle: "The agent says its branch is ready. Find what the summary leaves out before anything reaches main.",
  },
  act57: {
    title: "Night watch",
    threatName: "Unattended Backlog",
    subtitle: "Four jobs, two agents and nobody else on shift. Decide what to hand over and answer for what gets merged.",
  },
  act58: {
    title: "First run off the ridge",
    threatName: "Untested Trust",
    subtitle: "A real agent, a project of your own and nobody checking but you. Decide what to keep.",
  },
  act37: {
    title: "Signal works outage",
    threatName: "Echo Storm",
    subtitle: "Duplicate alerts from the valley are burying genuine emergencies on the summit radio.",
  },
};

export const BOSSES: Record<string, BossDef> = Object.fromEntries(
  REGIONS.map((region) => {
    const entry = RAW_BOSSES[region.id] ?? {
      title: `${region.name} Crisis`,
      threatName: `${region.act} Fault`,
      subtitle: region.summary,
    };
    return [
      region.id,
      {
        regionId: region.id,
        title: entry.title,
        threatName: entry.threatName,
        subtitle: entry.subtitle,
        track: region.track,
        emblemSrc: `/art/bosses/${region.track}-crisis.webp`,
      },
    ];
  }),
);

export function bossForRegion(regionId: string): BossDef {
  return BOSSES[regionId] ?? BOSSES.act1;
}
