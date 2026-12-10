/**
 * nexo.js
 * Funcionalidades de la pantalla Nexo
 */

const Nexo = {
    init() {
        this.bindFormSubmit();
        this.bindCopy();
    },

    bindCopy() {
        document.querySelectorAll('#screen-nexo .ct-copy').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const label = btn.querySelector('span');
                try {
                    await navigator.clipboard.writeText(btn.dataset.copy);
                } catch (err) {
                    return;
                }
                const t = Translations[Translations.currentLang];
                label.textContent = t['nexo.copiado'];
                setTimeout(() => { label.textContent = Translations[Translations.currentLang]['nexo.copiar']; }, 1800);
            });
        });
    },

    bindFormSubmit() {
        const form = document.querySelector('#screen-nexo form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            const btn = form.querySelector('.nexo__btn-submit');
            const lang = Translations.currentLang;
            const t = Translations[lang];

            // Estado de envío traducido
            btn.innerHTML = `<i class="bi bi-hourglass-split"></i> ${t['nexo.form.enviando']}`;
            btn.disabled = true;

            setTimeout(() => {
                form.reset();

                // Éxito traducido
                btn.innerHTML = `<i class="bi bi-check-circle"></i> ${t['nexo.form.exito']}`;
                btn.style.background = '#10b981';

                setTimeout(() => {
                    btn.innerHTML = `<i class="bi bi-send"></i> <span data-i18n="nexo.form.enviar">${Translations[Translations.currentLang]['nexo.form.enviar']}</span>`;
                    btn.style.background = '';
                    btn.disabled = false;
                }, 3000);
            }, 1500);
        });
    },

    showNotification(title, message, type = 'info') {
        const existing = document.querySelector('.nexo__notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = `nexo__notification nexo__notification--${type}`;
        notification.innerHTML = `
            <div class="nexo__notification-content">
                <strong>${title}</strong>
                <p>${message}</p>
            </div>
            <button class="nexo__notification-close" onclick="this.parentElement.remove()">
                <i class="bi bi-x-lg"></i>
            </button>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentElement) {
                notification.style.animation = 'slideOut 0.3s ease forwards';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
};

document.addEventListener('DOMContentLoaded', () => Nexo.init());