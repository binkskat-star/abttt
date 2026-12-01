export type UltraFrame = {
  sampleRate: number;
  edgeDb: number;
  /** Null when the stream cannot represent 25–33 kHz. */
  bandDb: number | null;
};

type GattChar = { readValue: () => Promise<DataView> };
type GattService = { getCharacteristic: (uuid: string) => Promise<GattChar> };
type GattServer = {
  connected: boolean;
  connect: () => Promise<GattServer>;
  disconnect: () => void;
  getPrimaryService: (uuid: string) => Promise<GattService>;
};

export type BleDevice = {
  id: string;
  name?: string;
  gatt?: GattServer;
  watchAdvertisements?: () => Promise<void>;
  addEventListener: (type: string, listener: (ev: Event & { rssi?: number }) => void) => void;
};

type BleApi = {
  requestDevice: (opts: {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
  }) => Promise<BleDevice>;
  getDevices?: () => Promise<BleDevice[]>;
  requestLEScan?: (opts: { acceptAllAdvertisements?: boolean }) => Promise<{ stop: () => void }>;
  addEventListener?: (
    type: string,
    listener: (ev: Event & { device?: BleDevice; rssi?: number }) => void,
  ) => void;
  removeEventListener?: (
    type: string,
    listener: (ev: Event & { device?: BleDevice; rssi?: number }) => void,
  ) => void;
};

type NdefCtor = new () => {
  write: (message: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
};

function api(): BleApi | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { bluetooth?: BleApi };
  return nav.bluetooth ?? null;
}

const cache = new Map<string, BleDevice>();

export function rememberDevice(device: BleDevice) {
  cache.set(device.id, device);
}

export function recallDevice(rawId: string) {
  return cache.get(rawId);
}

export function bleAvailable() {
  return api() != null;
}

export function nfcAvailable() {
  return typeof window !== "undefined" && "NDEFReader" in window;
}

export async function requestNearby(): Promise<BleDevice> {
  const ble = api();
  if (!ble) throw new Error("Bluetooth needs Chrome on Android.");
  return ble.requestDevice({
    acceptAllDevices: true,
    optionalServices: ["battery_service", "device_information"],
  });
}

export async function grantedDevices(): Promise<BleDevice[]> {
  const ble = api();
  if (!ble?.getDevices) return [];
  try {
    return await ble.getDevices();
  } catch {
    return [];
  }
}

let stopScan: (() => void) | null = null;

export async function startLeScan(
  onDevice: (device: BleDevice, rssi?: number) => void,
): Promise<boolean> {
  const ble = api();
  if (!ble?.requestLEScan) return false;
  await stopLeScan();
  const scan = await ble.requestLEScan({ acceptAllAdvertisements: true });
  const handler = (ev: Event & { device?: BleDevice; rssi?: number }) => {
    if (ev.device) onDevice(ev.device, ev.rssi);
  };
  ble.addEventListener?.("advertisementreceived", handler);
  stopScan = () => {
    scan.stop();
    ble.removeEventListener?.("advertisementreceived", handler);
  };
  return true;
}

export async function stopLeScan() {
  stopScan?.();
  stopScan = null;
}

export async function connectAndBattery(device: BleDevice): Promise<number | null> {
  if (!device.gatt) throw new Error("This radio has no GATT link.");
  const server = await device.gatt.connect();
  try {
    const service = await server.getPrimaryService("battery_service");
    const ch = await service.getCharacteristic("battery_level");
    const view = await ch.readValue();
    return view.getUint8(0);
  } catch {
    return null;
  }
}

const watching = new Set<string>();

export async function watchRssi(device: BleDevice, onRssi: (rssi: number) => void) {
  if (!device.watchAdvertisements) return;
  await device.watchAdvertisements();
  device.addEventListener("advertisementreceived", (ev) => {
    if (typeof ev.rssi === "number") onRssi(ev.rssi);
  });
}

/** Listen for advertisements from devices the user already allowed. Returns how many are watched. */
export async function watchApproach(
  rawIds: string[],
  onRssi: (rawId: string, rssi: number) => void,
): Promise<number> {
  const wanted = new Set(rawIds);
  const granted = await grantedDevices();
  let heard = 0;
  for (const device of granted) {
    if (!wanted.has(device.id)) continue;
    rememberDevice(device);
    heard += 1;
    if (watching.has(device.id)) continue;
    watching.add(device.id);
    try {
      await watchRssi(device, (rssi) => onRssi(device.id, rssi));
    } catch {
      watching.delete(device.id);
    }
  }
  return heard;
}

/** Writes the public id only. The sealed key never goes on the tag. */
export async function presentNfc(publicId: string) {
  if (!nfcAvailable()) throw new Error("NFC tags need Chrome on Android, with the tag against the phone.");
  const Ctor = (window as unknown as { NDEFReader: NdefCtor }).NDEFReader;
  const reader = new Ctor();
  await reader.write({
    records: [{ recordType: "text", data: `range:${publicId}` }],
  });
}

function bandDb(bins: Uint8Array, binHz: number, lo: number, hi: number) {
  const i0 = Math.max(0, Math.floor(lo / binHz));
  const i1 = Math.min(bins.length - 1, Math.ceil(hi / binHz));
  if (i1 <= i0) return -100;
  let sum = 0;
  let n = 0;
  for (let i = i0; i <= i1; i++) {
    sum += bins[i] ?? 0;
    n++;
  }
  const avg = sum / n;
  if (avg <= 0.5) return -100;
  return Math.round(20 * Math.log10(avg / 255));
}

let stopMic: (() => void) | null = null;

export async function listenUltrasonic(onFrame: (frame: UltraFrame) => void) {
  await stopUltrasonic();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx({ sampleRate: 96000 });
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0.75;
  source.connect(analyser);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now - last < 120) return;
    last = now;
    analyser.getByteFrequencyData(bins);
    const binHz = ctx.sampleRate / analyser.fftSize;
    const nyquist = ctx.sampleRate / 2;
    const edge = bandDb(bins, binHz, 18000, Math.min(24000, nyquist - binHz));
    const band =
      ctx.sampleRate >= 66000
        ? bandDb(bins, binHz, 25000, Math.min(33000, nyquist - binHz))
        : null;
    onFrame({ sampleRate: ctx.sampleRate, edgeDb: edge, bandDb: band });
  };
  raf = requestAnimationFrame(tick);
  stopMic = () => {
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
}

export async function stopUltrasonic() {
  stopMic?.();
  stopMic = null;
}

export type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
