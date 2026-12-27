/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                canvas: '#070B14',
                surface: '#0D1422',
                card: '#121D2E',
                primary: '#16C784',
                lime: '#B8F34A',
                content: '#F5F7FA',
                muted: '#98A4B5',
                danger: '#FF5D65',
                warning: '#F5B942',
            },
            fontFamily: {
                sans: [
                    'Inter',
                    'ui-sans-serif',
                    'system-ui',
                    '-apple-system',
                    'BlinkMacSystemFont',
                    '"Segoe UI"',
                    'sans-serif',
                ],
                display: [
                    'Manrope',
                    'Inter',
                    'ui-sans-serif',
                    'system-ui',
                    'sans-serif',
                ],
            },
            boxShadow: {
                glow: '0 0 50px rgba(22, 199, 132, 0.12)',
                panel: '0 24px 80px rgba(0, 0, 0, 0.32)',
            },
            backgroundImage: {
                'stadium-radial':
                    'radial-gradient(circle at 50% 0%, rgba(22,199,132,0.14), transparent 48%)',
            },
            keyframes: {
                'live-pulse': {
                    '0%, 100%': { opacity: '1', transform: 'scale(1)' },
                    '50%': { opacity: '.45', transform: 'scale(.8)' },
                },
            },
            animation: {
                'live-pulse': 'live-pulse 1.8s ease-in-out infinite',
            },
        },
    },
    plugins: [],
};