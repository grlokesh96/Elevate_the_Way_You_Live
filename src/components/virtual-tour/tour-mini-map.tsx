"use client";

import { cn } from "@/lib/utils";
import { getTourRoomLabel } from "@/lib/virtual-tour-rooms";
import type { DimensionedFloorPlan } from "@/types/floor-plan";

export function TourMiniMap({
  plan,
  level,
  currentRoomId,
  onSelectRoom,
  onLevelChange,
}: {
  plan: DimensionedFloorPlan;
  level: 0 | 1;
  currentRoomId: string;
  onSelectRoom: (roomId: string) => void;
  onLevelChange: (level: 0 | 1) => void;
}) {
  const rooms = plan.rooms.filter((room) => room.level === level);

  return (
    <div className="border border-white/12 bg-white/[0.035] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne">
          Mini floor plan
        </p>
        {plan.levels === 2 ? (
          <div className="flex border border-white/15" role="group" aria-label="Tour level">
            {([0, 1] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onLevelChange(item)}
                aria-pressed={level === item}
                className={cn(
                  "h-8 px-3 font-sans text-[8px] font-semibold uppercase tracking-[0.16em]",
                  level === item
                    ? "bg-champagne text-midnight"
                    : "text-ivory/60 hover:text-champagne",
                )}
              >
                L{item + 1}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`-2 -2 ${plan.width + 4} ${plan.depth + 4}`}
        role="group"
        aria-label={`${plan.name} mini floor plan with ${rooms.length} rooms`}
        className="mt-3 h-auto w-full"
      >
        <rect
          x={-2}
          y={-2}
          width={plan.width + 4}
          height={plan.depth + 4}
          fill="#171717"
        />
        {rooms.map((room) => {
          const current = room.id === currentRoomId;
          return (
            <g
              key={room.id}
              role="button"
              tabIndex={0}
              aria-label={`${getTourRoomLabel(room)}${current ? ", current room" : ""}`}
              aria-pressed={current}
              onClick={() => onSelectRoom(room.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectRoom(room.id);
                }
              }}
              className="cursor-pointer outline-none"
            >
              <rect
                x={room.rect.x}
                y={room.rect.z}
                width={room.rect.width}
                height={room.rect.depth}
                fill={current ? "#c8a96b" : "#2b2b29"}
                fillOpacity={current ? 0.85 : 1}
                stroke={current ? "#f3dfae" : "#6b675f"}
                strokeWidth={current ? 0.7 : 0.3}
                className="transition-colors hover:fill-[#4a463d]"
              />
              <text
                x={room.rect.x + room.rect.width / 2}
                y={room.rect.z + room.rect.depth / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={current ? "#0b0b0b" : "#d8d2c6"}
                fontSize="1.6"
                fontFamily="Arial, sans-serif"
                pointerEvents="none"
              >
                {getTourRoomLabel(room)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-3 text-[10px] leading-5 text-ivory/45">
        Select any room in the mini plan to move directly. The highlighted room
        is your current position.
      </p>
    </div>
  );
}

export default TourMiniMap;