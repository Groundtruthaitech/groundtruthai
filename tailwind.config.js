/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /* GROUNDTRUTH palette (design.md §2.1) */
        gt: {
          void: 'var(--gt-void)',
          abyss: 'var(--gt-abyss)',
          graphite: 'var(--gt-graphite)',
          slate: 'var(--gt-slate)',
          line: 'var(--gt-line)',
          'line-glow': 'var(--gt-line-glow)',
          cyan: 'var(--gt-cyan)',
          teal: 'var(--gt-teal)',
          gold: 'var(--gt-gold)',
          platinum: 'var(--gt-platinum)',
          mist: 'var(--gt-mist)',
          dim: 'var(--gt-dim)',
          alert: 'var(--gt-alert)',
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        display: ['Michroma', 'sans-serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        wordmark: '0.34em',
        label: '0.22em',
        display: '0.12em',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        neural: 'cubic-bezier(0.65, 0, 0.35, 1)',
        'snap-soft': 'cubic-bezier(0.34, 1.4, 0.44, 1)',
      },
      transitionDuration: {
        micro: '180ms',
        std: '600ms',
        cine: '1200ms',
      },
      borderRadius: {
        panel: '6px',
        chip: '3px',
        xl: "calc(var(--radius) + 4px)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xs: "calc(var(--radius) - 6px)",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        'holo-glow': 'inset 0 0 18px rgba(55, 230, 255, 0.06)',
        'cyan-glow': '0 0 24px rgba(55, 230, 255, 0.25)',
        'gold-glow': '0 0 24px rgba(217, 180, 91, 0.28)',
        'teal-glow': '0 0 20px rgba(23, 212, 192, 0.3)',
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "caret-blink": {
          "0%,70%,100%": { opacity: "1" },
          "20%,50%": { opacity: "0" },
        },
        /* GROUNDTRUTH ambient loops (design.md §5) */
        'dash-flow': {
          from: { 'stroke-dashoffset': '24' },
          to: { 'stroke-dashoffset': '0' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.55)', opacity: '0.9' },
          '70%': { opacity: '0' },
          '100%': { transform: 'scale(1.9)', opacity: '0' },
        },
        'node-breathe': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        'orbit-rotate': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'haze-breathe': {
          '0%, 100%': { opacity: '0.05' },
          '50%': { opacity: '0.09' },
        },
        'shimmer-sweep': {
          '0%': { transform: 'translateX(-120%)', opacity: '0' },
          '12%': { opacity: '0.06' },
          '30%': { transform: 'translateX(1200%)', opacity: '0' },
          '100%': { transform: 'translateX(1200%)', opacity: '0' },
        },
        'strip-traverse': {
          from: { transform: 'translateX(-140px)' },
          to: { transform: 'translateX(110vw)' },
        },
        'filament-drop': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'core-fallback-pulse': {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.9' },
          '50%': { transform: 'scale(1.03)', opacity: '1' },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "caret-blink": "caret-blink 1.25s ease-out infinite",
        'dash-flow': 'dash-flow 1.4s linear infinite',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite',
        'node-breathe': 'node-breathe 4s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        'orbit-rotate': 'orbit-rotate 3s linear infinite',
        'orbit-rotate-slow': 'orbit-rotate 20s linear infinite',
        'haze-breathe': 'haze-breathe 9s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        'shimmer-sweep': 'shimmer-sweep 9s linear infinite',
        'strip-traverse': 'strip-traverse 12s linear infinite',
        'filament-drop': 'filament-drop 1.6s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        'core-fallback-pulse': 'core-fallback-pulse 6s cubic-bezier(0.65, 0, 0.35, 1) infinite',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
