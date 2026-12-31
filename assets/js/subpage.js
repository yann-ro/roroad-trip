// Comportements communs aux sous-pages : langue, lien de retour, carrousels.

const BACK_LINK_TEXTS = {
    fr: '← Retour à la carte',
    en: '← Back to map',
    es: '← Volver al mapa'
};

function renderLanguage() {
    const lang = SiteLang.get();

    document.querySelectorAll('.lang-btn').forEach(btn => {
        const isActive = btn.dataset.lang === lang;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive);
    });

    const backLink = document.getElementById('back-link');
    if (backLink) backLink.textContent = BACK_LINK_TEXTS[lang];

    // Textes portés par des attributs data-fr / data-en / data-es (page "valise")
    document.querySelectorAll('.item-name, .item-desc').forEach(el => {
        const text = el.getAttribute(`data-${lang}`);
        if (text) el.textContent = text;
    });
}

// === Carrousel ===
function updateCarousel(container, newIndex) {
    const slides = container.querySelectorAll('.carousel-slide img');
    if (!slides.length) return;

    const index = (newIndex + slides.length) % slides.length;
    container.dataset.currentIndex = index;

    slides.forEach((img, i) => img.classList.toggle('active', i === index));
    container.querySelectorAll('.dot').forEach((dot, i) => dot.classList.toggle('active', i === index));

    // Précharge la photo suivante
    slides[(index + 1) % slides.length].loading = 'eager';
}

function moveSlide(button, direction) {
    const container = button.closest('.carousel-container');
    updateCarousel(container, Number(container.dataset.currentIndex || 0) + direction);
}

function initCarousel(container) {
    const slides = container.querySelectorAll('.carousel-slide img');

    // Un point par photo, quel que soit le nombre écrit dans la page
    const dots = container.querySelector('.dots-container');
    if (dots) {
        dots.replaceChildren(...Array.from(slides, (_, i) => {
            const dot = document.createElement('span');
            dot.className = 'dot';
            dot.addEventListener('click', () => updateCarousel(container, i));
            return dot;
        }));
    }

    container.querySelector('.prev')?.setAttribute('aria-label', 'Photo précédente');
    container.querySelector('.next')?.setAttribute('aria-label', 'Photo suivante');

    // Glisser du doigt sur mobile
    let startX = null;
    container.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    container.addEventListener('touchend', e => {
        if (startX === null) return;
        const delta = e.changedTouches[0].clientX - startX;
        startX = null;
        if (Math.abs(delta) > 40) {
            updateCarousel(container, Number(container.dataset.currentIndex || 0) + (delta < 0 ? 1 : -1));
        }
    });

    updateCarousel(container, 0);
}

// Une photo introuvable disparaît au lieu d'afficher une icône cassée
document.addEventListener('error', e => {
    if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden';
}, true);

// Barre de progression en haut des pages de récit
function initReadingProgress() {
    if (!document.querySelector('.post-content')) return;

    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    document.body.append(bar);

    const update = () => {
        const scrollable = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = `scaleX(${scrollable > 0 ? scrollY / scrollable : 0})`;
    };
    addEventListener('scroll', update, { passive: true });
    update();
}

document.addEventListener('DOMContentLoaded', () => {
    renderLanguage();
    initReadingProgress();
    window.addEventListener('languageChanged', renderLanguage);

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => SiteLang.set(btn.dataset.lang));
    });

    // Revient à la carte telle qu'on l'a laissée ; sinon le lien mène simplement à l'accueil
    document.getElementById('back-link')?.addEventListener('click', e => {
        if (document.referrer.startsWith(location.origin) && history.length > 1) {
            e.preventDefault();
            history.back();
        }
    });

    document.querySelectorAll('.carousel-container').forEach(initCarousel);

    // Clic sur une photo du récit : plein écran, avec toutes celles de la page
    const photos = [...document.querySelectorAll('.post-content img:not(.profile-pic)')].filter(img => !img.closest('a, .gallery'));
    photos.forEach(img => {
        img.style.cursor = 'zoom-in';
        img.addEventListener('click', async () => {
            const { openLightbox } = await import('./lightbox.js');
            const visible = photos.filter(photo => photo.style.visibility !== 'hidden');
            openLightbox(visible.map(photo => ({ src: photo.src })), visible.indexOf(img));
        });
    });
});
