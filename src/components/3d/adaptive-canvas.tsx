"use client";

import {
  Canvas,
  useFrame,
  useThree,
  type CanvasProps,
} from "@react-three/fiber";
import Image from "next/image";
import {
  Component,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { graphicsCapabilities } from "./webgl";
import {
  initialQuality,
  levels,
  loop,
  options,
  preference,
  presets,
  qualitySampler,
  type Level,
  type Preference,
} from "@/lib/render-quality";

const Quality = createContext<Level>("Medium");
export const useQuality = () => useContext(Quality);
const storageKey = "elevora.render-quality";
let session: Preference | undefined;
function current() {
  if (session) return session;
  try {
    return preference(localStorage.getItem(storageKey));
  } catch {
    return "Auto" as const;
  }
}
function subscribe(fn: () => void) {
  window.addEventListener(storageKey, fn);
  return () => window.removeEventListener(storageKey, fn);
}
function choose(value: Preference) {
  session = value;
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    /* Private browsing can restrict storage. */
  }
  window.dispatchEvent(new Event(storageKey));
}
function detectLevel() {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const caps = graphicsCapabilities();
  return initialQuality({
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory ?? 8,
    coarse: matchMedia("(pointer: coarse)").matches,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    pixels: innerWidth * innerHeight * devicePixelRatio ** 2,
    saveData: !!nav.connection?.saveData,
    textureSize: caps?.textureSize ?? 0,
    software: caps?.software ?? false,
  });
}
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Runtime({
  level,
  ceiling,
  auto,
  change,
  failed,
}: {
  level: Level;
  ceiling: Level;
  auto: boolean;
  change: (level: Level) => void;
  failed: () => void;
}) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const mode = useThree((s) => s.frameloop);
  const sample = useRef<ReturnType<typeof qualitySampler> | null>(null);
  useEffect(() => {
    sample.current =
      auto && mode === "always" ? qualitySampler(level, ceiling) : null;
  }, [auto, mode, ceiling, level]);
  const last = useRef(0);
  useEffect(() => {
    if (mode !== "never") invalidate();
  }, [mode, level, invalidate]);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      failed();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [gl, failed]);
  useFrame((s, delta) => {
    if (sample.current) {
      const next = sample.current(delta);
      if (next !== level) change(next);
    }
    if (
      process.env.NODE_ENV === "development" &&
      s.clock.elapsedTime - last.current > 1
    ) {
      last.current = s.clock.elapsedTime;
      gl.domElement.setAttribute(
        "data-render-stats",
        JSON.stringify({
          level,
          mode,
          dpr: gl.getPixelRatio(),
          ms: delta * 1000,
          fps: Math.round(1 / delta),
          ...gl.info.render,
          ...gl.info.memory,
          programs: gl.info.programs?.length,
        }),
      );
    }
  });
  return null;
}

type Props = CanvasProps & {
  active?: boolean;
  animated?: boolean;
  onPreview?: () => void;
  hero?: boolean;
  poster?: string;
};
export function AdaptiveCanvas({
  active,
  animated = false,
  onPreview,
  hero = false,
  poster = "/images/hero-elevora.jpg",
  children,
  ...props
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const managed = active !== undefined;
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ceiling] = useState(detectLevel);
  const [automatic, setAutomatic] = useState(ceiling);
  const selected = useSyncExternalStore(
    subscribe,
    current,
    () => "Auto" as const,
  );
  const preview = failed || selected === "Static Preview";
  const level =
    selected === "Auto" || selected === "Static Preview" ? automatic : selected;
  const profile = presets[level];
  const fail = useMemo(() => () => setFailed(true), []);
  const [antialias] = useState(levels.indexOf(level) >= 2);
  useEffect(() => {
    if (preview) onPreview?.();
  }, [preview, onPreview]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.addEventListener("webglcontextcreationerror", fail, true);
    const unsubscribe = () =>
      el.removeEventListener("webglcontextcreationerror", fail, true);
    if (managed) return unsubscribe;
    let inView = false;
    const update = () => {
      const show = inView && !document.hidden;
      if (show) setStarted(true);
      setVisible(show);
    };
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            update();
          })
        : null;
    if (observer) observer.observe(el);
    else {
      inView = true;
      update();
    }
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      unsubscribe();
    };
  }, [fail, managed]);
  const mode = loop(active ?? visible, animated);
  return (
    <div
      ref={ref}
      className="relative h-full w-full"
      data-render-mode={preview ? "preview" : mode}
      data-quality={level}
    >
      {preview ? (
        <div className="absolute inset-0 bg-midnight">
          <Image
            fill
            sizes="100vw"
            className="object-cover opacity-65"
            src={poster}
            alt="Elevora architectural preview"
          />
        </div>
      ) : managed || started ? (
        <Boundary fail={fail}>
          <Canvas
            {...props}
            onCreated={(state) => {
              state.gl.debug.onShaderError = () => queueMicrotask(fail);
              props.onCreated?.(state);
            }}
            frameloop={mode}
            dpr={[1, profile.dpr]}
            shadows={!!profile.shadow}
            gl={{ alpha: false, antialias, powerPreference: "default" }}
          >
            <Quality.Provider value={level}>
              <Runtime
                level={level}
                ceiling={ceiling}
                auto={selected === "Auto"}
                change={setAutomatic}
                failed={fail}
              />
              {children}
            </Quality.Provider>
          </Canvas>
        </Boundary>
      ) : null}
      <div
        className={`absolute right-3 z-30 flex items-center gap-2 ${hero ? "top-24" : "top-3"}`}
      >
        {failed ? (
          <button
            type="button"
            className="bg-midnight px-3 py-3 text-xs text-ivory"
            onClick={() => setFailed(false)}
          >
            3D unavailable · Retry
          </button>
        ) : null}
        <select
          aria-label="3D quality"
          value={selected}
          onChange={(e) => {
            choose(preference(e.target.value));
            setFailed(false);
          }}
          className="h-11 rounded-sm border border-white/20 bg-midnight/85 px-2 text-xs text-ivory"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option === "Auto" ? "3D · Auto" : option}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
