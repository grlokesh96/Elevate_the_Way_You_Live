"use client";

import { useRef, useState } from "react";
import {
  Armchair,
  Bath,
  BedDouble,
  CookingPot,
  DoorOpen,
  Lamp,
  Minus,
  Plus,
  RotateCcw,
  Sofa,
  Toilet,
  Tv,
  UtensilsCrossed,
  WashingMachine,
  Wine,
} from "lucide-react";

import {
  getRoomAreaSqft,
  getRoomDimensionLabel,
  type DimensionedFloorPlan,
  type DimensionedRoom,
  type FurnishingMode,
} from "@/types/floor-plan";
import { cn, formatAreaSqft } from "@/lib/utils";

const MARGIN = 8;

function RoomFurniture({
  room,
  furnishing,
}: {
  room: DimensionedRoom;
  furnishing: FurnishingMode;
}) {
  if (furnishing === "unfurnished") return null;

  const { x, z, width, depth } = room.rect;
  const cx = x + width / 2;
  const cz = z + depth / 2;
  const minSide = Math.min(width, depth);
  const scale = Math.max(0.65, Math.min(1.2, minSide / 10));

  const iconProps = {
    "aria-hidden": true,
    className: "text-charcoal/45",
    strokeWidth: 1.2,
  } as const;

  if (room.type === "bedroom") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.75">
        <rect x={-width * 0.26} y={-depth * 0.26} width={width * 0.52} height={depth * 0.52} fill="#d8cbb4" stroke="#a6a29b" strokeWidth="0.5" />
        <rect x={-width * 0.26 + 1} y={-depth * 0.26 + 1} width={width * 0.52 - 2} height={depth * 0.14} fill="#efe8db" stroke="#a6a29b" strokeWidth="0.4" />
        <BedDouble x={-3} y={-2.5} width={6} height={5} {...iconProps} />
      </g>
    );
  }

  if (room.type === "living") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.3} y={-depth * 0.12} width={width * 0.6} height={depth * 0.24} rx="1" fill="#c9bca3" stroke="#a6a29b" strokeWidth="0.5" />
        <rect x={-width * 0.18} y={depth * 0.22} width={width * 0.36} height={depth * 0.16} fill="#b7a88e" stroke="#a6a29b" strokeWidth="0.5" />
        <Sofa x={-3.2} y={-3.2} width={6.4} height={6.4} {...iconProps} />
      </g>
    );
  }

  if (room.type === "dining") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.25} y={-depth * 0.18} width={width * 0.5} height={depth * 0.36} rx="1" fill="#c9bca3" stroke="#a6a29b" strokeWidth="0.5" />
        <UtensilsCrossed x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "kitchen") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.38} y={-depth * 0.36} width={width * 0.76} height={depth * 0.18} fill="#b7a88e" stroke="#a6a29b" strokeWidth="0.5" />
        <rect x={-width * 0.38} y={-depth * 0.18} width={width * 0.18} height={depth * 0.54} fill="#b7a88e" stroke="#a6a29b" strokeWidth="0.5" />
        <CookingPot x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "bathroom") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.3} y={-depth * 0.32} width={width * 0.6} height={depth * 0.24} rx="1" fill="#d4e0e2" stroke="#8fa7ad" strokeWidth="0.5" />
        <circle cx={0} cy={depth * 0.16} r={Math.min(width, depth) * 0.12} fill="#d4e0e2" stroke="#8fa7ad" strokeWidth="0.5" />
        <Bath x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "study") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.3} y={-depth * 0.16} width={width * 0.6} height={depth * 0.32} fill="#c9bca3" stroke="#a6a29b" strokeWidth="0.5" />
        <Tv x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "utility") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.25} y={-depth * 0.25} width={width * 0.5} height={depth * 0.5} fill="#d8d1c3" stroke="#a6a29b" strokeWidth="0.5" />
        <WashingMachine x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "lounge") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <rect x={-width * 0.3} y={-depth * 0.15} width={width * 0.6} height={depth * 0.3} rx="1" fill="#c9bca3" stroke="#a6a29b" strokeWidth="0.5" />
        <Armchair x={-3} y={-3} width={6} height={6} {...iconProps} />
      </g>
    );
  }

  if (room.type === "balcony" || room.type === "terrace") {
    return (
      <g transform={`translate(${cx} ${cz}) scale(${scale})`} opacity="0.72">
        <Lamp x={-4.5} y={-3} width={5} height={5} {...iconProps} />
        <Wine x={1} y={-3} width={5} height={5} {...iconProps} />
        <rect x={-width * 0.2} y={depth * 0.15} width={width * 0.4} height={depth * 0.18} rx="1" fill="#5f7356" stroke="#3d5339" strokeWidth="0.5" />
      </g>
    );
  }

  return (
    <g transform={`translate(${cx} ${cz})`} opacity="0.6">
      <DoorOpen x={-3} y={-3} width={6} height={6} {...iconProps} />
    </g>
  );
}

