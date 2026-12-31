import { loadJsonFiles } from './data.js';
import { generatePolaroidHTML } from './journey.js';

const getLangText = window.SiteLang.text;

export class POIManager {
    constructor(map) {
        this.map = map;
        this.poisData = [];
        this.photoMarkers = new Map();
        this.currentLang = SiteLang.get();
        this.layer = L.layerGroup().addTo(this.map);

        window.addEventListener('languageChanged', (e) => {
            this.setLanguage(e.detail.lang);
        });
    }

    setLanguage(lang) {
        this.currentLang = lang;
        this.render();
    }

    async load(urls) {
        this.poisData = await loadJsonFiles(urls);
        this.render();
    }

    render() {
        this.layer.clearLayers();
        this.poisData.forEach(poi => {
            this._addContinuousPOI(poi);
        });
    }

    showMarkers() {
        this.map.addLayer(this.layer);
    }

    _addContinuousPOI(poi) {
        const icon = L.divIcon({
            className: 'poi-custom-icon',
            html: `<span class="material-icons" style="color: green; font-size: 10px;">${poi.icon || 'place'}</span>`,
            iconSize: null,
            iconAnchor: null,
            zIndexOffset: 0,
        });

        const translatedName = getLangText(poi.name, this.currentLang);
        const translatedDescription = getLangText(poi.description, this.currentLang);

        const poiTitle = `
            <span class="material-icons" style="font-size: 16px; color: #2d3436; margin-right: 4px;">
                ${poi.icon || 'place'}
            </span>
            ${translatedName}
        `;

        const popupContent = generatePolaroidHTML(
            poi.image,
            poiTitle,
            translatedDescription,
            '',
            poi.link,
            this.currentLang
        );

        [0, 360, -360].forEach(offset => {
            const marker = L.marker([poi.coords[0], poi.coords[1] + offset], { icon })
                .bindPopup(popupContent, {
                    maxWidth: 250,
                    className: 'custom-poi-popup',
                })
                .addTo(this.layer);

            if (offset === 0) this.photoMarkers.set(poi.image, marker);

            marker.on('mouseover', function () {
                this.openPopup();
            });

            marker.on('click', function () {
                this.openPopup();
            });
        });
    }
}