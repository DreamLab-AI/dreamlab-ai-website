import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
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
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				// Click Through partner palette (src/pages/ClickThrough.tsx only), lifted
				// from clickthrough.digital's own CSS custom properties.
				ct: {
					navy:          '#18406C',
					orange:        '#EF7A52',
					'orange-deep': '#DA6D48',
					teal:          '#49B0B4',
					'teal-deep':   '#359093',
					// Darkened for WCAG AA on cream/white where the brand tones fall short:
					// small kicker text, error copy and button fills.
					'teal-ink':    '#277578',
					'orange-ink':  '#B9532E',
					green:         '#4E9492',
					yellow:        '#FBC168',
					bone:          '#E2D8CC',
					cream:         '#FCFBFA',
					line:          '#E3E3E3',
				},
				// The site palette. Values live once, as CSS variables, in
				// src/styles/design-tokens.css (section "dlm"); opacity
				// modifiers (bg-dlm-base/90) work on the solid colours.
				dlm: {
					base:      'rgb(var(--dlm-base) / <alpha-value>)',
					sunken:    'rgb(var(--dlm-sunken) / <alpha-value>)',
					raised:    'rgb(var(--dlm-raised) / <alpha-value>)',
					action:    'rgb(var(--dlm-action) / <alpha-value>)',
					ink:       'rgb(var(--dlm-ink) / <alpha-value>)',
					bright:    'rgb(var(--dlm-bright) / <alpha-value>)',
					fg:        'rgb(var(--dlm-fg) / <alpha-value>)',
					body:      'var(--dlm-body)',
					muted:     'var(--dlm-muted)',
					hairline:  'var(--dlm-hairline)',
					hairline2: 'var(--dlm-hairline-2)',
					field:     'var(--dlm-field)',
				},
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
				control: '0.5rem', // buttons, inputs
				frame: '0.25rem'   // photographs
			},
			fontFamily: {
				sans: ['Geist Variable', 'ui-sans-serif', 'system-ui', 'sans-serif'],
				mono: ['Geist Mono Variable', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
				poppins: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
			},
			keyframes: {
				// The chat panel opening (AIChatFab).
				'scale-in': {
					'0%': { opacity: '0', transform: 'scale(0.9)' },
					'100%': { opacity: '1', transform: 'scale(1)' },
				},
			},
			animation: {
				'scale-in': 'scale-in 0.5s ease-out forwards',
			},
			fontSize: {
				// The site type scale, fluid from 390px to 1440px. A new name here
				// must also be added to the font-size group in src/lib/utils.ts,
				// or cn() will mistake it for a text colour and drop it.
				'display': ['clamp(2.25rem, 0.97rem + 3.37vw, 4rem)',      { lineHeight: '1.06', letterSpacing: '-0.035em', fontWeight: '600' }], // h1
				'title':   ['clamp(1.625rem, 1.3rem + 1.3vw, 2.5rem)',     { lineHeight: '1.14', letterSpacing: '-0.025em', fontWeight: '600' }], // h2
				'heading': ['clamp(1.1875rem, 1.1rem + 0.35vw, 1.375rem)', { lineHeight: '1.3',  letterSpacing: '-0.012em', fontWeight: '600' }], // h3
				'lede':    ['clamp(1.125rem, 1.05rem + 0.35vw, 1.375rem)', { lineHeight: '1.5',  letterSpacing: '-0.005em' }],
				'read':    ['1.0625rem',  { lineHeight: '1.65' }],   // 17px body
				'small':   ['0.9375rem',  { lineHeight: '1.55' }],   // 15px secondary
				'meta':    ['0.75rem',    { lineHeight: '1.5', letterSpacing: '0.1em', fontWeight: '500' }], // 12px mono uppercase
				'figure':  ['clamp(1.5rem, 1.25rem + 1vw, 2.125rem)',      { lineHeight: '1.15', letterSpacing: '-0.04em', fontWeight: '500' }], // mono figures
			},
			spacing: {
				'header': 'var(--dlm-header-h)',                          // sticky header height
				'gutter': 'clamp(1.5rem, 0.9rem + 2.5vw, 3rem)',          // page side padding
				'section': 'clamp(3.5rem, 2.6rem + 3.8vw, 6rem)',          // vertical section padding
				'stack': 'clamp(2rem, 1.6rem + 1.6vw, 3.25rem)',          // gap between blocks in a section
			},
			maxWidth: {
				'site': '84rem',     // page frame, gutters included
				'measure': '40rem',  // longest comfortable line of body text
			},
		}
	},
	plugins: [tailwindcssAnimate],
} satisfies Config;
