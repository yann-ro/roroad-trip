// Page "Le voyage en chiffres" : tout est calculé à partir des JSON et des traces
import { COUNTRIES } from './countries.js';
import { loadJsonFiles, siteUrl } from './data.js';
import { TRANSPORT_ICONS, UI_TRANSLATIONS } from './journey.js';
import { renderProfile } from './profile.js';

const EARTH_KM = 40075;
// Drapeaux présents sur la carte qui ne sont pas des pays : Canaries et Guadeloupe
const TERRITORIES = ['🇮🇨', '🇬🇵'];

const LABELS = {
    fr: {
        km: 'km parcourus', countries: 'pays traversés', stops: 'étapes', photos: 'photos et GIF', trekKm: 'km de trek', kiteKm: 'km de kite', top: 'point le plus haut', longest: 'plus long trajet',
        earth: percent => `Soit ${percent} % du tour de la Terre 🌍`,
        byTransport: 'Kilomètres par transport', byCountry: 'Kilomètres par pays', countryNote: 'Chaque trajet compte pour le pays de départ.',
        treks: 'Les treks', flights: 'Les vols en parapente', kites: 'Les sessions de kite', see: 'Voir sur la carte'
    },
    en: {
        km: 'km travelled', countries: 'countries', stops: 'stops', photos: 'photos and GIFs', trekKm: 'km of trekking', kiteKm: 'km of kiting', top: 'highest point', longest: 'longest leg',
        earth: percent => `That is ${percent}% of the way around the Earth 🌍`,
        byTransport: 'Kilometres by transport', byCountry: 'Kilometres by country', countryNote: 'Each leg counts for the country it starts from.',
        treks: 'Treks', flights: 'Paragliding flights', kites: 'Kite sessions', see: 'See on the map'
    },
    es: {
        km: 'km recorridos', countries: 'países', stops: 'etapas', photos: 'fotos y GIF', trekKm: 'km de trekking', kiteKm: 'km de kite', top: 'punto más alto', longest: 'trayecto más largo',
        earth: percent => `Es decir, el ${percent} % de la vuelta a la Tierra 🌍`,
        byTransport: 'Kilómetros por transporte', byCountry: 'Kilómetros por país', countryNote: 'Cada trayecto cuenta para el país de salida.',
        treks: 'Los treks', flights: 'Los vuelos en parapente', kites: 'Las sesiones de kite', see: 'Ver en el mapa'
    }
};

const load = path => loadJsonFiles([siteUrl(path)]);
const [journeys, pois, [tracks = {}]] = await Promise.all([
    Promise.all(COUNTRIES.map(({ id }) => load(`assets/json/journey/${id}.json`))),
    Promise.all(COUNTRIES.map(({ id }) => load(`assets/json/point_of_interest/${id}.json`))),
    load('assets/json/tracks.json')
]);

const stops = journeys.flat();
const sum = values => values.reduce((total, value) => total + (value || 0), 0);
const tracksOf = kind => Object.entries(tracks).filter(([url]) => url.includes(`/${kind}/`)).map(([url, track]) => ({ url, ...track }));

function render() {
    const lang = SiteLang.get();
    const labels = LABELS[lang];
    const { text } = SiteLang;
    const number = value => Math.round(value).toLocaleString(lang);

    const totalKm = sum(stops.map(stop => stop.distance));
    const flags = new Set(stops.flatMap(stop => text(stop.name).match(/[\u{1F1E6}-\u{1F1FF}]{2}/gu) ?? []));
    TERRITORIES.forEach(flag => flags.delete(flag));
    const photos = new Set([...stops.flatMap(stop => [stop.image, stop.transport_image]), ...pois.flat().map(poi => poi.image)].filter(Boolean));

    const treks = tracksOf('trek').sort((a, b) => b.stats.maxAltitudeM - a.stats.maxAltitudeM);
    const kites = tracksOf('kite').sort((a, b) => b.stats.distanceM - a.stats.distanceM);
    const flights = tracksOf('para');
    const trackKm = list => number(sum(list.map(({ stats }) => stats.distanceM)) / 1000);

    const longest = stops.reduce((best, stop, i) => (stop.distance > stops[best].distance ? i : best), 0);

    const tile = (value, label, detail = '') => `<div class="tile"><b>${value}</b><span>${label}</span>${detail ? `<small>${detail}</small>` : ''}</div>`;
    document.getElementById('tiles').innerHTML = [
        tile(number(totalKm), labels.km),
        tile(flags.size, labels.countries),
        tile(stops.length, labels.stops),
        tile(photos.size, labels.photos),
        tile(trackKm(treks), labels.trekKm),
        tile(trackKm(kites), labels.kiteKm),
        treks.length ? tile(`${number(treks[0].stats.maxAltitudeM)} m`, labels.top, treks[0].title) : '',
        tile(`${number(stops[longest].distance)} km`, labels.longest, `${text(stops[longest].name)} → ${text(stops[longest + 1]?.name)}`)
    ].join('');
    document.getElementById('earth').textContent = labels.earth(number((totalKm / EARTH_KM) * 100));

    const bars = rows => {
        const max = Math.max(...rows.map(row => row.km));
        return rows.map(({ label, km }) => `
            <div class="bar-row" title="${label.replace(/<[^>]*>/g, '')} : ${number(km)} km (${number((km / totalKm) * 100)} %)">
                <span class="bar-label">${label}</span>
                <span class="bar-track"><span class="bar" style="width: ${(km / max) * 100}%"></span></span>
                <span class="bar-value">${number(km)} km</span>
            </div>`).join('');
    };

    const modes = UI_TRANSLATIONS[lang].transport;
    const transports = [...new Set(stops.map(stop => stop.transport))]
        .map(mode => ({
            label: `<span class="material-icons" aria-hidden="true">${TRANSPORT_ICONS[mode]}</span>${modes[mode] ?? mode}`,
            km: sum(stops.filter(stop => stop.transport === mode).map(stop => stop.distance))
        }))
        .filter(row => row.km > 0)
        .sort((a, b) => b.km - a.km);

    const countries = COUNTRIES.map(({ flag, name }, i) => ({ label: `${flag} ${text(name)}`, km: sum(journeys[i].map(stop => stop.distance)) }));

    const trackCards = list => list.map(({ url, title, stats, profile }) => {
        const hours = Math.floor(stats.durationS / 3600);
        const minutes = Math.floor((stats.durationS % 3600) / 60);
        return `
            <a class="track-link" href="${siteUrl(`#trace=${url}`)}" title="${labels.see}">
                <strong>${title}</strong>
                <span>${(stats.distanceM / 1000).toLocaleString(lang, { maximumFractionDigits: 1 })} km${stats.durationS ? ` · ${hours ? `${hours} h ` : ''}${minutes} min` : ''}</span>
                ${renderProfile(profile)}
            </a>`;
    }).join('');

    const section = (title, content, note = '') => `<h2>${title}</h2>${note ? `<p>${note}</p>` : ''}${content}`;
    document.getElementById('numbers').innerHTML = [
        section(labels.byTransport, bars(transports)),
        section(labels.byCountry, bars(countries), labels.countryNote),
        section(`🥾 ${labels.treks}`, `<div class="track-list">${trackCards(treks)}</div>`),
        section(`🪂 ${labels.flights}`, `<div class="track-list">${trackCards(flights)}</div>`),
        section(`🪁 ${labels.kites}`, `<div class="track-list">${trackCards(kites)}</div>`)
    ].join('');
}

render();
window.addEventListener('languageChanged', render);
