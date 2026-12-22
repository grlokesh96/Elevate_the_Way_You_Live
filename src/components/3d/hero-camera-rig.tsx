"use client";

/*
 * React Three Fiber deliberately exposes the camera and renderer as mutable
 * scene-graph objects. Per-frame interpolation and pointer-driven cursor state
 * must happen outside React's render cycle, so the compiler immutability rule
 * is disabled for this file only.
 */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

interface CameraRigProps {
  paused: boolean;
  resetSignal: number;
}

const BASE_TARGET = new THREE.Vector3(0, 5.2, 0);

export function HeroCameraRig({ paused, resetSignal }: CameraRigProps) {
  const { gl, invalidate } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const drag = useRef({ active: false, x: 0, yaw: 0, pitch: 0, moved: false });
  const scrollProgress = useRef(0);
  const yawOffset = useRef(0);
  const pitchOffset = useRef(0);
  const target = useRef(new THREE.Vector3());
  const autoYaw = useRef(0);

  useEffect(() => {
    autoYaw.current = 0;
    yawOffset.current = 0;
    pitchOffset.current = 0;
    scrollProgress.current = Math.min(window.scrollY / window.innerHeight, 1);
    invalidate();
  }, [resetSignal, invalidate]);

  useEffect(() => {
    const canvas = gl.domElement;
    const viewport = new THREE.Vector2();

    const setCanvasCursor = (cursor: string) => {
      canvas.style.cursor = cursor;
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointer.current.x =
        (event.offsetX / Math.max(1, gl.getSize(viewport).x)) * 2 - 1;
      pointer.current.y = -(event.offsetY / Math.max(1, viewport.y)) * 2 + 1;

      if (!drag.current.active) return;
      invalidate();
      const deltaX = event.clientX - drag.current.x;
      drag.current.x = event.clientX;
      if (Math.abs(deltaX) > 0) drag.current.moved = true;
      yawOffset.current -= deltaX * 0.005;
      pitchOffset.current = THREE.MathUtils.clamp(
        pitchOffset.current + (event.movementY || 0) * 0.002,
        -0.22,
        0.28,
      );
    };

    const handlePointerDown = (event: PointerEvent) => {
      drag.current = {
        active: true,
        x: event.clientX,
        yaw: 0,
        pitch: 0,
        moved: false,
      };
      canvas.setPointerCapture?.(event.pointerId);
      setCanvasCursor("grabbing");
    };

    const handlePointerUp = (event: PointerEvent) => {
      drag.current.active = false;
      canvas.releasePointerCapture?.(event.pointerId);
      setCanvasCursor("grab");
    };

    const handlePointerLeave = () => {
      pointer.current.x = 0;
      pointer.current.y = 0;
    };

    const handleScroll = () => {
      const previous = scrollProgress.current;
      scrollProgress.current = THREE.MathUtils.clamp(
        window.scrollY / (window.innerHeight * 1.1),
        0,
        1,
      );
      if (previous !== scrollProgress.current) invalidate();
    };

    setCanvasCursor("grab");
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.08);
    if (!paused && !drag.current.active) {
      autoYaw.current += step * 0.035;
    }

    const progress = scrollProgress.current;
    const radius = THREE.MathUtils.lerp(27, 19.5, progress);
    const height = THREE.MathUtils.lerp(10.5, 14.2, progress);
    const yaw =
      0.68 +
      autoYaw.current +
      yawOffset.current +
      (paused ? 0 : pointer.current.x * 0.045);
    const targetY = THREE.MathUtils.lerp(5.2, 7.2, progress);

    const desired = target.current.set(
      Math.sin(yaw) * radius,
      height + pitchOffset.current * 8 + (paused ? 0 : pointer.current.y * 0.3),
      Math.cos(yaw) * radius,
    );

    const currentCamera = state.camera;
    // One requested frame must finish a reset or drag when motion is paused.
    if (paused) {
      currentCamera.position.copy(desired);
      currentCamera.lookAt(BASE_TARGET.x, targetY, BASE_TARGET.z);
      return;
    }
    currentCamera.position.x = THREE.MathUtils.damp(
      currentCamera.position.x,
      desired.x,
      2.6,
      step,
    );
    currentCamera.position.y = THREE.MathUtils.damp(
      currentCamera.position.y,
      desired.y,
      2.6,
      step,
    );
    currentCamera.position.z = THREE.MathUtils.damp(
      currentCamera.position.z,
      desired.z,
      2.6,
      step,
    );
    currentCamera.lookAt(
      BASE_TARGET.x,
      THREE.MathUtils.damp(BASE_TARGET.y, targetY, 2.6, step),
      BASE_TARGET.z,
    );
  });

  return null;
}
