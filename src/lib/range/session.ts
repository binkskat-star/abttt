import { makeRealDevice, useRange } from "@/lib/range/store";
import {
  listenUltrasonic,
  rememberDevice,
  startLeScan,
  stopLeScan,
  stopUltrasonic,
  watchApproach,
} from "@/lib/range/radio";

export async function toggleLiveScan() {
  const scanning = useRange.getState().scanning;
  if (scanning) {
    await stopLeScan();
    await stopUltrasonic();
    useRange.getState().setUltra({ listening: false });
    useRange.getState().toggleScan();
    return;
  }
  useRange.getState().toggleScan();
  try {
    const started = await startLeScan((device, rssi) => {
      rememberDevice(device);
      const seed = makeRealDevice(device.id, device.name, typeof rssi === "number" ? rssi : -70);
      const state = useRange.getState();
      if (!state.extras.some((item) => item.id === seed.id)) state.addExtra(seed);
      if (typeof rssi === "number") useRange.getState().setRssi(seed.id, rssi);
    });
    if (started) useRange.getState().log("Listening for Bluetooth advertisements");
    else {
      useRange.getState().toggleScan();
      useRange.getState().log("This browser can't scan advertisements. Use Add nearby Bluetooth device.");
    }
  } catch {
    useRange.getState().toggleScan();
    useRange.getState().log("Bluetooth scan did not start. Use Add nearby Bluetooth device.");
  }
}

/** Passive Bluetooth watch for devices with hands-free unlock armed. */
export async function armHandsFree() {
  const ids = useRange.getState().handsFreeIds;
  if (ids.length === 0) return;
  const heard = await watchApproach(
    ids.map((id) => (id.startsWith("ble:") ? id.slice(4) : id)),
    (rawId, rssi) => useRange.getState().setRssi(`ble:${rawId}`, rssi),
  );
  if (heard === 0) {
    useRange.getState().log("Hands-free is armed. Add the device from Scan once so this phone can hear it in your pocket.");
  }
}

export async function toggleMic() {
  const ultra = useRange.getState().ultra;
  if (ultra.listening) {
    await stopUltrasonic();
    useRange.getState().setUltra({ listening: false, error: null });
    return;
  }
  try {
    await listenUltrasonic((frame) => {
      useRange.getState().setUltra({ listening: true, error: null, ...frame });
    });
  } catch (err) {
    useRange.getState().setUltra({
      listening: false,
      error: err instanceof Error ? err.message : "Microphone blocked",
    });
  }
}
