import type { CSSProperties } from "react";
import { useWeatherMode } from "../context/WeatherContext";
import { useTheme } from "../context/ThemeContext";

function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as unknown as CSSProperties;
}

const clearParticles = Array.from({ length: 18 }, (_, index) => ({
  x: (index * 19) % 100,
  y: (index * 37) % 80,
  delay: -((index * 7) % 14),
  duration: 10 + (index % 6) * 1.6,
  size: 2 + (index % 3),
}));

const rainDrops = Array.from({ length: 84 }, (_, index) => ({
  x: (index * 11) % 100,
  delay: -((index * 5) % 24) * 0.24,
  duration: 0.62 + (index % 6) * 0.12,
  length: 16 + (index % 4) * 7,
  opacity: 0.28 + (index % 5) * 0.11,
}));

const snowFlakes = Array.from({ length: 68 }, (_, index) => ({
  x: (index * 13) % 100,
  delay: -((index * 3) % 20) * 0.5,
  duration: 9.2 + (index % 6) * 1.4,
  size: 2 + (index % 4) * 1.2,
  driftMid: -18 + (index % 9) * 4.2,
  driftEnd: (-18 + (index % 9) * 4.2) * -0.6,
}));

const leaves = Array.from({ length: 44 }, (_, index) => ({
  x: (index * 17) % 100,
  delay: -((index * 4) % 26) * 0.46,
  duration: 11 + (index % 7) * 1.35,
  width: 11 + (index % 4) * 3,
  height: 8 + (index % 4) * 2.2,
  driftA: (-58 + (index % 10) * 12) * 0.35,
  driftB: -58 + (index % 10) * 12,
  driftC: (-58 + (index % 10) * 12) * 1.25,
  spinA: (120 + (index % 5) * 40) * 0.4,
  spinB: 120 + (index % 5) * 40,
  spinC: (120 + (index % 5) * 40) * 1.4,
}));

const clearClouds = Array.from({ length: 7 }, (_, index) => ({
  xStart: -38 + index * 18,
  y: 6 + (index % 4) * 7,
  scale: 0.84 + (index % 4) * 0.16,
  duration: 34 + (index % 3) * 7,
  delay: -index * 4.8,
  opacity: 0.26 + (index % 3) * 0.08,
}));

const clearBirds = Array.from({ length: 8 }, (_, index) => ({
  xStart: -20 + (index % 4) * 12,
  y: 14 + (index % 4) * 6,
  scale: 0.72 + (index % 3) * 0.2,
  duration: 20 + (index % 4) * 3,
  delay: -index * 2.2,
}));

const stormClouds = Array.from({ length: 8 }, (_, index) => ({
  xStart: -52 + index * 15,
  y: 4 + (index % 4) * 6,
  scale: 0.94 + (index % 3) * 0.18,
  duration: 24 + (index % 4) * 4,
  delay: -index * 3.9,
  opacity: 0.38 + (index % 3) * 0.1,
}));

const lightningBolts = [
  { x: 22, y: 14, scale: 1, delay: -1.8, duration: 7.4, tilt: -8 },
  { x: 61, y: 10, scale: 0.86, delay: -4.1, duration: 8.8, tilt: 6 },
  { x: 78, y: 18, scale: 0.66, delay: -2.6, duration: 10.6, tilt: -4 },
];

const snowClouds = Array.from({ length: 7 }, (_, index) => ({
  xStart: -42 + index * 17,
  y: 5 + (index % 4) * 7,
  scale: 0.9 + (index % 4) * 0.14,
  duration: 40 + (index % 3) * 8,
  delay: -index * 5.2,
  opacity: 0.34 + (index % 3) * 0.08,
}));

const autumnClouds = Array.from({ length: 7 }, (_, index) => ({
  xStart: -40 + index * 17,
  y: 7 + (index % 4) * 7,
  scale: 0.86 + (index % 4) * 0.15,
  duration: 31 + (index % 3) * 6,
  delay: -index * 4.3,
  opacity: 0.28 + (index % 3) * 0.08,
}));

