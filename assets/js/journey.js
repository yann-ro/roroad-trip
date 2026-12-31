import { loadJsonFiles, thumbPath } from './data.js';
export const TRANSPORT_ICONS = {
    walk: "directions_walk",
    bus: "directions_bus",
    train: "train",
    car: "directions_car",
    ferry: "directions_boat",
    voilier: "sailing",
    avion: "flight",
    autostop: "thumb_up",
    moto: "motorcycle"
};

// Translations for UI elements
export const UI_TRANSLATIONS = {
    fr: {
        totalDistance: "Distance Totale",
        moreDetails: "Plus de détails..",
        transport: {
            walk: "À pied",
            bus: "Bus",
            train: "Train",
            car: "Voiture",
            ferry: "Ferry",
            voilier: "Voilier",
            avion: "Avion",
            autostop: "Autostop",
            moto: "Moto"
        }
    },
    en: {
        totalDistance: "Total Distance",
        moreDetails: "More details..",
        transport: {
            walk: "Walking",
            bus: "Bus",
            train: "Train",
            car: "Car",
            ferry: "Ferry",
            voilier: "Sailboat",
            avion: "Flight",
            autostop: "Hitchhiking",
            moto: "Motorcycle"
        }
    },
    es: {
        totalDistance: "Distancia Total",
        moreDetails: "Más detalles..",
        transport: {
            walk: "A pie",
            bus: "Autobús",
            train: "Tren",
            car: "Coche",
            ferry: "Ferry",
            voilier: "Velero",
            avion: "Avión",
            autostop: "Autostop",
            moto: "Moto"
        }
    }
};

const getLangText = window.SiteLang.text;

export class JourneyManager {
    constructor(map) {
        this.map = map;
        this.journeyData = [];
        this.stopMarkers = [];
        this.photoMarkers = new Map();
        this.onFlagClick = null;
        this.currentLang = SiteLang.get();

        this.layers = {
            paths: L.layerGroup().addTo(this.map),
            markers: L.layerGroup().addTo(this.map),
            icons: L.layerGroup().addTo(this.map)
        };

        // Create custom Leaflet control at top right
        this.statsControl = L.control({ position: 'topright' });

        this.statsControl.onAdd = () => {
            const div = L.DomUtil.create('div', 'journey-stats-card');
            // Sur mobile la carte est repliée : un tap affiche le détail
            div.addEventListener('click', e => {
                const flag = e.target.closest('[data-flag]');
                if (flag) this.onFlagClick?.(flag.dataset.flag);
                else div.classList.toggle('is-open');
            });
            L.DomEvent.disableClickPropagation(div);
            L.DomEvent.disableScrollPropagation(div);
            return div;
        };

        this.statsControl.addTo(this.map);

        // Listen for language change events dispatched by the language selector
        window.addEventListener('languageChanged', (e) => {
            this.setLanguage(e.detail.lang);
        });
    }

    setLanguage(lang) {
        this.currentLang = lang;
        this.render();
    }

    async load(urls) {
        this.journeyData = await loadJsonFiles(urls);
        this.render();
    }

    render() {
        this._clearLayers();
        this._drawPaths();
        this._drawStops();
        this._updateStatsCard();
    }

    _clearLayers() {
        Object.values(this.layers).forEach(layer => layer.clearLayers());
    }

    showMarkers() {
        this.map.addLayer(this.layers.icons);
    }

    // Zone couverte par les étapes d'un pays
    boundsOf(flag) {
        return L.latLngBounds(this.journeyData
            .filter(stop => getLangText(stop.name, this.currentLang).includes(flag))
            .map(stop => stop.coords));
    }

    _drawPaths() {
        const styles = {
            done: { color: "white", opacity: 0.8, weight: 2, dashArray: "6,6" },
        };

        const doneCoords = this.journeyData.map(p => p.coords);
        if (doneCoords.length >= 2) {
            this._drawGeodesicTriple(doneCoords, styles.done);
        }
    }

    _drawGeodesicTriple(coords, style) {
        [0, 360, -360].forEach(offset => {
            const shiftedCoords = coords.map(c => [c[0], c[1] + offset]);

            L.geodesic(shiftedCoords, {
                weight: style.weight,
                color: style.color,
                opacity: style.opacity,
                dashArray: style.dashArray,
                lineCap: 'round',
                steps: 50,
                wrap: false
            }).addTo(this.layers.paths);
        });
    }

