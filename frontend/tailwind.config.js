/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Baloo 2"', 'cursive'],
        body:    ['"Nunito"', 'sans-serif'],
      },
      borderRadius: {
        'xl2': '1.25rem',
        'xl3': '1.5rem',
      },
      boxShadow: {
        'card':  '0 4px 24px 0 rgba(37,99,235,0.10)',
        'float': '0 8px 32px 0 rgba(37,99,235,0.18)',
      },
      keyframes: {
        popIn:   { '0%':{transform:'scale(0.5)',opacity:'0'}, '70%':{transform:'scale(1.1)'}, '100%':{transform:'scale(1)',opacity:'1'} },
        slideUp: { 'from':{opacity:'0',transform:'translateY(20px)'}, 'to':{opacity:'1',transform:'none'} },
        fadeIn:  { 'from':{opacity:'0'}, 'to':{opacity:'1'} },
        wiggle:  { '0%,100%':{transform:'rotate(-4deg)'}, '50%':{transform:'rotate(4deg)'} },
      },
      animation: {
        'pop-in':   'popIn   0.4s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-up': 'slideUp 0.35s ease',
        'fade-in':  'fadeIn  0.3s ease',
        'wiggle':   'wiggle  0.6s ease-in-out',
      },
    },
  },
  plugins: [
    function({ addUtilities }) {
      addUtilities({ '.border-3': { 'border-width': '3px' } })
    },
  ],
}
