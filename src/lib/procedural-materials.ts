"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

import type { FlooringId } from "@/types/virtual-tour";

function createCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas.getContext("2d")?.scale(size / 512, size / 512);
  return canvas;
}

function seededRandom(seed: number) {
  let value = seed % 2147483647;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function createMarbleTexture(size: number, seed = 11) {
  const canvas = createCanvas(size);
  const context = canvas.getContext("2d")!;
  const random = seededRandom(seed);
  context.fillStyle = "#e9e4dc";
  context.fillRect(0, 0, 512, 512);

  for (let index = 0; index < 42; index += 1) {
    const startX = random() * 512;
    const startY = random() * 512;
    context.beginPath();
    context.moveTo(startX, startY);
    for (let segment = 0; segment < 6; segment += 1) {
      context.bezierCurveTo(
        startX + (random() - 0.5) * 180,
        startY + (random() - 0.5) * 180,
        startX + (random() - 0.5) * 240,
        startY + (random() - 0.5) * 240,
        startX + (random() - 0.5) * 320,
        startY + (random() - 0.5) * 320,
      );
    }
    context.strokeStyle =
      index % 3 === 0 ? "rgba(151,135,108,0.24)" : "rgba(120,113,104,0.16)";
    context.lineWidth = 0.6 + random() * 2.2;
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWoodTexture(size: number, seed = 23) {
  const canvas = createCanvas(size);
  const context = canvas.getContext("2d")!;
  const random = seededRandom(seed);
  context.fillStyle = "#9a6f47";
  context.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 8; row += 1) {
    const y = row * 64;
    const offset = row % 2 === 0 ? 0 : 128;
    context.fillStyle = row % 2 === 0 ? "#a3774c" : "#926640";
    context.fillRect(0, y, 512, 62);
    for (let x = -offset; x < 512; x += 256) {
      context.fillStyle = "rgba(70,43,24,0.45)";
      context.fillRect(x, y, 3, 64);
    }
    for (let grain = 0; grain < 14; grain += 1) {
      context.beginPath();
      context.moveTo(0, y + random() * 64);
      for (let x = 0; x <= 512; x += 32) {
        context.lineTo(x, y + random() * 64);
      }
      context.strokeStyle = "rgba(80,48,25,0.2)";
      context.lineWidth = 0.5 + random();
      context.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGraniteTexture(size: number, seed = 37) {
  const canvas = createCanvas(size);
  const context = canvas.getContext("2d")!;
  const random = seededRandom(seed);
  context.fillStyle = "#5c5a56";
  context.fillRect(0, 0, 512, 512);

  for (let index = 0; index < 18000; index += 1) {
    const shade = 60 + Math.floor(random() * 90);
    context.fillStyle = `rgba(${shade},${shade},${shade},${0.12 + random() * 0.3})`;
    const size = 0.5 + random() * 2.2;
    context.fillRect(random() * 512, random() * 512, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCeramicTexture(size: number, seed = 51) {
  const canvas = createCanvas(size);
  const context = canvas.getContext("2d")!;
  const random = seededRandom(seed);
  context.fillStyle = "#d8d3c9";
  context.fillRect(0, 0, 512, 512);

  for (let index = 0; index < 3000; index += 1) {
    context.fillStyle = `rgba(120,112,100,${random() * 0.08})`;
    context.fillRect(random() * 512, random() * 512, 1.5, 1.5);
  }

  context.strokeStyle = "rgba(110,104,94,0.35)";
  context.lineWidth = 3;
  for (let index = 0; index <= 512; index += 128) {
    context.beginPath();
    context.moveTo(index, 0);
    context.lineTo(index, 512);
    context.stroke();
    context.beginPath();
    context.moveTo(0, index);
    context.lineTo(512, index);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 2.5);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function useFloorMaterial(flooring: FlooringId, size = 512) {
  const material = useMemo(() => {
    const texture =
      flooring === "italian-marble"
        ? createMarbleTexture(size)
        : flooring === "wooden-flooring"
          ? createWoodTexture(size)
          : flooring === "granite"
            ? createGraniteTexture(size)
            : createCeramicTexture(size);

    const parameters = {
      "italian-marble": { roughness: 0.22, metalness: 0.08 },
      "wooden-flooring": { roughness: 0.62, metalness: 0.02 },
      granite: { roughness: 0.42, metalness: 0.12 },
      "ceramic-tiles": { roughness: 0.5, metalness: 0.04 },
    }[flooring];

    return new THREE.MeshStandardMaterial({
      map: texture,
      roughness: parameters.roughness,
      metalness: parameters.metalness,
    });
  }, [flooring, size]);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  return material;
}

export function useWallMaterial(color: string) {
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.92,
        side: THREE.DoubleSide,
      }),
    [color],
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}
