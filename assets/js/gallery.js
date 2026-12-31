// Galerie : toutes les photos des étapes, des transports et des souvenirs, par pays
import { COUNTRIES } from './countries.js';
import { loadJsonFiles, siteUrl, thumbPath } from './data.js';
import { openLightbox } from './lightbox.js';

const { text } = window.SiteLang;
const ALL = { fr: 'Tout', en: 'All', es: 'Todo' };

const filters = document.getElementById('gallery-filters');
const grid = document.getElementById('gallery');
let photos = [];
let country = null;

async function loadCountry({ id }) {
    const [stops, pois] = await Promise.all(['journey', 'point_of_interest']
        .map(folder => loadJsonFiles([siteUrl(`assets/json/${folder}/${id}.json`)])));

    return [
        ...stops.map(stop => ({ path: stop.image, name: stop.name, description: stop.description })),
        ...stops.map(stop => ({ path: stop.transport_image, name: stop.name, description: stop.transport_description })),
        ...pois.map(poi => ({ path: poi.image, name: poi.name, description: poi.description }))
    ].filter(({ path }) => path).map(photo => ({ ...photo, country: id }));
}

function render() {
    filters.replaceChildren(...[{ id: null, name: ALL, flag: '🌎' }, ...COUNTRIES].map(({ id, name, flag }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${flag} ${text(name)}`;
        button.setAttribute('aria-pressed', id === country);
        button.addEventListener('click', () => { country = id; render(); });
        return button;
    }));

    const visible = photos.filter(photo => !country || photo.country === country);
    const slides = visible.map(({ path, name, description }) => ({
        src: siteUrl(path),
        thumb: siteUrl(thumbPath(path)),
        title: text(name),
        text: text(description),
        mapLink: siteUrl(`#photo=${encodeURI(path.replace('assets/images/', ''))}`)
    }));

    grid.replaceChildren(...slides.map((slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'gallery-photo';
        if (slide.src.endsWith('.gif')) button.dataset.badge = 'GIF';

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.src = slide.thumb;
        img.alt = slide.title;
        // Photo ajoutée sans avoir relancé "make thumbs"
        img.addEventListener('error', () => { img.src = slide.src; }, { once: true });

        const caption = document.createElement('span');
        caption.textContent = slide.title;

        button.append(img, caption);
        button.addEventListener('click', () => openLightbox(slides, i));
        return button;
    }));
}

photos = (await Promise.all(COUNTRIES.map(loadCountry))).flat();
// Une même photo peut servir à une étape et à un souvenir
photos = photos.filter((photo, i) => photos.findIndex(({ path }) => path === photo.path) === i);
render();
window.addEventListener('languageChanged', render);
