/** Theme colours come from CSS variables (see src/styles/themes.css) so the three themes share one set of classes. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: ["class"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"] },
      colors: {
        ink: v("ink"),
        muted: v("muted"),
        faint: v("faint"),
        line: v("line"),
        surface: v("surface"),
        raised: v("raised"),
        accent: v("accent"),
        blue: v("c-blue"),
        violet: v("c-violet"),
        teal: v("c-teal"),
        amber: v("c-amber"),
        rose: v("c-rose"),
        green: v("c-green"),
      },
      borderRadius: { card: "20px" },
      boxShadow: {
        glass: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
      },
      keyframes: {
        "fade-up": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
        "scale-in": { from: { opacity: 0, transform: "scale(.96)" }, to: { opacity: 1, transform: "none" } },
        "slide-in": { from: { opacity: 0, transform: "translateX(24px)" }, to: { opacity: 1, transform: "none" } },
        pulse2: { "0%,100%": { opacity: 1 }, "50%": { opacity: 0.35 } },
      },
      animation: {
        "fade-up": "fade-up .45s cubic-bezier(.2,.7,.2,1) both",
        "scale-in": "scale-in .2s ease-out both",
        "slide-in": "slide-in .3s cubic-bezier(.2,.7,.2,1) both",
        pulse2: "pulse2 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
