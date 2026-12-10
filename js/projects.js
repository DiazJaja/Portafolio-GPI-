// ==================== CONFIGURACIÓN ====================
const VISIBLE_TAGS = 3;

// ==================== CARRUSEL DE PROYECTOS ====================
let currentSlide = 0;
let slides = [];
let indicators = [];
let totalSlides = 0;

function initProjectsCarousel() {
    slides = document.querySelectorAll('.project-card');
    indicators = document.querySelectorAll('#carouselIndicators .indicator');
    totalSlides = slides.length;
    
    if (totalSlides === 0) return;
    
    updateCarousel();
    initTechStacks();
}

function updateCarousel() {
    const track = document.getElementById('carouselTrack');
    if (!track) return;
    
    track.style.transform = `translateX(-${currentSlide * 100}%)`;
    // En la carga inicial los datos de herramientas aún no existen
    if (indicators.length && document.readyState !== 'loading') setTimeout(syncFooterButton);
    
    closeOtherTech();

    slides.forEach((slide, index) => {
        slide.classList.toggle('active', index === currentSlide);
    });
    
    indicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === currentSlide);
    });
}

function moveCarousel(direction) {
    if (totalSlides === 0) return;
    
    currentSlide += direction;
    
    if (currentSlide < 0) currentSlide = totalSlides - 1;
    else if (currentSlide >= totalSlides) currentSlide = 0;
    
    updateCarousel();
}

function goToSlide(index) {
    currentSlide = index;
    updateCarousel();
}

// ==================== TECH STACK EXPANDIBLE ====================

const techStackData = {
    0: { expanded: false, totalTags: 6 },
    1: { expanded: false, totalTags: 7 },
    2: { expanded: false, totalTags: 6 }
};

function initTechStacks() {
    document.querySelectorAll('.tech-stack-compact').forEach(wrapper => {
        const projectIndex = parseInt(wrapper.dataset.project);
        
        if (!techStackData[projectIndex]) return;
        
        const totalTags = techStackData[projectIndex].totalTags;
        const expandBtn = wrapper.querySelector('.tech-expand-btn');
        
        if (expandBtn) {
            if (totalTags <= VISIBLE_TAGS) {
                expandBtn.classList.add('hidden');
            } else {
                expandBtn.classList.remove('hidden');
            }
        }
    });
}

// Al cambiar de proyecto, las herramientas de los demás se cierran solas
function closeOtherTech() {
    Object.entries(techStackData).forEach(([index, data]) => {
        if (Number(index) === currentSlide || !data.expanded) return;
        data.expanded = false;
        const compact = document.getElementById(`techCompact-${index}`);
        const expanded = document.getElementById(`techExpanded-${index}`);
        expanded.classList.remove('show');
        expanded.style.display = 'none';
        compact.style.display = 'flex';
        compact.style.opacity = '1';
    });
}

// En escritorio no hay scroll: si la tarjeta no cabe, se reduce lo justo para verse completa
function fitProjects() {
    const main = document.querySelector('#screen-projects .projects__main');
    const wrapper = main?.querySelector('.projects__wrapper');
    if (!wrapper) return;
    wrapper.style.zoom = '';
    if (window.innerWidth <= 1024) return;
    const style = getComputedStyle(main);
    const free = main.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    if (wrapper.offsetHeight > free) wrapper.style.zoom = free / wrapper.offsetHeight;
    main.scrollTop = 0;
}

window.addEventListener('resize', fitProjects);
const projectsTrack = document.getElementById('carouselTrack');
if (projectsTrack) new ResizeObserver(() => requestAnimationFrame(fitProjects)).observe(projectsTrack);

// El botón del footer se mantiene siempre visible, aunque las herramientas estén desplegadas
function syncFooterButton() {}

function toggleTechExpand(projectIndex) {
    const compact = document.getElementById(`techCompact-${projectIndex}`);
    const expanded = document.getElementById(`techExpanded-${projectIndex}`);
    
    if (!compact || !expanded) {
        console.error(`No se encontraron elementos para el proyecto ${projectIndex}`);
        return;
    }
    
    const isExpanded = techStackData[projectIndex].expanded;
    techStackData[projectIndex].expanded = !isExpanded;
    syncFooterButton();
    
    if (!isExpanded) {
        // EXPANDIR
        compact.style.opacity = '0';
        compact.style.transition = 'opacity 0.2s ease';
        
        setTimeout(() => {
            if (!techStackData[projectIndex].expanded) return;
            compact.style.display = 'none';
            expanded.style.display = 'block';
            
            requestAnimationFrame(() => {
                expanded.classList.add('show');
            });
        }, 200);
        
    } else {
        // CONTRAER
        expanded.classList.remove('show');
        
        setTimeout(() => {
            if (techStackData[projectIndex].expanded) return;
            expanded.style.display = 'none';
            compact.style.display = 'flex';
            compact.style.opacity = '0';
            
            requestAnimationFrame(() => {
                compact.style.transition = 'opacity 0.25s ease';
                compact.style.opacity = '1';
            });
        }, 350);
    }
}

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initProjectsCarousel();
    });
} else {
    initProjectsCarousel();
}

// Exportar funciones globales
window.moveCarousel = moveCarousel;
window.goToSlide = goToSlide;
window.toggleTechExpand = toggleTechExpand;