export default function BackgroundDecor() {
  const { weatherMode } = useWeatherMode();
  const { theme } = useTheme();
  const weatherTimeClass =
    weatherMode === "none" ? "weather-time-default" : theme === "dark" ? "weather-time-night" : "weather-time-day";

  return (
    <div className={`bg-decor weather-${weatherMode} ${weatherTimeClass}`} aria-hidden="true">
      <div className="bg-beam" />
      <div className="bg-grid" />
      <div className="bg-orb bg-orb-cyan" />
      <div className="bg-orb bg-orb-orange" />
      <div className="bg-orb bg-orb-indigo" />
      <div className="bg-scanlines" />

      <div className="weather-layer weather-clear-layer">
        <div className="clear-aurora clear-aurora-a" />
        <div className="clear-aurora clear-aurora-b" />
        <div className="clear-sun-glow" />
        <div className="clear-sun" />
        <div className="clear-moon" />
        {clearClouds.map((cloud, index) => (
          <span
            key={`clear-cloud-${index}`}
            className="weather-cloud cloud-clear"
            style={cssVars({
              "--x-start": `${cloud.xStart}vw`,
              "--y": `${cloud.y}%`,
              "--scale": cloud.scale,
              "--dur": `${cloud.duration}s`,
              "--delay": `${cloud.delay}s`,
              "--alpha": cloud.opacity,
            })}
          />
        ))}
        {clearBirds.map((bird, index) => (
          <span
            key={`bird-${index}`}
            className="clear-bird"
            style={cssVars({
              "--x-start": `${bird.xStart}vw`,
              "--y": `${bird.y}%`,
              "--scale": bird.scale,
              "--dur": `${bird.duration}s`,
              "--delay": `${bird.delay}s`,
            })}
          />
        ))}
        {clearParticles.map((particle, index) => (
          <span
            // stable deterministic values by index
            key={`clear-${index}`}
            className="clear-spark"
            style={cssVars({
              "--x": `${particle.x}%`,
              "--y": `${particle.y}%`,
              "--delay": `${particle.delay}s`,
              "--dur": `${particle.duration}s`,
              "--size": `${particle.size}px`,
            })}
          />
        ))}
      </div>

      <div className="weather-layer weather-storm-layer">
        <div className="storm-vignette" />
        {stormClouds.map((cloud, index) => (
          <span
            key={`storm-cloud-${index}`}
            className="weather-cloud cloud-storm"
            style={cssVars({
              "--x-start": `${cloud.xStart}vw`,
              "--y": `${cloud.y}%`,
              "--scale": cloud.scale,
              "--dur": `${cloud.duration}s`,
              "--delay": `${cloud.delay}s`,
              "--alpha": cloud.opacity,
            })}
          />
        ))}
        {rainDrops.map((drop, index) => (
          <span
            key={`rain-${index}`}
            className="rain-drop"
            style={cssVars({
              "--x": `${drop.x}%`,
              "--delay": `${drop.delay}s`,
              "--dur": `${drop.duration}s`,
              "--len": `${drop.length}px`,
              "--alpha": drop.opacity,
            })}
          />
        ))}
        <div className="lightning lightning-a" />
        <div className="lightning lightning-b" />
        {lightningBolts.map((bolt, index) => (
          <span
            key={`bolt-${index}`}
            className="lightning-bolt"
            style={cssVars({
              "--x": `${bolt.x}%`,
              "--y": `${bolt.y}%`,
              "--scale": bolt.scale,
              "--delay": `${bolt.delay}s`,
              "--dur": `${bolt.duration}s`,
              "--tilt": `${bolt.tilt}deg`,
            })}
          />
        ))}
      </div>

      <div className="weather-layer weather-snow-layer">
        <div className="snow-haze" />
        {snowClouds.map((cloud, index) => (
          <span
            key={`snow-cloud-${index}`}
            className="weather-cloud cloud-snow"
            style={cssVars({
              "--x-start": `${cloud.xStart}vw`,
              "--y": `${cloud.y}%`,
              "--scale": cloud.scale,
              "--dur": `${cloud.duration}s`,
              "--delay": `${cloud.delay}s`,
              "--alpha": cloud.opacity,
            })}
          />
        ))}
        {snowFlakes.map((flake, index) => (
          <span
            key={`snow-${index}`}
            className="snow-flake"
            style={cssVars({
              "--x": `${flake.x}%`,
              "--delay": `${flake.delay}s`,
              "--dur": `${flake.duration}s`,
              "--size": `${flake.size}px`,
              "--drift-mid": `${flake.driftMid}px`,
              "--drift-end": `${flake.driftEnd}px`,
            })}
          />
        ))}
      </div>

      <div className="weather-layer weather-autumn-layer">
        <div className="autumn-haze" />
        {autumnClouds.map((cloud, index) => (
          <span
            key={`autumn-cloud-${index}`}
            className="weather-cloud cloud-autumn"
            style={cssVars({
              "--x-start": `${cloud.xStart}vw`,
              "--y": `${cloud.y}%`,
              "--scale": cloud.scale,
              "--dur": `${cloud.duration}s`,
              "--delay": `${cloud.delay}s`,
              "--alpha": cloud.opacity,
            })}
          />
        ))}
        {leaves.map((leaf, index) => (
          <span
            key={`leaf-${index}`}
            className="autumn-leaf"
            style={cssVars({
              "--x": `${leaf.x}%`,
              "--delay": `${leaf.delay}s`,
              "--dur": `${leaf.duration}s`,
              "--w": `${leaf.width}px`,
              "--h": `${leaf.height}px`,
              "--drift-a": `${leaf.driftA}px`,
              "--drift-b": `${leaf.driftB}px`,
              "--drift-c": `${leaf.driftC}px`,
              "--spin-a": `${leaf.spinA}deg`,
              "--spin-b": `${leaf.spinB}deg`,
              "--spin-c": `${leaf.spinC}deg`,
            })}
          />
        ))}
      </div>

      <div className="bg-noise" />
    </div>
  );
}
