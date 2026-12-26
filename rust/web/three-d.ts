/**
 * Single lazy entry point for the optional WebGL scenes.
 *
 * One bundle keeps a single copy of Three.js in memory; each scene is still
 * mounted only when its container is present, and disposed on demand.
 * `elevora.js` requests this file only after the visitor opts in (or reaches
 * the scene on a reduced-motion-safe, idle-prefetch path).
 */
import { mount as mountExplorer, type ExplorerModel } from "./scene";
import { mount as mountTour, type TourModel } from "./tour";

function readPageData<T>(): T | null {
  const script = document.getElementById("elevora-page-data");
  if (!script?.textContent) return null;
  try {
    return JSON.parse(script.textContent) as T;
  } catch {
    return null;
  }
}

function bootExplorer(container: HTMLElement) {
  const model = readPageData<ExplorerModel>();
  const status = container.querySelector<HTMLElement>("[data-scene-status]");
  if (!model || !Array.isArray(model.units)) return;
  try {
    const instance = mountExplorer(container, model, {
      onSelect(unitId: string) {
        const next = new URL(window.location.href);
        next.searchParams.set("unit", unitId);
        next.searchParams.delete("tower");
        next.searchParams.delete("floor");
        window.location.assign(next.pathname + next.search);
      },
    });
    (window as unknown as { elevoraExplorer?: unknown }).elevoraExplorer = instance;
    container.setAttribute("data-scene-state", "ready");
    container.querySelector<HTMLElement>("img")?.remove();
    container.querySelector<HTMLElement>(".absolute.inset-0.grid")?.remove();
    if (status) status.textContent = "Interactive · drag to orbit, scroll to zoom";
  } catch (error) {
    if (status) status.textContent = "3D unavailable — static preview (list access unaffected)";
    container.setAttribute("data-scene-state", "unavailable");
    console.warn("elevora: explorer unavailable", error);
  }
}

function bootTour(container: HTMLElement) {
  const model = readPageData<TourModel>();
  const status = container.querySelector<HTMLElement>("[data-tour-status]");
  if (!model?.plan) return;
  try {
    const instance = mountTour(container, model, (roomId: string) => {
      const next = new URL(window.location.href);
      next.searchParams.set("room", roomId);
      window.location.assign(next.pathname + next.search);
    });
    (window as unknown as { elevoraTour?: unknown }).elevoraTour = instance;
    container.setAttribute("data-tour-state", "ready");
    container.querySelector<HTMLElement>("img")?.remove();
    container.querySelector<HTMLElement>(".absolute.inset-0.grid")?.remove();
    if (status) status.textContent = "Interactive · drag to orbit, click a gold hotspot to walk through";
  } catch (error) {
    if (status) status.textContent = "3D unavailable — room list and hotspots remain available";
    console.warn("elevora: tour unavailable", error);
  }
}

function boot() {
  const explorer = document.querySelector<HTMLElement>("[data-explorer-scene]");
  if (explorer && explorer.dataset.sceneState !== "ready") bootExplorer(explorer);
  const tour = document.querySelector<HTMLElement>("[data-tour-scene]");
  if (tour && tour.dataset.tourState !== "ready") bootTour(tour);
}

// Dispose before the page is swapped by a same-document navigation.
window.addEventListener("pagehide", () => {
  const explorer = (window as unknown as { elevoraExplorer?: { dispose(): void } }).elevoraExplorer;
  explorer?.dispose();
  const tour = (window as unknown as { elevoraTour?: { dispose(): void } }).elevoraTour;
  tour?.dispose();
});

boot();
