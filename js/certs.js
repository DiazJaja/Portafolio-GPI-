// Cambia el certificado destacado al tocar una miniatura
document.querySelectorAll('.cv-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
        const { i, slug, org } = btn.dataset;
        const texts = Translations[Translations.currentLang];
        document.querySelectorAll('.cv-thumb').forEach(b => b.setAttribute('aria-pressed', b === btn));
        document.getElementById('cv-num').textContent = '0' + i;
        document.getElementById('cv-img').src = `assets/certificados/${slug}.jpg`;
        document.getElementById('cv-pdf').href = `assets/certificados/${slug}.pdf`;
        document.getElementById('cv-org').textContent = org;
        // Se actualiza también la clave para que el cambio de idioma respete la selección
        [['cv-title', 't'], ['cv-desc', 'd'], ['cv-hours', 'h']].forEach(([id, k]) => {
            const el = document.getElementById(id);
            el.dataset.i18n = `c${i}.${k}`;
            el.textContent = texts[`c${i}.${k}`];
        });
    });
});
