import { format } from "date-fns";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { distanceMeters, formatCm, type KeyMeta } from "@/lib/range/data";
import { nfcAvailable, presentNfc } from "@/lib/range/radio";
import { useRange } from "@/lib/range/store";
import { dropKey, sealKey, setPresent } from "@/lib/range/vault";
import { useField } from "@/lib/range/use-field";
import { KindIcon, kindLabel, PageHeader } from "@/components/range/parts";

const RADIOS = ["bluetooth", "uwb", "nfc"] as const;

export function KeysView() {
  const keys = useRange((s) => s.keys);
  const ready = useRange((s) => s.vaultReady);
  const error = useRange((s) => s.vaultError);
  const activity = useRange((s) => s.activity);
  const devices = useField();
  const issued = new Set(keys.map((key) => key.deviceId));
  const open = devices.filter((device) => !issued.has(device.id));
  const latest = activity[0];

  return (
    <div className="mt-4 flex flex-col gap-4">
      <PageHeader title="Keys" subtitle="Encrypted keys over Bluetooth, UWB, and NFC" />
      <p className="rounded-lg bg-accent-dim px-4 py-3 text-sm leading-snug text-accent-text">
        Each key is 256 random bits, sealed with AES-GCM. The wrapping key never leaves this phone.
        Bluetooth, UWB, and NFC only present the public id.
      </p>
      {!ready ? <p className="text-sm text-muted">Opening the key vault…</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <ul className="flex flex-col gap-3">
        {keys.map((key) => {
          const device = devices.find((item) => item.id === key.deviceId);
          if (!device) return null;
          const meters = distanceMeters(device.rssi);
          return (
            <li key={key.deviceId} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex gap-3">
                <span className="flex size-11 items-center justify-center rounded-md bg-surface-2">
                  <KindIcon kind={device.kind} className="size-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-medium">{device.name}</h2>
                  <p className="font-mono text-xs tracking-wide text-muted">{key.publicId}</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted">Sealed {format(key.createdAt, "MMM d, h:mm a")}</p>
              <p className="text-sm text-muted">
                {device.radios.includes("uwb")
                  ? `UWB range ${formatCm(meters)} · Bluetooth ${device.rssi} dBm`
                  : `Bluetooth ${device.rssi} dBm · ~${meters.toFixed(1)} m on a clear line`}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {RADIOS.map((radio) => {
                  const on = key.present[radio];
                  const label = radio === "bluetooth" ? "Bluetooth" : radio === "uwb" ? "UWB" : "NFC";
                  return (
                    <Button
                      key={radio}
                      variant={on ? "primary" : "quiet"}
                      className="h-12 rounded-md px-2"
                      aria-pressed={on}
                      onClick={() => void present(key, radio, device.name, device.rssi)}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
              <Button
                variant="ghost"
                className="mt-3 h-11 w-full rounded-md"
                onClick={() => void revoke(key.deviceId)}
              >
                Revoke on this phone
              </Button>
            </li>
          );
        })}
      </ul>
      <section>
        <h2 className="text-xs tracking-wide text-subtle uppercase">Issue a key</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {open.map((device) => (
            <li
              key={device.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-3"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-surface-2">
                <KindIcon kind={device.kind} className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{device.name}</span>
                <span className="block text-xs text-muted">
                  {device.radios.map((radio) => (radio === "bluetooth" ? "Bluetooth" : radio.toUpperCase())).join(" · ")}
                  {" · "}
                  {kindLabel(device.kind)}
                </span>
              </span>
              <Button
                size="icon"
                variant="quiet"
                aria-label={`Issue a key for ${device.name}`}
                disabled={!ready || Boolean(error)}
                onClick={() => void issue(device.id)}
              >
                <KeyRound className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      </section>
      {latest ? (
        <p className={cn("rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted")}>
          {latest.text}
        </p>
      ) : null}
    </div>
  );
}

async function issue(deviceId: string) {
  try {
    const key = await sealKey(deviceId);
    useRange.getState().upsertKey(key);
  } catch (err) {
    useRange.getState().log(err instanceof Error ? err.message : "Could not seal a key");
  }
}

async function revoke(deviceId: string) {
  try {
    await dropKey(deviceId);
    useRange.getState().removeKey(deviceId);
  } catch (err) {
    useRange.getState().log(err instanceof Error ? err.message : "Could not revoke the key");
  }
}

async function present(key: KeyMeta, radio: (typeof RADIOS)[number], name: string, rssi: number) {
  const next = !key.present[radio];
  try {
    const updated = await setPresent(key.deviceId, radio, next);
    if (updated) useRange.getState().upsertKey(updated, true);
  } catch (err) {
    useRange.getState().log(err instanceof Error ? err.message : "Could not update the key");
    return;
  }
  if (!next) {
    useRange.getState().log(`${name} will not present over ${label(radio)}`);
    return;
  }
  if (radio === "nfc") {
    if (!nfcAvailable()) {
      useRange.getState().log(`${name} NFC present recorded · public id only · ${rssi} dBm · hold a tag in Android Chrome`);
      return;
    }
    try {
      await presentNfc(key.publicId);
      useRange.getState().log(`${name} presented over NFC · public id only · ${rssi} dBm`);
    } catch (err) {
      useRange.getState().log(err instanceof Error ? err.message : "NFC present failed");
    }
    return;
  }
  if (radio === "uwb") {
    useRange.getState().log(`${name} UWB present recorded · public id only · browsers cannot open the UWB radio`);
    return;
  }
  useRange.getState().log(`${name} Bluetooth present · public id only · sealed key stays on this phone · ${rssi} dBm`);
}

function label(radio: (typeof RADIOS)[number]) {
  if (radio === "bluetooth") return "Bluetooth";
  if (radio === "uwb") return "UWB";
  return "NFC";
}
