/**
 * main.js
 * Cada módulo (Navigation, AboutModal, Footer, Translations, Nexo) ya se
 * inicializa solo en su propio archivo con DOMContentLoaded. Llamar a init()
 * otra vez aquí duplicaba los listeners (el modal y el footer se abrían y
 * cerraban en el mismo clic), y MenuCircle no existe. Por eso aquí solo van
 * las tareas globales.
 */

document.addEventListener('DOMContentLoaded', () => {
    // El tema guardado lo restaura theme.js

    // Precargar imágenes críticas (solo las que existen en assets)
    ['assets/images/icon.jpeg', 'assets/images/aira.jpeg'].forEach(src => {
        const img = new Image();
        img.src = src;
    });

    console.log('🎯 Portafolio de Juan Carlos inicializado correctamente');
});
