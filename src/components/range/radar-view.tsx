import { Button } from "@/components/ui/button";
import { clamp } from "@/lib/range/data";
import { useRange } from "@/lib/range/store";
import { matchesRadio, passesKind, useField } from "@/lib/range/use-field";
import { KindChips, KindIcon, PageHeader } from "@/components/range/parts";

export function RadarView() {
  const radio = useRange((s) => s.radio);
  const kind = useRange((s) => s.kind);
  const setRadio = useRange((s) => s.setRadio);
  const ultra = useRange((s) => s.ultra);
  const connectedId = useRange((s) => s.connectedId);
  const disconnect = useRange((s) => s.disconnect);
  const connect = useRange((s) => s.connect);
  const field = useField();
  const plotBands = radio === "all" || radio === "bluetooth" || radio === "uwb" || radio === "nfc";
  const devices = plotBands
    ? field.filter((device) => matchesRadio(device, radio) && passesKind(device.kind, kind))
    : [];
  const connected = field.find((device) => device.id === connectedId) ?? null;
  const showMic = radio !== "vhf" && ultra.listening && ultra.edgeDb > -70;

  return (
    <div className="mt-4 flex flex-col gap-4">
      <PageHeader title="Radar" subtitle="Closer to center = stronger signal" showStop />
      <KindChips compact />
      {!plotBands ? (
        <p className="text-sm text-muted">
          {radio === "vhf"
            ? "156–162 MHz is not on this radar. The phone has no VHF receiver, so Channel 16 is not drawn as a live contact."
            : "25–33 kHz is a microphone reading, not a Bluetooth dot. Listen on Scan, then a tone strong enough to meter shows here."}
          <button type="button" className="ml-2 text-accent-text" onClick={() => setRadio("all")}>
            Show devices
          </button>
        </p>
      ) : null}
      <div className="relative mx-auto aspect-square w-full max-w-md">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-border" aria-hidden="true">
          {[18, 32, 46].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="0.4" />
          ))}
          <path d="M50 4 V96 M4 50 H96" fill="none" stroke="currentColor" strokeWidth="0.4" />
        </svg>
        <div className="radar-sweep pointer-events-none absolute inset-[4%] rounded-full" />
        <span className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" aria-hidden="true" />
        {devices.map((device) => {
          const spot = place(device.angle, device.rssi);
          const on = connectedId === device.id;
          return (
            <button
              key={device.id}
              type="button"
              className={
                "absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-surface-2 text-fg " +
                (on ? "border-accent" : "border-border")
              }
              style={spot}
              aria-label={`${device.name}, ${device.rssi} dBm`}
              aria-pressed={on}
              onClick={() => (on ? disconnect() : connect(device.id))}
            >
              <KindIcon kind={device.kind} className="size-5" />
            </button>
          );
        })}
        {showMic ? (
          <span
            className="absolute z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
            style={place(0, clamp(ultra.edgeDb - 20, -88, -48))}
            title="Microphone edge"
          />
        ) : null}
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-center text-sm text-muted">
          {devices.length} {devices.length === 1 ? "device" : "devices"} · tap a dot
        </p>
        <Button
          variant={connected ? "ok" : "ghost"}
          className="h-11 rounded-lg px-5"
          disabled={!connected}
          onClick={() => disconnect()}
        >
          {connected ? "Connected" : "No link"}
        </Button>
      </div>
    </div>
  );
}

function place(angle: number, rssi: number): { left: string; top: string } {
  const t = clamp((rssi - -92) / (-42 - -92), 0, 1);
  const radius = 40 - t * 28;
  return {
    left: `${50 + Math.sin(angle) * radius}%`,
    top: `${50 - Math.cos(angle) * radius}%`,
  };
}
