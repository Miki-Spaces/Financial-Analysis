import axios from "axios";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import ChartSelector from "../components/dashboard/ChartSelector";
import ChartRenderer, { type ChartDatum, type ChartType } from "../components/dashboard/ChartRenderer";
import { useAuth } from "../context/AuthContext";
import {
  analyzeSummary,
  getUserStats,
  type DashboardStatsResponse,
  type DailySpendDetail,
  type SummarySelector,
} from "../services/dashboardService";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CATEGORY_COLOR_MAP: Record<string, string> = {
  food: "#f97316",
  health: "#22c55e",
  shopping: "#8b5cf6",
  transport: "#06b6d4",
  utilities: "#eab308",
  entertainment: "#ef4444",
  other: "#64748b",
};
const FALLBACK_COLORS = ["#2ad1c0", "#ff8f5a", "#60a5fa", "#facc15", "#4ade80", "#a78bfa", "#f43f5e", "#94a3b8"];
const DEMO_WEEKLY_CATEGORY = [
  { name: "food", value: 9800 },
  { name: "health", value: 140 },
  { name: "shopping", value: 420 },
  { name: "transport", value: 260 },
  { name: "utilities", value: 190 },
  { name: "entertainment", value: 90 },
];
const DEMO_MONTHLY_CATEGORY = [
  { name: "food", value: 15300 },
  { name: "health", value: 1200 },
  { name: "shopping", value: 3400 },
  { name: "transport", value: 2400 },
  { name: "utilities", value: 1600 },
  { name: "entertainment", value: 1100 },
];

const thbFormatter = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

function normalizeCategoryName(name: string): string {
  return name.trim().toLowerCase();
}

