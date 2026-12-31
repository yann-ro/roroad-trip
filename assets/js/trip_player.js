// Barre de lecture : rejoue le voyage étape par étape, tire un souvenir au hasard, partage un lien.
import { flyToMarker, cancelFlight } from './fly.js';
import { TRANSPORT_ICONS } from './journey.js';

const PAUSE_MS = 4500;
const SPEEDS = [1, 1.5, 2, 4];

const LABELS = {
    fr: { start: 'Rejouer le voyage', play: 'Lecture', pause: 'Pause', prev: 'Étape précédente', next: 'Étape suivante', random: 'Un souvenir au hasard', share: 'Copier le lien', copied: 'Lien copié !', slider: 'Étape du voyage', speed: 'Vitesse de lecture' },
    en: { start: 'Replay the trip', play: 'Play', pause: 'Pause', prev: 'Previous stop', next: 'Next stop', random: 'Random memory', share: 'Copy link', copied: 'Link copied!', slider: 'Trip stop', speed: 'Playback speed' },
    es: { start: 'Revivir el viaje', play: 'Reproducir', pause: 'Pausa', prev: 'Etapa anterior', next: 'Etapa siguiente', random: 'Un recuerdo al azar', share: 'Copiar enlace', copied: '¡Enlace copiado!', slider: 'Etapa del viaje', speed: 'Velocidad de reproducción' }
};

export class TripPlayer {
    constructor(map, journey, pois) {
        this.map = map;
        this.journey = journey;
        this.pois = pois;
        this.index = null;
        this.playing = false;
        this.speed = SPEEDS[0];

        this._build();
        this._refresh();

        window.addEventListener('languageChanged', () => this._refresh());
        this.map.on('dragstart', () => {
            cancelFlight();
            this.pause();
        });
    }

    get stops() {
        return this.journey.journeyData;
    }

    _build() {
        this.bar = document.createElement('div');
        this.bar.className = 'trip-player';

        const button = (name, icon, onClick) => {
            const el = document.createElement('button');
            el.type = 'button';
            el.innerHTML = `<span class="material-icons" aria-hidden="true">${icon}</span>`;
            el.addEventListener('click', onClick);
            this[`${name}Btn`] = el;
            return el;
        };

        this.label = document.createElement('button');
        this.label.type = 'button';
        this.label.className = 'trip-label';
        this.label.addEventListener('click', () => this.index === null ? this.play() : this.goTo(this.index));

        this.slider = document.createElement('input');
        this.slider.type = 'range';
        this.slider.min = 1;
        this.slider.max = this.stops.length;
        this.slider.value = 1;
        this.slider.addEventListener('input', () => {
            this.pause();
            this._setIndex(Number(this.slider.value) - 1);
        });
        this.slider.addEventListener('change', () => this.goTo(Number(this.slider.value) - 1));

        this.speedBtn = document.createElement('button');
        this.speedBtn.type = 'button';
        this.speedBtn.className = 'trip-speed';
        this.speedBtn.addEventListener('click', () => {
            this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length];
            this._refresh();
        });

