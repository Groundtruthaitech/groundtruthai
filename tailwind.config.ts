import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#0A0E11",
        surface: "#121A1E",
        "surface-line": "#1E2A2E",
        bone: "#EDF2F1",
        ash: "#93A3A1",
        signal: "#4FD8C4",
        thermal: "#E8A23D",
        alert: "#D14B3F",
        // GroundTruth AI cinematic/glassmorphism layer (additive)
        "gt-bg": "#020407",
        "gt-panel-solid": "#071014",
        "gt-cyan": "#00F0FF",
        "gt-teal": "#00C2A8",
        "gt-text": "#F4FBFF",
        "gt-amber": "#D7A84A",
        "gt-green": "#39FFB6"
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', '"Courier New"', "monospace"]
      },
      opacity: {
        12: "0.12",
        15: "0.15",
        16: "0.16",
        18: "0.18",
        28: "0.28",
        35: "0.35",
        45: "0.45",
        65: "0.65",
        72: "0.72",
        78: "0.78",
        82: "0.82",
        85: "0.85",
        88: "0.88"
      },
      boxShadow: {
        signal: "0 0 24px rgba(79, 216, 196, 0.16)",
        thermal: "0 0 24px rgba(232, 162, 61, 0.16)",
        alert: "0 0 28px rgba(209, 75, 63, 0.22)",
        "glow-cyan": "0 0 24px rgba(0, 240, 255, 0.28)",
        "glow-teal": "0 0 24px rgba(0, 194, 168, 0.24)"
      },
      keyframes: {
        scan: {
          "0%": { transform: "translateY(-120%)" },
          "100%": { transform: "translateY(220%)" }
        },
        pulseBorder: {
          "0%, 100%": { boxShadow: "0 0 16px rgba(79, 216, 196, 0.12)" },
          "50%": { boxShadow: "0 0 32px rgba(79, 216, 196, 0.28)" }
        },
        orbitPulse: {
          "0%, 100%": { boxShadow: "0 0 12px rgba(0, 240, 255, 0.15)" },
          "50%": { boxShadow: "0 0 28px rgba(0, 240, 255, 0.35)" }
        },
        fadeSlideIn: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        scan: "scan 2.2s linear infinite",
        pulseBorder: "pulseBorder 2.8s ease-in-out infinite",
        orbitPulse: "orbitPulse 3s ease-in-out infinite",
        fadeSlideIn: "fadeSlideIn 420ms cubic-bezier(0.16,1,0.3,1) both"
      }
    }
  },
  plugins: []
} satisfies Config;
