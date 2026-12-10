/**
 * modal.js
 * Controla el panel desplegable de "Sobre Mí".
 * Cerrado: solo se ve Perfil + botón. Al tocar la tarjeta de Perfil o el botón
 * se despliegan la descripción, las herramientas y el rol (y se pliegan al volver a tocar).
 */

const AboutModal = {
    wrapper: null,
    card: null,
    cta: null,
    info: null,
    inner: null,
    isOpen: false,

    init() {
        this.wrapper = document.getElementById('about-wrapper');
        this.card = document.getElementById('profile-trigger');
        this.cta = document.getElementById('about-cta');
        this.info = document.getElementById('about-modal');

        if (!this.wrapper || !this.card || !this.cta || !this.info) {
            console.warn('Modal elements not found');
            return;
        }

        this.inner = this.info.querySelector('.about__info-inner');
        this.bindEvents();
        this.sync();
    },

    bindEvents() {
        // Tocar la tarjeta de Perfil o el botón -> mismo toggle
        this.card.addEventListener('click', (e) => { if (e.target.closest('a')) return; this.toggle(); });
        this.cta.addEventListener('click', () => this.toggle());

        // La tarjeta es un div con role="button": Enter y Espacio también la activan
        this.card.addEventListener('keydown', (e) => {
            if (e.target.closest('a')) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.toggle();
            }
        });

        // El alto del panel depende del contenido: se vuelve a medir si cambia
        // (cambio de idioma, giro de pantalla, texto que se reacomoda)
        if ('ResizeObserver' in window) {
            new ResizeObserver(() => this.measure()).observe(this.inner);
        }
        window.addEventListener('resize', () => this.measure());
        document.addEventListener('languageChanged', () => requestAnimationFrame(() => this.measure()));

        // Escape pliega el panel
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) this.close();
        });
    },

    toggle() {
        this.isOpen ? this.close() : this.open();
    },

    open() {
        this.isOpen = true;
        this.sync();
    },

    close() {
        this.isOpen = false;
        this.sync();
    },

    // Guarda el alto real del contenido para animar la apertura sin saltos
    measure() {
        this.wrapper.style.setProperty('--info-h', this.inner.offsetHeight + 'px');
    },

    // Mantiene clases y atributos de accesibilidad alineados con el estado
    sync() {
        const open = this.isOpen;
        if (open) this.measure();
        this.wrapper.classList.toggle('about__wrapper--open', open);
        this.info.classList.toggle('about__info--visible', open);
        this.info.setAttribute('aria-hidden', String(!open));
        this.info.inert = !open;
        this.card.setAttribute('aria-expanded', String(open));
        this.cta.setAttribute('aria-expanded', String(open));
    }
};

document.addEventListener('DOMContentLoaded', () => AboutModal.init());
