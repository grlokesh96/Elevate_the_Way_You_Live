"use client";

/*
 * React Three Fiber exposes the camera and renderer as mutable scene-graph
 * objects. Look-around state, pointer capture and per-frame interpolation are
 * intentionally handled outside React's render cycle.
 */
/* eslint-disable react-hooks/immutability */

import { useQuality } from "./adaptive-canvas";
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { InteriorFurniture } from "@/components/3d/interior-furniture";
import {
  FLOOR_PLAN_WALL_THICKNESS,
  getRoomFloorGeometry,
  getRoomWallSegments,
} from "@/lib/floor-plan-geometry";
import { useFloorMaterial, useWallMaterial } from "@/lib/procedural-materials";
import { getTourHotspots } from "@/lib/virtual-tour-rooms";
import type { DimensionedFloorPlan, DimensionedRoom } from "@/types/floor-plan";
import type { VirtualTourPreferences } from "@/types/virtual-tour";
import { WALL_COLORS } from "@/constants/virtual-tour";

const TOUR_WALL_HEIGHT = 9;
const EYE_HEIGHT = 5.2;
const TRANSITION_DURATION = 1.05;

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

export interface TourCameraPose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  fov: number;
}

export function getRoomCameraPose(room: DimensionedRoom): TourCameraPose {
  return {
    x: room.rect.x + room.rect.width / 2,
    z: room.rect.z + room.rect.depth / 2,
    yaw: 0,
    pitch: 0,
    fov: 62,
  };
}

function TourCameraRig({
  room,
  transitionKey,
  interactive,
  autoRotate,
}: {
  room: DimensionedRoom;
  transitionKey: number;
  interactive: boolean;
  autoRotate: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const { invalidate, gl } = useThree();
  const poseRef = useRef<TourCameraPose>(getRoomCameraPose(room));
  const transitionRef = useRef<{
    active: boolean;
    elapsed: number;
    from: TourCameraPose;
    to: TourCameraPose;
  }>({
    active: false,
    elapsed: 0,
    from: getRoomCameraPose(room),
    to: getRoomCameraPose(room),
  });
  const dragRef = useRef({
    active: false,
    x: 0,
    y: 0,
    moved: false,
  });
  const fovRef = useRef(62);

  useEffect(() => {
    const next = getRoomCameraPose(room);
    const current = poseRef.current;
    transitionRef.current = {
      active: !reduced,
      elapsed: 0,
      from: { ...current },
      to: {
        ...next,
        // Keep the user's field of view when moving between rooms.
        fov: current.fov,
      },
    };
    if (reduced) poseRef.current = transitionRef.current.to;
    invalidate();
  }, [room, transitionKey, invalidate, reduced]);

  useEffect(() => {
    if (!interactive) return;
    const canvas = gl.domElement;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";

    const handlePointerDown = (event: PointerEvent) => {
      dragRef.current = {
        active: true,
        x: event.clientX,
        y: event.clientY,
        moved: false,
      };
      canvas.setPointerCapture?.(event.pointerId);
      canvas.style.cursor = "grabbing";
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragRef.current.active) return;
      invalidate();
      const deltaX = event.clientX - dragRef.current.x;
      const deltaY = event.clientY - dragRef.current.y;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 1) {
        dragRef.current.moved = true;
      }
      poseRef.current.yaw -= deltaX * 0.0045;
      poseRef.current.pitch = THREE.MathUtils.clamp(
        poseRef.current.pitch - deltaY * 0.0035,
        -1.15,
        1.15,
      );
      dragRef.current.x = event.clientX;
      dragRef.current.y = event.clientY;
    };

    const handlePointerUp = (event: PointerEvent) => {
      dragRef.current.active = false;
      canvas.releasePointerCapture?.(event.pointerId);
      canvas.style.cursor = "grab";
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      fovRef.current = THREE.MathUtils.clamp(
        fovRef.current + event.deltaY * 0.025,
        42,
        78,
      );
      invalidate();
      poseRef.current.fov = fovRef.current;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      invalidate();
      if (event.key === "ArrowLeft") {
        poseRef.current.yaw += 0.12;
        event.preventDefault();
      }
      if (event.key === "ArrowRight") {
        poseRef.current.yaw -= 0.12;
        event.preventDefault();
      }
      if (event.key === "ArrowUp") {
        poseRef.current.pitch = Math.min(1.15, poseRef.current.pitch + 0.1);
        event.preventDefault();
      }
      if (event.key === "ArrowDown") {
        poseRef.current.pitch = Math.max(-1.15, poseRef.current.pitch - 0.1);
        event.preventDefault();
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    canvas.addEventListener("keydown", handleKeyDown);
    canvas.tabIndex = 0;

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("keydown", handleKeyDown);
    };
  }, [gl, interactive, invalidate]);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.08);
    const transition = transitionRef.current;
    let pose = poseRef.current;

    if (transition.active) {
      state.invalidate();
      transition.elapsed += step;
      const progress = Math.min(1, transition.elapsed / TRANSITION_DURATION);
      const eased = easeInOutCubic(progress);
      pose = {
        x: THREE.MathUtils.lerp(transition.from.x, transition.to.x, eased),
        z: THREE.MathUtils.lerp(transition.from.z, transition.to.z, eased),
        yaw: THREE.MathUtils.lerp(
          transition.from.yaw,
          transition.to.yaw,
          eased,
        ),
        pitch: THREE.MathUtils.lerp(
          transition.from.pitch,
          transition.to.pitch,
          eased,
        ),
        fov: THREE.MathUtils.lerp(
          transition.from.fov,
          transition.to.fov,
          eased,
        ),
      };
      if (progress >= 1) {
        transition.active = false;
        poseRef.current = { ...transition.to };
      }
    } else if (autoRotate && interactive) {
      pose.yaw += step * 0.055;
    }

    const current = state.camera as THREE.PerspectiveCamera;
    current.position.set(pose.x, EYE_HEIGHT, pose.z);
    current.rotation.order = "YXZ";
    current.rotation.y = pose.yaw;
    current.rotation.x = pose.pitch;
    if (Math.abs(current.fov - pose.fov) > 0.01) {
      current.fov = pose.fov;
      current.updateProjectionMatrix();
    }
  });

  return null;
}

