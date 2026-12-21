"use client";

import { Canvas, ThreeEvent, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { SceneEnvironment } from "@/components/3d/scene-environment";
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

function Furniture({ room }: { room: DimensionedRoom }) {
  const { x, z, width, depth } = room.rect;
  const cx = x + width / 2;
  const cz = z + depth / 2;

  const wood = "#9a8365";
  const fabric = "#c9bca3";
  const lightFabric = "#ddd2bd";
  const metal = "#6c6a64";
  const plant = "#52634a";

  if (room.type === "bedroom") {
    return (
      <group position={[cx, 0.35, cz]}>
        <mesh castShadow position={[0, 0.25, 0]}>
          <boxGeometry args={[width * 0.55, 0.5, depth * 0.55]} />
          <meshStandardMaterial color={lightFabric} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, 0.75, -depth * 0.23]}>
          <boxGeometry args={[width * 0.57, 1, 0.18]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        <mesh castShadow position={[-width * 0.17, 0.72, -depth * 0.12]}>
          <boxGeometry args={[width * 0.18, 0.18, depth * 0.12]} />
          <meshStandardMaterial color="#f0e8da" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[width * 0.17, 0.72, -depth * 0.12]}>
          <boxGeometry args={[width * 0.18, 0.18, depth * 0.12]} />
          <meshStandardMaterial color="#f0e8da" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (room.type === "living") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.48, depth * 0.12]}>
          <boxGeometry args={[width * 0.55, 0.85, depth * 0.22]} />
          <meshStandardMaterial color={fabric} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.42, -depth * 0.18]}>
          <boxGeometry args={[width * 0.42, 0.32, depth * 0.24]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        <mesh castShadow position={[width * 0.35, 0.32, 0]}>
          <cylinderGeometry args={[0.45, 0.5, 0.65, 24]} />
          <meshStandardMaterial color={metal} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh castShadow position={[-width * 0.34, 0.55, -depth * 0.25]}>
          <cylinderGeometry args={[0.35, 0.45, 1.1, 12]} />
          <meshStandardMaterial color={plant} roughness={0.95} />
        </mesh>
      </group>
    );
  }

  if (room.type === "dining") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.85, 0]}>
          <boxGeometry args={[width * 0.55, 0.15, depth * 0.42]} />
          <meshStandardMaterial color={wood} roughness={0.65} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * width * 0.34, 0, 0]}>
            <mesh castShadow position={[0, 0.55, 0]}>
              <boxGeometry args={[0.55, 0.16, depth * 0.4]} />
              <meshStandardMaterial color={fabric} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.12, 0.6, 0.12]} />
              <meshStandardMaterial color={metal} metalness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (room.type === "kitchen") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.55, -depth * 0.32]}>
          <boxGeometry args={[width * 0.78, 1.1, 0.7]} />
          <meshStandardMaterial color="#b7a88e" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.14, -depth * 0.32]}>
          <boxGeometry args={[width * 0.8, 0.08, 0.76]} />
          <meshStandardMaterial color="#4f4a42" roughness={0.35} />
        </mesh>
        <mesh castShadow position={[-width * 0.32, 0.55, 0]}>
          <boxGeometry args={[0.7, 1.1, depth * 0.55]} />
          <meshStandardMaterial color="#b7a88e" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.85, -depth * 0.32]}>
          <boxGeometry args={[width * 0.68, 0.75, 0.35]} />
          <meshStandardMaterial color="#8b7e6b" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (room.type === "bathroom") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.38, -depth * 0.28]}>
          <boxGeometry args={[width * 0.6, 0.76, depth * 0.22]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.62, depth * 0.2]}>
          <cylinderGeometry args={[0.34, 0.42, 0.55, 20]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
        <mesh position={[width * 0.25, 0.55, depth * 0.2]}>
          <boxGeometry args={[0.6, 0.12, 0.5]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
      </group>
    );
  }

  if (room.type === "study") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.85, 0]}>
          <boxGeometry args={[width * 0.58, 0.14, depth * 0.4]} />
          <meshStandardMaterial color={wood} roughness={0.65} />
        </mesh>
        <mesh castShadow position={[0, 0.55, depth * 0.28]}>
          <boxGeometry args={[0.8, 1.1, 0.7]} />
          <meshStandardMaterial color={fabric} roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (room.type === "utility") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.6, 0]}>
          <boxGeometry args={[width * 0.55, 1.2, depth * 0.45]} />
          <meshStandardMaterial color="#c8c4bb" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (room.type === "lounge") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.45, depth * 0.15]}>
          <boxGeometry args={[width * 0.55, 0.8, depth * 0.24]} />
          <meshStandardMaterial color={fabric} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.45, -depth * 0.22]}>
          <boxGeometry args={[width * 0.4, 0.3, depth * 0.18]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.45, 0.6, 1, 12]} />
        <meshStandardMaterial color={plant} roughness={0.95} />
      </mesh>
      <mesh castShadow position={[width * 0.25, 0.5, -depth * 0.15]}>
        <boxGeometry args={[1.1, 0.12, 0.6]} />
        <meshStandardMaterial color={wood} roughness={0.7} />
      </mesh>
    </group>
  );
}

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

      {furnishing === "furnished" ? <Furniture room={room} /> : null}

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