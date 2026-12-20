/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Light theme: the ink scale runs from page background (950) to strong text (200).
        ink: { 950: '#ffffff', 900: '#f6f6f4', 800: '#ebebe8', 700: '#dcdcd8', 600: '#b9b9b4', 400: '#6b6b6b', 200: '#2b2b2b' },
        // Brand blue ("Caribbean electric"). Kept under the old name so existing classes pick it up.
        acid: { DEFAULT: '#F34949', dark: '#D93636', light: '#FF6B6B' },
        flame: '#e5484d',
        // SMUGPARA COMMAND (the dark admin app under /admin).
        cmd: { black: '#090909', char: '#171717', graphite: '#222222', line: '#2c2c2c', blue: '#5CAEDB', cyan: '#35D4E8', coral: '#FF5E5B', ivory: '#E8DFD0', grey: '#929292' },
      },
      fontFamily: {
        sans: ['"Creato Display"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Creato Display"', 'Inter', 'sans-serif'],
        // Bold expanded sans for headers.
        poster: ['"Akira Expanded"', '"Archivo Black"', 'Impact', 'sans-serif'],
        // Smuggler's Paradise blackletter, for brand lines and captions.
        pirate: ['"Pirate Digits"', '"Jack Pirate"', '"Pirata One"', 'serif'],
        // Admin wordmark: blackletter.
        gothic: ['"Pirata One"', '"Pirate Digits"', 'serif'],
        // The moving top bar: LCD segment lettering (index.css explains the DS-Digital licence).
        ticker: ['"Ticker LCD"', '"Creato Display"', 'monospace'],
        mono: ['ui-monospace', '"SF Mono"', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: { xl: '6px', '2xl': '8px', '3xl': '10px' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        rise: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        // The points bin wobbles as a coin lands in it.
        'bin-bump': {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.35) rotate(-10deg)' },
          '60%': { transform: 'scale(.92) rotate(6deg)' },
          '100%': { transform: 'scale(1)' },
        },
        // Toasts appear in place, pause, then drift to the top of the screen and fade, clearing the buttons under them.
        'float-away': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '6%, 65%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(calc(-100vh + 10rem))' },
        },
        // The shared-design tip pops in under the "Design your own" link.
        'pop-in': { from: { opacity: '0', transform: 'translateY(-8px) scale(.85)' }, to: { opacity: '1', transform: 'none' } },
        // The hidden Contraband coin bobs and glints so a sharp eye spots it.
        bob: { '0%, 100%': { transform: 'translateY(0) rotate(-6deg)' }, '50%': { transform: 'translateY(-4px) rotate(6deg)' } },
        // Feedback: a changed number bumps, a missed field shakes, a new page fades up, a new bag line glows.
        tick: { '0%': { transform: 'scale(1)' }, '35%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } },
        shake: { '0%, 100%': { transform: 'none' }, '20%, 60%': { transform: 'translateX(-5px)' }, '40%, 80%': { transform: 'translateX(5px)' } },
        page: { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'none' } },
        glow: { '0%': { backgroundColor: 'rgba(243, 73, 73, .22)' }, '100%': { backgroundColor: 'rgba(243, 73, 73, 0)' } },
        'pop-check': { '0%': { transform: 'scale(0) rotate(-45deg)', opacity: '0' }, '60%': { transform: 'scale(1.2) rotate(8deg)', opacity: '1' }, '100%': { transform: 'none', opacity: '1' } },
        shimmer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(250%)' } },
      },
      animation: { marquee: 'marquee 30s linear infinite', rise: 'rise .5s ease both', 'float-away': 'float-away 7s cubic-bezier(.4,0,.2,1) both', 'bin-bump': 'bin-bump .45s ease-out', 'pop-in': 'pop-in .45s cubic-bezier(.3,1.5,.6,1) .5s both', bob: 'bob 2.4s ease-in-out infinite', tick: 'tick .3s ease-out', shake: 'shake .4s ease-in-out', page: 'page .3s ease-out both', glow: 'glow 1.6s ease-out', 'pop-check': 'pop-check .45s cubic-bezier(.3,1.5,.6,1) both', shimmer: 'shimmer 1.2s ease-in-out infinite' },
    },
  },
  plugins: [],
}
