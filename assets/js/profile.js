// Petit profil d'altitude en SVG à partir d'une liste d'altitudes régulièrement espacées
const WIDTH = 400;
const HEIGHT = 70;

export function renderProfile(profile) {
    if (!profile?.length) return '';

    const min = Math.min(...profile);
    const max = Math.max(...profile);
    const x = i => (i / (profile.length - 1)) * WIDTH;
    const y = ele => HEIGHT - 4 - ((ele - min) / (max - min || 1)) * (HEIGHT - 8);
    const line = profile.map((ele, i) => `${x(i).toFixed(1)},${y(ele).toFixed(1)}`).join(' ');

    return `
        <figure class="track-profile">
            <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" role="img" aria-label="${min} m – ${max} m">
                <polygon points="0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}"></polygon>
                <polyline points="${line}"></polyline>
            </svg>
            <figcaption><span>▲ ${max} m</span><span>▼ ${min} m</span></figcaption>
        </figure>`;
}
