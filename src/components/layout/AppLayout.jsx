import React, { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useUi } from "../../store/UiStore";
import TaskForm from "../tasks/TaskForm";
import CommandPalette from "./CommandPalette";
import FocusOverlay from "./FocusOverlay";
import GrainyBackground from "./GrainyBackground";
import MobileTabs from "./MobileTabs";
import Sidebar from "./Sidebar";
import Toasts from "./Toasts";
import Topbar from "./Topbar";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("cadence:collapsed") === "1");
  const { quickAddOpen, setQuickAddOpen } = useUi();
  const { pathname } = useLocation();
  const main = useRef(null);
  useEffect(() => { localStorage.setItem("cadence:collapsed", collapsed ? "1" : "0"); }, [collapsed]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  return (
    <div className="min-h-screen">
      <GrainyBackground />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>
      <Sidebar collapsed={collapsed} />
      <div className={`px-3 pb-28 sm:px-4 lg:pb-8 lg:pr-4 lg:pt-3 transition-[padding] duration-300 ${collapsed ? "lg:pl-[100px]" : "lg:pl-[272px]"}`}>
        <div className="mx-auto max-w-[1440px]">
          <Topbar collapsed={collapsed} setCollapsed={setCollapsed} />
          <main id="main" ref={main} key={pathname}><Suspense fallback={<div className="grid h-64 place-items-center text-sm text-muted">Loading…</div>}><Outlet /></Suspense></main>
        </div>
      </div>
      <MobileTabs />
      <CommandPalette />
      <FocusOverlay />
      <TaskForm open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <Toasts />
    </div>
  );
}