    _drawStops() {
        this.journeyData.forEach((stop, index) => {
            const hasSubpages = Boolean(stop.subpage_path && stop.subpage_path.length > 0);

            let extraClass = "";
            let zIndexOffset = 0;

            if (hasSubpages) {
                extraClass = " has-subpages";
                zIndexOffset = 10000;
            } else if (stop.image) {
                extraClass = " has-image";
            }
            if (index === this.journeyData.length - 1) extraClass += " is-current";

            const markerOptions = {
                icon: L.divIcon({
                    className: 'marker-done' + extraClass,
                    iconSize: null,
                    iconAnchor: null
                }),
                zIndexOffset
            };

            this.stopMarkers[index] = this._addContinuousMarker(
                stop.coords,
                this._getPopupContentStop(stop, index + 1),
                markerOptions
            );

            if (index < this.journeyData.length - 1) {
                this._addTransportIcon(stop, this.journeyData[index + 1], this._getPopupContentTransport(stop));
            }
        });
    }

    _addContinuousMarker(coords, popupHtml, options = {}) {
        const offsets = [0, 360, -360];
        const markers = offsets.map(offset => {
            const adjustedCoords = [coords[0], coords[1] + offset];
            const marker = L.marker(adjustedCoords, options)
                .bindPopup(popupHtml)
                .addTo(this.layers.markers);

            if (options.zIndexOffset) {
                marker.setZIndexOffset(options.zIndexOffset);
            }

            marker.on('mouseover', function () {
                this.openPopup();
            });

            marker.on('click', function () {
                this.openPopup();
            });

            return marker;
        });
        return markers[0];
    }

    _addTransportIcon(currentStop, nextStop, popupHtml = "") {
        const iconName = TRANSPORT_ICONS[currentStop.transport];
        if (!iconName) return;

        const hasTransportText = Boolean(getLangText(currentStop.transport_description, this.currentLang)?.trim());
        const hasTransportPhoto = Boolean(currentStop.transport_image);
        const hasInteractiveContent = hasTransportText || hasTransportPhoto;

        try {
            const tempLine = L.geodesic([currentStop.coords, nextStop.coords], {
                steps: 50,
                wrap: false
            });

            let latlngs = tempLine.getLatLngs();

            if (Array.isArray(latlngs[0])) {
                latlngs = latlngs[0];
            }

            if (!latlngs || latlngs.length === 0) return;

            const midIndex = Math.floor(latlngs.length / 2);
            const midPoint = latlngs[midIndex];

            const iconStyle = hasInteractiveContent
                ? "color: white; text-shadow: 0 0 2px black; opacity: 1; cursor: pointer;"
                : "color: white; text-shadow: 0 0 2px black; opacity: 0.65; cursor: default;";

            const icon = L.divIcon({
                className: "transport-icons" + (hasInteractiveContent ? "" : " is-static"),
                html: `<span class="material-icons" style="${iconStyle}">${iconName}</span>`,
                iconSize: null,
                iconAnchor: null,
                zIndexOffset: 0,
            });

            [0, 360, -360].forEach(offset => {
                const marker = L.marker([midPoint.lat, midPoint.lng + offset], {
                    icon: icon,
                    zIndexOffset: 1000,
                    interactive: hasInteractiveContent
                }).addTo(this.layers.icons);

                if (hasInteractiveContent && popupHtml) {
                    marker.bindPopup(popupHtml);
                    if (offset === 0 && hasTransportPhoto) this.photoMarkers.set(currentStop.transport_image, marker);

                    marker.on('mouseover', function () {
                        this.openPopup();
                    });

                    marker.on('click', function () {
                        this.openPopup();
                    });
                }
            });
        } catch (e) {
            console.warn("Erreur lors du placement de l'icône de transport:", e);
        }
    }

    _getPopupContentStop(stop, stepNumber) {
        const title = getLangText(stop.name, this.currentLang);
        const description = getLangText(stop.description, this.currentLang);

        return generatePolaroidHTML(
            stop.image,
            title,
            description,
            `${stepNumber}. `,
            stop.subpage_path,
            this.currentLang
        );
    }

