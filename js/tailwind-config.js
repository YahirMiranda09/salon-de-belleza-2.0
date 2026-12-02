window.tailwind = window.tailwind || {};
window.tailwind.config = {
    theme: {
        extend: {
            colors: {
                noir: '#1A1A1A',
                'noir-deep': '#171614',
                'noir-soft': '#24221E',
                gold: {
                    DEFAULT: '#D4AF37',
                    editorial: '#C5A467',
                    light: '#E2C992',
                    dark: '#8F6B32',
                    ink: '#8A6D1B',
                },
                alabaster: '#FAF9F5',
                cream: '#F5F2EB',
                line: '#E5E0D3',
                ink: '#2C2C2C',
                muted: '#6E6A63',
            },
            fontFamily: {
                heading: ['"Playfair Display"', 'Georgia', 'serif'],
                body: ['Montserrat', 'system-ui', 'sans-serif'],
            },
        },
    },
};

(() => {
    const s = document.createElement('style');
    s.textContent = '[hidden]{display:none!important;}';
    document.head.appendChild(s);
})();

