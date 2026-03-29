import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

type SoundEffectsContextValue = {
  enabled: boolean;
  toggleEnabled: () => void;
  setEnabled: (value: boolean) => void;
};

const SOUND_STORAGE_KEY = "finance-slip-sfx-enabled";

const SoundEffectsContext = createContext<SoundEffectsContextValue | undefined>(undefined);

function resolveInitialEnabled(): boolean {
  const stored = localStorage.getItem(SOUND_STORAGE_KEY);
  if (stored === "true") return true;
  if (stored === "false") return false;
  return true;
}

export function SoundEffectsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState<boolean>(() => resolveInitialEnabled());

  useEffect(() => {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  }, [enabled]);

  const value = useMemo<SoundEffectsContextValue>(
    () => ({
      enabled,
      setEnabled,
      toggleEnabled: () => setEnabled((prev) => !prev),
    }),
    [enabled]
  );

  return <SoundEffectsContext.Provider value={value}>{children}</SoundEffectsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSoundEffects() {
  const ctx = useContext(SoundEffectsContext);
  if (!ctx) {
    throw new Error("useSoundEffects must be used inside SoundEffectsProvider");
  }
  return ctx;
}
