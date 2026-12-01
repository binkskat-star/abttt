import {
  Bluetooth,
  Bookmark,
  BookOpen,
  Headphones,
  History,
  KeyRound,
  Laptop,
  LayoutGrid,
  Lock,
  Nfc,
  Radio,
  Radar,
  Radius,
  Search,
  Smartphone,
  Square,
  Tag,
  Watch,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  KIND_LABEL,
  signalBars,
  type Kind,
  type KindFilter,
  type RadioFilter,
  type Tab,
} from "@/lib/range/data";
import { useRange } from "@/lib/range/store";
import { toggleLiveScan } from "@/lib/range/session";
import { useKindCounts } from "@/lib/range/use-field";

const KIND_ICON: Record<Kind, LucideIcon> = {
  phone: Smartphone,
  audio: Headphones,
  lock: Lock,
  wearable: Watch,
  computer: Laptop,
  tag: Tag,
};

export function KindIcon({ kind, className }: { kind: Kind; className?: string }) {
  const Icon = KIND_ICON[kind];
  return <Icon className={className} aria-hidden="true" />;
}

export function Bars({ rssi }: { rssi: number }) {
  const level = signalBars(rssi);
  const heights = ["h-1.5", "h-2.5", "h-3.5", "h-4"];
  return (
    <span className="flex items-end gap-0.5" aria-label={`${level} of 4 bars`}>
      {heights.map((height, index) => (
        <span
          key={height}
          className={cn("w-1 rounded-sm", height, index < level ? "bg-accent" : "bg-border")}
        />
      ))}
    </span>
  );
}

const RADIO_CHIPS: { id: RadioFilter; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All radios", icon: LayoutGrid },
  { id: "bluetooth", label: "Bluetooth", icon: Bluetooth },
  { id: "uwb", label: "UWB", icon: Radius },
  { id: "nfc", label: "NFC", icon: Nfc },
  { id: "ultrasonic", label: "25–33 kHz", icon: Waves },
  { id: "vhf", label: "156–162", icon: Radio },
];

const KIND_CHIPS: { id: KindFilter; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All", icon: LayoutGrid },
  { id: "phone", label: "Phones", icon: Smartphone },
  { id: "audio", label: "Audio", icon: Headphones },
  { id: "wearable", label: "Wearables", icon: Watch },
  { id: "lock", label: "Locks", icon: Lock },
  { id: "tag", label: "Tags", icon: Tag },
  { id: "computer", label: "Computers", icon: Laptop },
];

export function RadioChips() {
  const radio = useRange((s) => s.radio);
  const setRadio = useRange((s) => s.setRadio);
  return (
    <div className="chip-row" role="tablist" aria-label="Radio band">
      {RADIO_CHIPS.map((chip) => {
        const Icon = chip.icon;
        const on = radio === chip.id;
        return (
          <Button
            key={chip.id}
            role="tab"
            aria-selected={on}
            variant={on ? "primary" : "ghost"}
            className="h-11 shrink-0 rounded-full px-4"
            onClick={() => setRadio(chip.id)}
          >
            <Icon className="size-4" aria-hidden="true" />
            {chip.label}
          </Button>
        );
      })}
    </div>
  );
}

export function KindChips({ compact = false }: { compact?: boolean }) {
  const kind = useRange((s) => s.kind);
  const setKind = useRange((s) => s.setKind);
  const { total, counts } = useKindCounts();
  const chips = compact
    ? KIND_CHIPS.filter((chip) => ["all", "phone", "audio", "wearable", "lock"].includes(chip.id))
    : KIND_CHIPS;
  return (
    <div className="chip-row" role="tablist" aria-label="Device type">
      {chips.map((chip) => {
        const Icon = chip.icon;
        const on = kind === chip.id;
        const count = chip.id === "all" ? total : counts[chip.id];
        return (
          <Button
            key={chip.id}
            role="tab"
            aria-selected={on}
            variant={on ? "primary" : "ghost"}
            className="h-11 shrink-0 rounded-full px-4"
            onClick={() => setKind(chip.id)}
          >
            <Icon className="size-4" aria-hidden="true" />
            {chip.label} {count}
          </Button>
        );
      })}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  showStop = false,
}: {
  title: string;
  subtitle: string;
  showStop?: boolean;
}) {
  const banner = useRange((s) => s.banner);
  const scanning = useRange((s) => s.scanning);
  const openSheet = useRange((s) => s.openSheet);
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">{subtitle}</p>
        {banner ? (
          <p className="mt-1 text-sm text-accent-text" role="status">
            {banner}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 gap-2">
        <Button size="icon" variant="ghost" aria-label="Activity history" onClick={() => openSheet(true)}>
          <History className="size-5" />
        </Button>
        {showStop ? (
          <Button variant="ghost" className="h-12 rounded-full px-4" onClick={() => void toggleLiveScan()}>
            {scanning ? (
              <Square className="size-3 fill-accent text-accent" aria-hidden="true" />
            ) : (
              <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            )}
            {scanning ? "Stop" : "Scan"}
          </Button>
        ) : null}
      </div>
    </header>
  );
}

export function SearchRow() {
  const query = useRange((s) => s.query);
  const setQuery = useRange((s) => s.setQuery);
  const namedOnly = useRange((s) => s.namedOnly);
  const toggleNamed = useRange((s) => s.toggleNamed);
  return (
    <div className="flex gap-2">
      <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3">
        <Search className="size-4 shrink-0 text-subtle" aria-hidden="true" />
        <span className="sr-only">Search name or address</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or address"
          className="w-full bg-transparent text-sm text-fg outline-none"
        />
      </label>
      <Button
        variant={namedOnly ? "primary" : "ghost"}
        className="h-12 shrink-0 rounded-lg px-4"
        aria-pressed={namedOnly}
        onClick={toggleNamed}
      >
        Named
      </Button>
    </div>
  );
}

export function ActivitySheet() {
  const open = useRange((s) => s.sheet);
  const activity = useRange((s) => s.activity);
  const openSheet = useRange((s) => s.openSheet);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-bg/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-title"
      onClick={() => openSheet(false)}
    >
      <div
        className="max-h-[80dvh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-border bg-surface px-4 pt-4 pb-10"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="activity-title" className="text-xl font-semibold tracking-tight">
            Activity
          </h2>
          <Button variant="quiet" className="h-10 rounded-full px-4" onClick={() => openSheet(false)}>
            Close
          </Button>
        </div>
        {activity.length === 0 ? (
          <p className="text-sm text-muted">No activity yet. Lock a device or issue a key.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {activity.map((item) => (
              <li key={item.id} className="rounded-lg bg-bg px-3 py-3">
                <p className="text-sm text-fg">{item.text}</p>
                <p className="mt-1 font-mono text-xs text-subtle">{format(item.at, "MMM d, h:mm a")}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export const NAV: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "scan", label: "Scan", icon: Bluetooth },
  { id: "radar", label: "Radar", icon: Radar },
  { id: "keys", label: "Keys", icon: KeyRound },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "guide", label: "Guide", icon: BookOpen },
];

export function kindLabel(kind: Kind) {
  return KIND_LABEL[kind];
}
