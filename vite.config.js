import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { copyFileSync } from "node:fs";

// "/" for Vercel/Netlify; set BASE_PATH=/cadence/ for GitHub Pages.
const base = process.env.BASE_PATH || "/";

/** GitHub Pages has no rewrites: serve the app for unknown paths too. */
const spaFallback = { name: "spa-404", closeBundle() { try { copyFileSync("dist/index.html", "dist/404.html"); } catch { /* no build output */ } } };

export default defineConfig({
  base,
  plugins: [
    react(),
    spaFallback,
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Cadence: personal productivity",
        short_name: "Cadence",
        description: "Tasks, habits, goals, challenges, journal and analytics in one place. Works offline.",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "any",
        background_color: "#0A0C1A",
        theme_color: "#0A0C1A",
        categories: ["productivity", "lifestyle"],
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Tasks", url: `${base}tasks`, icons: [{ src: "pwa-192.png", sizes: "192x192" }] },
          { name: "Habits", url: `${base}habits`, icons: [{ src: "pwa-192.png", sizes: "192x192" }] },
          { name: "Journal", url: `${base}journal`, icons: [{ src: "pwa-192.png", sizes: "192x192" }] },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { react: ["react", "react-dom", "react-router-dom"], charts: ["recharts"] },
      },
    },
  },
});
