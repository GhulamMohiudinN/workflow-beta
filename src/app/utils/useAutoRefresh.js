import { useEffect, useRef } from "react";

/**
 * Keeps a page's data current without a manual reload.
 *
 * Live sockets can't run on the Vercel backend (see services/realtime.js on the
 * server), so pages refresh themselves instead: as soon as the user comes back
 * to the tab or window, and every `intervalMs` while the tab is visible. Hidden
 * tabs don't poll. `refresh` should be quiet (no error toasts), since it runs in
 * the background; the latest function is always used, so it can change freely.
 */
export default function useAutoRefresh(refresh, { intervalMs = 20000, enabled = true } = {}) {
  const latest = useRef(refresh);

  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    let running = false;
    let last = Date.now();
    const run = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      last = Date.now();
      try {
        await latest.current?.();
      } catch {
        // background refresh: the next one will try again
      } finally {
        running = false;
      }
    };
    // Switching windows fires both focus and visibilitychange; skip the twin.
    const onReturn = () => {
      if (Date.now() - last > 1500) run();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") onReturn();
    };

    const timer = window.setInterval(run, intervalMs);
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs, enabled]);
}
