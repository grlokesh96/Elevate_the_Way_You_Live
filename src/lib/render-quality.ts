export const levels = ["Low", "Medium", "High", "Ultra"] as const;
export type Level = (typeof levels)[number];
export const options = ["Auto", ...levels, "Static Preview"] as const;
export type Preference = (typeof options)[number];
export const presets = {
  Low: { dpr: 1, shadow: 0, reflection: 0, environment: 64 },
  Medium: { dpr: 1.25, shadow: 512, reflection: 0, environment: 64 },
  High: { dpr: 1.5, shadow: 1024, reflection: 256, environment: 128 },
  Ultra: { dpr: 2, shadow: 2048, reflection: 512, environment: 128 },
};

export function preference(value: string | null): Preference {
  return options.find((option) => option === value) ?? "Auto";
}
export interface Capabilities {
  cores: number;
  memory: number;
  pixels: number;
  coarse: boolean;
  saveData: boolean;
  textureSize: number;
  software: boolean;
  reduced: boolean;
}
export function initialQuality(d: Capabilities): Level {
  if (
    d.software ||
    d.saveData ||
    d.memory <= 2 ||
    d.cores <= 2 ||
    d.textureSize < 4096
  )
    return "Low";
  if (
    d.memory <= 4 ||
    d.cores <= 6 ||
    d.coarse ||
    d.reduced ||
    d.pixels > 4000000 ||
    d.textureSize < 8192
  )
    return "Medium";
  return "High";
}

// Only sample continuously animated scenes. Demand-mode gaps are intentional.
export function qualitySampler(level: Level, ceiling: Level) {
  let frames = 0,
    seconds = 0,
    cooldown = 2,
    good = 0,
    bad = 0;
  return (dt: number): Level => {
    if (dt <= 0 || dt > 1) {
      frames = seconds = good = bad = 0;
      return level;
    }
    if (cooldown > 0) {
      cooldown -= dt;
      return level;
    }
    frames++;
    seconds += dt;
    if (seconds < 1) return level;
    const fps = frames / seconds;
    frames = seconds = 0;
    bad = fps < 32 ? bad + 1 : 0;
    good = fps > 54 ? good + 1 : 0;
    const i = levels.indexOf(level);
    if (bad >= 2 && i > 0) level = levels[i - 1];
    else if (good >= 6 && i < levels.indexOf(ceiling)) level = levels[i + 1];
    else return level;
    cooldown = 5;
    good = bad = 0;
    return level;
  };
}
export function loop(active: boolean, animated: boolean) {
  return !active ? "never" : animated ? "always" : "demand";
}
