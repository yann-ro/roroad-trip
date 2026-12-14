export class GpxManager {
    constructor(map) {
        this.map = map;
        this.layerGroup = L.layerGroup().addTo(this.map);
    }

    getDefaultOptions(options = {}) {
        return { color: '#ff7800', weight: 4, ...options };
    }

    getExtraStats(/* xmlDoc, points, coordinates */) {
        return {};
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
        const polylines = [];

        for (const url of urls) {
            const polyline = await this.loadSingleGpx(url, resolvedOptions);
            if (polyline) polylines.push(polyline);
        }

        return polylines;
    }

    async loadSingleGpx(gpxUrl, options) {
        try {
            const response = await fetch(gpxUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const gpxText = await response.text();
            const fallbackTitle = gpxUrl.split('/').pop().replace(/\.gpx$/i, '');
            const { coordinates, stats, title } = this.parseGPX(gpxText, fallbackTitle);

            if (coordinates.length < 2) return null;

            const polyline = L.polyline(coordinates, options);
            const mediaSource = this.getMediaSource(gpxUrl);
            const exists = mediaSource?.url ? await this.checkFileExists(mediaSource.url) : false;
            const media = exists ? mediaSource : null;

            const tooltipContent = this.createTooltipContent(title, stats, media);
            polyline.bindTooltip(tooltipContent, {
                sticky: true,
                className: 'trek-tooltip'
            });

            polyline.on('mouseover', () => polyline.setStyle({ weight: options.weight + 3 }));
            polyline.on('mouseout', () => polyline.setStyle({ weight: options.weight }));

            polyline.addTo(this.layerGroup);
            return polyline;
        } catch (error) {
            console.error(`Erreur lors du chargement du GPX (${gpxUrl}) :`, error);
            return null;
        }
    }

    parseGPX(xmlString, fallbackTitle) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, "application/xml");

        const nameNode = xmlDoc.querySelector("trk > name, rte > name, gpx > name");
        const title = nameNode && nameNode.textContent.trim() ? nameNode.textContent.trim() : fallbackTitle;

        const points = Array.from(xmlDoc.querySelectorAll("trkpt, rtept"));

        const coordinates = [];
        let totalDistance = 0;
        let elevationGain = 0;
        let elevationLoss = 0;
        let previousPoint = null;
        let startTime = null;
        let endTime = null;

        points.forEach((pt, index) => {
            const lat = parseFloat(pt.getAttribute("lat"));
            const lon = parseFloat(pt.getAttribute("lon"));
            if (isNaN(lat) || isNaN(lon)) return;

            const eleNode = pt.querySelector("ele");
            const ele = eleNode ? parseFloat(eleNode.textContent) : null;

            const timeNode = pt.querySelector("time");
            const time = timeNode ? new Date(timeNode.textContent) : null;

            if (index === 0 && time) startTime = time;
            if (time) endTime = time;

            const currentPoint = { lat, lon, ele };

            if (previousPoint) {
                totalDistance += this.getDistance(previousPoint, currentPoint);

                if (previousPoint.ele !== null && currentPoint.ele !== null) {
                    const diff = currentPoint.ele - previousPoint.ele;
                    if (diff > 0) elevationGain += diff;
                    else if (diff < 0) {
                        elevationLoss += Math.abs(diff);
                    }
                }
            }

            coordinates.push([lat, lon]);
            previousPoint = currentPoint;
        });

        let duration = "Non disponible";
        let durationHours = null;
        if (startTime && endTime) {
            const diffMs = endTime - startTime;
            durationHours = diffMs / (1000 * 60 * 60);
            const hrs = Math.floor(diffMs / (1000 * 60 * 60));
            const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            duration = hrs > 0 ? `${hrs}h ${mins}min` : `${mins}min`;
        }

        const distanceKmNum = totalDistance / 1000;
        const extra = this.getExtraStats(xmlDoc, points, coordinates, {
            distanceKmNum,
            elevationGain,
            elevationLoss,
            durationHours
        });

        return {
            title,
            coordinates,
            stats: {
                distanceKm: distanceKmNum.toFixed(2),
                distanceKmNum,
                elevationGainM: Math.round(elevationGain),
                elevationLossM: Math.round(elevationLoss),
                duration,
                durationHours,
                ...extra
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

    createTooltipContent(title, stats, media) {
        return `
            <div style="font-size: 13px; line-height: 1.4; width: 800px">
                <strong style="font-size: 14px; color: #2c3e50;">${title}</strong><br/>
                <hr style="margin: 4px 0; border: 0; border-top: 1px solid #ccc;"/>
                ${this.renderMedia(media, title)}
                📏 Distance : <b>${stats.distanceKm} km</b><br/>
                📈 D+/D- : <b>+${stats.elevationGainM} m/-${stats.elevationLossM} m</b><br/>
                ⏱️ Duration : <b>${stats.duration}</b>
            </div>
        `;
    }

    clear() {
        this.layerGroup.clearLayers();
    }
}

export class GpxTrek extends GpxManager {
    getDefaultOptions(options = {}) {
        return { color: '#ff7800', weight: 4, ...options };
    }

    getExtraStats(_xmlDoc, _points, _coordinates, { distanceKmNum, durationHours }) {
        const avgSpeedKmh = durationHours && durationHours > 0
            ? (distanceKmNum / durationHours).toFixed(1)
            : null;
        return { avgSpeedKmh };
    }

    createTooltipContent(title, stats, media) {
        const speedLine = stats.avgSpeedKmh
            ? `🥾 Vitesse moyenne : <b>${stats.avgSpeedKmh} km/h</b><br/>`
            : '';

        return `
            <div style="font-size: 13px; line-height: 1.4; width: 800px">
                <strong style="font-size: 14px; color: #ff7800;">🥾 Trek — ${title}</strong><br/>
                <hr style="margin: 4px 0; border: 0; border-top: 1px solid #ccc;"/>
                ${this.renderMedia(media, title)}
                📏 Distance : <b>${stats.distanceKm} km</b><br/>
                📈 D+/D- : <b>+${stats.elevationGainM} m/-${stats.elevationLossM} m</b><br/>
                ⏱️ Duration : <b>${stats.duration}</b><br/>
                ${speedLine}
            </div>
        `;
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

    getExtraStats(_xmlDoc, _points, _coordinates, { distanceKmNum, durationHours }) {
        const avgSpeedKnots = durationHours && durationHours > 0
            ? ((distanceKmNum / durationHours) * 0.539957).toFixed(1)
            : null;
        return { avgSpeedKnots };
    }

    createTooltipContent(title, stats, media) {
        const knotsLine = stats.avgSpeedKnots
            ? `💨 Vitesse moyenne : <b>${stats.avgSpeedKnots} nds</b><br/>`
            : '';

        return `
            <div style="font-size: 13px; line-height: 1.4; width: 400px">
                <strong style="font-size: 14px; color: #29dff0;">🪁 Kite — ${title}</strong><br/>
                <hr style="margin: 4px 0; border: 0; border-top: 1px solid #ccc;"/>
                ${this.renderMedia(media, title)}
                🌊 Distance : <b>${stats.distanceKm} km</b><br/>
                ⏱️ Session duration : <b>${stats.duration}</b><br/>
                ${knotsLine}
            </div>
        `;
    }
}

export class GpxPara extends GpxManager {
    getDefaultOptions(options = {}) {
        return { color: '#f029df', weight: 4, ...options };
    }

    getExtraStats(_xmlDoc, points) {
        let maxAltitudeM = null;
        let minAltitudeM = null;

        points.forEach((pt) => {
            const eleNode = pt.querySelector("ele");
            if (!eleNode) return;
            const ele = parseFloat(eleNode.textContent);
            if (isNaN(ele)) return;
            if (maxAltitudeM === null || ele > maxAltitudeM) maxAltitudeM = ele;
            if (minAltitudeM === null || ele < minAltitudeM) minAltitudeM = ele;
        });

        return {
            maxAltitudeM: maxAltitudeM !== null ? Math.round(maxAltitudeM) : null,
            minAltitudeM: minAltitudeM !== null ? Math.round(minAltitudeM) : null
        };
    }

    createTooltipContent(title, stats, media) {
        const maxAltLine = stats.maxAltitudeM !== null
            ? `🏔️ Altitude max : <b>${stats.maxAltitudeM} m</b><br/>`
            : '';
        const minAltLine = stats.minAltitudeM !== null
            ? `🛬 Altitude min : <b>${stats.minAltitudeM} m</b><br/>`
            : '';

        return `
            <div style="font-size: 13px; line-height: 1.4; width: 800px">
                <strong style="font-size: 14px; color: #f029df;">🪂 Parapente — ${title}</strong><br/>
                <hr style="margin: 4px 0; border: 0; border-top: 1px solid #ccc;"/>
                ${this.renderMedia(media, title)}
                📏 Distance : <b>${stats.distanceKm} km</b><br/>
                📉 D- : <b>-${stats.elevationLossM} m</b><br/>
                ${maxAltLine}
                ${minAltLine}
                ⏱️ Duration : <b>${stats.duration}</b>
            </div>
        `;
    }
}