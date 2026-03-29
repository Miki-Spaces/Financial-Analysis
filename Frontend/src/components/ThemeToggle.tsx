import { useTheme } from "../context/ThemeContext";

type Props = {
  compact?: boolean;
};

export default function ThemeToggle({ compact = false }: Props) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle ${compact ? "theme-toggle-compact" : ""}`}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {isDark ? "☀" : "☾"}
      </span>
      {!compact && <span>{isDark ? "Light" : "Dark"} Mode</span>}
    </button>
  );
}
