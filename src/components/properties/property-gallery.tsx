"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, Images } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import type { ListingImage } from "@/types";

export function PropertyGallery({
  images,
  propertyName,
}: {
  images: ListingImage[];
  propertyName: string;
}) {
  const [index, setIndex] = useState(0);
  const safeImages = images.length > 0 ? images : [];
  const current = safeImages[index] ?? safeImages[0];

  const previous = useCallback(
    () => setIndex((value) => (value - 1 + safeImages.length) % safeImages.length),
    [safeImages.length],
  );
  const next = useCallback(
    () => setIndex((value) => (value + 1) % safeImages.length),
    [safeImages.length],
  );

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [next, previous]);

  if (!current) return null;

  return (
    <section aria-label={`${propertyName} gallery`} className="bg-midnight">
      <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${current.src}-${index}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <Image
              src={current.src}
              alt={current.alt}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/65 via-transparent to-midnight/20"
        />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 p-5 text-ivory sm:p-8">
          <span className="bg-midnight/75 px-4 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne backdrop-blur-sm">
            Demonstration gallery
          </span>
          <span className="inline-flex items-center gap-2 bg-midnight/75 px-4 py-2 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory">
            <Images aria-hidden="true" className="h-4 w-4" />
            {index + 1} / {safeImages.length}
          </span>
        </div>

        {safeImages.length > 1 ? (
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-8">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={previous}
                aria-label="Previous property image"
                className="inline-flex h-12 w-12 items-center justify-center border border-white/25 bg-midnight/70 text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne"
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next property image"
                className="inline-flex h-12 w-12 items-center justify-center border border-white/25 bg-midnight/70 text-ivory backdrop-blur-md transition-colors hover:border-champagne hover:text-champagne"
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <p className="hidden max-w-md text-right text-xs leading-6 text-ivory/65 sm:block">
              {current.alt}
            </p>
          </div>
        ) : null}
      </div>

      {safeImages.length > 1 ? (
        <div className="border-t border-white/10 bg-midnight px-5 py-4 sm:px-8">
          <ul className="flex gap-3 overflow-x-auto" aria-label="Gallery thumbnails">
            {safeImages.map((image, imageIndex) => (
              <li key={`${image.src}-${imageIndex}`} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setIndex(imageIndex)}
                  aria-label={`Show property image ${imageIndex + 1}`}
                  aria-current={index === imageIndex ? "true" : undefined}
                  className={cn(
                    "relative block h-20 w-28 overflow-hidden border transition-colors",
                    index === imageIndex
                      ? "border-champagne"
                      : "border-white/15 hover:border-champagne/60",
                  )}
                >
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                  {index === imageIndex ? (
                    <span className="absolute inset-0 border-2 border-champagne" />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-ivory/40">
            <Expand aria-hidden="true" className="h-3.5 w-3.5" />
            Use arrow keys or the controls to browse · Illustrative fictional imagery
          </p>
        </div>
      ) : null}
    </section>
  );
}

export default PropertyGallery;