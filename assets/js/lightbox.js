// Photo en plein écran, avec navigation (flèches, clavier, glisser du doigt)
const LABELS = {
    fr: { close: 'Fermer', prev: 'Photo précédente', next: 'Photo suivante', map: 'Voir sur la carte' },
    en: { close: 'Close', prev: 'Previous photo', next: 'Next photo', map: 'See on the map' },
    es: { close: 'Cerrar', prev: 'Foto anterior', next: 'Foto siguiente', map: 'Ver en el mapa' }
};

let dialog, items, index;

function build() {
    document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${new URL('../css/lightbox.css', import.meta.url)}">`);

    dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.innerHTML = `
        <figure>
            <img alt="">
            <figcaption><strong></strong><p></p><a></a></figcaption>
        </figure>
        <button type="button" data-move="-1">❮</button>
        <button type="button" data-move="1">❯</button>
        <button type="button" data-close>✕</button>`;
    document.body.append(dialog);

    dialog.addEventListener('click', e => {
        const button = e.target.closest('button');
        if (button?.dataset.move) show(index + Number(button.dataset.move));
        else if (button || e.target === dialog || e.target.tagName === 'FIGURE') dialog.close();
    });
    dialog.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
    });
    dialog.addEventListener('close', () => { dialog.querySelector('img').removeAttribute('src'); });

    let startX = null;
    dialog.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    dialog.addEventListener('touchend', e => {
        const delta = e.changedTouches[0].clientX - startX;
        if (Math.abs(delta) > 50) show(index + (delta < 0 ? 1 : -1));
    });
}

function show(newIndex) {
    index = (newIndex + items.length) % items.length;
    const { src, thumb, title = '', text = '', mapLink } = items[index];
    const labels = LABELS[SiteLang.get()];

    const img = dialog.querySelector('img');
    img.style.backgroundImage = thumb ? `url("${thumb}")` : '';
    img.src = src;
    img.alt = title;
    dialog.querySelector('strong').textContent = title;
    dialog.querySelector('p').innerHTML = text;

    const link = dialog.querySelector('a');
    link.hidden = !mapLink;
    link.href = mapLink ?? '';
    link.textContent = `📍 ${labels.map}`;

    dialog.querySelector('[data-close]').setAttribute('aria-label', labels.close);
    dialog.querySelectorAll('[data-move]').forEach(button => {
        button.hidden = items.length < 2;
        button.setAttribute('aria-label', button.dataset.move < 0 ? labels.prev : labels.next);
    });
}

// photos : [{ src, thumb?, title?, text?, mapLink? }]
export function openLightbox(photos, start = 0) {
    if (!dialog) build();
    items = photos;
    show(start);
    dialog.showModal();
}
