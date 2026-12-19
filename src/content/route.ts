export interface RouteStop {
  region: string;
  why: string;
}

export const JOB_READY_ROUTE: readonly RouteStop[] = [
  { region: "act1", why: "Trace Python programs, repair faults and test your own functions." },
  { region: "act2", why: "Compare algorithms and plan a survey flight across several stops." },
  { region: "act3", why: "Navigate a Linux terminal and turn a log scanner into a command." },
  { region: "act41", why: "Build a report from raw files and handle bad input and unreadable text." },
  { region: "act4", why: "Share changes with Git, resolve a merge conflict and recover lost work." },
  { region: "act5", why: "Extend a fleet of Python classes across files and test it with pytest." },
  { region: "act50", why: "Reproduce a weather report bug, fix it and test a new date filter." },
  { region: "act6", why: "Choose data structures for urgent jobs, cheap routes and limited cargo space." },
  { region: "act7", why: "Sync a catalog, authenticate orders and handle repeated deliveries safely." },
  { region: "act8", why: "Automate release checks, diagnose an outage from logs and repair the service." },
  { region: "act9", why: "Review generated code, add live stats, test quiet hours and upgrade a broker without losing data." },
  { region: "act49", why: "Choose a brief, build and test a tool, then ship a release others can run." },
];

export function isOnRoute(regionId: string): boolean {
  return JOB_READY_ROUTE.some(stop => stop.region === regionId);
}

export const SIDE_TRIP_NOTE: Partial<Record<string, string>> = {
  act28: "Recommended side trip: most junior job ads ask for SQL.",
  act51: "Practise file management, permissions and process control after Act III.",
  act52: "Practise rebasing, history recovery and release tags after Act IV.",
};

// These checkpoints were inserted directly before existing assessments.
// Returning learners may already have completed or started the longer version.
export const INSERTED_CHECKPOINTS: Partial<Record<string, readonly string[]>> = {
  "plan-the-survey": ["repair-the-route"],
  "speed-up-the-planner": ["repair-the-planner"],
  "recover-the-archive": ["restore-one-file"],
  "connect-the-settlements": ["sync-the-settlements", "authenticated-settlements"],
  "fix-the-outage": ["diagnose-the-outage"],
  "ship-the-change-request": ["prove-quiet-hours"],
};