    _getPopupContentTransport(stop) {
        const icon = TRANSPORT_ICONS[stop.transport] || 'place';
        const translatedTransport = UI_TRANSLATIONS[this.currentLang]?.transport[stop.transport] || stop.transport;

        const titleWithIcon = `
            <span class="material-icons" style="font-size: 14px; vertical-align: middle; margin-right: 5px;">
                ${icon}
            </span> ${translatedTransport}`;

        const transportDescription = getLangText(stop.transport_description, this.currentLang);

        return generatePolaroidHTML(
            stop.transport_image,
            titleWithIcon,
            transportDescription,
            '',
            stop.transport_subpage_path,
            this.currentLang
        );
    }

    getTotalDistanceByTransport() {
        return this.journeyData.reduce((acc, stop) => {
            if (!stop.transport || typeof stop.distance !== 'number') {
                return acc;
            }
            const mode = stop.transport;
            acc[mode] = (acc[mode] || 0) + stop.distance;

            return acc;
        }, {});
    }

    _updateStatsCard() {
        const statsContainer = this.statsControl.getContainer();
        const distances = this.getTotalDistanceByTransport();

        if (Object.keys(distances).length === 0) {
            statsContainer.style.display = 'none';
            return;
        }

        statsContainer.style.display = 'block';

        const flagRegex = /\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]/g;
        const flagsSet = new Set();

        this.journeyData.forEach(stop => {
            const stopName = getLangText(stop.name, this.currentLang);
            if (stopName) {
                const matches = stopName.match(flagRegex);
                if (matches) {
                    matches.forEach(flag => flagsSet.add(flag));
                }
            }
        });

        const flagsArray = Array.from(flagsSet);
        const flagsHTML = flagsArray.length > 0
            ? `<div class="stats-flags">${flagsArray.map(flag => `<button type="button" data-flag="${flag}">${flag}</button>`).join('')}</div>`
            : '';

        const sortedDistances = Object.entries(distances).sort((a, b) => b[1] - a[1]);
        const totalDistance = sortedDistances.reduce((sum, [_, dist]) => sum + dist, 0);

        const langUI = UI_TRANSLATIONS[this.currentLang] || UI_TRANSLATIONS.fr;

        let rowsHTML = '';
        for (const [mode, dist] of sortedDistances) {
            const iconName = TRANSPORT_ICONS[mode] || 'place';
            const translatedMode = langUI.transport[mode] || mode;

            rowsHTML += `
            <div class="stats-row">
                <span class="material-icons stats-icon">${iconName}</span>
                <span class="stats-mode">${translatedMode}</span>
                <span class="stats-dist">${dist.toLocaleString(this.currentLang)} km</span>
            </div>
        `;
        }

        statsContainer.innerHTML = `
        <div class="stats-title">${langUI.totalDistance}</div>
        <div class="stats-total">${totalDistance.toLocaleString(this.currentLang)} km</div>
        <div class="stats-list">
            ${rowsHTML}
        </div>
        ${flagsHTML ? `<hr class="stats-divider" />${flagsHTML}` : ''}
    `;
    }
}

// Le titre peut contenir une icône en HTML : on n'en garde que le texte
function toAltText(title) {
    const template = document.createElement('template');
    template.innerHTML = title;
    template.content.querySelectorAll('.material-icons').forEach(icon => icon.remove());
    return template.content.textContent.trim().replace(/"/g, '&quot;');
}

export function generatePolaroidHTML(image, title, description, badge = '', linkPath = '', lang = 'fr') {
    const imageBlock = image ? `
        <div class="polaroid-image-wrapper" style="background-image: url('${thumbPath(image)}')">
            <img src="${image}" alt="${toAltText(title)}">
        </div>
    ` : '';

    const moreDetailsText = UI_TRANSLATIONS[lang]?.moreDetails || UI_TRANSLATIONS.fr.moreDetails;

    return `
        <div class="polaroid-card">
            ${imageBlock}

            <div class="polaroid-content">
                <strong class="polaroid-title">
                    ${badge}${title}
                </strong>
                
                ${description ? `
                    <p class="polaroid-description">${description}</p>
                ` : ''}

                ${linkPath ? `
                    <div class="polaroid-link-container">
                        <a href="${linkPath}.html" class="polaroid-link">${moreDetailsText}</a>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}