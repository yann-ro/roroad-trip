// Déplacements animés de la carte vers un marqueur ou une trace
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastFlight = 0;

// Vole vers un marqueur puis ouvre sa popup. La promesse est résolue à l'arrivée.
export function flyToMarker(map, marker, zoom, duration = 2) {
    // On vise un peu plus haut que le marqueur pour laisser la place à la popup
    const lift = Math.min(200, map.getSize().y * 0.28);
    const center = map.unproject(map.project(marker.getLatLng(), zoom).subtract([0, lift]), zoom);

    return fly(map, duration, () => map.flyTo(center, zoom, { duration }), () => map.setView(center, zoom, { animate: false }))
        .then(arrived => {
            if (arrived) marker.openPopup();
            return arrived;
        });
}

export function flyToBounds(map, bounds, maxZoom = 13) {
    const options = { maxZoom, padding: [60, 60] };
    return fly(map, 2, () => map.flyToBounds(bounds, { ...options, duration: 2 }), () => map.fitBounds(bounds, { ...options, animate: false }));
}

// Résout true à l'arrivée, false si un autre déplacement a pris le relais
function fly(map, duration, animated, instant) {
    const flight = ++lastFlight;
    map.closePopup();

    return new Promise(resolve => {
        if (REDUCED_MOTION) {
            instant();
            resolve(true);
            return;
        }
        animated();
        setTimeout(() => resolve(flight === lastFlight), duration * 1000 + 100);
    });
}

export function cancelFlight() {
    lastFlight++;
}
