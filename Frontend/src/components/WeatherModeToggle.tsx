import { useEffect, useMemo, useRef, useState } from "react";
import { useWeatherMode, type WeatherMode } from "../context/WeatherContext";

type Props = {
  compact?: boolean;
};

const WEATHER_OPTIONS: Array<{ value: WeatherMode; label: string }> = [
  { value: "none", label: "Weather effects off" },
  { value: "clear", label: "Clear sky" },
  { value: "storm", label: "Storm rain" },
  { value: "snow", label: "Snow fall" },
  { value: "autumn", label: "Autumn leaves" },
];

function WeatherModeIcon({ mode, className = "h-[1.1rem] w-[1.1rem]" }: { mode: WeatherMode; className?: string }) {
  const shared = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  };

  switch (mode) {
    case "none":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="8" />
          <path d="M7 17L17 7" />
        </svg>
      );
    case "storm":
      return (
        <svg {...shared}>
          <path d="M5 15a4 4 0 0 1 .6-7.9A5.2 5.2 0 0 1 18 10a3 3 0 0 1 0 6H5Z" />
          <path d="m13 13-2 3h2l-2 3" />
        </svg>
      );
    case "snow":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 7v10M7 12h10M8.5 8.5l7 7M15.5 8.5l-7 7" />
        </svg>
      );
    case "autumn":
      return (
        <svg {...shared}>
          <path d="M18 4c-4.5 0-8 3.5-8 8 0 3 1.8 5.4 4 7.2 0-2.3.3-4.4 1.7-5.8 1.3-1.3 3.2-1.8 4.3-1.8V4Z" />
          <path d="M9 20c1.5-1.2 2.3-2.4 2.7-4" />
        </svg>
      );
    case "clear":
    default:
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.3M12 19.2v2.3M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6" />
        </svg>
      );
  }
}

export default function WeatherModeToggle({ compact = false }: Props) {
  const { weatherMode, setWeatherMode } = useWeatherMode();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => WEATHER_OPTIONS.find((item) => item.value === weatherMode) ?? WEATHER_OPTIONS[0],
    [weatherMode]
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleSelect = (mode: WeatherMode) => {
    setWeatherMode(mode);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`theme-toggle ${compact ? "theme-toggle-compact" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Weather mode: ${active.label}. Change weather mode`}
        title={`Weather mode: ${active.label}`}
      >
        <span className="theme-toggle-icon" aria-hidden="true">
          <WeatherModeIcon mode={active.value} />
        </span>
        {!compact && <span>Weather</span>}
      </button>

      {open && (
        <div className="weather-mode-menu surface-strong absolute right-0 top-[calc(100%+0.45rem)] z-[120] flex items-center gap-1 rounded-2xl p-2">
          {WEATHER_OPTIONS.map((option) => {
            const isActive = option.value === weatherMode;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSelect(option.value)}
                aria-label={option.label}
                title={option.label}
                className={`weather-mode-item inline-flex h-9 w-9 items-center justify-center rounded-xl border text-sm ${
                  isActive
                    ? "border-cyan-300/50 bg-cyan-300/20 text-cyan-100"
                    : "border-slate-300/20 text-slate-200 hover:bg-slate-100/10 hover:text-white"
                }`}
              >
                <WeatherModeIcon mode={option.value} />
                <span className="sr-only">{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
