"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function AnimatedStat({
  value,
  label,
  prefix = "",
  suffix = "",
  tone = "dark",
  className,
}: {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const numberRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const element = numberRef.current;
    if (!element) return;

    if (reducedMotion) {
      element.textContent = `${prefix}${value}${suffix}`;
      return;
    }

    const counter = { value: 0 };
    const tween = gsap.to(counter, {
      value,
      duration: 1.8,
      ease: "power2.out",
      scrollTrigger: {
        trigger: element,
        start: "top 88%",
        once: true,
      },
      onUpdate: () => {
        element.textContent = `${prefix}${Math.round(counter.value)}${suffix}`;
      },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [prefix, reducedMotion, suffix, value]);

  const light = tone === "light";

  return (
    <div
      className={cn(
        "border-t pt-5",
        light ? "border-white/15" : "border-midnight/15",
        className,
      )}
    >
      <p
        className={cn(
          "font-display text-5xl sm:text-6xl",
          light ? "text-ivory" : "text-midnight",
        )}
      >
        <span ref={numberRef}>
          {prefix}
          {value}
          {suffix}
        </span>
      </p>
      <p
        className={cn(
          "mt-3 font-sans text-[10px] uppercase tracking-[0.26em]",
          light ? "text-ivory/50" : "text-stone",
        )}
      >
        {label}
      </p>
    </div>
  );
}

export function GsapReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion) return;

    gsap.set(element, { opacity: 0, y: 36 });
    const tween = gsap.to(element, {
      opacity: 1,
      y: 0,
      duration: 1,
      delay,
      ease: "power3.out",
      scrollTrigger: { trigger: element, start: "top 86%", once: true },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(element, { clearProps: "all" });
    };
  }, [delay, reducedMotion]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function ImageMaskReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion) return;

    gsap.set(element, { clipPath: "inset(12% 8% 12% 8%)", opacity: 0.4 });
    const tween = gsap.to(element, {
      clipPath: "inset(0% 0% 0% 0%)",
      opacity: 1,
      duration: 1.4,
      ease: "power3.out",
      scrollTrigger: { trigger: element, start: "top 84%", once: true },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(element, { clearProps: "all" });
    };
  }, [reducedMotion]);

  return (
    <div ref={ref} className={cn("overflow-hidden", className)}>
      {children}
    </div>
  );
}

export function ParallaxLayer({
  children,
  className,
  distance = 70,
}: {
  children: React.ReactNode;
  className?: string;
  distance?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion) return;

    const tween = gsap.fromTo(
      element,
      { y: -distance / 2 },
      {
        y: distance / 2,
        ease: "none",
        scrollTrigger: {
          trigger: element.parentElement ?? element,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
        },
      },
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(element, { clearProps: "all" });
    };
  }, [distance, reducedMotion]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export { gsap, ScrollTrigger };