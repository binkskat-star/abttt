export type RadioKind = "bluetooth" | "uwb" | "nfc";
export type Kind = "phone" | "audio" | "lock" | "wearable" | "computer" | "tag";
export type RadioFilter = "all" | RadioKind | "ultrasonic" | "vhf";
export type KindFilter = "all" | Kind;
export type Tab = "scan" | "radar" | "keys" | "saved" | "guide";

export type DeviceSeed = {
  id: string;
  name: string;
  address: string;
  kind: Kind;
  radios: RadioKind[];
  rssi: number;
  /** Radians clockwise from ahead (top of the radar). */
  angle: number;
  real?: boolean;
};

export type KeyMeta = {
  deviceId: string;
  publicId: string;
  createdAt: number;
  present: { bluetooth: boolean; uwb: boolean; nfc: boolean };
};

export type Activity = { id: string; at: number; text: string };

export type VhfChannel = {
  id: string;
  channel: string;
  mhz: string;
  use: string;
  note: string;
};

export const KIND_LABEL: Record<Kind, string> = {
  phone: "Phone / tablet",
  audio: "Audio",
  lock: "Lock / access",
  wearable: "Wearable",
  computer: "Computer",
  tag: "Tag",
};

export const VHF_CHANNELS: VhfChannel[] = [
  {
    id: "16",
    channel: "16",
    mhz: "156.800",
    use: "Distress, safety, calling",
    note: "International hailing and distress. Voice traffic should move off this channel. This app does not transmit.",
  },
  {
    id: "6",
    channel: "6",
    mhz: "156.300",
    use: "Intership safety",
    note: "Ship-to-ship safety. Not a Bluetooth channel.",
  },
  {
    id: "9",
    channel: "9",
    mhz: "156.450",
    use: "Boater calling",
    note: "Secondary calling channel in many harbors.",
  },
  {
    id: "13",
    channel: "13",
    mhz: "156.650",
    use: "Bridge to bridge",
    note: "Navigation safety between bridges and ships. Usually limited to 1 watt.",
  },
  {
    id: "67",
    channel: "67",
    mhz: "156.375",
    use: "Commercial",
    note: "Commercial working channel in the same slice.",
  },
  {
    id: "68",
    channel: "68",
    mhz: "156.425",
    use: "Non-commercial",
    note: "Working channel for recreational boats.",
  },
  {
    id: "69",
    channel: "69",
    mhz: "156.475",
    use: "Non-commercial",
    note: "Working channel for recreational boats.",
  },
  {
    id: "70",
    channel: "70",
    mhz: "156.525",
    use: "DSC digital only",
    note: "Digital selective calling. Not for voice. Never type a distress call into a phone app.",
  },
  {
    id: "71",
    channel: "71",
    mhz: "156.575",
    use: "Non-commercial",
    note: "Working channel inside 156–162 MHz.",
  },
  {
    id: "72",
    channel: "72",
    mhz: "156.625",
    use: "Intership",
    note: "Ship-to-ship, non-commercial.",
  },
  {
    id: "22",
    channel: "22A",
    mhz: "157.100",
    use: "Coast Guard liaison",
    note: "Used with the Coast Guard in US waters. Still not receivable on a phone.",
  },
  {
    id: "28",
    channel: "28",
    mhz: "162.000",
    use: "Marine operator",
    note: "Top edge of the slice you asked for. Public correspondence, duplex shore side.",
  },
];

export function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

/** About 2 m with the path-loss model below. Two hits unlock. */
export const HANDSFREE_NEAR_DBM = -66;
/** About 8 m. Three hits lock. */
export const HANDSFREE_FAR_DBM = -78;

export type ApproachStreak = { near: number; far: number };

/** Hands-free lock decision from a Bluetooth reading. `lock: false` means unlock. */
export function decideApproach(
  rssi: number,
  locked: boolean,
  streak: ApproachStreak,
): { streak: ApproachStreak; lock?: boolean } {
  if (rssi >= HANDSFREE_NEAR_DBM) {
    const next = { near: Math.min(streak.near + 1, 3), far: 0 };
    if (next.near >= 2 && locked) return { streak: next, lock: false };
    return { streak: next };
  }
  if (rssi <= HANDSFREE_FAR_DBM) {
    const next = { near: 0, far: Math.min(streak.far + 1, 4) };
    if (next.far >= 3 && !locked) return { streak: next, lock: true };
    return { streak: next };
  }
  return { streak: { near: 0, far: 0 } };
}

export function approachPhrase(rssi: number, armed: boolean, locked: boolean) {
  if (!armed) return "";
  if (rssi >= HANDSFREE_NEAR_DBM) return locked ? "In range" : "Unlocked · in range";
  if (rssi <= HANDSFREE_FAR_DBM) return locked ? "Away" : "Walking away";
  return locked ? "Between · stays locked" : "Between · stays unlocked";
}

/** Indoor-ish path loss. −59 dBm at 1 m, exponent 2.2. */
export function distanceMeters(rssi: number) {
  const d = 10 ** ((-59 - rssi) / (10 * 2.2));
  return clamp(d, 0.1, 80);
}

export function formatDistance(meters: number) {
  const m = distanceMetersSafe(meters);
  if (m < 10) return `${m.toFixed(1)} m`;
  return `${Math.round(m)} m`;
}

function distanceMetersSafe(meters: number) {
  return clamp(meters, 0.1, 80);
}

export function formatCm(meters: number) {
  return `${Math.round(clamp(meters, 0.1, 80) * 100)} cm`;
}

export function bearing(angle: number) {
  const degClock = ((angle * 180) / Math.PI + 360) % 360;
  if (degClock < 35 || degClock >= 325) return "ahead";
  if (degClock < 145) return "right";
  if (degClock < 215) return "behind";
  return "left";
}

export function signalBars(rssi: number) {
  if (rssi > -60) return 4;
  if (rssi > -70) return 3;
  if (rssi > -80) return 2;
  return 1;
}

export function strengthPct(rssi: number) {
  return Math.round(clamp((rssi - -92) / (-42 - -92), 0, 1) * 100);
}

export function seedHistory(rssi: number, salt: number) {
  const hist = Array.from({ length: 24 }, (_, i) =>
    Math.round(clamp(rssi + Math.sin(i * 0.65 + salt) * 5, -90, -42)),
  );
  hist[hist.length - 1] = rssi;
  return hist;
}

export function angleFromId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ((h % 360) * Math.PI) / 180;
}

export function guessKind(name: string): Kind {
  const n = name.toLowerCase();
  if (/bud|headphone|speaker|flip|jbl|wh-|sound|audio/.test(n)) return "audio";
  if (/watch|band|fit|wear/.test(n)) return "wearable";
  if (/lock|latch|door|bolt/.test(n)) return "lock";
  if (/mac|book|laptop|pc|computer/.test(n)) return "computer";
  if (/phone|pixel|galaxy|iphone|android|tab/.test(n)) return "phone";
  return "tag";
}

export function shortId(id: string) {
  const clean = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const slice = clean.slice(0, 12).padEnd(12, "0");
  return `${slice.slice(0, 2)}:${slice.slice(2, 4)}:${slice.slice(4, 6)}:${slice.slice(6, 8)}:${slice.slice(8, 10)}:${slice.slice(10, 12)}`;
}

export function deviceById(id: string, extras: DeviceSeed[]) {
  return extras.find((d) => d.id === id);
}
