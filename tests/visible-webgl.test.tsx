import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { detectWebGL } from "@/components/3d/webgl";
import { useVisibleWebGL } from "@/hooks/use-visible-webgl";

vi.mock("@/components/3d/webgl", () => ({ detectWebGL: vi.fn(() => true) }));

function Scene() {
  const { ref, active, webgl } = useVisibleWebGL();
  return (
    <div ref={ref} data-testid="scene">
      {String(active)} / {String(webgl)}
    </div>
  );
}

it("defers WebGL until visible and idle, suspends offscreen and cleans up", () => {
  let notify: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof notify) {
        notify = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.stubGlobal("requestIdleCallback", undefined);
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  try {
    const { unmount } = render(<Scene />);
    const intersect = (isIntersecting: boolean) =>
      act(() => {
        notify([{ isIntersecting }]);
      });
    intersect(true);
    intersect(false);
    act(() => vi.runOnlyPendingTimers());
    expect(detectWebGL).not.toHaveBeenCalled();
    intersect(true);
    act(() => vi.runOnlyPendingTimers());
    const scene = screen.getByTestId("scene");
    expect(scene).toHaveTextContent("true / true");
    hidden.mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(scene).toHaveTextContent("false / true");
    hidden.mockReturnValue(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(scene).toHaveTextContent("true / true");
    intersect(false);
    expect(scene).toHaveTextContent("false / true");
    expect(detectWebGL).toHaveBeenCalledTimes(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  } finally {
    hidden.mockRestore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