function TourRoom({
  room,
  plan,
  preferences,
  interactive,
  onHotspotSelect,
}: {
  room: DimensionedRoom;
  plan: DimensionedFloorPlan;
  preferences: VirtualTourPreferences;
  interactive: boolean;
  onHotspotSelect?: (roomId: string) => void;
}) {
  const wallColor = WALL_COLORS[preferences.wallColor].value;
  const wallMaterial = useWallMaterial(wallColor);
  const floorMaterial = useFloorMaterial(
    preferences.flooring,
    useQuality() === "Low" ? 256 : 512,
  );
  const hotspots = useMemo(
    () => (interactive ? getTourHotspots(plan, room.id) : []),
    [interactive, plan, room.id],
  );
  const floor = getRoomFloorGeometry(room);
  const walls = getRoomWallSegments(room);

  return (
    <group>
      <mesh position={floor.center} receiveShadow material={floorMaterial}>
        <boxGeometry args={floor.size} />
      </mesh>

      {walls.map((wall) => (
        <mesh
          key={wall.id}
          position={[wall.position[0], TOUR_WALL_HEIGHT / 2, wall.position[2]]}
          castShadow
          receiveShadow
          material={wallMaterial}
        >
          <boxGeometry args={[wall.size[0], TOUR_WALL_HEIGHT, wall.size[2]]} />
        </mesh>
      ))}

      <mesh
        position={[
          room.rect.x + room.rect.width / 2,
          TOUR_WALL_HEIGHT,
          room.rect.z + room.rect.depth / 2,
        ]}
        receiveShadow
      >
        <boxGeometry args={[room.rect.width, 0.12, room.rect.depth]} />
        <meshStandardMaterial
          color="#f3eee4"
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      {plan.windows
        .filter((window) => window.roomId === room.id)
        .map((window) => (
          <group key={window.id}>
            <mesh position={[window.x, TOUR_WALL_HEIGHT * 0.58, window.z]}>
              <boxGeometry
                args={
                  window.orientation === "horizontal"
                    ? [window.width, 3.2, 0.08]
                    : [0.08, 3.2, window.width]
                }
              />
              <meshStandardMaterial
                color="#9db7bf"
                emissive="#6f8e9c"
                emissiveIntensity={0.22}
                metalness={0.2}
                roughness={0.2}
                transparent
                opacity={0.72}
              />
            </mesh>
            <mesh position={[window.x, TOUR_WALL_HEIGHT * 0.58, window.z]}>
              <boxGeometry
                args={
                  window.orientation === "horizontal"
                    ? [window.width + 0.25, 3.4, 0.12]
                    : [0.12, 3.4, window.width + 0.25]
                }
              />
              <meshStandardMaterial color="#6b5b46" roughness={0.5} />
            </mesh>
          </group>
        ))}

      {plan.doors
        .filter((door) => door.roomId === room.id)
        .map((door) => (
          <group key={door.id}>
            <mesh position={[door.x, 3.6, door.z]} castShadow>
              <boxGeometry
                args={
                  door.orientation === "horizontal"
                    ? [door.width, 7.2, 0.12]
                    : [0.12, 7.2, door.width]
                }
              />
              <meshStandardMaterial color="#7a6149" roughness={0.65} />
            </mesh>
            <mesh
              position={[
                door.orientation === "horizontal"
                  ? door.x + door.width * 0.32
                  : door.x + 0.12,
                3.4,
                door.orientation === "horizontal"
                  ? door.z + 0.1
                  : door.z + door.width * 0.32,
              ]}
            >
              <sphereGeometry args={[0.12, 16, 16]} />
              <meshStandardMaterial
                color="#c8a96b"
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>
          </group>
        ))}

      {/* Ceiling light fixture */}
      <group
        position={[
          room.rect.x + room.rect.width / 2,
          TOUR_WALL_HEIGHT - 0.15,
          room.rect.z + room.rect.depth / 2,
        ]}
      >
        <mesh>
          <cylinderGeometry args={[0.45, 0.65, 0.15, 24]} />
          <meshStandardMaterial
            color="#e7d9ba"
            emissive="#f6d59a"
            emissiveIntensity={preferences.lighting === "night" ? 1.8 : 0.35}
          />
        </mesh>
        {preferences.lighting === "night" ? (
          <pointLight
            position={[0, -0.6, 0]}
            intensity={18}
            distance={18}
            color="#f6c983"
          />
        ) : null}
      </group>

      <InteriorFurniture room={room} style={preferences.furnitureStyle} />

      {hotspots.map((hotspot) => (
        <Html
          key={`${hotspot.roomId}-${hotspot.label}`}
          position={hotspot.position}
          center
          distanceFactor={20}
          zIndexRange={[4, 0]}
        >
          <button
            type="button"
            onClick={() => onHotspotSelect?.(hotspot.roomId)}
            className="group pointer-events-auto flex w-max items-center gap-2 border border-white/30 bg-midnight/80 px-3 py-2 text-left text-ivory shadow-lg backdrop-blur-md transition-colors hover:border-champagne hover:bg-midnight"
            aria-label={`Go to ${hotspot.label}`}
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-champagne opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-champagne" />
            </span>
            <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.18em]">
              {hotspot.label}
            </span>
          </button>
        </Html>
      ))}
    </group>
  );
}

export interface VirtualTourSceneProps {
  plan: DimensionedFloorPlan;
  room: DimensionedRoom;
  preferences: VirtualTourPreferences;
  transitionKey: number;
  interactive?: boolean;
  autoRotate?: boolean;
  onHotspotSelect?: (roomId: string) => void;
  onReady?: () => void;
}

export function VirtualTourScene({
  plan,
  room,
  preferences,
  transitionKey,
  interactive = true,
  autoRotate = false,
  onHotspotSelect,
  onReady,
}: VirtualTourSceneProps) {
  return (
    <TourRoom
      room={room}
      plan={plan}
      preferences={preferences}
      interactive={interactive}
      onHotspotSelect={onHotspotSelect}
    />
  );
}

export { TourCameraRig, EYE_HEIGHT, TOUR_WALL_HEIGHT };
