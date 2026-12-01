import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { _ as History, a as Square, b as BookOpen, c as Radius, d as Nfc, f as Lock, g as KeyRound, h as Laptop, i as Tag, l as Radio, m as LayoutGrid, n as Watch, o as Smartphone, p as LockOpen, s as Search, t as Waves, u as Radar, v as Headphones, x as Bluetooth, y as Bookmark } from "../_libs/lucide-react.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
import { t as format } from "../_libs/date-fns.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BX_dQKGO.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
function api() {
	if (typeof navigator === "undefined") return null;
	return navigator.bluetooth ?? null;
}
var cache = /* @__PURE__ */ new Map();
function rememberDevice(device) {
	cache.set(device.id, device);
}
function recallDevice(rawId) {
	return cache.get(rawId);
}
function bleAvailable() {
	return api() != null;
}
function nfcAvailable() {
	return typeof window !== "undefined" && "NDEFReader" in window;
}
async function requestNearby() {
	const ble = api();
	if (!ble) throw new Error("Bluetooth needs Chrome on Android.");
	return ble.requestDevice({
		acceptAllDevices: true,
		optionalServices: ["battery_service", "device_information"]
	});
}
async function grantedDevices() {
	const ble = api();
	if (!ble?.getDevices) return [];
	try {
		return await ble.getDevices();
	} catch {
		return [];
	}
}
var stopScan = null;
async function startLeScan(onDevice) {
	const ble = api();
	if (!ble?.requestLEScan) return false;
	await stopLeScan();
	const scan = await ble.requestLEScan({ acceptAllAdvertisements: true });
	const handler = (ev) => {
		if (ev.device) onDevice(ev.device, ev.rssi);
	};
	ble.addEventListener?.("advertisementreceived", handler);
	stopScan = () => {
		scan.stop();
		ble.removeEventListener?.("advertisementreceived", handler);
	};
	return true;
}
async function stopLeScan() {
	stopScan?.();
	stopScan = null;
}
async function connectAndBattery(device) {
	if (!device.gatt) throw new Error("This radio has no GATT link.");
	const server = await device.gatt.connect();
	try {
		return (await (await (await server.getPrimaryService("battery_service")).getCharacteristic("battery_level")).readValue()).getUint8(0);
	} catch {
		return null;
	}
}
var watching = /* @__PURE__ */ new Set();
async function watchRssi(device, onRssi) {
	if (!device.watchAdvertisements) return;
	await device.watchAdvertisements();
	device.addEventListener("advertisementreceived", (ev) => {
		if (typeof ev.rssi === "number") onRssi(ev.rssi);
	});
}
/** Listen for advertisements from devices the user already allowed. Returns how many are watched. */
async function watchApproach(rawIds, onRssi) {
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
async function presentNfc(publicId) {
	if (!nfcAvailable()) throw new Error("NFC tags need Chrome on Android, with the tag against the phone.");
	const Ctor = window.NDEFReader;
	await new Ctor().write({ records: [{
		recordType: "text",
		data: `range:${publicId}`
	}] });
}
function bandDb(bins, binHz, lo, hi) {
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
	if (avg <= .5) return -100;
	return Math.round(20 * Math.log10(avg / 255));
}
var stopMic = null;
async function listenUltrasonic(onFrame) {
	await stopUltrasonic();
	const stream = await navigator.mediaDevices.getUserMedia({ audio: {
		echoCancellation: false,
		noiseSuppression: false,
		autoGainControl: false
	} });
	const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 96e3 });
	const source = ctx.createMediaStreamSource(stream);
	const analyser = ctx.createAnalyser();
	analyser.fftSize = 4096;
	analyser.smoothingTimeConstant = .75;
	source.connect(analyser);
	const bins = new Uint8Array(analyser.frequencyBinCount);
	let raf = 0;
	let last = 0;
	const tick = (now) => {
		raf = requestAnimationFrame(tick);
		if (now - last < 120) return;
		last = now;
		analyser.getByteFrequencyData(bins);
		const binHz = ctx.sampleRate / analyser.fftSize;
		const nyquist = ctx.sampleRate / 2;
		const edge = bandDb(bins, binHz, 18e3, Math.min(24e3, nyquist - binHz));
		const band = ctx.sampleRate >= 66e3 ? bandDb(bins, binHz, 25e3, Math.min(33e3, nyquist - binHz)) : null;
		onFrame({
			sampleRate: ctx.sampleRate,
			edgeDb: edge,
			bandDb: band
		});
	};
	raf = requestAnimationFrame(tick);
	stopMic = () => {
		cancelAnimationFrame(raf);
		stream.getTracks().forEach((t) => t.stop());
		ctx.close();
	};
}
async function stopUltrasonic() {
	stopMic?.();
	stopMic = null;
}
function isStandalone() {
	if (typeof window === "undefined") return false;
	return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}
