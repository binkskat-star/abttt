import { createContext } from "react";
import type { InstallPrompt } from "@/lib/range/radio";

export type InstallValue = {
  prompt: InstallPrompt | null;
  standalone: boolean;
  install: () => Promise<void>;
};

export const InstallContext = createContext<InstallValue>({
  prompt: null,
  standalone: false,
  install: async () => {},
});
