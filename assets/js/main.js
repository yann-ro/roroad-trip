import { JourneyManager } from './journey.js';
import { BackgroundMap } from './map.js';
import { POIManager } from './point_of_interest.js';
import { GpxTrek, GpxPara, GpxKite } from './gpx.js';

const myMap = new BackgroundMap("map");

const poiManager = new POIManager(myMap.map);
poiManager.load([
    "assets/json/point_of_interest/transat-aller.json",
    "assets/json/point_of_interest/mexique.json",
    "assets/json/point_of_interest/guatemala.json",
    "assets/json/point_of_interest/salvador.json",
    "assets/json/point_of_interest/nicaragua.json",
    "assets/json/point_of_interest/costa-rica.json",
    "assets/json/point_of_interest/panama.json",
    "assets/json/point_of_interest/colombie.json",
    "assets/json/point_of_interest/equateur.json",
    "assets/json/point_of_interest/peru.json",
    "assets/json/point_of_interest/bolivie.json",
    "assets/json/point_of_interest/brazil.json",
]);

const journey = new JourneyManager(myMap.map);
journey.load([
    "assets/json/journey/transat-aller.json",
    "assets/json/journey/mexique.json",
    "assets/json/journey/guatemala.json",
    "assets/json/journey/salvador.json",
    "assets/json/journey/nicaragua.json",
    "assets/json/journey/costa-rica.json",
    "assets/json/journey/panama.json",
    "assets/json/journey/colombie.json",
    "assets/json/journey/equateur.json",
    "assets/json/journey/peru.json",
    "assets/json/journey/bolivie.json",
    "assets/json/journey/brazil.json",
]);

const myTrek = new GpxTrek(myMap.map);
myTrek.load([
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
myPara.load(
    [
        'assets/gpx/para/bucaramanga.gpx',
        'assets/gpx/para/chicamocha.gpx',
    ],
);

const myKite = new GpxKite(myMap.map);
myKite.load(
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