var KIND_LABEL = {
	phone: "Phone / tablet",
	audio: "Audio",
	lock: "Lock / access",
	wearable: "Wearable",
	computer: "Computer",
	tag: "Tag"
};
var VHF_CHANNELS = [
	{
		id: "16",
		channel: "16",
		mhz: "156.800",
		use: "Distress, safety, calling",
		note: "International hailing and distress. Voice traffic should move off this channel. This app does not transmit."
	},
	{
		id: "6",
		channel: "6",
		mhz: "156.300",
		use: "Intership safety",
		note: "Ship-to-ship safety. Not a Bluetooth channel."
	},
	{
		id: "9",
		channel: "9",
		mhz: "156.450",
		use: "Boater calling",
		note: "Secondary calling channel in many harbors."
	},
	{
		id: "13",
		channel: "13",
		mhz: "156.650",
		use: "Bridge to bridge",
		note: "Navigation safety between bridges and ships. Usually limited to 1 watt."
	},
	{
		id: "67",
		channel: "67",
		mhz: "156.375",
		use: "Commercial",
		note: "Commercial working channel in the same slice."
	},
	{
		id: "68",
		channel: "68",
		mhz: "156.425",
		use: "Non-commercial",
		note: "Working channel for recreational boats."
	},
	{
		id: "69",
		channel: "69",
		mhz: "156.475",
		use: "Non-commercial",
		note: "Working channel for recreational boats."
	},
	{
		id: "70",
		channel: "70",
		mhz: "156.525",
		use: "DSC digital only",
		note: "Digital selective calling. Not for voice. Never type a distress call into a phone app."
	},
	{
		id: "71",
		channel: "71",
		mhz: "156.575",
		use: "Non-commercial",
		note: "Working channel inside 156–162 MHz."
	},
	{
		id: "72",
		channel: "72",
		mhz: "156.625",
		use: "Intership",
		note: "Ship-to-ship, non-commercial."
	},
	{
		id: "22",
		channel: "22A",
		mhz: "157.100",
		use: "Coast Guard liaison",
		note: "Used with the Coast Guard in US waters. Still not receivable on a phone."
	},
	{
		id: "28",
		channel: "28",
		mhz: "162.000",
		use: "Marine operator",
		note: "Top edge of the slice you asked for. Public correspondence, duplex shore side."
	}
];
function clamp(n, lo, hi) {
	return Math.min(hi, Math.max(lo, n));
}
/** Hands-free lock decision from a Bluetooth reading. `lock: false` means unlock. */
function decideApproach(rssi, locked, streak) {
	if (rssi >= -66) {
		const next = {
			near: Math.min(streak.near + 1, 3),
			far: 0
		};
		if (next.near >= 2 && locked) return {
			streak: next,
			lock: false
		};
		return { streak: next };
	}
	if (rssi <= -78) {
		const next = {
			near: 0,
			far: Math.min(streak.far + 1, 4)
		};
		if (next.far >= 3 && !locked) return {
			streak: next,
			lock: true
		};
		return { streak: next };
	}
	return { streak: {
		near: 0,
		far: 0
	} };
}
function approachPhrase(rssi, armed, locked) {
	if (!armed) return "";
	if (rssi >= -66) return locked ? "In range" : "Unlocked · in range";
	if (rssi <= -78) return locked ? "Away" : "Walking away";
	return locked ? "Between · stays locked" : "Between · stays unlocked";
}
/** Indoor-ish path loss. −59 dBm at 1 m, exponent 2.2. */
function distanceMeters(rssi) {
	return clamp(10 ** ((-59 - rssi) / 22), .1, 80);
}
function formatDistance(meters) {
	const m = distanceMetersSafe(meters);
	if (m < 10) return `${m.toFixed(1)} m`;
	return `${Math.round(m)} m`;
}
function distanceMetersSafe(meters) {
	return clamp(meters, .1, 80);
}
function formatCm(meters) {
	return `${Math.round(clamp(meters, .1, 80) * 100)} cm`;
}
function bearing(angle) {
	const degClock = (angle * 180 / Math.PI + 360) % 360;
	if (degClock < 35 || degClock >= 325) return "ahead";
	if (degClock < 145) return "right";
	if (degClock < 215) return "behind";
	return "left";
}
function signalBars(rssi) {
	if (rssi > -60) return 4;
	if (rssi > -70) return 3;
	if (rssi > -80) return 2;
	return 1;
}
function strengthPct(rssi) {
	return Math.round(clamp((rssi - -92) / 50, 0, 1) * 100);
}
function seedHistory(rssi, salt) {
	const hist = Array.from({ length: 24 }, (_, i) => Math.round(clamp(rssi + Math.sin(i * .65 + salt) * 5, -90, -42)));
	hist[hist.length - 1] = rssi;
	return hist;
}
function angleFromId(id) {
	let h = 0;
	for (let i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i) >>> 0;
	return h % 360 * Math.PI / 180;
}
function deviceById(id, extras) {
	return extras.find((d) => d.id === id);
}
function pushLog(activity, text) {
	return [{
		id: `${Date.now()}-${activity.length}`,
		at: Date.now(),
		text
	}, ...activity].slice(0, 40);
}
function nameOf(id, extras) {
	return deviceById(id, extras)?.name ?? "Device";
}
var approachStreak = /* @__PURE__ */ new Map();
function handsFreePatch(s, id, rssi) {
	if (!s.handsFreeIds.includes(id)) return {};
	const decision = decideApproach(rssi, s.locked[id] ?? false, approachStreak.get(id) ?? {
		near: 0,
		far: 0
	});
	approachStreak.set(id, decision.streak);
	if (decision.lock === void 0) return {};
	const name = nameOf(id, s.extras);
	const meters = formatDistance(distanceMeters(rssi));
	const text = decision.lock ? `${name} locked · walked out of Bluetooth range · ${rssi} dBm · ~${meters}` : `${name} unlocked · Bluetooth approach · ${rssi} dBm · ~${meters}`;
	return {
		locked: {
			...s.locked,
			[id]: decision.lock
		},
		connectedId: decision.lock ? s.connectedId === id ? null : s.connectedId : id,
		banner: text,
		activity: pushLog(s.activity, text)
	};
}
var useRange = create()(persist((set) => ({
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
	ultra: {
		listening: false,
		sampleRate: 0,
		edgeDb: -100,
		bandDb: null,
		error: null
	},
	setTab: (tab) => set({ tab }),
	setRadio: (radio) => set({ radio }),
	setKind: (kind) => set({ kind }),
	setQuery: (query) => set({ query }),
	toggleNamed: () => set((s) => ({ namedOnly: !s.namedOnly })),
	toggleScan: () => set((s) => ({ scanning: !s.scanning })),
	tick: () => set((s) => {
		if (!s.scanning) return s;
		const live = { ...s.live };
		for (const device of s.extras) {
			if (device.real) continue;
			const cur = live[device.id]?.rssi ?? device.rssi;
			const rssi = Math.round(clamp(cur + (Math.random() - .48) * 3.2, -90, -42));
			const history = [...live[device.id]?.history ?? [rssi], rssi].slice(-24);
			live[device.id] = {
				rssi,
				history
			};
		}
		return { live };
	}),
	toggleSaved: (id) => set((s) => {
		const on = s.savedIds.includes(id);
		const savedIds = on ? s.savedIds.filter((x) => x !== id) : [id, ...s.savedIds];
		const text = `${nameOf(id, s.extras)} ${on ? "removed from saved" : "saved"}`;
		if (on) approachStreak.delete(id);
		return {
			savedIds,
			handsFreeIds: on ? s.handsFreeIds.filter((x) => x !== id) : s.handsFreeIds,
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	toggleHandsFree: (id) => set((s) => {
		const on = s.handsFreeIds.includes(id);
		const name = nameOf(id, s.extras);
		if (on) {
			approachStreak.delete(id);
			const text = `${name} hands-free off`;
			return {
				handsFreeIds: s.handsFreeIds.filter((x) => x !== id),
				banner: text,
				activity: pushLog(s.activity, text)
			};
		}
		approachStreak.set(id, {
			near: 0,
			far: 0
		});
		const text = `${name} hands-free on · unlocks inside about 2 m, locks past about 8 m`;
		return {
			handsFreeIds: [id, ...s.handsFreeIds],
			locked: {
				...s.locked,
				[id]: true
			},
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	markLocked: (id, locked) => set((s) => {
		const rssi = s.live[id]?.rssi ?? deviceById(id, s.extras)?.rssi ?? -70;
		const text = `${nameOf(id, s.extras)} connected · marked ${locked ? "locked" : "unlocked"} · ${rssi} dBm`;
		return {
			locked: {
				...s.locked,
				[id]: locked
			},
			connectedId: id,
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	connect: (id) => set((s) => {
		const rssi = s.live[id]?.rssi ?? deviceById(id, s.extras)?.rssi ?? -70;
		const text = `${nameOf(id, s.extras)} connected · ${rssi} dBm`;
		return {
			connectedId: id,
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	disconnect: () => set((s) => {
		if (!s.connectedId) return { connectedId: null };
		const text = `${nameOf(s.connectedId, s.extras)} disconnected`;
		return {
			connectedId: null,
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	addExtra: (device) => set((s) => {
		if (s.extras.some((d) => d.id === device.id)) return s;
		const text = `${device.name} added from Bluetooth`;
		return {
			extras: [device, ...s.extras],
			live: {
				...s.live,
				[device.id]: {
					rssi: device.rssi,
					history: seedHistory(device.rssi, device.angle)
				}
			},
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	setBattery: (id, level) => set((s) => ({ battery: {
		...s.battery,
		[id]: level
	} })),
	setRssi: (id, rssi) => set((s) => {
		const history = [...s.live[id]?.history ?? [], rssi].slice(-24);
		return {
			live: {
				...s.live,
				[id]: {
					rssi,
					history
				}
			},
			...handsFreePatch(s, id, rssi)
		};
	}),
	setKeys: (keys) => set({ keys }),
	upsertKey: (key, quiet) => set((s) => {
		const keys = [key, ...s.keys.filter((k) => k.deviceId !== key.deviceId)];
		if (quiet) return { keys };
		const text = `${nameOf(key.deviceId, s.extras)} key sealed · public id only`;
		return {
			keys,
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	removeKey: (id) => set((s) => {
		const text = `${nameOf(id, s.extras)} key revoked on this phone`;
		return {
			keys: s.keys.filter((k) => k.deviceId !== id),
			banner: text,
			activity: pushLog(s.activity, text)
		};
	}),
	log: (text) => set((s) => ({
		banner: text,
		activity: pushLog(s.activity, text)
	})),
	setUltra: (patch) => set((s) => ({ ultra: {
		...s.ultra,
		...patch
	} })),
	openSheet: (sheet) => set({ sheet }),
	setVault: (patch) => set((s) => ({
		vaultReady: patch.ready ?? s.vaultReady,
		vaultError: patch.error === void 0 ? s.vaultError : patch.error
	}))
}), {
	name: "range-field",
	skipHydration: true,
	partialize: (s) => ({
		savedIds: s.savedIds,
		locked: s.locked,
		extras: s.extras,
		activity: s.activity,
		handsFreeIds: s.handsFreeIds
	}),
	onRehydrateStorage: () => (state) => {
		if (!state) return;
		const extras = state.extras.filter((device) => device.real);
		const ids = new Set(extras.map((device) => device.id));
		const savedIds = state.savedIds.filter((id) => ids.has(id));
		const handsFreeIds = (state.handsFreeIds ?? []).filter((id) => savedIds.includes(id));
		const locked = {};
		for (const [id, value] of Object.entries(state.locked)) if (ids.has(id)) locked[id] = value;
		const live = {};
		extras.forEach((device, i) => {
			live[device.id] = state.live[device.id] ?? {
				rssi: device.rssi,
				history: seedHistory(device.rssi, i + 8)
			};
		});
		useRange.setState({
			extras,
			savedIds,
			locked,
			live,
			handsFreeIds
		});
	}
}));
function makeRealDevice(id, name, rssi = -70) {
	const label = name?.trim() || "Unnamed radio";
	return {
		id: `ble:${id}`,
		name: label,
		address: id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id,
		kind: label === "Unnamed radio" ? "tag" : guessFromName(label),
		radios: ["bluetooth"],
		rssi,
		angle: angleFromId(id),
		real: true
	};
}
function guessFromName(name) {
	const n = name.toLowerCase();
	if (/bud|headphone|speaker|flip|jbl|wh-|sound|audio/.test(n)) return "audio";
	if (/watch|band|fit|wear/.test(n)) return "wearable";
	if (/lock|latch|door|bolt/.test(n)) return "lock";
	if (/mac|book|laptop|pc|computer/.test(n)) return "computer";
	if (/phone|pixel|galaxy|iphone|android|tab/.test(n)) return "phone";
	return "tag";
}
var DB_NAME = "range-vault";
var STORE = "sealed";
function openDb() {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, 1);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Key vault failed to open"));
	});
}
function idbGet(key) {
	return openDb().then((db) => new Promise((resolve, reject) => {
		const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Key vault read failed"));
	}));
}
function idbSet(key, value) {
	return openDb().then((db) => new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).put(value, key);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Key vault write failed"));
	}));
}
function idbDel(key) {
	return openDb().then((db) => new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).delete(key);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Key vault delete failed"));
	}));
}
function idbKeys() {
	return openDb().then((db) => new Promise((resolve, reject) => {
		const req = db.transaction(STORE, "readonly").objectStore(STORE).getAllKeys();
		req.onsuccess = () => resolve(req.result.map(String));
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Key vault list failed"));
	}));
}
async function wrappingKey() {
	const existing = await idbGet("wrapping-key");
	if (existing) return existing;
	const key = await crypto.subtle.generateKey({
		name: "AES-GCM",
		length: 256
	}, false, ["encrypt", "decrypt"]);
	await idbSet("wrapping-key", key);
	return key;
}
function toB64(bytes) {
	let s = "";
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s);
}
function publicIdFrom(bytes) {
	return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase().replace(/(.{4})/g, "$1 ").trim();
}
function toMeta(sealed) {
	return {
		deviceId: sealed.deviceId,
		publicId: sealed.publicId,
		createdAt: sealed.createdAt,
		present: sealed.present
	};
}
async function listKeys() {
	const keys = await idbKeys();
	const metas = [];
	for (const key of keys) {
		if (!key.startsWith("device:")) continue;
		const sealed = await idbGet(key);
		if (sealed) metas.push(toMeta(sealed));
	}
	metas.sort((a, b) => b.createdAt - a.createdAt);
	return metas;
}
/** 256 random bits, sealed with a non-extractable AES-GCM wrapping key. */
async function sealKey(deviceId) {
	const raw = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32));
	try {
		const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
		const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
		const wrap = await wrappingKey();
		const cipher = new Uint8Array(await crypto.subtle.encrypt({
			name: "AES-GCM",
			iv
		}, wrap, raw));
		const sealed = {
			deviceId,
			publicId: publicIdFrom(digest.slice(0, 8)),
			createdAt: Date.now(),
			present: {
				bluetooth: true,
				uwb: true,
				nfc: true
			},
			iv: toB64(iv),
			ciphertext: toB64(cipher)
		};
		await idbSet(`device:${deviceId}`, sealed);
		return toMeta(sealed);
	} finally {
		raw.fill(0);
	}
}
async function dropKey(deviceId) {
	await idbDel(`device:${deviceId}`);
}
async function setPresent(deviceId, radio, on) {
	const sealed = await idbGet(`device:${deviceId}`);
	if (!sealed) return null;
	sealed.present = {
		...sealed.present,
		[radio]: on
	};
	await idbSet(`device:${deviceId}`, sealed);
	return toMeta(sealed);
}
async function toggleLiveScan() {
	if (useRange.getState().scanning) {
		await stopLeScan();
		await stopUltrasonic();
		useRange.getState().setUltra({ listening: false });
		useRange.getState().toggleScan();
		return;
	}
	useRange.getState().toggleScan();
	try {
		if (await startLeScan((device, rssi) => {
			rememberDevice(device);
			const seed = makeRealDevice(device.id, device.name, typeof rssi === "number" ? rssi : -70);
			const state = useRange.getState();
			if (!state.extras.some((item) => item.id === seed.id)) state.addExtra(seed);
			if (typeof rssi === "number") useRange.getState().setRssi(seed.id, rssi);
		})) useRange.getState().log("Listening for Bluetooth advertisements");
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
async function armHandsFree() {
	const ids = useRange.getState().handsFreeIds;
	if (ids.length === 0) return;
	if (await watchApproach(ids.map((id) => id.startsWith("ble:") ? id.slice(4) : id), (rawId, rssi) => useRange.getState().setRssi(`ble:${rawId}`, rssi)) === 0) useRange.getState().log("Hands-free is armed. Add the device from Scan once so this phone can hear it in your pocket.");
}
async function toggleMic() {
	if (useRange.getState().ultra.listening) {
		await stopUltrasonic();
		useRange.getState().setUltra({
			listening: false,
			error: null
		});
		return;
	}
	try {
		await listenUltrasonic((frame) => {
			useRange.getState().setUltra({
				listening: true,
				error: null,
				...frame
			});
		});
	} catch (err) {
		useRange.getState().setUltra({
			listening: false,
			error: err instanceof Error ? err.message : "Microphone blocked"
		});
	}
}
var InstallContext = (0, import_react.createContext)({
	prompt: null,
	standalone: false,
	install: async () => {}
});
var buttonVariants = cva("inline-flex touch-manipulation items-center justify-center gap-2 font-medium transition-[transform,background-color,opacity,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40 active:scale-95", {
	variants: {
		variant: {
			primary: "bg-accent text-accent-fg",
			ghost: "border border-border bg-surface text-fg",
			quiet: "bg-surface-2 text-fg",
			ok: "border border-ok bg-transparent text-ok"
		},
		size: {
			md: "h-12 rounded-md px-4 text-sm",
			lg: "h-12 w-full rounded-lg px-4 text-sm",
			icon: "size-12 rounded-full"
		}
	},
	defaultVariants: {
		variant: "ghost",
		size: "md"
	}
});
function Button({ className, variant, size, type = "button", ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type,
		className: cn(buttonVariants({
			variant,
			size
		}), className),
		...props
	});
}
function useField() {
	const extras = useRange((s) => s.extras);
	const live = useRange((s) => s.live);
	const locked = useRange((s) => s.locked);
	const savedIds = useRange((s) => s.savedIds);
	return (0, import_react.useMemo)(() => {
		return extras.map((device) => ({
			...device,
			rssi: live[device.id]?.rssi ?? device.rssi,
			history: live[device.id]?.history ?? seedHistory(device.rssi, 0),
			locked: locked[device.id] ?? false,
			saved: savedIds.includes(device.id)
		})).sort((a, b) => b.rssi - a.rssi);
	}, [
		extras,
		live,
		locked,
		savedIds
	]);
}
function matchesRadio(device, radio) {
	if (radio === "all" || radio === "ultrasonic" || radio === "vhf") return true;
	return device.radios.includes(radio);
}
function useVisible() {
	const devices = useField();
	const radio = useRange((s) => s.radio);
	const kind = useRange((s) => s.kind);
	const query = useRange((s) => s.query);
	const namedOnly = useRange((s) => s.namedOnly);
	return (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return devices.filter((device) => {
			if (radio !== "ultrasonic" && radio !== "vhf" && !matchesRadio(device, radio)) return false;
			if (radio === "ultrasonic" || radio === "vhf") return false;
			if (kind !== "all" && device.kind !== kind) return false;
			if (namedOnly && device.name === "Unnamed radio") return false;
			if (!q) return true;
			return device.name.toLowerCase().includes(q) || device.address.toLowerCase().includes(q);
		});
	}, [
		devices,
		radio,
		kind,
		query,
		namedOnly
	]);
}
function useKindCounts() {
	const devices = useField();
	const radio = useRange((s) => s.radio);
	return (0, import_react.useMemo)(() => {
		const pool = radio === "ultrasonic" || radio === "vhf" ? devices : devices.filter((device) => matchesRadio(device, radio));
		const counts = {
			phone: 0,
			audio: 0,
			lock: 0,
			wearable: 0,
			computer: 0,
			tag: 0
		};
		for (const device of pool) counts[device.kind] += 1;
		return {
			total: pool.length,
			counts
		};
	}, [devices, radio]);
}
function passesKind(kind, filter) {
	return filter === "all" || filter === kind;
}
var KIND_ICON = {
	phone: Smartphone,
	audio: Headphones,
	lock: Lock,
	wearable: Watch,
	computer: Laptop,
	tag: Tag
};
function KindIcon({ kind, className }) {
	const Icon = KIND_ICON[kind];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
		className,
		"aria-hidden": "true"
	});
}
function Bars({ rssi }) {
	const level = signalBars(rssi);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "flex items-end gap-0.5",
		"aria-label": `${level} of 4 bars`,
		children: [
			"h-1.5",
			"h-2.5",
			"h-3.5",
			"h-4"
		].map((height, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("w-1 rounded-sm", height, index < level ? "bg-accent" : "bg-border") }, height))
	});
}
var RADIO_CHIPS = [
	{
		id: "all",
		label: "All radios",
		icon: LayoutGrid
	},
	{
		id: "bluetooth",
		label: "Bluetooth",
		icon: Bluetooth
	},
	{
		id: "uwb",
		label: "UWB",
		icon: Radius
	},
	{
		id: "nfc",
		label: "NFC",
		icon: Nfc
	},
	{
		id: "ultrasonic",
		label: "25–33 kHz",
		icon: Waves
	},
	{
		id: "vhf",
		label: "156–162",
		icon: Radio
	}
];
var KIND_CHIPS = [
	{
		id: "all",
		label: "All",
		icon: LayoutGrid
	},
	{
		id: "phone",
		label: "Phones",
		icon: Smartphone
	},
	{
		id: "audio",
		label: "Audio",
		icon: Headphones
	},
	{
		id: "wearable",
		label: "Wearables",
		icon: Watch
	},
	{
		id: "lock",
		label: "Locks",
		icon: Lock
	},
	{
		id: "tag",
		label: "Tags",
		icon: Tag
	},
	{
		id: "computer",
		label: "Computers",
		icon: Laptop
	}
];
function RadioChips() {
	const radio = useRange((s) => s.radio);
	const setRadio = useRange((s) => s.setRadio);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "chip-row",
		role: "tablist",
		"aria-label": "Radio band",
		children: RADIO_CHIPS.map((chip) => {
			const Icon = chip.icon;
			const on = radio === chip.id;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				role: "tab",
				"aria-selected": on,
				variant: on ? "primary" : "ghost",
				className: "h-11 shrink-0 rounded-full px-4",
				onClick: () => setRadio(chip.id),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
					className: "size-4",
					"aria-hidden": "true"
				}), chip.label]
			}, chip.id);
		})
	});
}
function KindChips({ compact = false }) {
	const kind = useRange((s) => s.kind);
	const setKind = useRange((s) => s.setKind);
	const { total, counts } = useKindCounts();
	const chips = compact ? KIND_CHIPS.filter((chip) => [
		"all",
		"phone",
		"audio",
		"wearable",
		"lock"
	].includes(chip.id)) : KIND_CHIPS;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "chip-row",
		role: "tablist",
		"aria-label": "Device type",
		children: chips.map((chip) => {
			const Icon = chip.icon;
			const on = kind === chip.id;
			const count = chip.id === "all" ? total : counts[chip.id];
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				role: "tab",
				"aria-selected": on,
				variant: on ? "primary" : "ghost",
				className: "h-11 shrink-0 rounded-full px-4",
				onClick: () => setKind(chip.id),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
						className: "size-4",
						"aria-hidden": "true"
					}),
					chip.label,
					" ",
					count
				]
			}, chip.id);
		})
	});
}
function PageHeader({ title, subtitle, showStop = false }) {
	const banner = useRange((s) => s.banner);
	const scanning = useRange((s) => s.scanning);
	const openSheet = useRange((s) => s.openSheet);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "flex items-start justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-3xl font-semibold tracking-tight",
					children: title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: subtitle
				}),
				banner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-accent-text",
					role: "status",
					children: banner
				}) : null
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "icon",
				variant: "ghost",
				"aria-label": "Activity history",
				onClick: () => openSheet(true),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-5" })
			}), showStop ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				className: "h-12 rounded-full px-4",
				onClick: () => void toggleLiveScan(),
				children: [scanning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, {
					className: "size-3 fill-accent text-accent",
					"aria-hidden": "true"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "size-2 rounded-full bg-accent",
					"aria-hidden": "true"
				}), scanning ? "Stop" : "Scan"]
			}) : null]
		})]
	});
}
function SearchRow() {
	const query = useRange((s) => s.query);
	const setQuery = useRange((s) => s.setQuery);
	const namedOnly = useRange((s) => s.namedOnly);
	const toggleNamed = useRange((s) => s.toggleNamed);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
			className: "flex h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
					className: "size-4 shrink-0 text-subtle",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only",
					children: "Search name or address"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: query,
					onChange: (event) => setQuery(event.target.value),
					placeholder: "Search name or address",
					className: "w-full bg-transparent text-sm text-fg outline-none"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			variant: namedOnly ? "primary" : "ghost",
			className: "h-12 shrink-0 rounded-lg px-4",
			"aria-pressed": namedOnly,
			onClick: toggleNamed,
			children: "Named"
		})]
	});
}
function ActivitySheet() {
	const open = useRange((s) => s.sheet);
	const activity = useRange((s) => s.activity);
	const openSheet = useRange((s) => s.openSheet);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-30 flex items-end justify-center bg-bg/80",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "activity-title",
		onClick: () => openSheet(false),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-h-[80dvh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-border bg-surface px-4 pt-4 pb-10",
			onClick: (event) => event.stopPropagation(),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "activity-title",
					className: "text-xl font-semibold tracking-tight",
					children: "Activity"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "quiet",
					className: "h-10 rounded-full px-4",
					onClick: () => openSheet(false),
					children: "Close"
				})]
			}), activity.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "No activity yet. Lock a device or issue a key."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-2",
				children: activity.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "rounded-lg bg-bg px-3 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-fg",
						children: item.text
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 font-mono text-xs text-subtle",
						children: format(item.at, "MMM d, h:mm a")
					})]
				}, item.id))
			})]
		})
	});
}
var NAV = [
	{
		id: "scan",
		label: "Scan",
		icon: Bluetooth
	},
	{
		id: "radar",
		label: "Radar",
		icon: Radar
	},
	{
		id: "keys",
		label: "Keys",
		icon: KeyRound
	},
	{
		id: "saved",
		label: "Saved",
		icon: Bookmark
	},
	{
		id: "guide",
		label: "Guide",
		icon: BookOpen
	}
];
function kindLabel(kind) {
	return KIND_LABEL[kind];
}
function GuideView() {
	const install = (0, import_react.useContext)(InstallContext);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Guide",
				subtitle: "What this phone can actually do"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-border bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-medium",
						children: "Install on Android"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Range installs from Chrome onto your home screen. It is not a separate APK. A sideloaded file cannot add a marine radio the phone does not have, and Chrome is what can ask for Bluetooth, the microphone, and NFC."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
						className: "mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-fg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Open Range in Chrome on the phone." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Use the browser menu, then Install app or Add to Home screen." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Open it from the home screen. It runs full screen." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Allow Bluetooth to add a real device, the mic for 25–33 kHz, and NFC to present a key." })
						]
					}),
					install.standalone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-ok",
						children: "This copy is already installed."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "mt-4 h-12 w-full rounded-md",
						variant: "primary",
						disabled: !install.prompt,
						onClick: () => void install.install(),
						children: install.prompt ? "Install" : "Install from the Chrome menu"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-border bg-surface p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Bands"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-3 flex flex-col gap-3 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "font-medium",
							children: "2.402–2.480 GHz · Bluetooth"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-muted",
							children: "Real Bluetooth and BLE. Android Chrome can open a device chooser and connect. RSSI becomes distance with path loss, exponent 2.2, −59 dBm at one meter."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "font-medium",
							children: "25–33 kHz · ultrasonic"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-muted",
							children: "Not a Bluetooth band. The mic meter watches 18–24 kHz, which is as high as a normal 48 kHz recording can go. 25–33 kHz is metered only if the stream is 96 kHz."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "font-medium",
							children: "156–162 MHz · marine VHF"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "text-muted",
							children: "Channel 16 is 156.800 MHz, the distress and calling channel. This phone cannot receive it. The chart is a reference. Range does not transmit, and it will not place a distress call."
						})] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-border bg-surface p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Hands-free unlock"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Save a device, then turn on hands-free. Bluetooth finds it. Two readings inside about 2 m unlock it. Three readings past about 8 m lock it again. A car key does the same approach over Bluetooth, then measures the exact distance with ultra-wideband. A website cannot open that radio, so Range uses the Bluetooth reading for the distance check. Add the device from Scan once, in Chrome on Android, or the phone cannot hear it from your pocket."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-border bg-surface p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Locate, connect, lock"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Closer to the radar center means a stronger reading. Tap a dot or the icon on a card to connect. Lock and Unlock mark your key state on this phone. They do not remotely bolt a phone or speaker unless that device accepts your key. Saved keeps a locator bar and a short history."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-border bg-surface p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Digital keys"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Issuing a key draws 256 random bits and seals them with AES-GCM under a wrapping key that is not extractable and stays in this browser. The screen shows a public id, the first eight bytes of a SHA-256 fingerprint. Bluetooth and NFC only carry that id. Ultra-wideband ranging is not available to a website, so hands-free distance comes from Bluetooth. NFC can write the public id to a tag in Android Chrome."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Details, {
				title: "Pairing and bonding",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "BLE pairing is how two devices create shared secret keys. The Security Manager Protocol does it after a connection exists." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2",
					children: "Pairing encrypts the current link. Bonding stores the keys, especially the long-term key and the identity resolving key, so the next connection can encrypt without the full ceremony. Every bond was paired. Not every pairing becomes a bond."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Details, {
				title: "Legacy pairing and LE Secure Connections",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Devices negotiate with the SC bit. If both sides support Secure Connections, that is used." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 grid gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compare, {
						title: "LE Legacy · Bluetooth 4.0 / 4.1",
						lines: [
							"Temporary key becomes a short-term key",
							"Weak against a passive listener, especially Just Works",
							"One side generates the long-term key and sends it",
							"No numeric comparison",
							"Tops out at security level 3"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compare, {
						title: "LE Secure Connections · Bluetooth 4.2+",
						lines: [
							"P-256 elliptic-curve Diffie-Hellman",
							"Both sides compute the long-term key; it is not sent",
							"Passive eavesdropping is not practical",
							"Numeric comparison is available",
							"Level 4 when the method also authenticates"
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Details, {
				title: "Three phases",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "flex list-decimal flex-col gap-2 pl-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Feature exchange, still in the clear. I/O capability, bonding, man-in-the-middle protection, Secure Connections, out-of-band data, key size (usually 16 bytes), and which keys to distribute." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Authentication and key generation with the association method the capabilities picked. The link is then encrypted." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Optional key distribution on the encrypted link. Identity key for private addresses, signing key, and on legacy pairing the long-term key. Stored if bonding was requested." })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Details, {
				title: "Association methods",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "flex flex-col gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-fg",
							children: "Just Works."
						}), " No real check of the peer. The link is encrypted. Secure Connections still uses elliptic-curve agreement, so a passive listener learns less, but an active attacker in the middle is not stopped."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-fg",
							children: "Passkey entry."
						}), " A 6-digit number is shown on one side and typed on the other. Authenticated. Only about 20 bits. Stronger under Secure Connections than under legacy pairing."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-fg",
							children: "Numeric comparison."
						}), " Secure Connections only. Both sides show a 6-digit number and you confirm they match. An active attacker cannot force both screens to agree."] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-fg",
							children: "Out of band."
						}), " The secret moves on a second path, such as NFC or a QR code. Only as strong as that path."] })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Details, {
				title: "Security levels",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "flex flex-col gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Level 1 · no encryption and no authentication." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Level 2 · encrypted, not authenticated. Typical of Just Works." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Level 3 · authenticated legacy pairing with encryption." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Level 4 · authenticated LE Secure Connections with encryption." })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2",
					children: "A protected characteristic can demand a minimum level. Reading it is often what starts pairing. On Android the system shows the prompts and stores the bond. Resolvable private addresses depend on the identity key from bonding."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Details, {
				title: "What to avoid",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "flex list-disc flex-col gap-2 pl-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Staying on legacy pairing when both sides can do Secure Connections." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "A passkey printed on the device or stuck at 000000." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Just Works for anything you would mind an impostor reading." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Treating this app’s Lock button as a remote deadbolt. It marks your key." })
					]
				})
			})
		]
	});
}
function Details({ title, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
		className: "rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
			className: "cursor-pointer text-base font-medium text-fg",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3",
			children
		})]
	});
}
function Compare({ title, lines }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg bg-bg px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
			className: "text-sm font-medium text-fg",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-2 flex flex-col gap-1",
			children: lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: line }, line))
		})]
	});
}
var RADIOS = [
	"bluetooth",
	"uwb",
	"nfc"
];
function KeysView() {
	const keys = useRange((s) => s.keys);
	const ready = useRange((s) => s.vaultReady);
	const error = useRange((s) => s.vaultError);
	const activity = useRange((s) => s.activity);
	const devices = useField();
	const issued = new Set(keys.map((key) => key.deviceId));
	const open = devices.filter((device) => !issued.has(device.id));
	const latest = activity[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Keys",
				subtitle: "Encrypted keys over Bluetooth, UWB, and NFC"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-lg bg-accent-dim px-4 py-3 text-sm leading-snug text-accent-text",
				children: "Each key is 256 random bits, sealed with AES-GCM. The wrapping key never leaves this phone. Bluetooth, UWB, and NFC only present the public id."
			}),
			!ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "Opening the key vault…"
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-danger",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-3",
				children: keys.map((key) => {
					const device = devices.find((item) => item.id === key.deviceId);
					if (!device) return null;
					const meters = distanceMeters(device.rssi);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-xl border border-border bg-surface p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex size-11 items-center justify-center rounded-md bg-surface-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, {
										kind: device.kind,
										className: "size-5"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "truncate text-base font-medium",
										children: device.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-xs tracking-wide text-muted",
										children: key.publicId
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-3 text-sm text-muted",
								children: ["Sealed ", format(key.createdAt, "MMM d, h:mm a")]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: device.radios.includes("uwb") ? `UWB range ${formatCm(meters)} · Bluetooth ${device.rssi} dBm` : `Bluetooth ${device.rssi} dBm · ~${meters.toFixed(1)} m on a clear line`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 grid grid-cols-3 gap-2",
								children: RADIOS.map((radio) => {
									const on = key.present[radio];
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: on ? "primary" : "quiet",
										className: "h-12 rounded-md px-2",
										"aria-pressed": on,
										onClick: () => void present(key, radio, device.name, device.rssi),
										children: radio === "bluetooth" ? "Bluetooth" : radio === "uwb" ? "UWB" : "NFC"
									}, radio);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								className: "mt-3 h-11 w-full rounded-md",
								onClick: () => void revoke(key.deviceId),
								children: "Revoke on this phone"
							})
						]
					}, key.deviceId);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xs tracking-wide text-subtle uppercase",
				children: "Issue a key"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 flex flex-col gap-2",
				children: open.map((device) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "flex size-11 items-center justify-center rounded-md bg-surface-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, {
								kind: device.kind,
								className: "size-5"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-sm font-medium",
								children: device.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "block text-xs text-muted",
								children: [
									device.radios.map((radio) => radio === "bluetooth" ? "Bluetooth" : radio.toUpperCase()).join(" · "),
									" · ",
									kindLabel(device.kind)
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon",
							variant: "quiet",
							"aria-label": `Issue a key for ${device.name}`,
							disabled: !ready || Boolean(error),
							onClick: () => void issue(device.id),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-5" })
						})
					]
				}, device.id))
			})] }),
			latest ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: cn("rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted"),
				children: latest.text
			}) : null
		]
	});
}
async function issue(deviceId) {
	try {
		const key = await sealKey(deviceId);
		useRange.getState().upsertKey(key);
	} catch (err) {
		useRange.getState().log(err instanceof Error ? err.message : "Could not seal a key");
	}
}
async function revoke(deviceId) {
	try {
		await dropKey(deviceId);
		useRange.getState().removeKey(deviceId);
	} catch (err) {
		useRange.getState().log(err instanceof Error ? err.message : "Could not revoke the key");
	}
}
async function present(key, radio, name, rssi) {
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
function label(radio) {
	if (radio === "bluetooth") return "Bluetooth";
	if (radio === "uwb") return "UWB";
	return "NFC";
}
function RadarView() {
	const radio = useRange((s) => s.radio);
	const kind = useRange((s) => s.kind);
	const setRadio = useRange((s) => s.setRadio);
	const ultra = useRange((s) => s.ultra);
	const connectedId = useRange((s) => s.connectedId);
	const disconnect = useRange((s) => s.disconnect);
	const connect = useRange((s) => s.connect);
	const field = useField();
	const plotBands = radio === "all" || radio === "bluetooth" || radio === "uwb" || radio === "nfc";
	const devices = plotBands ? field.filter((device) => matchesRadio(device, radio) && passesKind(device.kind, kind)) : [];
	const connected = field.find((device) => device.id === connectedId) ?? null;
	const showMic = radio !== "vhf" && ultra.listening && ultra.edgeDb > -70;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 flex flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Radar",
				subtitle: "Closer to center = stronger signal",
				showStop: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindChips, { compact: true }),
			!plotBands ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted",
				children: [radio === "vhf" ? "156–162 MHz is not on this radar. The phone has no VHF receiver, so Channel 16 is not drawn as a live contact." : "25–33 kHz is a microphone reading, not a Bluetooth dot. Listen on Scan, then a tone strong enough to meter shows here.", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "ml-2 text-accent-text",
					onClick: () => setRadio("all"),
					children: "Show devices"
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mx-auto aspect-square w-full max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
						viewBox: "0 0 100 100",
						className: "absolute inset-0 size-full text-border",
						"aria-hidden": "true",
						children: [[
							18,
							32,
							46
						].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
							cx: "50",
							cy: "50",
							r,
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "0.4"
						}, r)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M50 4 V96 M4 50 H96",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "0.4"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "radar-sweep pointer-events-none absolute inset-[4%] rounded-full" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent",
						"aria-hidden": "true"
					}),
					devices.map((device) => {
						const spot = place(device.angle, device.rssi);
						const on = connectedId === device.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-surface-2 text-fg " + (on ? "border-accent" : "border-border"),
							style: spot,
							"aria-label": `${device.name}, ${device.rssi} dBm`,
							"aria-pressed": on,
							onClick: () => on ? disconnect() : connect(device.id),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, {
								kind: device.kind,
								className: "size-5"
							})
						}, device.id);
					}),
					showMic ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "absolute z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent",
						style: place(0, clamp(ultra.edgeDb - 20, -88, -48)),
						title: "Microphone edge"
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-center text-sm text-muted",
					children: [
						devices.length,
						" ",
						devices.length === 1 ? "device" : "devices",
						" · tap a dot"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: connected ? "ok" : "ghost",
					className: "h-11 rounded-lg px-5",
					disabled: !connected,
					onClick: () => disconnect(),
					children: connected ? "Connected" : "No link"
				})]
			})
		]
	});
}
function place(angle, rssi) {
	const radius = 40 - clamp((rssi - -92) / 50, 0, 1) * 28;
	return {
		left: `${50 + Math.sin(angle) * radius}%`,
		top: `${50 - Math.cos(angle) * radius}%`
	};
}
function SavedView() {
	const saved = useField().filter((device) => device.saved);
	const handsFreeIds = useRange((s) => s.handsFreeIds);
	const openSheet = useRange((s) => s.openSheet);
	const [picked, setPicked] = (0, import_react.useState)(null);
	const openId = picked === "closed" ? null : picked ?? saved[0]?.id ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Saved",
				subtitle: "Saved devices, locator, and hands-free unlock"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "lg",
				onClick: () => openSheet(true),
				children: "Activity history"
			}),
			saved.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-xl border border-border bg-surface px-4 py-6 text-sm text-muted",
				children: "Nothing saved. Save a device from Scan and the locator stays here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "flex flex-col gap-3",
				children: saved.map((device) => {
					const open = device.id === openId;
					const meters = distanceMeters(device.rssi);
					const armed = handsFreeIds.includes(device.id);
					const phrase = approachPhrase(device.rssi, armed, device.locked);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-xl border border-border bg-surface p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "flex w-full items-start gap-3 text-left",
							"aria-expanded": open,
							onClick: () => setPicked(open ? "closed" : device.id),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, {
									kind: device.kind,
									className: "size-5"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate text-base font-medium",
										children: device.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bars, { rssi: device.rssi })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-1 flex items-end justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs tracking-wide text-subtle uppercase",
										children: [kindLabel(device.kind), phrase ? ` · ${phrase}` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-sm tabular-nums",
										children: [device.rssi, " dBm"]
									})]
								})]
							})]
						}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 rounded-lg bg-bg p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "Signal locator · closer when the bar grows"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 flex items-end gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-5xl font-medium tabular-nums tracking-tight",
										children: device.rssi
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pb-2 text-lg text-muted",
										children: "dBm"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-muted",
									children: [
										"~",
										formatDistance(meters),
										" · ",
										bearing(device.angle)
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 h-2 overflow-hidden rounded-full bg-surface-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full rounded-full bg-accent",
										style: { width: `${strengthPct(device.rssi)}%` }
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-3 flex h-16 items-end gap-1",
									"aria-hidden": "true",
									children: device.history.map((sample, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "flex-1 rounded-sm bg-accent",
										style: { height: `${Math.max(12, strengthPct(sample))}%` }
									}, `${device.id}-${index}`))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 text-sm text-muted",
									children: "Hands-free listens over Bluetooth. Two readings inside about 2 m unlock. Three readings past about 8 m lock it again. A car then checks that distance with ultra-wideband. This browser cannot open that radio, so the distance is the Bluetooth reading, not a UWB range."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: armed ? "primary" : "ghost",
									className: "mt-3 h-12 w-full rounded-md",
									"aria-pressed": armed,
									onClick: () => {
										useRange.getState().toggleHandsFree(device.id);
										armHandsFree();
									},
									children: armed ? "Hands-free on" : "Turn on hands-free unlock"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									className: "mt-4 h-11 w-full rounded-md",
									onClick: () => useRange.getState().toggleSaved(device.id),
									children: "Remove from saved"
								})
							]
						}) : null]
					}, device.id);
				})
			})
		]
	});
}
function ScanView() {
	const scanning = useRange((s) => s.scanning);
	const radio = useRange((s) => s.radio);
	const visible = useVisible();
	const all = useField();
	const found = radio === "vhf" ? VHF_CHANNELS.length : radio === "ultrasonic" ? 1 : visible.length;
	const subtitle = !scanning ? `Paused · ${found} in view` : radio === "vhf" ? "Marine VHF 156–162 MHz · chart only" : radio === "ultrasonic" ? "25–33 kHz · microphone, not Bluetooth" : `Scanning 2.4 GHz Bluetooth · ${all.length} found`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-4 flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Scan",
				subtitle,
				showStop: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "lg",
				onClick: () => void addNearby(),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bluetooth, {
					className: "size-4",
					"aria-hidden": "true"
				}), "Add nearby Bluetooth device"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchRow, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RadioChips, {}),
			radio === "vhf" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VhfList, {}) : radio === "ultrasonic" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UltraPanel, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindChips, {}),
				radio === "all" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BandShortcuts, {}) : null,
				radio === "uwb" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "UWB distance here is estimated from the Bluetooth reading. The browser cannot open the UWB radio."
				}) : null,
				radio === "nfc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "NFC is a tap, not a scan. Present a key from the Keys tab with the tag against the phone."
				}) : null,
				visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-xl border border-border bg-surface px-4 py-6 text-sm text-muted",
					children: all.length === 0 ? "No devices yet. Add a nearby Bluetooth device." : "Nothing in this filter. Clear search or switch band."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "flex flex-col gap-3",
					children: visible.map((device) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeviceCard, { device }) }, device.id))
				})
			] })
		]
	});
}
function BandShortcuts() {
	const setRadio = useRange((s) => s.setRadio);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-2 gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setRadio("ultrasonic"),
			className: "rounded-lg border border-border bg-surface px-3 py-3 text-left",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Waves, {
					className: "mb-2 size-4 text-accent",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-sm font-medium",
					children: "25–33 kHz"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-xs text-muted",
					children: "Ultrasonic · microphone"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setRadio("vhf"),
			className: "rounded-lg border border-border bg-surface px-3 py-3 text-left",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, {
					className: "mb-2 size-4 text-accent",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-sm font-medium",
					children: "156.800 MHz"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-xs text-muted",
					children: "Channel 16 · chart only"
				})
			]
		})]
	});
}
function DeviceCard({ device }) {
	const battery = useRange((s) => s.battery[device.id]);
	const connected = useRange((s) => s.connectedId === device.id);
	const handsFree = useRange((s) => s.handsFreeIds.includes(device.id));
	const meters = distanceMeters(device.rssi);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "rounded-xl border border-border bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: cn("flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-2", connected ? "text-accent" : "text-fg"),
					"aria-label": connected ? `Disconnect ${device.name}` : `Connect ${device.name}`,
					"aria-pressed": connected,
					onClick: () => void toggleConnect(device),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, {
						kind: device.kind,
						className: "size-5"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "truncate text-base font-medium",
								children: device.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bars, { rssi: device.rssi })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate font-mono text-xs text-muted",
							children: device.address
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-1 flex items-end justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs tracking-wide text-subtle uppercase",
								children: [
									kindLabel(device.kind),
									device.real ? " · live" : "",
									handsFree ? " · hands-free" : "",
									battery != null ? ` · ${battery}%` : "",
									connected ? " · connected" : ""
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "shrink-0 text-right",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "block text-sm tabular-nums text-fg",
									children: [device.rssi, " dBm"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "block text-xs text-subtle",
									children: ["~", formatDistance(meters)]
								})]
							})]
						})
					]
				})]
			}),
			device.radios.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex flex-wrap gap-2",
				children: device.radios.map((radio) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "inline-flex h-8 items-center gap-1 rounded-full bg-surface-2 px-3 text-xs text-muted",
					children: radio === "bluetooth" ? "Bluetooth" : radio === "uwb" ? "UWB" : "NFC"
				}, radio))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 grid grid-cols-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: device.locked ? "quiet" : "primary",
					className: "h-12 w-full rounded-md",
					"aria-pressed": device.locked,
					onClick: () => useRange.getState().markLocked(device.id, true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
						className: "size-4",
						"aria-hidden": "true"
					}), "Lock"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: device.locked ? "primary" : "quiet",
					className: "h-12 w-full rounded-md",
					"aria-pressed": !device.locked,
					onClick: () => useRange.getState().markLocked(device.id, false),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, {
						className: "size-4",
						"aria-hidden": "true"
					}), "Unlock"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				className: "mt-2 h-11 w-full rounded-md",
				onClick: () => useRange.getState().toggleSaved(device.id),
				children: device.saved ? "Remove from saved" : "Save"
			})
		]
	});
}
async function toggleConnect(device) {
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
		watchRssi(raw, (rssi) => useRange.getState().setRssi(device.id, rssi)).catch(() => void 0);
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
		} catch {}
		watchRssi(device, (rssi) => useRange.getState().setRssi(seed.id, rssi)).catch(() => void 0);
		useRange.getState().connect(seed.id);
		armHandsFree();
	} catch (err) {
		if (err instanceof DOMException && (err.name === "NotFoundError" || err.name === "AbortError")) return;
		useRange.getState().log(err instanceof Error ? err.message : "Bluetooth chooser closed");
	}
}
function VhfList() {
	const [open, setOpen] = (0, import_react.useState)("16");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted",
			children: "Channel 16 is 156.800 MHz. A phone has no marine VHF receiver. Nothing here is a live carrier, and Range will not transmit."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "flex flex-col gap-2",
			children: VHF_CHANNELS.map((channel) => {
				const on = open === channel.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-expanded": on,
					onClick: () => setOpen(on ? "" : channel.id),
					className: cn("w-full rounded-xl border bg-surface px-4 py-3 text-left", channel.id === "16" ? "border-accent" : "border-border"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-baseline justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-base font-medium",
								children: ["Channel ", channel.channel]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-sm tabular-nums text-accent-text",
								children: [channel.mhz, " MHz"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 block text-sm text-muted",
							children: channel.use
						}),
						on ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-2 block text-sm text-fg",
							children: channel.note
						}) : null
					]
				}) }, channel.id);
			})
		})]
	});
}
function UltraPanel() {
	const ultra = useRange((s) => s.ultra);
	const scanning = useRange((s) => s.scanning);
	const level = ultra.bandDb ?? ultra.edgeDb;
	const pct = Math.max(4, Math.min(100, level + 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border border-border bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-medium",
				children: "25–33 kHz"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "This is not Bluetooth. Bluetooth is 2.402–2.480 GHz. 25–33 kHz is ultrasound. Most phone mics and a 48 kHz recording stop at 24 kHz, so the slice you named is usually above what the mic can store. This meter watches 18–24 kHz, and the real 25–33 kHz slice only if the browser opens a 96 kHz stream."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 font-mono text-3xl font-medium tabular-nums",
				children: ultra.listening ? `${level} dB` : "—"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-subtle",
				children: ultra.listening ? ultra.bandDb == null ? `Sample rate ${ultra.sampleRate} Hz · 25–33 kHz not in this stream · showing 18–24 kHz` : `Sample rate ${ultra.sampleRate} Hz · metering 25–33 kHz` : "Relative mic level, not radio dBm"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 h-2 overflow-hidden rounded-full bg-surface-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full rounded-full bg-accent",
					style: { width: ultra.listening ? `${pct}%` : "0%" }
				})
			}),
			ultra.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-danger",
				children: ultra.error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "mt-4 h-12 w-full rounded-md",
				variant: ultra.listening ? "quiet" : "primary",
				disabled: !scanning,
				onClick: () => void toggleMic(),
				children: ultra.listening ? "Stop listening" : "Listen on microphone"
			}),
			!scanning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-xs text-subtle",
				children: "Start scan to open the microphone."
			}) : null
		]
	});
}
var bootPromise = null;
function bootVault() {
	if (bootPromise) return bootPromise;
	bootPromise = (async () => {
		try {
			await useRange.persist.rehydrate();
		} catch {}
		try {
			const keys = await listKeys();
			useRange.getState().setKeys(keys);
			useRange.getState().setVault({
				ready: true,
				error: null
			});
		} catch (err) {
			useRange.getState().setVault({
				ready: true,
				error: err instanceof Error ? err.message : "Key vault unavailable in this view"
			});
		}
	})();
	return bootPromise;
}
function RangeApp() {
	const tab = useRange((s) => s.tab);
	const setTab = useRange((s) => s.setTab);
	const [prompt, setPrompt] = (0, import_react.useState)(null);
	const [standalone, setStandalone] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const timer = window.setInterval(() => useRange.getState().tick(), 900);
		const onPrompt = (event) => {
			event.preventDefault();
			setPrompt(event);
		};
		window.addEventListener("beforeinstallprompt", onPrompt);
		setStandalone(isStandalone());
		(async () => {
			await bootVault();
			const devices = await grantedDevices();
			for (const device of devices) {
				rememberDevice(device);
				useRange.getState().addExtra(makeRealDevice(device.id, device.name));
			}
			await armHandsFree();
		})();
		return () => {
			window.clearInterval(timer);
			window.removeEventListener("beforeinstallprompt", onPrompt);
		};
	}, []);
	const install = async () => {
		if (!prompt) return;
		await prompt.prompt();
		if ((await prompt.userChoice).outcome === "accepted") setPrompt(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InstallContext.Provider, {
		value: {
			prompt,
			standalone,
			install
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-h-dvh bg-bg text-fg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "pt-safe mx-auto w-full max-w-lg px-4 pb-28",
					children: [
						tab === "scan" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanView, {}) : null,
						tab === "radar" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RadarView, {}) : null,
						tab === "keys" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeysView, {}) : null,
						tab === "saved" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SavedView, {}) : null,
						tab === "guide" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuideView, {}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					className: "fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto flex w-full max-w-lg",
						children: NAV.map((item) => {
							const Icon = item.icon;
							const on = tab === item.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: cn("flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs", on ? "text-accent" : "text-subtle"),
								"aria-current": on ? "page" : void 0,
								onClick: () => setTab(item.id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									className: "size-5",
									"aria-hidden": "true"
								}), item.label]
							}, item.id);
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivitySheet, {})
			]
		})
	});
}
var SplitComponent = RangeApp;
//#endregion
export { SplitComponent as component };
