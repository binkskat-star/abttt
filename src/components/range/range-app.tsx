import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { grantedDevices, isStandalone, rememberDevice, type InstallPrompt } from "@/lib/range/radio";
import { makeRealDevice, useRange } from "@/lib/range/store";
import { listKeys } from "@/lib/range/vault";
import { armHandsFree } from "@/lib/range/session";
import { InstallContext } from "@/components/range/install-context";
import { ActivitySheet, NAV } from "@/components/range/parts";
import { GuideView } from "@/components/range/guide-view";
import { KeysView } from "@/components/range/keys-view";
import { RadarView } from "@/components/range/radar-view";
import { SavedView } from "@/components/range/saved-view";
import { ScanView } from "@/components/range/scan-view";

let bootPromise: Promise<void> | null = null;

function bootVault() {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    try {
      await useRange.persist.rehydrate();
    } catch {
      /* storage can be blocked; defaults still run */
    }
    try {
      const keys = await listKeys();
      useRange.getState().setKeys(keys);
      useRange.getState().setVault({ ready: true, error: null });
    } catch (err) {
      useRange.getState().setVault({
        ready: true,
        error: err instanceof Error ? err.message : "Key vault unavailable in this view",
      });
    }
  })();
  return bootPromise;
}

export function RangeApp() {
  const tab = useRange((s) => s.tab);
  const setTab = useRange((s) => s.setTab);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => useRange.getState().tick(), 900);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    setStandalone(isStandalone());
    void (async () => {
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
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") setPrompt(null);
  };

  return (
    <InstallContext.Provider value={{ prompt, standalone, install }}>
      <div className="min-h-dvh bg-bg text-fg">
        <main className="pt-safe mx-auto w-full max-w-lg px-4 pb-28">
          {tab === "scan" ? <ScanView /> : null}
          {tab === "radar" ? <RadarView /> : null}
          {tab === "keys" ? <KeysView /> : null}
          {tab === "saved" ? <SavedView /> : null}
          {tab === "guide" ? <GuideView /> : null}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex w-full max-w-lg">
            {NAV.map((item) => {
              const Icon = item.icon;
              const on = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs",
                    on ? "text-accent" : "text-subtle",
                  )}
                  aria-current={on ? "page" : undefined}
                  onClick={() => setTab(item.id)}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
        <ActivitySheet />
      </div>
    </InstallContext.Provider>
  );
}