        this.bar.append(
            button('prev', 'skip_previous', () => { this.pause(); this.goTo((this.index ?? 1) - 1); }),
            button('play', 'play_arrow', () => this.playing ? this.pause() : this.play()),
            button('next', 'skip_next', () => { this.pause(); this.goTo((this.index ?? -1) + 1); }),
            this.speedBtn,
            this.label,
            this.slider,
            button('random', 'casino', () => this.random()),
            button('share', 'link', () => this.share())
        );
        document.body.append(this.bar);
    }

    _refresh() {
        const labels = LABELS[SiteLang.get()];

        for (const name of ['prev', 'next', 'random', 'share']) {
            this[`${name}Btn`].title = labels[name];
            this[`${name}Btn`].setAttribute('aria-label', labels[name]);
        }
        const playLabel = this.playing ? labels.pause : labels.play;
        this.playBtn.title = playLabel;
        this.playBtn.setAttribute('aria-label', playLabel);
        this.playBtn.firstChild.textContent = this.playing ? 'pause' : 'play_arrow';
        this.slider.setAttribute('aria-label', labels.slider);
        this.speedBtn.textContent = `x${this.speed}`;
        this.speedBtn.title = labels.speed;
        this.speedBtn.setAttribute('aria-label', `${labels.speed} : x${this.speed}`);
        this.speedBtn.classList.toggle('is-fast', this.speed > 1);

        this.label.textContent = this.index === null
            ? labels.start
            : `${this.index + 1}/${this.stops.length} · ${SiteLang.text(this.stops[this.index].name)}`;
    }

    _setIndex(index) {
        this.index = index;
        this.slider.value = index + 1;
        this._refresh();
    }

    async goTo(index) {
        if (!this.stops[index]) return false;

        const isNextStep = this.index !== null && index === this.index + 1;
        this._setIndex(index);
        this._setHash(`etape-${index + 1}`);

        // Plus le trajet est long, plus on prend de la hauteur
        const leg = this.stops[index - 1]?.distance ?? 0;
        const zoom = leg > 1000 ? 5 : leg > 150 ? 7 : 9;
        const duration = (isNextStep ? 2.4 : 2) / (this.playing ? this.speed : 1);
        if (isNextStep) this._animateTraveller(index - 1, duration);

        return flyToMarker(this.map, this.journey.stopMarkers[index], zoom, duration);
    }

    // L'icône du transport parcourt le trajet pendant le vol de la carte
    _animateTraveller(from, seconds) {
        this.traveller?.remove();
        const icon = TRANSPORT_ICONS[this.stops[from].transport];
        const route = L.geodesic([this.stops[from].coords, this.stops[from + 1].coords], { steps: 6, wrap: false }).getLatLngs().flat();
        if (!icon || route.length < 2) return;

        const traveller = this.traveller = L.marker(route[0], {
            interactive: false,
            zIndexOffset: 20000,
            icon: L.divIcon({ className: 'trip-traveller', html: `<span class="material-icons">${icon}</span>`, iconSize: [34, 34] })
        }).addTo(this.map);

        const start = performance.now();
        const step = now => {
            if (this.traveller !== traveller) return;
            const t = Math.min((now - start) / (seconds * 1000), 1);
            const position = t * (route.length - 1);
            const i = Math.min(Math.floor(position), route.length - 2);
            const f = position - i;
            traveller.setLatLng([
                route[i].lat + (route[i + 1].lat - route[i].lat) * f,
                route[i].lng + (route[i + 1].lng - route[i].lng) * f
            ]);
            if (t < 1) requestAnimationFrame(step);
            else traveller.remove();
        };
        requestAnimationFrame(step);
    }

    async play() {
        this.playing = true;
        this._refresh();
        const run = this.run = {};
        const isCurrent = () => this.playing && this.run === run;

        let index = this.index === null || this.index === this.stops.length - 1 ? 0 : this.index + 1;
        while (isCurrent() && index < this.stops.length) {
            await this.goTo(index);
            await this._wait(isCurrent);
            index++;
        }
        if (this.run === run) this.pause();
    }

    // Temps passé sur une étape. Un changement de vitesse s'applique tout de suite.
    async _wait(isCurrent) {
        const TICK_MS = 100;
        for (let left = PAUSE_MS; left > 0 && isCurrent(); left -= TICK_MS * this.speed) {
            await new Promise(resolve => setTimeout(resolve, TICK_MS));
        }
    }

    pause() {
        this.playing = false;
        this.run = null;
        this._refresh();
    }

    random() {
        this.pause();
        const photos = [...this.pois.photoMarkers.keys()];
        this.showPhoto(photos[Math.floor(Math.random() * photos.length)]);
    }

    // Photo d'un souvenir, d'une étape ou d'un transport
    showPhoto(path) {
        const stop = this.stops.findIndex(({ image }) => image === path);
        if (stop >= 0) return this.goTo(stop);

        const source = [this.pois, this.journey].find(({ photoMarkers }) => photoMarkers.has(path));
        if (!source) return false;

        this._setHash(`photo=${path.replace('assets/images/', '')}`);
        source.showMarkers();
        return flyToMarker(this.map, source.photoMarkers.get(path), 9);
    }

    _setHash(hash) {
        history.replaceState(null, '', `#${hash}`);
    }

    async share() {
        const labels = LABELS[SiteLang.get()];
        try {
            await navigator.clipboard.writeText(location.href);
            this.label.textContent = labels.copied;
            setTimeout(() => this._refresh(), 1500);
        } catch {
            window.prompt(labels.share, location.href);
        }
    }
}
