import { useMemo } from "react";
import {
  seedHistory,
  type DeviceSeed,
  type Kind,
  type KindFilter,
  type RadioFilter,
  type RadioKind,
} from "@/lib/range/data";
import { useRange } from "@/lib/range/store";

export type FieldDevice = DeviceSeed & {
  locked: boolean;
  saved: boolean;
  history: number[];
  rssi: number;
};

export function useField(): FieldDevice[] {
  const extras = useRange((s) => s.extras);
  const live = useRange((s) => s.live);
  const locked = useRange((s) => s.locked);
  const savedIds = useRange((s) => s.savedIds);
  return useMemo(() => {
    return extras
      .map((device) => ({
        ...device,
        rssi: live[device.id]?.rssi ?? device.rssi,
        history: live[device.id]?.history ?? seedHistory(device.rssi, 0),
        locked: locked[device.id] ?? false,
        saved: savedIds.includes(device.id),
      }))
      .sort((a, b) => b.rssi - a.rssi);
  }, [extras, live, locked, savedIds]);
}

export function matchesRadio(device: { radios: RadioKind[] }, radio: RadioFilter) {
  if (radio === "all" || radio === "ultrasonic" || radio === "vhf") return true;
  return device.radios.includes(radio);
}

export function useVisible() {
  const devices = useField();
  const radio = useRange((s) => s.radio);
  const kind = useRange((s) => s.kind);
  const query = useRange((s) => s.query);
  const namedOnly = useRange((s) => s.namedOnly);
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((device) => {
      if (radio !== "ultrasonic" && radio !== "vhf" && !matchesRadio(device, radio)) return false;
      if (radio === "ultrasonic" || radio === "vhf") return false;
      if (kind !== "all" && device.kind !== kind) return false;
      if (namedOnly && device.name === "Unnamed radio") return false;
      if (!q) return true;
      return device.name.toLowerCase().includes(q) || device.address.toLowerCase().includes(q);
    });
  }, [devices, radio, kind, query, namedOnly]);
}

export function useKindCounts() {
  const devices = useField();
  const radio = useRange((s) => s.radio);
  return useMemo(() => {
    const pool =
      radio === "ultrasonic" || radio === "vhf"
        ? devices
        : devices.filter((device) => matchesRadio(device, radio));
    const counts: Record<Kind, number> = {
      phone: 0,
      audio: 0,
      lock: 0,
      wearable: 0,
      computer: 0,
      tag: 0,
    };
    for (const device of pool) counts[device.kind] += 1;
    return { total: pool.length, counts };
  }, [devices, radio]);
}

export function passesKind(kind: Kind, filter: KindFilter) {
  return filter === "all" || filter === kind;
}
