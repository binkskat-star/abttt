import { useState } from "react";
import { Button } from "@/components/ui/button";
import { bearing, distanceMeters, formatDistance, strengthPct } from "@/lib/range/data";
import { approachPhrase } from "@/lib/range/data";
import { armHandsFree } from "@/lib/range/session";
import { useRange } from "@/lib/range/store";
import { useField } from "@/lib/range/use-field";
import { Bars, KindIcon, kindLabel, PageHeader } from "@/components/range/parts";

export function SavedView() {
  const saved = useField().filter((device) => device.saved);
  const handsFreeIds = useRange((s) => s.handsFreeIds);
  const openSheet = useRange((s) => s.openSheet);
  const [picked, setPicked] = useState<string | "closed" | null>(null);
  const openId = picked === "closed" ? null : (picked ?? saved[0]?.id ?? null);

  return (
    <div className="mt-4 flex flex-col gap-3">
      <PageHeader title="Saved" subtitle="Saved devices, locator, and hands-free unlock" />
      <Button variant="ghost" size="lg" onClick={() => openSheet(true)}>
        Activity history
      </Button>
      {saved.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-6 text-sm text-muted">
          Nothing saved. Save a device from Scan and the locator stays here.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {saved.map((device) => {
            const open = device.id === openId;
            const meters = distanceMeters(device.rssi);
            const armed = handsFreeIds.includes(device.id);
            const phrase = approachPhrase(device.rssi, armed, device.locked);
            return (
              <li key={device.id} className="rounded-xl border border-border bg-surface p-4">
                <button
                  type="button"
                  className="flex w-full items-start gap-3 text-left"
                  aria-expanded={open}
                  onClick={() => setPicked(open ? "closed" : device.id)}
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-2">
                    <KindIcon kind={device.kind} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span className="truncate text-base font-medium">{device.name}</span>
                      <Bars rssi={device.rssi} />
                    </span>
                    <span className="mt-1 flex items-end justify-between gap-3">
                      <span className="text-xs tracking-wide text-subtle uppercase">
                        {kindLabel(device.kind)}
                        {phrase ? ` · ${phrase}` : ""}
                      </span>
                      <span className="text-sm tabular-nums">{device.rssi} dBm</span>
                    </span>
                  </span>
                </button>
                {open ? (
                  <div className="mt-4 rounded-lg bg-bg p-4">
                    <p className="text-sm text-muted">Signal locator · closer when the bar grows</p>
                    <p className="mt-2 flex items-end gap-2">
                      <span className="text-5xl font-medium tabular-nums tracking-tight">{device.rssi}</span>
                      <span className="pb-2 text-lg text-muted">dBm</span>
                    </p>
                    <p className="text-sm text-muted">
                      ~{formatDistance(meters)} · {bearing(device.angle)}
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${strengthPct(device.rssi)}%` }} />
                    </div>
                    <div className="mt-3 flex h-16 items-end gap-1" aria-hidden="true">
                      {device.history.map((sample, index) => (
                        <span
                          key={`${device.id}-${index}`}
                          className="flex-1 rounded-sm bg-accent"
                          style={{ height: `${Math.max(12, strengthPct(sample))}%` }}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm text-muted">
                      Hands-free listens over Bluetooth. Two readings inside about 2 m unlock. Three readings
                      past about 8 m lock it again. A car then checks that distance with ultra-wideband. This
                      browser cannot open that radio, so the distance is the Bluetooth reading, not a UWB range.
                    </p>
                    <Button
                      variant={armed ? "primary" : "ghost"}
                      className="mt-3 h-12 w-full rounded-md"
                      aria-pressed={armed}
                      onClick={() => {
                        useRange.getState().toggleHandsFree(device.id);
                        void armHandsFree();
                      }}
                    >
                      {armed ? "Hands-free on" : "Turn on hands-free unlock"}
                    </Button>
                    <Button
                      variant="ghost"
                      className="mt-4 h-11 w-full rounded-md"
                      onClick={() => useRange.getState().toggleSaved(device.id)}
                    >
                      Remove from saved
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
