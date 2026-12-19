import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useStore } from "../store/AppStore";

const Pwa = createContext(null);

const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Service worker registration, update prompt and the "install app" flow. */
export function PwaProvider({ children }) {
  const { toast } = useStore();
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [online, setOnline] = useState(navigator.onLine);

  const { needRefresh: [needRefresh], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW({
    onRegisterError: () => {},
  });

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); toast("Cadence is installed. Open it from your home screen or dock."); };
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [toast]);

  useEffect(() => { if (offlineReady) toast("Ready to work offline"); }, [offlineReady, toast]);
  useEffect(() => {
    if (needRefresh) toast("A new version of Cadence is ready", { duration: 30000, action: { label: "Update", run: () => updateServiceWorker(true) } });
  }, [needRefresh, toast, updateServiceWorker]);

  const value = useMemo(() => ({
    installed,
    online,
    canInstall: !!prompt,
    ios: isIos() && !installed,
    install: async () => {
      if (!prompt) return false;
      prompt.prompt();
      const { outcome } = await prompt.userChoice;
      setPrompt(null);
      return outcome === "accepted";
    },
  }), [installed, online, prompt]);
  return <Pwa.Provider value={value}>{children}</Pwa.Provider>;
}

export const usePwa = () => useContext(Pwa);
