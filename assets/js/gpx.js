import { loadJsonFiles } from './data.js';
import { renderProfile } from './profile.js';

const LABELS = {
    fr: { distance: 'Distance', duration: 'Durée', speed: 'Vitesse moyenne', knots: 'nds', maxAlt: 'Altitude max', minAlt: 'Altitude min', trek: 'Trek', kite: 'Kite', para: 'Parapente' },
    en: { distance: 'Distance', duration: 'Duration', speed: 'Average speed', knots: 'kts', maxAlt: 'Max altitude', minAlt: 'Min altitude', trek: 'Trek', kite: 'Kite', para: 'Paragliding' },
    es: { distance: 'Distancia', duration: 'Duración', speed: 'Velocidad media', knots: 'nudos', maxAlt: 'Altitud máx.', minAlt: 'Altitud mín.', trek: 'Trek', kite: 'Kite', para: 'Parapente' }
};

// Traces déjà résumées par "make tracks" ({ url du gpx: trace })
let summaries;
function loadSummaries() {
    summaries ??= loadJsonFiles(['assets/json/tracks.json']).then(([tracks]) => tracks ?? {});
    return summaries;
}

// Aperçu au survol, sauf sur un écran tactile
const IS_TOUCH = window.matchMedia('(hover: none)').matches;

export class GpxManager {
    constructor(map) {
        this.map = map;
        this.layerGroup = L.layerGroup().addTo(this.map);
    }

    getDefaultOptions(options = {}) {
        return { color: '#ff7800', weight: 4, ...options };
    }

    getMediaSource(gpxUrl) {
        return {
            type: 'video',
            url: gpxUrl.replace(/\.gpx$/i, '.mp4')
        };
    }

    async load(gpxUrls, options = {}) {
        const resolvedOptions = this.getDefaultOptions(options);
        const urls = Array.isArray(gpxUrls) ? gpxUrls : [gpxUrls];
        return Promise.all(urls.map(url => this.loadSingleGpx(url, resolvedOptions)));
    }

    async loadSingleGpx(gpxUrl, options) {
        try {
            const track = (await loadSummaries())[gpxUrl] ?? await this.loadRawGpx(gpxUrl);
            if (track.coordinates.length < 2) return null;

            const media = track.media ? { ...this.getMediaSource(gpxUrl), url: track.media } : null;
            const content = () => this.createTooltipContent(track.title, track.stats, media, LABELS[SiteLang.get()], renderProfile(track.profile));

            const polyline = L.polyline(track.coordinates, options);
            polyline.bindPopup(content, { className: 'trek-popup' });
            if (!IS_TOUCH) {
                polyline.bindTooltip(content, { sticky: true, className: 'trek-tooltip' });
                // Un clic fixe la fiche : pas besoin de l'aperçu en plus
                polyline.on('popupopen', () => polyline.closeTooltip());
                polyline.on('tooltipopen', () => { if (polyline.isPopupOpen()) polyline.closeTooltip(); });
            }

            polyline.on('mouseover', () => polyline.setStyle({ weight: options.weight + 3 }));
            polyline.on('mouseout', () => polyline.setStyle({ weight: options.weight }));

            polyline.gpxUrl = gpxUrl;
            polyline.addTo(this.layerGroup);
            return polyline;
        } catch (error) {
            console.error(`Erreur lors du chargement du GPX (${gpxUrl}) :`, error);
            return null;
        }
    }

