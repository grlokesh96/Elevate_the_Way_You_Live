"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatAreaSqft } from "@/lib/utils";
import type { Room, Unit } from "@/types";

const ROOM_IMAGES: Record<string, { src: string; alt: string }> = {
  living: {
    src: "/images/residence-ivory.jpg",
    alt: "Fictional light-filled living space used as an interior illustration",
  },
  dining: {
    src: "/images/residence-ivory.jpg",
    alt: "Fictional dining salon used as an interior illustration",
  },
  kitchen: {
    src: "/images/about-elevora.jpg",
    alt: "Original material study used as a kitchen finish illustration",
  },
  bedroom: {
    src: "/images/residence-courtyard.jpg",
    alt: "Fictional calm bedroom wing used as an interior illustration",
  },
  bathroom: {
    src: "/images/about-elevora.jpg",
    alt: "Original stone and bronze study used as a bathroom finish illustration",
  },
  study: {
    src: "/images/about-elevora.jpg",
    alt: "Original architectural study used as a workspace illustration",
  },
  lounge: {
    src: "/images/residence-ivory.jpg",
    alt: "Fictional private lounge used as an interior illustration",
  },
  balcony: {
    src: "/images/hero-elevora.jpg",
    alt: "Fictional residential balcony outlook illustration",
  },
  terrace: {
    src: "/images/residences/skyline-financial-district.jpg",
    alt: "Fictional sky terrace used as an outdoor room illustration",
  },
  utility: {
    src: "/images/about-elevora.jpg",
    alt: "Original architectural detail used as a utility room illustration",
  },
};

