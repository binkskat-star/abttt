import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  angleFromId,
  clamp,
  decideApproach,
  deviceById,
  formatDistance,
  distanceMeters,
  seedHistory,
  type Activity,
  type ApproachStreak,
  type DeviceSeed,
  type KeyMeta,
  type KindFilter,
  type RadioFilter,
  type Tab,
} from "@/lib/range/data";

export type Live = { rssi: number; history: number[] };

export type UltraState = {
  listening: boolean;
  sampleRate: number;
  edgeDb: number;
  bandDb: number | null;
  error: string | null;
};

type Persisted = {
  savedIds: string[];
  locked: Record<string, boolean>;
  extras: DeviceSeed[];
  activity: Activity[];
  handsFreeIds: string[];
};

type State = Persisted & {
  tab: Tab;
  scanning: boolean;
  radio: RadioFilter;
  kind: KindFilter;
  query: string;
  namedOnly: boolean;
  live: Record<string, Live>;
  battery: Record<string, number>;
  connectedId: string | null;
  keys: KeyMeta[];
  vaultReady: boolean;
  vaultError: string | null;
  banner: string | null;
  sheet: boolean;
  ultra: UltraState;
  setTab: (tab: Tab) => void;
  setRadio: (radio: RadioFilter) => void;
  setKind: (kind: KindFilter) => void;
  setQuery: (query: string) => void;
  toggleNamed: () => void;
  toggleScan: () => void;
  tick: () => void;
  toggleSaved: (id: string) => void;
  toggleHandsFree: (id: string) => void;
  markLocked: (id: string, locked: boolean) => void;
  connect: (id: string) => void;
  disconnect: () => void;
  addExtra: (device: DeviceSeed) => void;
  setBattery: (id: string, level: number) => void;
  setRssi: (id: string, rssi: number) => void;
  setKeys: (keys: KeyMeta[]) => void;
  upsertKey: (key: KeyMeta, quiet?: boolean) => void;
  removeKey: (id: string) => void;
  log: (text: string) => void;
  setUltra: (patch: Partial<UltraState>) => void;
  openSheet: (open: boolean) => void;
  setVault: (patch: { ready?: boolean; error?: string | null }) => void;
};

function pushLog(activity: Activity[], text: string): Activity[] {
  return [{ id: `${Date.now()}-${activity.length}`, at: Date.now(), text }, ...activity].slice(0, 40);
}

function nameOf(id: string, extras: DeviceSeed[]) {
  return deviceById(id, extras)?.name ?? "Device";
}

const approachStreak = new Map<string, ApproachStreak>();

function handsFreePatch(s: State, id: string, rssi: number): Partial<State> {
  if (!s.handsFreeIds.includes(id)) return {};
  const locked = s.locked[id] ?? false;
  const decision = decideApproach(rssi, locked, approachStreak.get(id) ?? { near: 0, far: 0 });
  approachStreak.set(id, decision.streak);
  if (decision.lock === undefined) return {};
  const name = nameOf(id, s.extras);
  const meters = formatDistance(distanceMeters(rssi));
  const text = decision.lock
    ? `${name} locked · walked out of Bluetooth range · ${rssi} dBm · ~${meters}`
    : `${name} unlocked · Bluetooth approach · ${rssi} dBm · ~${meters}`;
  return {
    locked: { ...s.locked, [id]: decision.lock },
    connectedId: decision.lock ? (s.connectedId === id ? null : s.connectedId) : id,
    banner: text,
    activity: pushLog(s.activity, text),
  };
}

