"use client";

import { useEffect } from "react";

/**
 * Dang ky service worker (chi trong ban production) de ung dung
 * chay offline va cai dat duoc tren dien thoai.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const register = () => {
      // updateViaCache: "none" -> luon kiem tra ban moi cua sw.js, nen ban phat hanh
      // moi duoc ap dung ngay (cache cu bi thay the bang cache moi).
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        // Dang ky that bai khong chan dung dung app
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register);
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
