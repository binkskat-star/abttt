import { Bluetooth, Lock, LockOpen, Radio, Waves } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { distanceMeters, formatDistance, VHF_CHANNELS } from "@/lib/range/data";
import {
  bleAvailable,
  connectAndBattery,
  recallDevice,
  rememberDevice,
  requestNearby,
  watchRssi,
} from "@/lib/range/radio";
import { armHandsFree, toggleMic } from "@/lib/range/session";
import { makeRealDevice, useRange } from "@/lib/range/store";
import { useField, useVisible, type FieldDevice } from "@/lib/range/use-field";
import { Bars, KindChips, KindIcon, kindLabel, PageHeader, RadioChips, SearchRow } from "@/components/range/parts";

export function ScanView() {
  const scanning = useRange((s) => s.scanning);
  const radio = useRange((s) => s.radio);
  const visible = useVisible();
  const all = useField();
  const found = radio === "vhf" ? VHF_CHANNELS.length : radio === "ultrasonic" ? 1 : visible.length;
  const subtitle = !scanning
    ? `Paused · ${found} in view`
    : radio === "vhf"
      ? "Marine VHF 156–162 MHz · chart only"
      : radio === "ultrasonic"
        ? "25–33 kHz · microphone, not Bluetooth"
        : `Scanning 2.4 GHz Bluetooth · ${all.length} found`;

  return (
    <div className="mt-4 flex flex-col gap-3">
      <PageHeader title="Scan" subtitle={subtitle} showStop />
      <Button variant="ghost" size="lg" onClick={() => void addNearby()}>
        <Bluetooth className="size-4" aria-hidden="true" />
        Add nearby Bluetooth device
      </Button>
      <SearchRow />
      <RadioChips />
      {radio === "vhf" ? (
        <VhfList />
      ) : radio === "ultrasonic" ? (
        <UltraPanel />
      ) : (
        <>
          <KindChips />
          {radio === "all" ? <BandShortcuts /> : null}
          {radio === "uwb" ? (
            <p className="text-sm text-muted">
              UWB distance here is estimated from the Bluetooth reading. The browser cannot open the UWB radio.
            </p>
          ) : null}
          {radio === "nfc" ? (
            <p className="text-sm text-muted">
              NFC is a tap, not a scan. Present a key from the Keys tab with the tag against the phone.
            </p>
          ) : null}
          {visible.length === 0 ? (
            <p className="rounded-xl border border-border bg-surface px-4 py-6 text-sm text-muted">
              {all.length === 0
                ? "No devices yet. Add a nearby Bluetooth device."
                : "Nothing in this filter. Clear search or switch band."}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {visible.map((device) => (
                <li key={device.id}>
                  <DeviceCard device={device} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function BandShortcuts() {
  const setRadio = useRange((s) => s.setRadio);
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => setRadio("ultrasonic")}
        className="rounded-lg border border-border bg-surface px-3 py-3 text-left"
      >
        <Waves className="mb-2 size-4 text-accent" aria-hidden="true" />
        <span className="block text-sm font-medium">25–33 kHz</span>
        <span className="block text-xs text-muted">Ultrasonic · microphone</span>
      </button>
      <button
        type="button"
        onClick={() => setRadio("vhf")}
        className="rounded-lg border border-border bg-surface px-3 py-3 text-left"
      >
        <Radio className="mb-2 size-4 text-accent" aria-hidden="true" />
        <span className="block text-sm font-medium">156.800 MHz</span>
        <span className="block text-xs text-muted">Channel 16 · chart only</span>
      </button>
    </div>
  );
}

function DeviceCard({ device }: { device: FieldDevice }) {
  const battery = useRange((s) => s.battery[device.id]);
  const connected = useRange((s) => s.connectedId === device.id);
  const handsFree = useRange((s) => s.handsFreeIds.includes(device.id));
  const meters = distanceMeters(device.rssi);
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex gap-3">
        <button
          type="button"
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-2",
            connected ? "text-accent" : "text-fg",
          )}
          aria-label={connected ? `Disconnect ${device.name}` : `Connect ${device.name}`}
          aria-pressed={connected}
          onClick={() => void toggleConnect(device)}
        >
          <KindIcon kind={device.kind} className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="truncate text-base font-medium">{device.name}</h2>
            <Bars rssi={device.rssi} />
          </div>
          <p className="truncate font-mono text-xs text-muted">{device.address}</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <p className="text-xs tracking-wide text-subtle uppercase">
              {kindLabel(device.kind)}
              {device.real ? " · live" : ""}
              {handsFree ? " · hands-free" : ""}
              {battery != null ? ` · ${battery}%` : ""}
              {connected ? " · connected" : ""}
            </p>
            <p className="shrink-0 text-right">
              <span className="block text-sm tabular-nums text-fg">{device.rssi} dBm</span>
              <span className="block text-xs text-subtle">~{formatDistance(meters)}</span>
            </p>
          </div>
        </div>
      </div>
      {device.radios.length > 1 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {device.radios.map((radio) => (
            <span
              key={radio}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-xs text-muted"
            >
              {radio === "bluetooth" ? "Bluetooth" : radio === "uwb" ? "UWB" : "NFC"}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          variant={device.locked ? "quiet" : "primary"}
          className="h-12 w-full rounded-md"
          aria-pressed={device.locked}
          onClick={() => useRange.getState().markLocked(device.id, true)}
        >
          <Lock className="size-4" aria-hidden="true" />
          Lock
        </Button>
        <Button
          variant={device.locked ? "primary" : "quiet"}
          className="h-12 w-full rounded-md"
          aria-pressed={!device.locked}
          onClick={() => useRange.getState().markLocked(device.id, false)}
        >
          <LockOpen className="size-4" aria-hidden="true" />
          Unlock
        </Button>
      </div>
      <Button
        variant="ghost"
        className="mt-2 h-11 w-full rounded-md"
        onClick={() => useRange.getState().toggleSaved(device.id)}
      >
        {device.saved ? "Remove from saved" : "Save"}
      </Button>
    </article>
  );
}

async function toggleConnect(device: FieldDevice) {
  const state = useRange.getState();
  if (state.connectedId === device.id) {
    if (device.real) recallDevice(device.id.slice(4))?.gatt?.disconnect();
    state.disconnect();
    return;
  }
  if (!device.real) {
    state.connect(device.id);
    return;
  }
  const raw = recallDevice(device.id.slice(4));
  if (!raw) {
    state.log(`${device.name} needs Add nearby Bluetooth device again`);
    return;
  }
  try {
    const battery = await connectAndBattery(raw);
    if (battery != null) useRange.getState().setBattery(device.id, battery);
    void watchRssi(raw, (rssi) => useRange.getState().setRssi(device.id, rssi)).catch(() => undefined);
    useRange.getState().connect(device.id);
  } catch (err) {
    useRange.getState().log(err instanceof Error ? err.message : "Could not connect");
  }
}

async function addNearby() {
  if (!bleAvailable()) {
    useRange.getState().log("Bluetooth needs Chrome on Android.");
    return;
  }
  try {
    const device = await requestNearby();
    rememberDevice(device);
    const seed = makeRealDevice(device.id, device.name);
    useRange.getState().addExtra(seed);
    try {
      const battery = await connectAndBattery(device);
      if (battery != null) useRange.getState().setBattery(seed.id, battery);
    } catch {
      /* chooser succeeded; link can wait */
    }
    void watchRssi(device, (rssi) => useRange.getState().setRssi(seed.id, rssi)).catch(() => undefined);
    useRange.getState().connect(seed.id);
    void armHandsFree();
  } catch (err) {
    if (err instanceof DOMException && (err.name === "NotFoundError" || err.name === "AbortError")) return;
    useRange.getState().log(err instanceof Error ? err.message : "Bluetooth chooser closed");
  }
}

function VhfList() {
  const [open, setOpen] = useState("16");
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">
        Channel 16 is 156.800 MHz. A phone has no marine VHF receiver. Nothing here is a live carrier,
        and Range will not transmit.
      </p>
      <ul className="flex flex-col gap-2">
        {VHF_CHANNELS.map((channel) => {
          const on = open === channel.id;
          return (
            <li key={channel.id}>
              <button
                type="button"
                aria-expanded={on}
                onClick={() => setOpen(on ? "" : channel.id)}
                className={cn(
                  "w-full rounded-xl border bg-surface px-4 py-3 text-left",
                  channel.id === "16" ? "border-accent" : "border-border",
                )}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-medium">Channel {channel.channel}</span>
                  <span className="font-mono text-sm tabular-nums text-accent-text">{channel.mhz} MHz</span>
                </span>
                <span className="mt-1 block text-sm text-muted">{channel.use}</span>
                {on ? <span className="mt-2 block text-sm text-fg">{channel.note}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function UltraPanel() {
  const ultra = useRange((s) => s.ultra);
  const scanning = useRange((s) => s.scanning);
  const level = ultra.bandDb ?? ultra.edgeDb;
  const pct = Math.max(4, Math.min(100, level + 100));
  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <h2 className="text-base font-medium">25–33 kHz</h2>
      <p className="mt-1 text-sm text-muted">
        This is not Bluetooth. Bluetooth is 2.402–2.480 GHz. 25–33 kHz is ultrasound. Most phone mics
        and a 48 kHz recording stop at 24 kHz, so the slice you named is usually above what the mic can
        store. This meter watches 18–24 kHz, and the real 25–33 kHz slice only if the browser opens a
        96 kHz stream.
      </p>
      <p className="mt-4 font-mono text-3xl font-medium tabular-nums">
        {ultra.listening ? `${level} dB` : "—"}
      </p>
      <p className="text-xs text-subtle">
        {ultra.listening
          ? ultra.bandDb == null
            ? `Sample rate ${ultra.sampleRate} Hz · 25–33 kHz not in this stream · showing 18–24 kHz`
            : `Sample rate ${ultra.sampleRate} Hz · metering 25–33 kHz`
          : "Relative mic level, not radio dBm"}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: ultra.listening ? `${pct}%` : "0%" }} />
      </div>
      {ultra.error ? <p className="mt-3 text-sm text-danger">{ultra.error}</p> : null}
      <Button
        className="mt-4 h-12 w-full rounded-md"
        variant={ultra.listening ? "quiet" : "primary"}
        disabled={!scanning}
        onClick={() => void toggleMic()}
      >
        {ultra.listening ? "Stop listening" : "Listen on microphone"}
      </Button>
      {!scanning ? <p className="mt-2 text-xs text-subtle">Start scan to open the microphone.</p> : null}
    </section>
  );
}