function colorForCategory(name: string, index = 0): string {
  const key = normalizeCategoryName(name);
  if (CATEGORY_COLOR_MAP[key]) return CATEGORY_COLOR_MAP[key];
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function toPercentData(source: ChartDatum[]): ChartDatum[] {
  if (!source.length) return [];
  const total = source.reduce((sum, item) => sum + Math.max(0, Number(item.value) || 0), 0);
  if (total <= 0) return [];

  return source
    .map((item) => ({
      name: item.name,
      value: Number((((Math.max(0, Number(item.value) || 0) / total) * 100)).toFixed(1)),
    }))
    .sort((a, b) => b.value - a.value);
}

function getTodayInputDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthQuery(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function parseDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatSummaryResultDisplay(result: unknown): string {
  if (result === null || result === undefined) return "";

  const normalizeText = (text: string): string => text.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();

  if (typeof result === "string") {
    return normalizeText(result);
  }

  if (typeof result === "object") {
    const record = result as Record<string, unknown>;
    const candidateKeys = ["analysis", "financial_advice", "advice", "summary", "message", "result"];

    for (const key of candidateKeys) {
      if (typeof record[key] === "string" && String(record[key]).trim()) {
        return normalizeText(String(record[key]));
      }
    }

    if (record.data && typeof record.data === "object") {
      const dataRecord = record.data as Record<string, unknown>;
      for (const key of candidateKeys) {
        if (typeof dataRecord[key] === "string" && String(dataRecord[key]).trim()) {
          return normalizeText(String(dataRecord[key]));
        }
      }
    }
  }

  try {
    return normalizeText(JSON.stringify(result, null, 2));
  } catch {
    return String(result);
  }
}

type DayPopupState = {
  day: number;
  x: number;
  y: number;
  width: number;
  mobile: boolean;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [chartType, setChartType] = useState<ChartType>("pie");
  const [useDemoChartData, setUseDemoChartData] = useState(false);
  const [dayPopup, setDayPopup] = useState<DayPopupState | null>(null);
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [summaryDate, setSummaryDate] = useState<string>(() => getTodayInputDate());
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryResult, setSummaryResult] = useState<unknown>(null);
  const calendarWrapRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);

  const today = useMemo(() => new Date(), []);
  const daysInMonth = useMemo(() => new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate(), [viewDate]);
  const firstDay = useMemo(() => new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay(), [viewDate]);

  const calendarSlots = useMemo(() => {
    const slots: Array<number | null> = [];
    for (let i = 0; i < firstDay; i += 1) slots.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) slots.push(d);
    while (slots.length % 7 !== 0) slots.push(null);
    return slots;
  }, [daysInMonth, firstDay]);

  const monthTitle = useMemo(
    () => viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    [viewDate],
  );

  const todayTitle = useMemo(
    () => today.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    [today],
  );
  const monthQuery = useMemo(() => getMonthQuery(viewDate), [viewDate]);
  const dailySpendByDay = useMemo(() => {
    const result: Record<number, number> = {};

    const spendByDate = stats?.dailySpendByDate ?? {};
    Object.entries(spendByDate).forEach(([dateKey, amount]) => {
      const parsedDate = parseDateParts(dateKey);
      if (!parsedDate) {
        return;
      }
      if (
        parsedDate.year !== viewDate.getFullYear() ||
        parsedDate.month - 1 !== viewDate.getMonth()
      ) {
        return;
      }
      result[parsedDate.day] = Number(amount) || 0;
    });

    const spendRows = stats?.dailySpend ?? [];
    spendRows.forEach((row) => {
      const parsedDate = parseDateParts(row.date);
      if (!parsedDate) {
        return;
      }
      if (
        parsedDate.year !== viewDate.getFullYear() ||
        parsedDate.month - 1 !== viewDate.getMonth()
      ) {
        return;
      }
      result[parsedDate.day] = Number(row.amount) || 0;
    });

    return result;
  }, [stats, viewDate]);
  const dailyDetailsByDay = useMemo(() => {
    const result: Record<number, DailySpendDetail[]> = {};

    const pushItem = (raw: DailySpendDetail) => {
      const parsedDate = parseDateParts(raw.date);
      if (!parsedDate) {
        return;
      }
      if (
        parsedDate.year !== viewDate.getFullYear() ||
        parsedDate.month - 1 !== viewDate.getMonth()
      ) {
        return;
      }
      const day = parsedDate.day;
      if (!result[day]) result[day] = [];
      result[day].push(raw);
    };

    const detailMap = stats?.dailyDetailsByDate ?? {};
    Object.values(detailMap).forEach((items) => {
      items.forEach(pushItem);
    });

    const detailRows = stats?.dailyDetails ?? [];
    detailRows.forEach(pushItem);

    Object.values(result).forEach((items) => {
      items.sort((a, b) => a.time.localeCompare(b.time));
    });

    return result;
  }, [stats, viewDate]);
  const selectedDayDetails = useMemo(() => {
    if (!dayPopup) return [];
    return dailyDetailsByDay[dayPopup.day] ?? [];
  }, [dailyDetailsByDay, dayPopup]);
  const selectedDayLabel = useMemo(() => {
    if (!dayPopup) return "";
    const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), dayPopup.day);
    return date.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }, [dayPopup, viewDate]);
  const summaryResultText = useMemo(() => {
    return formatSummaryResultDisplay(summaryResult);
  }, [summaryResult]);
  const weeklyPercentData = useMemo(() => {
    const source = useDemoChartData ? DEMO_WEEKLY_CATEGORY : (stats?.weeklyCategoryData ?? []);
    return toPercentData(source);
  }, [stats?.weeklyCategoryData, useDemoChartData]);
  const monthlyPercentData = useMemo(() => {
    const source = useDemoChartData ? DEMO_MONTHLY_CATEGORY : (stats?.monthlyCategoryData ?? []);
    return toPercentData(source);
  }, [stats?.monthlyCategoryData, useDemoChartData]);

  const topCategoryLabel = useMemo(() => {
    const source = monthlyPercentData.length ? monthlyPercentData : weeklyPercentData;
    if (!source.length) return "";
    const [top] = source;
    return `${top.name} ${top.value}%`;
  }, [monthlyPercentData, weeklyPercentData]);
  const categoryLegend = useMemo(() => {
    const map = new Map<string, string>();
    [...weeklyPercentData, ...monthlyPercentData].forEach((item, index) => {
      const key = normalizeCategoryName(item.name);
      if (!map.has(key)) {
        map.set(key, colorForCategory(item.name, index));
      }
    });
    return Array.from(map.entries()).map(([key, color]) => ({ name: key, color }));
  }, [monthlyPercentData, weeklyPercentData]);

  const shiftMonth = (offset: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const jumpToMonth = (month: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), month, 1));
  };

  const jumpToToday = () => {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
  };
  const openDayPopup = (day: number, event: MouseEvent<HTMLButtonElement>) => {
    if (!calendarWrapRef.current) return;

    const wrapRect = calendarWrapRef.current.getBoundingClientRect();
    const dayRect = event.currentTarget.getBoundingClientRect();
    const mobile = window.innerWidth < 640;
    const popoverWidth = Math.min(320, Math.max(220, wrapRect.width - 16));
    const horizontalPadding = 8;
    const centerX = dayRect.left - wrapRect.left + dayRect.width / 2;
    const minCenter = popoverWidth / 2 + horizontalPadding;
    const maxCenter = Math.max(minCenter, wrapRect.width - popoverWidth / 2 - horizontalPadding);
    const clampedX = Math.min(maxCenter, Math.max(minCenter, centerX));
    const y = dayRect.bottom - wrapRect.top + 10;

    setDayPopup({ day, x: clampedX, y, width: popoverWidth, mobile });
  };
  const closeDayPopup = () => {
    setDayPopup(null);
  };
  const openSummaryModal = () => {
    setSummaryError("");
    setSummaryResult(null);
    setIsSummaryModalOpen(true);
  };
  const closeSummaryModal = () => {
    if (isSummaryLoading) return;
    setIsSummaryModalOpen(false);
  };
  const handleChartTypeChange = (type: ChartType) => {
    setChartType(type);
  };
  const runSummaryAnalysis = async (selector: SummarySelector) => {
    if (!summaryDate) {
      setSummaryError("Please choose a date.");
      return;
    }

    const token = (localStorage.getItem("token") ?? "").trim();
    if (!token) {
      setSummaryError("Authentication token is missing. Please login again.");
      return;
    }

    setIsSummaryLoading(true);
    setSummaryError("");
    setSummaryResult(null);

    try {
      const { data } = await analyzeSummary({
        token,
        date: summaryDate,
        selector,
      });
      setSummaryResult(data);
    } catch (err) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        const responseData: unknown = err.response?.data;
        const fallbackFromText =
          typeof responseData === "string" && responseData.trim()
            ? responseData
            : "";
        setSummaryError(
          err.response?.data?.error ??
            err.response?.data?.message ??
            fallbackFromText ??
            "Unable to run summary analysis. Please check backend endpoint."
        );
      } else {
        setSummaryError("Unable to run summary analysis. Please try again.");
      }
    } finally {
      setIsSummaryLoading(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getUserStats(monthQuery);
        setStats(data.data);
      } catch (err: unknown) {
        if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
          if (!err.response) {
            setError("Cannot connect to backend server (http://localhost:3000).");
            return;
          }

          const status = err.response.status;
          const responseData: unknown = err.response.data;
          const fallbackText =
            typeof responseData === "string" && responseData.trim()
              ? responseData
              : "";

          if (status === 401 || status === 403) {
            logout();
            navigate("/login", { replace: true });
            return;
          }

          setError(
            err.response.data?.error ??
              err.response.data?.message ??
              fallbackText ??
              `Failed to load dashboard data. (HTTP ${status})`
          );
          return;
        }

        setError("Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [logout, monthQuery, navigate]);
  useEffect(() => {
    closeDayPopup();
  }, [viewDate]);
  useEffect(() => {
    if (!dayPopup) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      if (popupRef.current?.contains(target)) return;
      const clickedDayCell = target instanceof Element ? target.closest("[data-day-cell='true']") : null;
      if (clickedDayCell) return;

      closeDayPopup();
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDayPopup();
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [dayPopup]);
  useEffect(() => {
    if (!isSummaryModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isSummaryModalOpen]);
  useEffect(() => {
    if (!isSummaryModalOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSummaryLoading) {
        setIsSummaryModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isSummaryLoading, isSummaryModalOpen]);

  if (loading) {
    return (
      <div className="surface-card page-enter rounded-3xl p-8 text-slate-100">
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-rose-300/30 bg-rose-500/10 p-8 text-rose-200 page-enter">
        {error}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="surface-card page-enter rounded-3xl p-8 text-slate-100">
        No data available.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="surface-card page-enter rounded-3xl p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-200">Finance Overview</p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          Track monthly activity in one place.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="inline-flex rounded-full border border-slate-300/25 bg-slate-900/45 px-4 py-1.5 text-sm font-semibold text-slate-100">
            Today: {todayTitle}
          </p>
          <button type="button" onClick={openSummaryModal} className="btn-primary">
            Summary
          </button>
        </div>
      </section>

      <section
        className={`surface-card rounded-3xl p-5 sm:p-6 ${
          dayPopup && !dayPopup.mobile ? "relative z-[130]" : ""
        }`}
      >
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white">Monthly Calendar</h3>
            <p className="text-sm text-slate-300">Start with the current month and switch months instantly.</p>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button type="button" className="btn-outline w-full !py-2 !text-xs sm:!text-sm" onClick={() => shiftMonth(-1)}>
              Previous
            </button>
            <button type="button" className="btn-outline w-full !py-2 !text-xs sm:!text-sm" onClick={jumpToToday}>
              This Month
            </button>
            <button type="button" className="btn-outline w-full !py-2 !text-xs sm:!text-sm" onClick={() => shiftMonth(1)}>
              Next
            </button>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-base font-bold text-white sm:text-lg">{monthTitle}</h4>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-300">Calendar</div>
        </div>

        <div className="mb-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {MONTHS.map((month, index) => {
            const isActive = viewDate.getMonth() === index;
            return (
              <button
                key={month}
                type="button"
                onClick={() => jumpToMonth(index)}
                className={`rounded-xl border px-2 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                  isActive
                    ? "border-cyan-300/45 bg-cyan-400/15 text-cyan-100"
                    : "border-slate-300/20 bg-slate-900/45 text-slate-300 hover:border-cyan-300/35 hover:text-white"
                }`}
              >
                {month}
              </button>
            );
          })}
        </div>

        <div ref={calendarWrapRef} className="relative">
          <div className="overflow-hidden rounded-2xl border border-slate-300/20 bg-slate-950/35 p-3 sm:p-4">
            <div className="mb-2 grid grid-cols-7 gap-2">
              {WEEKDAYS.map((day) => (
                <div key={day} className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {calendarSlots.map((day, idx) => {
                if (!day) {
                  return <div key={`empty-${idx}`} className="h-12 rounded-xl border border-transparent sm:h-14" />;
                }

                const isToday =
                  day === today.getDate() &&
                  viewDate.getMonth() === today.getMonth() &&
                  viewDate.getFullYear() === today.getFullYear();
                const spendValue = dailySpendByDay[day] ?? 0;
                const spendLabel = spendValue > 0 ? thbFormatter.format(spendValue) : "No spend";

                return (
                  <button
                key={`${viewDate.getFullYear()}-${viewDate.getMonth()}-${day}`}
                type="button"
                data-day-cell="true"
                onClick={(event) => openDayPopup(day, event)}
                className={`group relative h-11 overflow-hidden rounded-xl border text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/55 hover:text-cyan-100 hover:shadow-[0_0_0_1px_rgba(125,211,252,0.42),0_0_20px_rgba(45,212,191,0.26),0_10px_22px_rgba(15,23,42,0.3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 sm:h-14 sm:text-base ${
                  isToday
                    ? "border-cyan-300/55 bg-cyan-400/20 text-cyan-100 shadow-[0_8px_22px_rgba(42,209,192,0.22)]"
                    : "border-slate-300/20 bg-slate-900/45 text-slate-200"
                }`}
              >
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-250 group-hover:opacity-0">
                  {day}
                </span>
                <span className="pointer-events-none absolute inset-0 hidden items-center justify-center px-1 text-center text-[10px] font-bold leading-none opacity-0 transition-opacity duration-250 group-hover:opacity-100 sm:flex sm:text-xs">
                  {spendLabel}
                </span>
                {spendValue > 0 && (
                  <span className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-cyan-300/85" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      {dayPopup ? (
        dayPopup.mobile ? (
          <div className="fixed inset-0 z-[80] flex items-end bg-slate-950/70 p-0 backdrop-blur-sm sm:hidden">
            <div ref={popupRef} className="surface-strong flex h-[74vh] w-full flex-col rounded-t-3xl p-4 page-enter">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Spending Detail</p>
                  <h5 className="mt-1 text-sm font-bold text-white">{selectedDayLabel}</h5>
                </div>
                <button
                  type="button"
                  onClick={closeDayPopup}
                  className="rounded-full border border-slate-300/25 px-2 py-0.5 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                {selectedDayDetails.length ? (
                  selectedDayDetails.map((item, index) => (
                    <div key={`${item.date}-${item.time}-${item.category}-${index}`} className="rounded-xl border border-slate-300/15 bg-slate-950/35 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-100">{item.category}</p>
                        <p className="text-xs font-bold text-cyan-100">{thbFormatter.format(item.amount || 0)}</p>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>{item.time || "-"}</span>
                        <span className="max-w-[62%] truncate text-right">{item.description?.trim() || "No note"}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300/20 bg-slate-950/35 p-3 text-xs text-slate-300">
                    No detail yet for this day. Backend query can populate the list.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={popupRef}
            className="surface-strong absolute z-[120] rounded-2xl border border-slate-300/25 p-3 text-left shadow-[0_22px_45px_rgba(2,6,23,0.45)] animate-[rise-in_0.25s_ease-out]"
            style={{ width: `${dayPopup.width}px`, left: `${dayPopup.x}px`, top: `${dayPopup.y}px`, transform: "translateX(-50%)" }}
          >
            <div className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-slate-300/25 bg-slate-900/90" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Spending Detail</p>
                <h5 className="mt-1 text-sm font-bold text-white">{selectedDayLabel}</h5>
              </div>
              <button
                type="button"
                onClick={closeDayPopup}
                className="rounded-full border border-slate-300/25 px-2 py-0.5 text-xs font-semibold text-slate-300 transition-colors hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {selectedDayDetails.length ? (
                selectedDayDetails.map((item, index) => (
                  <div key={`${item.date}-${item.time}-${item.category}-${index}`} className="rounded-xl border border-slate-300/15 bg-slate-950/35 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-100">{item.category}</p>
                      <p className="text-xs font-bold text-cyan-100">{thbFormatter.format(item.amount || 0)}</p>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>{item.time || "-"}</span>
                      <span>{item.description?.trim() || "No note"}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300/20 bg-slate-950/35 p-3 text-xs text-slate-300">
                  No detail yet for this day. Backend query can populate the list.
                </div>
              )}
            </div>
          </div>
        )
      ) : null}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Tap a day to see details. Monthly values are shown when backend daily summary query is available.
        </p>
      </section>

      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-white">Weekly vs Monthly Category Stats (%)</h3>
            <p className="text-sm text-slate-300">Weekly and monthly charts are separated, and each category has its own color.</p>
            <p className="mt-1 text-xs text-slate-400">
              Source: {useDemoChartData ? "Demo data" : "Backend data"}
            </p>
            {topCategoryLabel ? (
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">
                Top: {topCategoryLabel}
              </p>
            ) : null}
          </div>
          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setUseDemoChartData((prev) => !prev)}
              className="btn-outline !text-xs sm:!text-sm"
            >
              {useDemoChartData ? "Demo Data: On" : "Demo Data: Off"}
            </button>
            <ChartSelector value={chartType} onChange={handleChartTypeChange} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="rounded-2xl border border-slate-300/20 bg-slate-950/35 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-100">Weekly</p>
              <p className="text-[11px] text-slate-400">
                {stats?.weekRange ? `${stats.weekRange.start} to ${stats.weekRange.end}` : "Current week"}
              </p>
            </div>
            <ChartRenderer type={chartType} data={weeklyPercentData} getColor={colorForCategory} />
          </div>
          <div className="rounded-2xl border border-slate-300/20 bg-slate-950/35 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-100">Monthly</p>
              <p className="text-[11px] text-slate-400">
                {stats?.monthRange ? `${stats.monthRange.start} to ${stats.monthRange.end}` : "Current month"}
              </p>
            </div>
            <ChartRenderer type={chartType} data={monthlyPercentData} getColor={colorForCategory} />
          </div>
        </div>

        {categoryLegend.length ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {categoryLegend.map((item) => (
              <div
                key={`legend-${item.name}`}
                className="rounded-xl border border-slate-300/20 bg-slate-950/35 px-3 py-2 text-sm text-slate-200"
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold capitalize">{item.name}</span>
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {isSummaryModalOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[140] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:overflow-hidden sm:p-4"
              onClick={closeSummaryModal}
            >
              <div
                className="surface-strong page-enter flex h-[86vh] w-full flex-col rounded-t-3xl p-5 sm:mx-auto sm:my-0 sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:overflow-y-auto sm:rounded-3xl sm:p-6"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-white sm:text-lg">Summary Analysis</h4>
                    <p className="mt-1 text-xs text-slate-300">
                      Select date then choose weekly or monthly analysis.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeSummaryModal}
                    disabled={isSummaryLoading}
                    className="btn-outline !px-3 !py-1.5 !text-xs"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4">
                  <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">Date</label>
                  <input
                    type="date"
                    value={summaryDate}
                    onChange={(event) => setSummaryDate(event.target.value)}
                    className="input-modern"
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      void runSummaryAnalysis("W");
                    }}
                    disabled={isSummaryLoading}
                    className="btn-primary w-full"
                  >
                    {isSummaryLoading ? "Analyzing..." : "รายสัปดาห์ (W)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void runSummaryAnalysis("M");
                    }}
                    disabled={isSummaryLoading}
                    className="btn-primary w-full"
                  >
                    {isSummaryLoading ? "Analyzing..." : "รายเดือน (M)"}
                  </button>
                </div>

                {summaryError ? (
                  <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                    {summaryError}
                  </p>
                ) : null}

                {summaryResult !== null ? (
                  <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300/20 bg-slate-950/45">
                    <div className="border-b border-slate-300/20 px-3 py-2 text-xs uppercase tracking-[0.18em] text-slate-300">
                      Financial Advice
                    </div>
                    <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-3 pb-6 text-sm leading-7 text-slate-100">
                      {summaryResultText}
                    </pre>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
};

export default Dashboard;
