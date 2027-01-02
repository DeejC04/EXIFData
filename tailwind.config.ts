import type { Config } from "tailwindcss";

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-mona-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        button: "var(--button)",
        frame: "var(--frame)",
        edge: "var(--edge)",
        lift: "var(--lift)",
      },
      colors: {
        tray: "hsl(var(--tray))",
        press: "hsl(var(--press))",
        outline: "hsl(var(--outline))",
        ink: {
          DEFAULT: "hsl(var(--ink))",
          hover: "hsl(var(--ink-hover))",
          foreground: "hsl(var(--ink-foreground))",
        },
        changed: {
          DEFAULT: "hsl(var(--changed))",
          foreground: "hsl(var(--changed-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          hover: "hsl(var(--primary-hover))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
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
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionDuration: {
        DEFAULT: "140ms",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(.2, .7, .2, 1)",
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
        fadeIn: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        appear: {
          from: { opacity: "0" },
        },
        pop: {
          from: { opacity: "0", translate: "0 3px" },
        },
        bump: {
          from: { opacity: "0.35" },
        },
        land: {
          "0%": { color: "hsl(var(--changed-foreground))" },
          "8%, 60%": { color: "hsl(var(--foreground))" },
        },
        seen: {
          "0%, 100%": { opacity: "0" },
          "8%, 60%": { opacity: "1" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        fadeIn: "fadeIn 0.5s ease-out",
        appear: "appear 140ms cubic-bezier(.2, .7, .2, 1)",
        pop: "pop 110ms cubic-bezier(.2, .7, .2, 1)",
        bump: "bump 180ms cubic-bezier(.2, .7, .2, 1)",
        land: "land 2.4s ease-out",
        seen: "seen 2.4s ease-out",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("tailwindcss-animation-delay"),
  ],
} satisfies Config;

export default config;
