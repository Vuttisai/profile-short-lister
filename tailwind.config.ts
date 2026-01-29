import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",

                // Premium Brand Palette (Deep Violet/Dark Mode)
                primary: {
                    DEFAULT: "hsl(265, 80%, 60%)",
                    foreground: "hsl(0, 0%, 100%)",
                    50: "hsl(265, 80%, 95%)",
                    500: "hsl(265, 80%, 60%)",
                    900: "hsl(265, 80%, 20%)",
                },
                secondary: {
                    DEFAULT: "hsl(220, 14%, 96%)",
                    foreground: "hsl(220, 14%, 10%)",
                    dark: "hsl(220, 14%, 15%)",
                },
                accent: {
                    DEFAULT: "hsl(310, 80%, 60%)", // Magenta accent
                    foreground: "hsl(0, 0%, 100%)",
                },

                muted: {
                    DEFAULT: "hsl(220, 14%, 90%)",
                    foreground: "hsl(220, 10%, 40%)",
                    dark: "hsl(220, 14%, 20%)",
                },
                card: {
                    DEFAULT: "hsl(240, 10%, 10%)",
                    foreground: "hsl(0, 0%, 98%)",
                },
            },
            borderRadius: {
                lg: "0.75rem",
                md: "0.5rem",
                sm: "0.25rem",
                xl: "1rem",
                "2xl": "1.5rem",
                "3xl": "2rem",
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'hero-glow': 'conic-gradient(from 180deg at 50% 50%, #2a8af6 0deg, #a853ba 180deg, #e92a67 360deg)',
            },
            boxShadow: {
                'glow': '0 0 40px -10px rgba(124, 58, 237, 0.4)',
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
                "shimmer": "shimmer 2.5s linear infinite",
                "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                "float": "float 6s ease-in-out infinite",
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
                shimmer: {
                    "0%": { transform: "translateX(-150%)" },
                    "100%": { transform: "translateX(150%)" },
                },
                float: {
                    "0%, 100%": { transform: "translateY(0)" },
                    "50%": { transform: "translateY(-10px)" },
                }
            },
        },
    },
    plugins: [],
};
export default config;
