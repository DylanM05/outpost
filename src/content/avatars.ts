export const AVATAR_IDS = [
  "ridge-mechanic",
  "signal-operator",
  "cartographer",
  "archive-keeper",
  "drone-wrangler",
  "cryo-tech",
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export interface AvatarDef {
  id: AvatarId;
  name: string;
  role: string;
  src: string;
}

export const AVATARS: readonly AvatarDef[] = [
  {
    id: "ridge-mechanic",
    name: "Ridge Mechanic",
    role: "Heavy switchgear & reactor line lead",
    src: "/art/avatars/ridge-mechanic.webp",
  },
  {
    id: "signal-operator",
    name: "Signal Operator",
    role: "Telemetry relays & frequency watch",
    src: "/art/avatars/signal-operator.webp",
  },
  {
    id: "cartographer",
    name: "Cartographer",
    role: "Alpine survey & grid routing",
    src: "/art/avatars/cartographer.webp",
  },
  {
    id: "archive-keeper",
    name: "Archive Keeper",
    role: "Log recovery & repository custody",
    src: "/art/avatars/archive-keeper.webp",
  },
  {
    id: "drone-wrangler",
    name: "Drone Wrangler",
    role: "Autonomous fleet & hardware bay",
    src: "/art/avatars/drone-wrangler.webp",
  },
  {
    id: "cryo-tech",
    name: "Cryo Tech",
    role: "High-altitude coolant & reserve cells",
    src: "/art/avatars/cryo-tech.webp",
  },
];

export function isAvatarId(value: unknown): value is AvatarId {
  return typeof value === "string" && (AVATAR_IDS as readonly string[]).includes(value);
}

export function avatarById(id: AvatarId): AvatarDef {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0];
}