export function InteriorDialog({
  unit,
  rooms,
  open,
  onOpenChange,
}: {
  unit: Unit;
  rooms: Room[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(0);

  const room = rooms[index];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setIndex(0);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-5xl p-0">
        <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
          <DialogHeader>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
              Interior study · Unit {unit.unitNumber}
            </p>
            <DialogTitle className="mt-3 font-display text-4xl">
              A room-by-room reading.
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-ivory/60">
              Fictional interior illustrations. Room dimensions are sample
              planning data, not construction drawings.
            </DialogDescription>
          </DialogHeader>
        </div>

        {room ? (
          <div className="grid lg:grid-cols-[1.25fr_0.75fr]">
            <div className="relative min-h-[340px] overflow-hidden bg-charcoal sm:min-h-[460px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={room.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -28 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Image
                    src={ROOM_IMAGES[room.type]?.src ?? ROOM_IMAGES.living.src}
                    alt={ROOM_IMAGES[room.type]?.alt ?? room.name}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-midnight/75 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-7 text-ivory sm:p-9">
                    <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-champagne">
                      Room {index + 1} of {rooms.length}
                    </p>
                    <h3 className="mt-3 font-display text-4xl sm:text-5xl">
                      {room.name}
                    </h3>
                    <p className="mt-3 text-sm text-ivory/70">
                      {formatAreaSqft(room.areaSqft)}
                      {room.dimensions ? ` · ${room.dimensions}` : ""}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <p className="font-sans text-[10px] uppercase tracking-[0.26em] text-stone">
                Rooms in this residence
              </p>
              <div className="mt-5 flex-1 space-y-2">
                {rooms.map((item, itemIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(itemIndex)}
                    aria-current={index === itemIndex ? "step" : undefined}
                    className={`flex w-full items-center justify-between gap-4 border px-4 py-3 text-left transition-colors ${
                      index === itemIndex
                        ? "border-champagne bg-champagne/10"
                        : "border-midnight/12 hover:border-champagne/60"
                    }`}
                  >
                    <span>
                      <span className="block font-display text-xl text-midnight">
                        {item.name}
                      </span>
                      <span className="mt-1 block text-[10px] uppercase tracking-[0.18em] text-stone">
                        {formatAreaSqft(item.areaSqft)}
                      </span>
                    </span>
                    <Maximize2
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-champagne"
                    />
                  </button>
                ))}
              </div>
              <div className="mt-6 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setIndex((current) => (current - 1 + rooms.length) % rooms.length)
                  }
                  aria-label="Previous room"
                  className="inline-flex h-12 flex-1 items-center justify-center border border-midnight/20 text-midnight transition-colors hover:border-champagne"
                >
                  <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIndex((current) => (current + 1) % rooms.length)}
                  aria-label="Next room"
                  className="inline-flex h-12 flex-1 items-center justify-center border border-midnight/20 text-midnight transition-colors hover:border-champagne"
                >
                  <ChevronRight aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-5 text-xs leading-6 text-charcoal/55">
                Images illustrate the intended material mood only. They are not
                renders of this exact room.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-10 text-center">
            <p className="font-display text-3xl text-midnight">
              Interior schedule being prepared
            </p>
            <p className="mt-3 text-sm text-charcoal/65">
              This demonstration unit does not yet have room data.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FloorPlanDialog({
  unit,
  rooms,
  open,
  onOpenChange,
}: {
  unit: Unit;
  rooms: Room[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const totalArea = rooms.reduce((sum, room) => sum + room.areaSqft, 0);
  const leftRooms = rooms.filter((_, index) => index % 2 === 0);
  const rightRooms = rooms.filter((_, index) => index % 2 === 1);
  const rowHeight = 300 / Math.max(leftRooms.length, rightRooms.length, 1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0">
        <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
          <DialogHeader>
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-champagne">
              Concept floor plan · Unit {unit.unitNumber}
            </p>
            <DialogTitle className="mt-3 font-display text-4xl">
              Space, thoughtfully arranged.
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm text-ivory/60">
              Original schematic generated from demo room data. Not to scale and
              not for construction.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 sm:p-9">
          <div className="overflow-hidden border border-midnight/20 bg-white">
            <svg
              viewBox="0 0 640 440"
              role="img"
              aria-label={`Concept floor plan for fictional unit ${unit.unitNumber} with ${rooms.length} rooms`}
              className="h-auto w-full"
            >
              <rect width="640" height="440" fill="#f8f5ef" />
              <rect
                x="38"
                y="34"
                width="564"
                height="332"
                fill="none"
                stroke="#0b0b0b"
                strokeWidth="5"
              />
              <line
                x1="320"
                y1="34"
                x2="320"
                y2="366"
                stroke="#0b0b0b"
                strokeWidth="2.5"
              />
              {leftRooms.map((room, index) => {
                const y = 34 + index * rowHeight;
                const height = rowHeight;
                return (
                  <g key={room.id}>
                    <rect
                      x="38"
                      y={y}
                      width="282"
                      height={height}
                      fill={index % 2 === 0 ? "#efe8db" : "#f5efe4"}
                      stroke="#a6a29b"
                      strokeWidth="1"
                    />
                    <text
                      x="56"
                      y={y + 30}
                      fill="#0b0b0b"
                      fontSize="16"
                      fontFamily="Georgia, serif"
                    >
                      {room.name}
                    </text>
                    <text
                      x="56"
                      y={y + 52}
                      fill="#777169"
                      fontSize="11"
                      fontFamily="Arial, sans-serif"
                    >
                      {room.areaSqft} sq. ft.
                      {room.dimensions ? ` · ${room.dimensions}` : ""}
                    </text>
                  </g>
                );
              })}
              {rightRooms.map((room, index) => {
                const y = 34 + index * rowHeight;
                const height = rowHeight;
                return (
                  <g key={room.id}>
                    <rect
                      x="320"
                      y={y}
                      width="282"
                      height={height}
                      fill={index % 2 === 0 ? "#f5efe4" : "#efe8db"}
                      stroke="#a6a29b"
                      strokeWidth="1"
                    />
                    <text
                      x="338"
                      y={y + 30}
                      fill="#0b0b0b"
                      fontSize="16"
                      fontFamily="Georgia, serif"
                    >
                      {room.name}
                    </text>
                    <text
                      x="338"
                      y={y + 52}
                      fill="#777169"
                      fontSize="11"
                      fontFamily="Arial, sans-serif"
                    >
                      {room.areaSqft} sq. ft.
                      {room.dimensions ? ` · ${room.dimensions}` : ""}
                    </text>
                  </g>
                );
              })}
              <line
                x1="286"
                y1="366"
                x2="354"
                y2="366"
                stroke="#c8a96b"
                strokeWidth="8"
              />
              <text
                x="320"
                y="398"
                textAnchor="middle"
                fill="#0b0b0b"
                fontSize="12"
                fontFamily="Arial, sans-serif"
                letterSpacing="2"
              >
                PRIVATE LIFT LOBBY
              </text>
              <text
                x="38"
                y="424"
                fill="#777169"
                fontSize="10"
                fontFamily="Arial, sans-serif"
              >
                Fictional concept · Not to scale · Room area total {totalArea} sq. ft.
              </text>
            </svg>
          </div>
          <p className="mt-5 text-xs leading-6 text-charcoal/60">
            The drawing is a schematic composition of the demo room schedule,
            not an architectural plan. Actual layouts, dimensions, ventilation,
            structure and approvals would require professional design and
            verification.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DialogCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="dark" onClick={onClick}>
      Close
    </Button>
  );
}
