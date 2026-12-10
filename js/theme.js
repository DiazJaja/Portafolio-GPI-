/**
 * theme.js
 * Modo claro / oscuro. Un solo lugar para cambiar el tema:
 * lo usan el botón de la barra, Monika y la expansión de dominio.
 */
const svg = body => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON_MOON = svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" fill-opacity=".18"/><path d="M17 3v4M15 5h4"/>');
const ICON_SUN = svg('<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity=".25"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');

const Theme = {
    get() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },

    set(mode) {
        const m = mode === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', m);
        try { localStorage.setItem('theme', m); } catch (e) { /* modo privado */ }
        this.syncButtons();
        document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: m } }));
        return m;
    },

    toggle() {
        return this.set(this.get() === 'dark' ? 'light' : 'dark');
    },

    syncButtons() {
        const dark = this.get() === 'dark';
        const es = (document.documentElement.lang || 'es') !== 'en';
        document.querySelectorAll('.lang-toggle').forEach(btn => {
            btn.textContent = es ? 'EN' : 'ES';
            btn.setAttribute('aria-label', es ? 'Switch to English' : 'Cambiar a español');
        });
        document.querySelectorAll('.theme-toggle:not(.lang-toggle)').forEach(btn => {
            btn.innerHTML = dark ? ICON_SUN : ICON_MOON;
            btn.setAttribute('aria-pressed', String(dark));
            btn.setAttribute('aria-label', dark ? (es ? 'Activar modo claro' : 'Switch to light mode') : (es ? 'Activar modo oscuro' : 'Switch to dark mode'));
        });
    },

    init() {
        let saved = null;
        try { saved = localStorage.getItem('theme'); } catch (e) { /* nada */ }
        if (saved) document.documentElement.setAttribute('data-theme', saved);

        document.querySelectorAll('.main-nav').forEach(nav => {
            if (nav.querySelector('.theme-toggle')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'theme-toggle';
            btn.addEventListener('click', () => this.toggle());
            nav.insertBefore(btn, nav.querySelector('.aira-nav-btn'));
        });
        document.querySelectorAll('.main-nav').forEach(nav => {
            if (nav.querySelector('.lang-toggle')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'theme-toggle lang-toggle';
            btn.addEventListener('click', () => {
                const next = document.documentElement.lang === 'en' ? 'es' : 'en';
                document.documentElement.setAttribute('lang', next);
                try { localStorage.setItem('lang', next); } catch (e) { /* modo privado */ }
                document.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: next } }));
            });
            nav.insertBefore(btn, nav.querySelector('.aira-nav-btn'));
        });
        this.syncButtons();
        document.addEventListener('languageChanged', () => this.syncButtons());
    }
};

document.addEventListener('DOMContentLoaded', () => Theme.init());
