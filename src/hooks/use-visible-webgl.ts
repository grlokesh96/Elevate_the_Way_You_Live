"use client";

import { useEffect, useRef, useState } from "react";

import { detectWebGL } from "@/components/3d/webgl";

// Keep loaded scenes mounted to preserve the camera and user selections.
export function useVisibleWebGL() {
  const ref = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let visible = false;
    let initialized = false;
    let cancel: (() => void) | undefined;

    function update() {
      const next = visible && !document.hidden;
      setActive(next);
      cancel?.();
      if (!next || initialized) return;

      const initialize = () => {
        initialized = true;
        setWebgl(detectWebGL());
      };
      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(initialize, { timeout: 900 });
        cancel = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(initialize, 80);
        cancel = () => window.clearTimeout(id);
      }
    }

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
          });
    if (observer) observer.observe(container);
    else {
      visible = true;
      update();
    }
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      cancel?.();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return { ref, active, webgl };
}
