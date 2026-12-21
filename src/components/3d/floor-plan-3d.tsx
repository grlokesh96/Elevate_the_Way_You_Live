"use client";

import { Canvas, ThreeEvent, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { SceneEnvironment } from "@/components/3d/scene-environment";
import { InteriorFurniture } from "@/components/3d/interior-furniture";
import {
  FLOOR_PLAN_WALL_HEIGHT,
  FLOOR_PLAN_WALL_THICKNESS,
  getPlanCameraTarget,
  getRoomFloorGeometry,
  getRoomWallSegments,
} from "@/lib/floor-plan-geometry";
import {
  getRoomAreaSqft,
  getRoomDimensionLabel,
  type DimensionedFloorPlan,
  type DimensionedRoom,
  type FurnishingMode,
} from "@/types/floor-plan";

const WALL_HEIGHT = FLOOR_PLAN_WALL_HEIGHT;
const WALL_THICKNESS = FLOOR_PLAN_WALL_THICKNESS;

function RoomGeometry({
  room,
  selected,
  furnishing,
  onSelect,
}: {
  room: DimensionedRoom;
  selected: boolean;
  furnishing: FurnishingMode;
  onSelect: (roomId: string) => void;
}) {
  const { x, z, width, depth } = room.rect;
  const cx = x + width / 2;
  const cz = z + depth / 2;
  const isOutdoor = room.type === "balcony" || room.type === "terrace";

  return (
    <group>
      <mesh
        position={getRoomFloorGeometry(room).center}
        receiveShadow
        onClick={(event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          onSelect(room.id);
        }}
      >
        <boxGeometry args={getRoomFloorGeometry(room).size} />
        <meshStandardMaterial
          color={selected ? "#c8a96b" : isOutdoor ? "#b8c7b1" : "#e7dfd1"}
          emissive={selected ? "#8a6b34" : "#000000"}
          emissiveIntensity={selected ? 0.28 : 0}
          roughness={0.85}
        />
      </mesh>

      {selected ? (
        <mesh position={[cx, 0.15, cz]}>
          <boxGeometry args={[width + 0.08, 0.08, depth + 0.08]} />
          <meshBasicMaterial color="#c8a96b" transparent opacity={0.35} />
        </mesh>
      ) : null}

      {/* Four wall segments per room; shared edges overlap into single walls. */}
      {getRoomWallSegments(room).map((wall) => (
        <mesh
          key={wall.id}
          position={wall.position}
          castShadow
          receiveShadow
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            onSelect(room.id);
          }}
        >
          <boxGeometry args={wall.size} />
          <meshStandardMaterial
            color={selected ? "#d5bd85" : "#d8d0c1"}
            roughness={0.85}
          />
        </mesh>
      ))}

      {furnishing === "furnished" ? <InteriorFurniture room={room} /> : null}

      <Html
        position={[cx, 0.3, cz]}
        center
        distanceFactor={30}
        zIndexRange={[3, 0]}
      >
        <button
          type="button"
          onClick={() => onSelect(room.id)}
          aria-label={`${room.name}, ${getRoomDimensionLabel(room)}, ${getRoomAreaSqft(room)} square feet`}
          aria-pressed={selected}
          className={`pointer-events-auto w-max border px-2.5 py-1.5 text-center shadow-sm backdrop-blur-sm transition-colors ${
            selected
              ? "border-midnight bg-champagne text-midnight"
              : "border-midnight/15 bg-white/85 text-midnight hover:border-champagne"
          }`}
        >
          <span className="block font-sans text-[8px] font-semibold uppercase tracking-[0.16em]">
            {room.name}
          </span>
          <span className="mt-0.5 block font-sans text-[8px] text-charcoal/65">
            {getRoomDimensionLabel(room)}
          </span>
        </button>
      </Html>
    </group>
  );
}

function CameraRig({ plan, level }: { plan: DimensionedFloorPlan; level: 0 | 1 }) {
  const { camera } = useThree();
  const controls = useThree((state) => state.controls) as unknown as
    | { target: THREE.Vector3; update: () => void }
    | undefined;
  const initialized = useRef(false);

  useEffect(() => {
    if (!controls) return;
    const target = new THREE.Vector3(
      ...getPlanCameraTarget(plan.width, plan.depth, level),
    );
    if (!initialized.current) {
      camera.position.set(
        plan.width * 0.9,
        Math.max(plan.width, plan.depth) * 0.95,
        plan.depth * 1.15,
      );
      initialized.current = true;
    }
    controls.target.copy(target);
    controls.update();
  }, [camera, controls, level, plan.depth, plan.width]);

  return null;
}

export interface FloorPlan3DProps {
  plan: DimensionedFloorPlan;
  level: 0 | 1;
  selectedRoomId: string | null;
  furnishing: FurnishingMode;
  onSelectRoom: (roomId: string) => void;
}

export function FloorPlan3D({
  plan,
  level,
  selectedRoomId,
  furnishing,
  onSelectRoom,
}: FloorPlan3DProps) {
  const rooms = useMemo(
    () => plan.rooms.filter((room) => room.level === level),
    [level, plan.rooms],
  );

  return (
    <div className="border border-midnight/15 bg-midnight">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne">
          3D apartment layout · Level {level + 1}
        </p>
        <p className="font-sans text-[9px] uppercase tracking-[0.18em] text-ivory/50">
          Drag to rotate · Scroll to zoom · Right-drag to pan
        </p>
      </div>
      <div className="h-[560px] w-full sm:h-[640px]">
        <Canvas
          shadows
          dpr={[1, 1.6]}
          camera={{ position: [36, 42, 44], fov: 42, near: 0.1, far: 220 }}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          aria-label={`${plan.name} interactive 3D layout with ${rooms.length} rooms`}
          role="img"
        >
          <SceneEnvironment night={false} sunset={false} />
          <CameraRig plan={plan} level={level} />
          <group>
            {rooms.map((room) => (
              <RoomGeometry
                key={room.id}
                room={room}
                selected={room.id === selectedRoomId}
                furnishing={furnishing}
                onSelect={onSelectRoom}
              />
            ))}
          </group>
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enablePan
            screenSpacePanning
            minDistance={8}
            maxDistance={110}
            maxPolarAngle={Math.PI / 2.05}
          />
        </Canvas>
      </div>
    </div>
  );
}

export default FloorPlan3D;