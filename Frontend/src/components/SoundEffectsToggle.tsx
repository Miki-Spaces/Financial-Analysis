import { useSoundEffects } from "../context/SoundEffectsContext";

type Props = {
  compact?: boolean;
};

export default function SoundEffectsToggle({ compact = false }: Props) {
  const { enabled, toggleEnabled } = useSoundEffects();

  return (
    <button
      type="button"
      onClick={toggleEnabled}
      className={`theme-toggle ${compact ? "theme-toggle-compact" : ""} ${enabled ? "sfx-toggle-on" : "sfx-toggle-off"}`}
      aria-label={enabled ? "Disable weather sound effects" : "Enable weather sound effects"}
      title={enabled ? "Disable weather sound effects" : "Enable weather sound effects"}
      aria-pressed={enabled}
    >
      <span className={`theme-toggle-icon sfx-icon-wrap ${enabled ? "" : "sfx-icon-muted"}`} aria-hidden="true">
        <span className="sfx-icon-megaphone">📢</span>
        {!enabled && <span className="sfx-icon-slash" />}
      </span>
      {!compact && <span>{enabled ? "Sound On" : "Sound Off"}</span>}
    </button>
  );
}
