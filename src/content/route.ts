export interface RouteStop {
  region: string;
  why: string;
}

export const JOB_READY_ROUTE: readonly RouteStop[] = [
  { region: "act1", why: "Learn the Python basics you’ll use in every coding interview." },
  { region: "act2", why: "Practise searching, sorting and explaining how much work your code does." },
  { region: "act3", why: "Use a terminal to find files and run programs." },
  { region: "act41", why: "Build a whole command-line tool that reads files and reports errors." },
  { region: "act4", why: "Use Git to share changes and recover lost work." },
  { region: "act5", why: "Read a program across several files and test it with pytest." },
  { region: "act50", why: "Find your way around a codebase you didn't write, then fix and extend it." },
  { region: "act6", why: "Choose data structures and reuse earlier results to solve interview problems." },
  { region: "act7", why: "Build web services that fetch and store data." },
  { region: "act8", why: "Automate checks and learn how a team ships code safely." },
  { region: "act9", why: "Set limits on a project, review generated code and change a running service." },
  { region: "act49", why: "Plan, build, test, review and ship a project of your own." },
];

export function isOnRoute(regionId: string): boolean {
  return JOB_READY_ROUTE.some(stop => stop.region === regionId);
}

export const SIDE_TRIP_NOTE: Partial<Record<string, string>> = {
  act28: "Recommended side trip: most junior job ads ask for SQL.",
};