export function FloorPlan2D({
  plan,
  selectedRoomId,
  level,
  furnishing,
  zoom,
  panX,
  panY,
  onSelectRoom,
  onZoomIn,
  onZoomOut,
  onReset,
  onPan,
}: {
  plan: DimensionedFloorPlan;
  selectedRoomId: string | null;
  level: 0 | 1;
  furnishing: FurnishingMode;
  zoom: number;
  panX: number;
  panY: number;
  onSelectRoom: (roomId: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onPan: (x: number, y: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const levelRooms = plan.rooms.filter((room) => room.level === level);
  const selectedRoom = plan.rooms.find((room) => room.id === selectedRoomId);
  const viewWidth = plan.width + MARGIN * 2;
  const viewHeight = plan.depth + MARGIN * 2;

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    setDragging(true);
    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      panX,
      panY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const deltaX = (event.clientX - dragStart.current.x) / zoom;
    const deltaY = (event.clientY - dragStart.current.y) / zoom;
    onPan(dragStart.current.panX + deltaX, dragStart.current.panY + deltaY);
  };

  const handlePointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    setDragging(false);
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  return (
    <div className="border border-midnight/15 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-midnight/10 px-4 py-3 sm:px-5">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-stone">
          2D dimensioned plan · {Math.round(zoom * 100)}%
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onZoomOut}
            disabled={zoom <= 1}
            aria-label="Zoom out of floor plan"
            className="inline-flex h-10 w-10 items-center justify-center border border-midnight/20 text-midnight transition-colors hover:border-champagne disabled:opacity-40"
          >
            <Minus aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            disabled={zoom >= 3}
            aria-label="Zoom in to floor plan"
            className="inline-flex h-10 w-10 items-center justify-center border border-midnight/20 text-midnight transition-colors hover:border-champagne disabled:opacity-40"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 items-center gap-2 border border-midnight/20 px-4 font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-charcoal/75 transition-colors hover:border-champagne"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            Reset view
          </button>
        </div>
      </div>

      <div className="overflow-hidden bg-[#e9e3d8]">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          role="group"
          aria-label={`${plan.name} interactive floor plan. ${levelRooms.length} rooms on this level. Use Tab to move between rooms and Enter or Space to select.`}
          className={cn(
            "h-auto w-full touch-none select-none",
            zoom > 1 ? "cursor-grab" : "cursor-default",
            dragging && "cursor-grabbing",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={(event) => {
            if (event.key === "+" || event.key === "=") {
              event.preventDefault();
              onZoomIn();
            }
            if (event.key === "-") {
              event.preventDefault();
              onZoomOut();
            }
            if (event.key === "0") {
              event.preventDefault();
              onReset();
            }
          }}
        >
          <defs>
            <pattern id="plan-grid" width="1" height="1" patternUnits="userSpaceOnUse">
              <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#a6a29b" strokeOpacity="0.15" strokeWidth="0.06" />
            </pattern>
            <pattern id="plan-grid-major" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#a6a29b" strokeOpacity="0.24" strokeWidth="0.1" />
            </pattern>
          </defs>

          <g transform={`translate(${MARGIN + panX} ${MARGIN + panY}) scale(${zoom})`}>
            <rect
              x={-MARGIN}
              y={-MARGIN}
              width={viewWidth}
              height={viewHeight}
              fill="url(#plan-grid)"
            />
            <rect
              x={-MARGIN}
              y={-MARGIN}
              width={viewWidth}
              height={viewHeight}
              fill="url(#plan-grid-major)"
            />

            {/* External walls */}
            <rect
              x={0}
              y={0}
              width={plan.width}
              height={plan.depth}
              fill="#f8f5ef"
              stroke="#0b0b0b"
              strokeWidth="0.7"
            />

            {levelRooms.map((room) => {
              const selected = room.id === selectedRoomId;
              const area = getRoomAreaSqft(room);
              const centreX = room.rect.x + room.rect.width / 2;
              const centreZ = room.rect.z + room.rect.depth / 2;
              const compact = room.rect.width < 7 || room.rect.depth < 6;

              return (
                <g
                  key={room.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${room.name}, ${getRoomDimensionLabel(room)}, ${formatAreaSqft(area)}${selected ? ", selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => onSelectRoom(room.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectRoom(room.id);
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      (event.currentTarget as SVGGElement).blur();
                    }
                  }}
                  className="cursor-pointer outline-none"
                  data-room-id={room.id}
                >
                  <rect
                    x={room.rect.x}
                    y={room.rect.z}
                    width={room.rect.width}
                    height={room.rect.depth}
                    fill={
                      selected
                        ? "#c8a96b"
                        : room.type === "balcony" || room.type === "terrace"
                          ? "#dce4dc"
                          : room.type === "bathroom"
                            ? "#e5e9e8"
                            : "#f2ece1"
                    }
                    fillOpacity={selected ? 0.58 : 1}
                    stroke={selected ? "#8a6b34" : "#7d776d"}
                    strokeWidth={selected ? 0.65 : 0.32}
                    className="transition-[fill,stroke] duration-300 hover:fill-[#e6d7b9]"
                  />
                  <RoomFurniture room={room} furnishing={furnishing} />
                  <text
                    x={centreX}
                    y={centreZ - (compact ? 0.4 : 0.8)}
                    textAnchor="middle"
                    fill="#0b0b0b"
                    fontSize={compact ? 1.5 : 1.85}
                    fontFamily="Georgia, serif"
                    pointerEvents="none"
                  >
                    {room.name}
                  </text>
                  <text
                    x={centreX}
                    y={centreZ + (compact ? 1.5 : 1.9)}
                    textAnchor="middle"
                    fill="#5f594f"
                    fontSize={compact ? 1.1 : 1.35}
                    fontFamily="Arial, sans-serif"
                    pointerEvents="none"
                  >
                    {getRoomDimensionLabel(room)}
                  </text>
                  {!compact ? (
                    <text
                      x={centreX}
                      y={centreZ + 3.8}
                      textAnchor="middle"
                      fill="#777169"
                      fontSize={1.15}
                      fontFamily="Arial, sans-serif"
                      pointerEvents="none"
                    >
                      {area} sq. ft.
                    </text>
                  ) : null}
                  <rect
                    x={room.rect.x + 0.18}
                    y={room.rect.z + 0.18}
                    width={Math.max(0, room.rect.width - 0.36)}
                    height={Math.max(0, room.rect.depth - 0.36)}
                    fill="none"
                    stroke="#c8a96b"
                    strokeWidth="0.55"
                    strokeDasharray="0.8 0.6"
                    opacity={0}
                    className="focus-ring"
                    pointerEvents="none"
                  />
                </g>
              );
            })}

            {/* Doors */}
            {plan.doors
              .filter((door) =>
                levelRooms.some((room) => room.id === door.roomId),
              )
              .map((door) => (
                <line
                  key={door.id}
                  x1={
                    door.orientation === "horizontal"
                      ? door.x - door.width / 2
                      : door.x
                  }
                  y1={
                    door.orientation === "horizontal"
                      ? door.z
                      : door.z - door.width / 2
                  }
                  x2={
                    door.orientation === "horizontal"
                      ? door.x + door.width / 2
                      : door.x
                  }
                  y2={
                    door.orientation === "horizontal"
                      ? door.z
                      : door.z + door.width / 2
                  }
                  stroke="#c8a96b"
                  strokeWidth="0.9"
                  strokeLinecap="square"
                />
              ))}

            {/* Windows */}
            {plan.windows
              .filter((item) =>
                levelRooms.some((room) => room.id === item.roomId),
              )
              .map((item) => (
                <line
                  key={item.id}
                  x1={
                    item.orientation === "horizontal"
                      ? item.x - item.width / 2
                      : item.x
                  }
                  y1={
                    item.orientation === "horizontal"
                      ? item.z
                      : item.z - item.width / 2
                  }
                  x2={
                    item.orientation === "horizontal"
                      ? item.x + item.width / 2
                      : item.x
                  }
                  y2={
                    item.orientation === "horizontal"
                      ? item.z
                      : item.z + item.width / 2
                  }
                  stroke="#6f96a4"
                  strokeWidth="0.65"
                />
              ))}

            {/* Overall dimension lines */}
            <g stroke="#8a6b34" strokeWidth="0.16" fill="#8a6b34" fontFamily="Arial, sans-serif" fontSize="1.5">
              <line x1={0} y1={-3.8} x2={plan.width} y2={-3.8} />
              <line x1={0} y1={-5} x2={0} y2={-2.6} />
              <line x1={plan.width} y1={-5} x2={plan.width} y2={-2.6} />
              <text x={plan.width / 2} y={-4.8} textAnchor="middle">
                {plan.width} ft
              </text>
              <line x1={-3.8} y1={0} x2={-3.8} y2={plan.depth} />
              <line x1={-5} y1={0} x2={-2.6} y2={0} />
              <line x1={-5} y1={plan.depth} x2={-2.6} y2={plan.depth} />
              <text
                x={-5.4}
                y={plan.depth / 2}
                textAnchor="middle"
                transform={`rotate(-90 ${-5.4} ${plan.depth / 2})`}
              >
                {plan.depth} ft
              </text>
            </g>

            {selectedRoom && selectedRoom.level === level ? (
              <g stroke="#8a6b34" strokeWidth="0.2" fill="#8a6b34" fontFamily="Arial, sans-serif" fontSize="1.5">
                <line
                  x1={selectedRoom.rect.x}
                  y1={selectedRoom.rect.z + selectedRoom.rect.depth + 2}
                  x2={selectedRoom.rect.x + selectedRoom.rect.width}
                  y2={selectedRoom.rect.z + selectedRoom.rect.depth + 2}
                />
                <text
                  x={selectedRoom.rect.x + selectedRoom.rect.width / 2}
                  y={selectedRoom.rect.z + selectedRoom.rect.depth + 4.4}
                  textAnchor="middle"
                >
                  {getRoomDimensionLabel(selectedRoom)}
                </text>
              </g>
            ) : null}

            <text
              x={0}
              y={plan.depth + 6.4}
              fill="#777169"
              fontSize="1.35"
              fontFamily="Arial, sans-serif"
              letterSpacing="0.18"
            >
              DIMENSIONED IN FEET · {furnishing.toUpperCase()} · FICTIONAL SCHEMATIC
            </text>
          </g>
        </svg>
      </div>

      <div className="flex flex-col gap-3 border-t border-midnight/10 px-4 py-4 text-xs leading-6 text-charcoal/60 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p>
          Tab to a room, press Enter or Space to select. Use + / − / 0 to zoom
          and reset. Drag to pan at higher zoom.
        </p>
        <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
          {formatAreaSqft(plan.carpetAreaSqft)} carpet · {formatAreaSqft(plan.builtUpAreaSqft)} built-up
        </p>
      </div>
    </div>
  );
}

export default FloorPlan2D;

export function RoomSelectionList({
  plan,
  level,
  selectedRoomId,
  onSelectRoom,
}: {
  plan: DimensionedFloorPlan;
  level: 0 | 1;
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
}) {
  const rooms = plan.rooms.filter((room) => room.level === level);

  return (
    <div className="border border-midnight/15 bg-white p-5 sm:p-6">
      <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
        Rooms · Level {level + 1}
      </p>
      <ul className="mt-4 space-y-2">
        {rooms.map((room) => {
          const selected = room.id === selectedRoomId;
          return (
            <li key={room.id}>
              <button
                type="button"
                onClick={() => onSelectRoom(room.id)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center justify-between gap-4 border px-4 py-3 text-left transition-colors",
                  selected
                    ? "border-champagne bg-champagne/10"
                    : "border-midnight/12 hover:border-champagne/60",
                )}
              >
                <span>
                  <span className="block font-display text-xl text-midnight">
                    {room.name}
                  </span>
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.18em] text-stone">
                    {getRoomDimensionLabel(room)}
                  </span>
                </span>
                <span className="font-sans text-xs text-charcoal/70">
                  {formatAreaSqft(getRoomAreaSqft(room))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-[10px] leading-5 text-charcoal/50">
        This list mirrors the plan selection. Switching between 2D, 3D and
        furnishing never clears the selected room or its dimensions.
      </p>
    </div>
  );
}
