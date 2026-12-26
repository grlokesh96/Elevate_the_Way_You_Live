/**
 * Sky Gardens 3D explorer widget.
 *
 * Contract (identical to the notes in docs/rust/architecture.md):
 *   mount(container, model) -> { update(patch), dispose() }
 * - `model` is plain JSON from the server (`#elevora-page-data`).
 * - Selection is *reported*, never stored here: the URL remains the single
 *   source of truth, and the shell bundle navigates on `onSelect`.
 * - Listeners, RAF loops, GPU resources and DOM nodes are released by
 *   `dispose()`, which the shell calls before navigating away.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export interface UnitModel {
  id: string;
  tower: string;
  floor: number;
  sequence: number;
  configuration: string;
  bedrooms: number;
  carpetAreaSqft: number;
  priceInr: number;
  status: "available" | "sold" | "reserved" | "unavailable";
  interior: { src: string; alt: string };
}

export interface ExplorerModel {
  selection: { tower: string; floor: number; unit: string | null; isolatedFloor: number | null };
  units: UnitModel[];
  reducedMotion?: boolean;
}

const STATUS_COLOR: Record<string, number> = {
  available: 0xc8a96b,
  sold: 0x6b6b6b,
  reserved: 0x8a7f6a,
  unavailable: 0x3d3d3d,
};

const CAMERA: Record<string, [number, number, number]> = {
  perspective: [46, 34, 52],
  aerial: [0, 78, 6],
  front: [0, 18, 74],
  side: [74, 20, 0],
  top: [0.01, 92, 0.01],
};

const TOWER_OFFSET: Record<string, number> = { A: -26, B: 0, C: 26 };

export function mount(
  container: HTMLElement,
  model: ExplorerModel,
  handlers: { onSelect: (unitId: string) => void },
) {
  const reduced = model.reducedMotion ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b0b);
  scene.fog = new THREE.Fog(0x0b0b0b, 120, 260);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 560;
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 600);
  camera.position.set(...CAMERA.perspective);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reduced;
  controls.dampingFactor = 0.08;
  controls.minDistance = 24;
  controls.maxDistance = 180;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.target.set(0, 24, 0);

  const ambient = new THREE.AmbientLight(0xf8f5ef, 0.75);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xfff4dd, 1.15);
  key.position.set(48, 80, 36);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x88a0c0, 0.35);
  fill.position.set(-40, 30, -50);
  scene.add(fill);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(140, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 1 }),
  );
  ground.position.y = -0.05;
  scene.add(ground);

  const group = new THREE.Group();
  scene.add(group);

  const meshes = new Map<string, THREE.Mesh>();
  const unitById = new Map<string, UnitModel>(model.units.map((unit) => [unit.id, unit]));

  for (const tower of ["A", "B", "C"]) {
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(17, 62, 17),
      new THREE.MeshStandardMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.35, roughness: 0.8 }),
    );
    shell.position.set(TOWER_OFFSET[tower], 31, 0);
    group.add(shell);
  }

  for (const unit of model.units) {
    const material = new THREE.MeshStandardMaterial({
      color: STATUS_COLOR[unit.status] ?? 0x555555,
      metalness: 0.12,
      roughness: 0.55,
      emissive: new THREE.Color(STATUS_COLOR[unit.status] ?? 0x555555),
      emissiveIntensity: 0.08,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.4, 12), material);
    const offset = TOWER_OFFSET[unit.tower] ?? 0;
    mesh.position.set(offset + (unit.sequence - 2.5) * 3.6, unit.floor * 3 + 1.4, 0);
    mesh.userData.unitId = unit.id;
    group.add(mesh);
    meshes.set(unit.id, mesh);
  }

  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.16, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xf8f5ef }),
  );
  marker.rotation.x = Math.PI / 2;
  scene.add(marker);

  const state = {
    tower: model.selection.tower,
    floor: model.selection.floor,
    unit: model.selection.unit,
    isolatedFloor: model.selection.isolatedFloor,
    night: false,
    view: "perspective",
  };

  function applyFrame() {
    for (const [, mesh] of meshes) {
      const id = mesh.userData.unitId as string;
      const unit = unitById.get(id);
      if (!unit) continue;
      const towerMatch = unit.tower === state.tower;
      const floorMatch = unit.floor === state.floor;
      const isolated = state.isolatedFloor !== null;
      const visible = towerMatch && (!isolated || unit.floor === state.isolatedFloor);
      mesh.visible = visible;
      const material = mesh.material as THREE.MeshStandardMaterial;
      const selected = unit.id === state.unit;
      const dim = isolated ? !floorMatch : !floorMatch;
      material.opacity = 1;
      material.transparent = false;
      material.emissiveIntensity = selected ? 0.9 : dim ? 0.02 : 0.12;
      material.color.setHex(selected ? 0xf8f5ef : STATUS_COLOR[unit.status] ?? 0x555555);
    }
    const selected = state.unit ? unitById.get(state.unit) : undefined;
    if (selected) {
      const offset = TOWER_OFFSET[selected.tower] ?? 0;
      marker.position.set(offset + (selected.sequence - 2.5) * 3.6, selected.floor * 3 + 1.5, 0);
      marker.visible = true;
      controls.target.set(offset, selected.floor * 3 + 2, 0);
    } else {
      marker.visible = false;
      const offset = TOWER_OFFSET[state.tower] ?? 0;
      controls.target.set(offset, Math.min(60, state.floor * 3 + 6), 0);
    }
  }

  function applyNight() {
    scene.background = new THREE.Color(state.night ? 0x050608 : 0x0b0b0b);
    scene.fog = new THREE.Fog(state.night ? 0x050608 : 0x0b0b0b, state.night ? 60 : 120, state.night ? 180 : 260);
    ambient.intensity = state.night ? 0.22 : 0.75;
    key.intensity = state.night ? 0.35 : 1.15;
    key.color.setHex(state.night ? 0x9fb4d8 : 0xfff4dd);
    fill.intensity = state.night ? 0.18 : 0.35;
    renderer.toneMappingExposure = state.night ? 0.85 : 1;
  }

  function applyCamera(view: string) {
    const preset = CAMERA[view] ?? CAMERA.perspective;
    camera.position.set(...preset);
    controls.update();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered: string | null = null;

  function onPointerMove(event: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const visible = [...meshes.values()].filter((mesh) => mesh.visible);
    const hit = raycaster.intersectObjects(visible, false)[0];
    const id = hit ? (hit.object.userData.unitId as string) : null;
    if (id !== hovered) {
      hovered = id;
      renderer.domElement.style.cursor = id ? "pointer" : "grab";
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const visible = [...meshes.values()].filter((mesh) => mesh.visible);
    const hit = raycaster.intersectObjects(visible, false)[0];
    if (hit) handlers.onSelect(hit.object.userData.unitId as string);
  }

  function onView(event: Event) {
    const detail = (event as CustomEvent<{ view: string }>).detail;
    if (!detail) return;
    state.view = detail.view;
    applyCamera(detail.view);
  }

  function onNight(event: Event) {
    const detail = (event as CustomEvent<{ night: boolean }>).detail;
    state.night = detail?.night ?? !state.night;
    applyNight();
  }

  function onReset() {
    state.night = false;
    state.view = "perspective";
    applyNight();
    applyCamera("perspective");
  }

  function onResize() {
    const nextWidth = container.clientWidth || width;
    const nextHeight = container.clientHeight || height;
    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(nextWidth, nextHeight);
  }

  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("elevora:explorer-view", onView);
  window.addEventListener("elevora:explorer-night", onNight);
  window.addEventListener("elevora:explorer-reset", onReset);
  window.addEventListener("resize", onResize);

  // Skips draw calls while the canvas is scrolled out of view. The RAF loop
  // keeps its cadence so returning to the section is instant, but an offscreen
  // scene stops touching the GPU.
  let onScreen = true;
  const observer = new IntersectionObserver(
    (entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
    },
    { rootMargin: "120px" },
  );
  observer.observe(container);

  let frame = 0;
  let running = true;
  function tick() {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    if (!onScreen) return;
    controls.update();
    renderer.render(scene, camera);
  }

  applyFrame();
  applyNight();
  tick();

  return {
    update(patch: Partial<typeof state>) {
      Object.assign(state, patch);
      applyFrame();
      if (patch.night !== undefined) applyNight();
      if (patch.view !== undefined) applyCamera(patch.view);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("elevora:explorer-view", onView);
      window.removeEventListener("elevora:explorer-night", onNight);
      window.removeEventListener("elevora:explorer-reset", onReset);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      group.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
      observer?.disconnect();
    },
  };
}
