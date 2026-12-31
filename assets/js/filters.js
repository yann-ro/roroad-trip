// Panneau pour afficher ou masquer chaque type de contenu sur la carte
const LABELS = {
    fr: { title: 'Afficher', pois: '📸 Souvenirs', transports: '🚌 Transports', trek: '🥾 Treks', kite: '🪁 Kite', para: '🪂 Parapente' },
    en: { title: 'Show', pois: '📸 Memories', transports: '🚌 Transport', trek: '🥾 Treks', kite: '🪁 Kite', para: '🪂 Paragliding' },
    es: { title: 'Mostrar', pois: '📸 Recuerdos', transports: '🚌 Transportes', trek: '🥾 Treks', kite: '🪁 Kite', para: '🪂 Parapente' }
};

// layers : { pois: layerGroup, trek: layerGroup, ... }
export function addFilters(map, layers) {
    const control = L.control({ position: 'topleft' });

    control.onAdd = () => {
        const box = L.DomUtil.create('div', 'leaflet-bar map-filters');
        L.DomEvent.disableClickPropagation(box);
        L.DomEvent.disableScrollPropagation(box);

        box.innerHTML = `
            <button type="button" class="map-filters-toggle" aria-expanded="false">
                <span class="material-icons" aria-hidden="true">layers</span>
            </button>
            <div class="map-filters-panel" hidden>
                ${Object.keys(layers).map(key => `<label><input type="checkbox" data-layer="${key}" checked> <span></span></label>`).join('')}
            </div>`;

        const toggle = box.querySelector('button');
        const panel = box.querySelector('.map-filters-panel');
        const open = isOpen => {
            panel.hidden = !isOpen;
            toggle.setAttribute('aria-expanded', isOpen);
        };
        toggle.addEventListener('click', () => open(panel.hidden));
        map.on('click', () => open(false));

        box.querySelectorAll('input').forEach(input => {
            const layer = layers[input.dataset.layer];
            input.addEventListener('change', () => input.checked ? map.addLayer(layer) : map.removeLayer(layer));
            // Garde la case à jour si le calque est réaffiché ailleurs (souvenir au hasard, lien)
            layer.on('add remove', () => { input.checked = map.hasLayer(layer); });
        });

        const translate = () => {
            const labels = LABELS[SiteLang.get()];
            toggle.title = labels.title;
            toggle.setAttribute('aria-label', labels.title);
            box.querySelectorAll('input').forEach(input => {
                input.nextElementSibling.textContent = labels[input.dataset.layer];
            });
        };
        translate();
        window.addEventListener('languageChanged', translate);

        return box;
    };

    control.addTo(map);
}
