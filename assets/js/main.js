import { JourneyManager } from './journey.js';
import { BackgroundMap } from './map.js';
import { POIManager } from './point_of_interest.js';
import { journeyFiles, poiFiles } from './countries.js';
import { TripPlayer } from './trip_player.js';
import { addFilters } from './filters.js';
import { flyToBounds } from './fly.js';
import { openLightbox } from './lightbox.js';
import { GpxTrek, GpxPara, GpxKite } from './gpx.js';

const myMap = new BackgroundMap("map");

const pois = new POIManager(myMap.map);
const journey = new JourneyManager(myMap.map);
const loadingPlaces = [pois.load(poiFiles), journey.load(journeyFiles)];

const myTrek = new GpxTrek(myMap.map);
const loadingTreks = myTrek.load([
    'assets/gpx/trek/santa-maria.gpx',
    'assets/gpx/trek/mirador-santa-maria.gpx',
    'assets/gpx/trek/fuego.gpx',
    'assets/gpx/trek/telica.gpx',
    'assets/gpx/trek/cocuy.gpx',
    'assets/gpx/trek/nevados.gpx',
    'assets/gpx/trek/integral-pichincha.gpx',
    'assets/gpx/trek/imbabura.gpx',
    'assets/gpx/trek/angureal.gpx',
    'assets/gpx/trek/iliniza-norte.gpx',
    'assets/gpx/trek/cajeras.gpx',
    'assets/gpx/trek/laguna-llaca.gpx',
    'assets/gpx/trek/pico-austria.gpx',
    'assets/gpx/trek/huayna-potosi.gpx',
],);

const myPara = new GpxPara(myMap.map);
const loadingParas = myPara.load(
    [
        'assets/gpx/para/bucaramanga.gpx',
        'assets/gpx/para/chicamocha.gpx',
    ],
);

const myKite = new GpxKite(myMap.map);
const loadingKites = myKite.load(
    [
        'assets/gpx/kite/isla-blanca.gpx',
        'assets/gpx/kite/ikarus.gpx',
        'assets/gpx/kite/mancora.gpx',
        'assets/gpx/kite/mancora-upwind.gpx',
        'assets/gpx/kite/cumbuco-1.gpx',
        'assets/gpx/kite/cumbuco-2.gpx',
        'assets/gpx/kite/prea-play-kiteschool.gpx',
        'assets/gpx/kite/prea-rancho-do-kite.gpx',
        'assets/gpx/kite/prea-da-barrinha.gpx',
        'assets/gpx/kite/downwind-jerico-guriu.gpx',
        'assets/gpx/kite/downwind-sanfrancisco.gpx',
        'assets/gpx/kite/cahuipe.gpx'
    ],
);


// === Exploration : filtres, lecture du voyage, drapeaux, liens directs ===
addFilters(myMap.map, {
    pois: pois.layer,
    transports: journey.layers.icons,
    trek: myTrek.layerGroup,
    kite: myKite.layerGroup,
    para: myPara.layerGroup
});

Promise.all(loadingPlaces).then(async () => {
    if (!journey.journeyData.length) return;
    const player = new TripPlayer(myMap.map, journey, pois);

    journey.onFlagClick = flag => {
        player.pause();
        flyToBounds(myMap.map, journey.boundsOf(flag), 9);
    };

    // Liens directs : #etape-12, #photo=guatemala/pickup.gif, #trace=assets/gpx/trek/fuego.gpx
    const openHash = async () => {
        const hash = decodeURIComponent(location.hash.slice(1));
        const step = hash.match(/^etape-(\d+)$/);
        if (step) player.goTo(Number(step[1]) - 1);
        else if (hash.startsWith('photo=')) player.showPhoto(`assets/images/${hash.slice(6)}`);
        else if (hash.startsWith('trace=')) {
            const tracks = (await Promise.all([loadingTreks, loadingParas, loadingKites])).flat();
            const track = tracks.find(line => line?.gpxUrl === hash.slice(6));
            if (!track) return;
            await flyToBounds(myMap.map, track.getBounds());
            track.openPopup();
        }
    };
    window.addEventListener('hashchange', openHash);
    openHash();
});


// Clic sur la photo d'un polaroid : plein écran
document.getElementById('map').addEventListener('click', e => {
    const photo = e.target.closest('.polaroid-image-wrapper img');
    if (photo) openLightbox([{ src: photo.src, title: photo.alt, text: photo.closest('.polaroid-card').querySelector('.polaroid-description')?.innerHTML }]);
}, true);


// === Menu de langue ===
const langBtn = document.getElementById('lang-btn');
const langDropdown = document.getElementById('lang-dropdown');
const currentFlag = document.getElementById('current-flag');

const flags = { fr: '🇫🇷', en: '🇬🇧', es: '🇪🇸' };

function toggleLangMenu(open) {
    langDropdown.classList.toggle('show', open);
    langBtn.setAttribute('aria-expanded', open);
}

function showCurrentFlag() {
    currentFlag.textContent = flags[SiteLang.get()];
}

showCurrentFlag();
window.addEventListener('languageChanged', showCurrentFlag);

langBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleLangMenu(!langDropdown.classList.contains('show'));
});

document.addEventListener('click', () => toggleLangMenu(false));
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleLangMenu(false);
});

langDropdown.querySelectorAll('button').forEach(item => {
    item.addEventListener('click', () => SiteLang.set(item.dataset.lang));
});
