import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import tailwindcssTypography from "@tailwindcss/typography";
import type { PluginAPI } from "tailwindcss/types/config";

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
		    typography: (theme) => ({
		      DEFAULT: {
		        css: {
		          color: theme('colors.slate.700'), // Default text for prose on light bg
		          a: {
		            color: theme('colors.blue.600'),
		            '&:hover': {
		              color: theme('colors.blue.700'),
		            },
		          },
		          h1: { color: theme('colors.slate.900') },
		          h2: { color: theme('colors.slate.800') },
		          h3: { color: theme('colors.slate.800') },
		          h4: { color: theme('colors.slate.700') },
		          strong: { color: theme('colors.slate.900') },
		          code: {
		            color: theme('colors.pink.600'),
		            backgroundColor: theme('colors.slate.100'),
		            padding: '0.2em 0.4em',
		            borderRadius: '0.25rem',
		          },
		          pre: {
		            color: theme('colors.slate.200'), // Light text for code blocks
		            backgroundColor: theme('colors.slate.800'), // Dark bg for code blocks
		          },
		          blockquote: {
		            color: theme('colors.slate.600'),
		            borderLeftColor: theme('colors.slate.300'),
		          },
		          // Ensure list markers are also dark
		          'ul > li::before': { backgroundColor: theme('colors.slate.500') },
		          'ol > li::before': { color: theme('colors.slate.500') },
		        },
		      }, // DEFAULT object closes
		        invert: {
		          css: {
		            color: theme('colors.slate.300'), // Lighter base text for dark mode
		            a: {
		              color: theme('colors.blue.400'),
		              '&:hover': {
		                color: theme('colors.blue.300'),
		              },
		            },
		            h1: { color: theme('colors.slate.100') },
		            h2: { color: theme('colors.slate.200') },
		            h3: { color: theme('colors.slate.200') },
		            h4: { color: theme('colors.slate.300') },
		            strong: { color: theme('colors.slate.100') },
		            code: { // For inline code in dark mode
		              color: theme('colors.pink.400'),
		              backgroundColor: theme('colors.slate.800'),
		              padding: '0.2em 0.4em',
		              borderRadius: '0.25rem',
		            },
		            // 'pre' styles from DEFAULT are already dark-mode friendly (slate.200 text on slate.800 bg)
		            // and prose-invert typically doesn't re-invert them.
		            blockquote: {
		              color: theme('colors.slate.400'),
		              borderLeftColor: theme('colors.slate.700'),
		            },
		            'ul > li::before': { backgroundColor: theme('colors.slate.600') }, // Ensure markers are visible
		            'ol > li::before': { color: theme('colors.slate.400') },
		          }
		        }
		    }), // typography theme function's return object closes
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
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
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
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'fade-in': {
					'0%': {
						opacity: '0',
						transform: 'translateY(10px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)'
					}
				},
				'fade-out': {
					'0%': {
						opacity: '1',
						transform: 'translateY(0)'
					},
					'100%': {
						opacity: '0',
						transform: 'translateY(10px)'
					}
				},
				'text-shimmer': {
					'0%': {
						backgroundPosition: '100% 50%',
					},
					'100%': {
						backgroundPosition: '0% 50%',
					},
				},
				'slide-up': {
					'0%': {
						opacity: '0',
						transform: 'translateY(30px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)'
					}
				},
				'slide-in-left': {
					'0%': {
						opacity: '0',
						transform: 'translateX(-30px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateX(0)'
					}
				},
				'slide-in-right': {
					'0%': {
						opacity: '0',
						transform: 'translateX(30px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateX(0)'
					}
				},
				'scale-in': {
					'0%': {
						opacity: '0',
						transform: 'scale(0.9)'
					},
					'100%': {
						opacity: '1',
						transform: 'scale(1)'
					}
				},
				'glow-pulse': {
					'0%, 100%': {
						boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)',
					},
					'50%': {
						boxShadow: '0 0 40px rgba(147, 51, 234, 0.8)',
					}
				},
				'float': {
					'0%, 100%': {
						transform: 'translateY(0px)',
					},
					'50%': {
						transform: 'translateY(-10px)',
					}
				},
				'gradient-shift': {
					'0%, 100%': {
						backgroundPosition: '0% 50%',
					},
					'50%': {
						backgroundPosition: '100% 50%',
					}
				},
				// Workshop-specific animations
				'path-draw': {
					'0%': {
						strokeDashoffset: '1',
					},
					'100%': {
						strokeDashoffset: '0',
					}
				},
				'node-pulse': {
					'0%, 100%': {
						opacity: '1',
						transform: 'scale(1)',
					},
					'50%': {
						opacity: '0.8',
						transform: 'scale(1.05)',
					}
				},
				'card-hover': {
					'0%': {
						transform: 'scale(1) translateY(0)',
						boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
					},
					'100%': {
						transform: 'scale(1.02) translateY(-4px)',
						boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
					}
				},
				'progress-fill': {
					'0%': {
						width: '0%',
					},
					'100%': {
						width: '100%',
					}
				},
				'stagger-fade': {
					'0%': {
						opacity: '0',
						transform: 'translateY(20px)',
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)',
					}
				},
				'skill-unlock': {
					'0%': {
						opacity: '0',
						transform: 'scale(0.8) rotate(-5deg)',
					},
					'50%': {
						transform: 'scale(1.1) rotate(2deg)',
					},
					'100%': {
						opacity: '1',
						transform: 'scale(1) rotate(0deg)',
					}
				},
				'timeline-reveal': {
					'0%': {
						opacity: '0',
						transform: 'translateX(-50px)',
					},
					'100%': {
						opacity: '1',
						transform: 'translateX(0)',
					}
				},
				'badge-pop': {
					'0%': {
						opacity: '0',
						transform: 'scale(0)',
					},
					'50%': {
						transform: 'scale(1.2)',
					},
					'100%': {
						opacity: '1',
						transform: 'scale(1)',
					}
				},
				// 4D Hyperdimensional Hero Animations
				'hyperdimensional-float': {
					'0%, 100%': {
						transform: 'translateY(0) translateX(0) scale(1)',
						opacity: '0.12',
					},
					'16.67%': {
						transform: 'translateY(-8px) translateX(4px) scale(1.02)',
						opacity: '0.14',
					},
					'33.33%': {
						transform: 'translateY(-12px) translateX(-2px) scale(0.98)',
						opacity: '0.10',
					},
					'50%': {
						transform: 'translateY(-6px) translateX(-6px) scale(1.03)',
						opacity: '0.13',
					},
					'66.67%': {
						transform: 'translateY(-10px) translateX(3px) scale(0.97)',
						opacity: '0.11',
					},
					'83.33%': {
						transform: 'translateY(-4px) translateX(5px) scale(1.01)',
						opacity: '0.12',
					},
				},
				'w-drift': {
					'0%, 100%': {
						transform: 'translateZ(0) scale(1) rotateX(0deg) rotateY(0deg)',
						opacity: '0.08',
					},
					'25%': {
						transform: 'translateZ(20px) scale(1.05) rotateX(0.5deg) rotateY(-0.5deg)',
						opacity: '0.12',
					},
					'50%': {
						transform: 'translateZ(-10px) scale(0.95) rotateX(-0.3deg) rotateY(0.3deg)',
						opacity: '0.06',
					},
					'75%': {
						transform: 'translateZ(10px) scale(1.02) rotateX(0.2deg) rotateY(-0.2deg)',
						opacity: '0.10',
					},
				},
				'node-breathe': {
					'0%, 100%': {
						transform: 'scale(1)',
						opacity: '0.08',
					},
					'50%': {
						transform: 'scale(1.15)',
						opacity: '0.14',
					},
				},
				'connection-flow': {
					'0%': {
						backgroundPosition: '200% 0',
						opacity: '0.04',
					},
					'50%': {
						opacity: '0.08',
					},
					'100%': {
						backgroundPosition: '-200% 0',
						opacity: '0.04',
					},
				},
				'tesseract-project': {
					'0%, 100%': {
						transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
					},
					'25%': {
						transform: 'perspective(1000px) rotateX(1deg) rotateY(0.5deg) scale3d(1.01, 0.99, 1)',
					},
					'50%': {
						transform: 'perspective(1000px) rotateX(0.5deg) rotateY(1deg) scale3d(0.99, 1.01, 1)',
					},
					'75%': {
						transform: 'perspective(1000px) rotateX(-0.5deg) rotateY(0.5deg) scale3d(1, 1, 1)',
					},
				},
				'dimensional-shimmer': {
					'0%, 100%': {
						filter: 'hue-rotate(0deg) brightness(1)',
					},
					'33%': {
						filter: 'hue-rotate(15deg) brightness(1.02)',
					},
					'66%': {
						filter: 'hue-rotate(-10deg) brightness(0.98)',
					},
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'fade-in': 'fade-in 0.5s ease-out forwards',
				'fade-out': 'fade-out 0.5s ease-out forwards',
				'text-shimmer': 'text-shimmer 2.5s ease-in-out infinite',
				'slide-up': 'slide-up 0.6s ease-out forwards',
				'slide-in-left': 'slide-in-left 0.6s ease-out forwards',
				'slide-in-right': 'slide-in-right 0.6s ease-out forwards',
				'scale-in': 'scale-in 0.5s ease-out forwards',
				'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
				'float': 'float 3s ease-in-out infinite',
				'gradient-shift': 'gradient-shift 5s ease-in-out infinite',
				// Workshop animations
				'path-draw': 'path-draw 2s ease-out forwards',
				'node-pulse': 'node-pulse 2s ease-in-out infinite',
				'card-hover': 'card-hover 0.3s ease-out forwards',
				'progress-fill': 'progress-fill 1.5s ease-out forwards',
				'stagger-fade': 'stagger-fade 0.6s ease-out forwards',
				'skill-unlock': 'skill-unlock 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards',
				'timeline-reveal': 'timeline-reveal 0.8s ease-out forwards',
				'badge-pop': 'badge-pop 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards',
				// 4D Hyperdimensional Hero Animations
				'hyperdimensional-float': 'hyperdimensional-float 12s cubic-bezier(0.4, 0, 0.2, 1) infinite',
				'w-drift': 'w-drift 16s cubic-bezier(0.4, 0, 0.2, 1) infinite',
				'node-breathe': 'node-breathe 8s ease-in-out infinite',
				'connection-flow': 'connection-flow 12s linear infinite',
				'tesseract-project': 'tesseract-project 20s cubic-bezier(0.4, 0, 0.2, 1) infinite',
				'dimensional-shimmer': 'dimensional-shimmer 15s ease-in-out infinite',
			},
			// Animation delay utilities
			animationDelay: {
				'0': '0ms',
				'75': '75ms',
				'100': '100ms',
				'150': '150ms',
				'200': '200ms',
				'300': '300ms',
				'400': '400ms',
				'500': '500ms',
				'700': '700ms',
				'1000': '1000ms',
			},
			// Perspective utilities for 3D transforms
			perspective: {
				'none': 'none',
				'500': '500px',
				'1000': '1000px',
				'1500': '1500px',
				'2000': '2000px',
			},
			backgroundSize: {
				'300%': '300%',
				'400%': '400%',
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
				// Legacy mobile scale, used by pages not yet rebuilt.
				'm-h1':    ['2rem',      { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '600' }],
				'm-h1s':   ['1.875rem',  { lineHeight: '1.18', letterSpacing: '-0.02em', fontWeight: '600' }],
				'm-h2':    ['1.375rem',  { lineHeight: '1.3',  letterSpacing: '-0.01em', fontWeight: '600' }],
				'm-quote': ['1.1875rem', { lineHeight: '1.55' }],
				'm-title': ['1.0625rem', { lineHeight: '1.65', fontWeight: '600' }],
				'm-read':  ['1.0625rem', { lineHeight: '1.7' }],
				'm-body':  ['1rem',      { lineHeight: '1.65' }],
				'm-sub':   ['0.875rem',  { lineHeight: '1.55' }],
				'm-meta':  ['0.6875rem', { lineHeight: '1', letterSpacing: '0.16em', fontWeight: '500' }],
			},
			spacing: {
				'safe-bar': '7.5rem',  // 120px bottom clearance for the sticky action bar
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
	plugins: [
		tailwindcssAnimate,
		tailwindcssTypography,
		// Custom plugin for animation utilities
		function({ matchUtilities, theme }: PluginAPI) {
			matchUtilities(
				{
					'animation-delay': (value: string) => ({
						'animation-delay': value,
					}),
				},
				{ values: theme('animationDelay') }
			);
			matchUtilities(
				{
					'perspective': (value: string) => ({
						'perspective': value,
					}),
				},
				{ values: theme('perspective') }
			);
		},
		// Animation fill mode utilities
		function({ addUtilities }: PluginAPI) {
			addUtilities({
				'.animation-fill-none': {
					'animation-fill-mode': 'none',
				},
				'.animation-fill-forwards': {
					'animation-fill-mode': 'forwards',
				},
				'.animation-fill-backwards': {
					'animation-fill-mode': 'backwards',
				},
				'.animation-fill-both': {
					'animation-fill-mode': 'both',
				},
			});
		},
	],
} satisfies Config;
