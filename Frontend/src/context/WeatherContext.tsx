import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type WeatherMode = "none" | "clear" | "storm" | "snow" | "autumn";

type WeatherContextValue = {
  weatherMode: WeatherMode;
  setWeatherMode: (value: WeatherMode) => void;
};

const WEATHER_STORAGE_KEY = "finance-slip-weather-mode";
const DEFAULT_WEATHER_MODE: WeatherMode = "none";

const WeatherContext = createContext<WeatherContextValue | undefined>(undefined);

function resolveInitialWeatherMode(): WeatherMode {
  const stored = localStorage.getItem(WEATHER_STORAGE_KEY);
  if (stored === "none" || stored === "clear" || stored === "storm" || stored === "snow" || stored === "autumn") {
    return stored;
  }
  return DEFAULT_WEATHER_MODE;
}

export function WeatherProvider({ children }: { children: ReactNode }) {
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(() => resolveInitialWeatherMode());

  useEffect(() => {
    document.documentElement.setAttribute("data-weather", weatherMode);
    localStorage.setItem(WEATHER_STORAGE_KEY, weatherMode);
  }, [weatherMode]);

  const value = useMemo<WeatherContextValue>(
    () => ({
      weatherMode,
      setWeatherMode,
    }),
    [weatherMode]
  );

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWeatherMode() {
  const ctx = useContext(WeatherContext);
  if (!ctx) {
    throw new Error("useWeatherMode must be used inside WeatherProvider");
  }
  return ctx;
}