export const useRange = create<State>()(
  persist(
    (set) => ({
      tab: "scan",
      scanning: false,
      radio: "all",
      kind: "all",
      query: "",
      namedOnly: false,
      savedIds: [],
      locked: {},
      extras: [],
      activity: [],
      handsFreeIds: [],
      live: {},
      battery: {},
      connectedId: null,
      keys: [],
      vaultReady: false,
      vaultError: null,
      banner: null,
      sheet: false,
      ultra: { listening: false, sampleRate: 0, edgeDb: -100, bandDb: null, error: null },
      setTab: (tab) => set({ tab }),
      setRadio: (radio) => set({ radio }),
      setKind: (kind) => set({ kind }),
      setQuery: (query) => set({ query }),
      toggleNamed: () => set((s) => ({ namedOnly: !s.namedOnly })),
      toggleScan: () => set((s) => ({ scanning: !s.scanning })),
      tick: () =>
        set((s) => {
          if (!s.scanning) return s;
          const live = { ...s.live };
          for (const device of s.extras) {
            if (device.real) continue;
            const cur = live[device.id]?.rssi ?? device.rssi;
            const rssi = Math.round(clamp(cur + (Math.random() - 0.48) * 3.2, -90, -42));
            const history = [...(live[device.id]?.history ?? [rssi]), rssi].slice(-24);
            live[device.id] = { rssi, history };
          }
          return { live };
        }),
      toggleSaved: (id) =>
        set((s) => {
          const on = s.savedIds.includes(id);
          const savedIds = on ? s.savedIds.filter((x) => x !== id) : [id, ...s.savedIds];
          const text = `${nameOf(id, s.extras)} ${on ? "removed from saved" : "saved"}`;
          if (on) approachStreak.delete(id);
          return {
            savedIds,
            handsFreeIds: on ? s.handsFreeIds.filter((x) => x !== id) : s.handsFreeIds,
            banner: text,
            activity: pushLog(s.activity, text),
          };
        }),
      toggleHandsFree: (id) =>
        set((s) => {
          const on = s.handsFreeIds.includes(id);
          const name = nameOf(id, s.extras);
          if (on) {
            approachStreak.delete(id);
            const text = `${name} hands-free off`;
            return {
              handsFreeIds: s.handsFreeIds.filter((x) => x !== id),
              banner: text,
              activity: pushLog(s.activity, text),
            };
          }
          approachStreak.set(id, { near: 0, far: 0 });
          const text = `${name} hands-free on · unlocks inside about 2 m, locks past about 8 m`;
          return {
            handsFreeIds: [id, ...s.handsFreeIds],
            locked: { ...s.locked, [id]: true },
            banner: text,
            activity: pushLog(s.activity, text),
          };
        }),
      markLocked: (id, locked) =>
        set((s) => {
          const rssi = s.live[id]?.rssi ?? deviceById(id, s.extras)?.rssi ?? -70;
          const text = `${nameOf(id, s.extras)} connected · marked ${locked ? "locked" : "unlocked"} · ${rssi} dBm`;
          return {
            locked: { ...s.locked, [id]: locked },
            connectedId: id,
            banner: text,
            activity: pushLog(s.activity, text),
          };
        }),
      connect: (id) =>
        set((s) => {
          const rssi = s.live[id]?.rssi ?? deviceById(id, s.extras)?.rssi ?? -70;
          const text = `${nameOf(id, s.extras)} connected · ${rssi} dBm`;
          return { connectedId: id, banner: text, activity: pushLog(s.activity, text) };
        }),
      disconnect: () =>
        set((s) => {
          if (!s.connectedId) return { connectedId: null };
          const text = `${nameOf(s.connectedId, s.extras)} disconnected`;
          return { connectedId: null, banner: text, activity: pushLog(s.activity, text) };
        }),
      addExtra: (device) =>
        set((s) => {
          if (s.extras.some((d) => d.id === device.id)) {
            return s;
          }
          const text = `${device.name} added from Bluetooth`;
          return {
            extras: [device, ...s.extras],
            live: {
              ...s.live,
              [device.id]: { rssi: device.rssi, history: seedHistory(device.rssi, device.angle) },
            },
            banner: text,
            activity: pushLog(s.activity, text),
          };
        }),
      setBattery: (id, level) => set((s) => ({ battery: { ...s.battery, [id]: level } })),
      setRssi: (id, rssi) =>
        set((s) => {
          const history = [...(s.live[id]?.history ?? []), rssi].slice(-24);
          return {
            live: { ...s.live, [id]: { rssi, history } },
            ...handsFreePatch(s, id, rssi),
          };
        }),
      setKeys: (keys) => set({ keys }),
      upsertKey: (key, quiet) =>
        set((s) => {
          const keys = [key, ...s.keys.filter((k) => k.deviceId !== key.deviceId)];
          if (quiet) return { keys };
          const text = `${nameOf(key.deviceId, s.extras)} key sealed · public id only`;
          return { keys, banner: text, activity: pushLog(s.activity, text) };
        }),
      removeKey: (id) =>
        set((s) => {
          const text = `${nameOf(id, s.extras)} key revoked on this phone`;
          return {
            keys: s.keys.filter((k) => k.deviceId !== id),
            banner: text,
            activity: pushLog(s.activity, text),
          };
        }),
      log: (text) => set((s) => ({ banner: text, activity: pushLog(s.activity, text) })),
      setUltra: (patch) => set((s) => ({ ultra: { ...s.ultra, ...patch } })),
      openSheet: (sheet) => set({ sheet }),
      setVault: (patch) =>
        set((s) => ({
          vaultReady: patch.ready ?? s.vaultReady,
          vaultError: patch.error === undefined ? s.vaultError : patch.error,
        })),
    }),
    {
      name: "range-field",
      skipHydration: true,
      partialize: (s) => ({
        savedIds: s.savedIds,
        locked: s.locked,
        extras: s.extras,
        activity: s.activity,
        handsFreeIds: s.handsFreeIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const extras = state.extras.filter((device) => device.real);
        const ids = new Set(extras.map((device) => device.id));
        const savedIds = state.savedIds.filter((id) => ids.has(id));
        const handsFreeIds = (state.handsFreeIds ?? []).filter((id) => savedIds.includes(id));
        const locked: Record<string, boolean> = {};
        for (const [id, value] of Object.entries(state.locked)) {
          if (ids.has(id)) locked[id] = value;
        }
        const live: Record<string, Live> = {};
        extras.forEach((device, i) => {
          live[device.id] = state.live[device.id] ?? {
            rssi: device.rssi,
            history: seedHistory(device.rssi, i + 8),
          };
        });
        useRange.setState({ extras, savedIds, locked, live, handsFreeIds });
      },
    },
  ),
);

export function makeRealDevice(id: string, name: string | undefined, rssi = -70): DeviceSeed {
  const label = name?.trim() || "Unnamed radio";
  return {
    id: `ble:${id}`,
    name: label,
    address: id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id,
    kind: label === "Unnamed radio" ? "tag" : guessFromName(label),
    radios: ["bluetooth"],
    rssi,
    angle: angleFromId(id),
    real: true,
  };
}

function guessFromName(name: string): DeviceSeed["kind"] {
  const n = name.toLowerCase();
  if (/bud|headphone|speaker|flip|jbl|wh-|sound|audio/.test(n)) return "audio";
  if (/watch|band|fit|wear/.test(n)) return "wearable";
  if (/lock|latch|door|bolt/.test(n)) return "lock";
  if (/mac|book|laptop|pc|computer/.test(n)) return "computer";
  if (/phone|pixel|galaxy|iphone|android|tab/.test(n)) return "phone";
  return "tag";
}
