"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

import { cn } from "@/lib/utils";

export function OfflineIndicator() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed bottom-4 left-4 z-[70] flex items-center gap-2 border border-white/15 bg-midnight/95 px-4 py-3 text-xs text-ivory shadow-lg backdrop-blur-md transition-all duration-300",
        offline
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <WifiOff aria-hidden="true" className="h-4 w-4 text-champagne" />
      <span>
        You are offline. Local demo data remains available; some maps and
        external tiles may not load.
      </span>
    </div>
  );
}

export default OfflineIndicator;