    // Repli pour un GPX ajouté sans avoir relancé "make tracks"
    async loadRawGpx(gpxUrl) {
        console.warn(`${gpxUrl} absent de tracks.json : lancer "make tracks"`);
        const response = await fetch(gpxUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const fallbackTitle = gpxUrl.split('/').pop().replace(/\.gpx$/i, '');
        const track = this.parseGPX(await response.text(), fallbackTitle);

        const mediaUrl = this.getMediaSource(gpxUrl).url;
        return { ...track, media: await this.checkFileExists(mediaUrl) ? mediaUrl : null };
    }

    parseGPX(xmlString, fallbackTitle) {
        const xmlDoc = new DOMParser().parseFromString(xmlString, "application/xml");
        const title = xmlDoc.querySelector("trk > name, rte > name, gpx > name")?.textContent.trim() || fallbackTitle;

        const points = Array.from(xmlDoc.querySelectorAll("trkpt, rtept"), pt => ({
            lat: parseFloat(pt.getAttribute("lat")),
            lon: parseFloat(pt.getAttribute("lon")),
            ele: parseFloat(pt.querySelector("ele")?.textContent),
            time: Date.parse(pt.querySelector("time")?.textContent)
        })).filter(pt => !isNaN(pt.lat) && !isNaN(pt.lon));

        let distanceM = 0;
        let elevationGainM = 0;
        let elevationLossM = 0;

        points.slice(1).forEach((pt, i) => {
            const previous = points[i];
            distanceM += this.getDistance(previous, pt);

            const diff = pt.ele - previous.ele;
            if (diff > 0) elevationGainM += diff;
            else if (diff < 0) elevationLossM -= diff;
        });

        const elevations = points.map(pt => pt.ele).filter(ele => !isNaN(ele));
        const times = points.map(pt => pt.time).filter(time => !isNaN(time));

        return {
            title,
            coordinates: points.map(pt => [pt.lat, pt.lon]),
            stats: {
                distanceM,
                elevationGainM: Math.round(elevationGainM),
                elevationLossM: Math.round(elevationLossM),
                durationS: times.length > 1 ? (times.at(-1) - times[0]) / 1000 : null,
                maxAltitudeM: elevations.length ? Math.round(elevations.reduce((a, b) => Math.max(a, b))) : null,
                minAltitudeM: elevations.length ? Math.round(elevations.reduce((a, b) => Math.min(a, b))) : null
            }
        };
    }

    getDistance(pt1, pt2) {
        const R = 6371000;
        const dLat = (pt2.lat - pt1.lat) * Math.PI / 180;
        const dLon = (pt2.lon - pt1.lon) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(pt1.lat * Math.PI / 180) * Math.cos(pt2.lat * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    async checkFileExists(url) {
        try {
            const res = await fetch(url, { method: 'HEAD' });
            return res.ok;
        } catch {
            return false;
        }
    }

    renderVideo(videoUrl) {
        return videoUrl ? `
            <div style="margin-top: 8px; opacity: 1;">
                <video src="${videoUrl}" width="100%" autoplay loop muted playsinline style="border-radius: 4px; display: block;"></video>
            </div>` : '';
    }

    renderImage(imageUrl, alt = '') {
        return imageUrl ? `
            <div style="margin-top: 8px; opacity: 1;">
                <img src="${imageUrl}" alt="${alt}" style="width: 100%; height: auto; border-radius: 4px; display: block;" />
            </div>` : '';
    }

    renderMedia(media, alt = '') {
        if (!media || !media.url) return '';
        if (media.type === 'image') return this.renderImage(media.url, alt);
        return this.renderVideo(media.url);
    }

    renderCard(heading, color, media, title, lines) {
        return `
            <div class="track-card">
                <strong style="font-size: 14px; color: ${color};">${heading}</strong><br/>
                <hr style="margin: 4px 0; border: 0; border-top: 1px solid #ccc;"/>
                ${this.renderMedia(media, title)}
                ${lines.filter(Boolean).join('<br/>')}
            </div>
        `;
    }

    distanceLine(stats, labels, icon = '📏') {
        return `${icon} ${labels.distance} : <b>${(stats.distanceM / 1000).toFixed(2)} km</b>`;
    }

    durationLine(stats, labels) {
        if (!stats.durationS) return '';
        const hrs = Math.floor(stats.durationS / 3600);
        const mins = Math.floor((stats.durationS % 3600) / 60);
        return `⏱️ ${labels.duration} : <b>${hrs > 0 ? `${hrs}h ${mins}min` : `${mins}min`}</b>`;
    }

    // Vitesse moyenne en km/h, ou null sans horodatage
    averageSpeed(stats) {
        return stats.durationS > 0 ? stats.distanceM / 1000 / (stats.durationS / 3600) : null;
    }

    createTooltipContent(title, stats, media, labels) {
        return this.renderCard(title, '#2c3e50', media, title, [
            this.distanceLine(stats, labels),
            this.durationLine(stats, labels)
        ]);
    }

    clear() {
        this.layerGroup.clearLayers();
    }
}

export class GpxTrek extends GpxManager {
    createTooltipContent(title, stats, media, labels, profile) {
        const speed = this.averageSpeed(stats);

        return this.renderCard(`🥾 ${labels.trek} — ${title}`, '#ff7800', media, title, [
            this.distanceLine(stats, labels),
            `📈 D+/D- : <b>+${stats.elevationGainM} m/-${stats.elevationLossM} m</b>`,
            this.durationLine(stats, labels),
            speed && `🥾 ${labels.speed} : <b>${speed.toFixed(1)} km/h</b>`,
            profile
        ]);
    }
}

export class GpxKite extends GpxManager {
    getDefaultOptions(options = {}) {
        return { color: '#29dff0', weight: 4, ...options };
    }

    getMediaSource(gpxUrl) {
        return {
            type: 'image',
            url: gpxUrl.replace(/\.gpx$/i, '.jpeg')
        };
    }

    createTooltipContent(title, stats, media, labels) {
        const speed = this.averageSpeed(stats);

        return this.renderCard(`🪁 ${labels.kite} — ${title}`, '#29dff0', media, title, [
            this.distanceLine(stats, labels, '🌊'),
            this.durationLine(stats, labels),
            speed && `💨 ${labels.speed} : <b>${(speed * 0.539957).toFixed(1)} ${labels.knots}</b>`
        ]);
    }
}

export class GpxPara extends GpxManager {
    getDefaultOptions(options = {}) {
        return { color: '#f029df', weight: 4, ...options };
    }

    createTooltipContent(title, stats, media, labels, profile) {
        return this.renderCard(`🪂 ${labels.para} — ${title}`, '#f029df', media, title, [
            this.distanceLine(stats, labels),
            `📉 D- : <b>-${stats.elevationLossM} m</b>`,
            stats.maxAltitudeM !== null && `🏔️ ${labels.maxAlt} : <b>${stats.maxAltitudeM} m</b>`,
            stats.minAltitudeM !== null && `🛬 ${labels.minAlt} : <b>${stats.minAltitudeM} m</b>`,
            this.durationLine(stats, labels),
            profile
        ]);
    }
}
