// Page « Dans ma valise » : le sac se vide, chaque objet ouvre sa fiche.
(function () {
    const CATEGORIES = {
        all: { icon: 'sac-rando', fr: 'Tout', en: 'Everything', es: 'Todo' },
        tech: { icon: 'casque', fr: 'Tech', en: 'Tech', es: 'Tecnología' },
        fringues: { icon: 'chapeau', fr: 'Fringues', en: 'Clothes', es: 'Ropa' },
        pleinair: { icon: 'masque', fr: 'Plein air', en: 'Outdoors', es: 'Aire libre' },
        bazar: { icon: 'cartes', fr: 'Petit bazar', en: 'Bits & bobs', es: 'Cachivaches' }
    };
    const LABELS = {
        fr: { pack: 'Ranger le sac', unpack: 'Vider le sac', close: 'Fermer', prev: 'Objet précédent', next: 'Objet suivant' },
        en: { pack: 'Pack the bag', unpack: 'Unpack the bag', close: 'Close', prev: 'Previous item', next: 'Next item' },
        es: { pack: 'Guardar todo', unpack: 'Vaciar la mochila', close: 'Cerrar', prev: 'Objeto anterior', next: 'Objeto siguiente' }
    };
    const THUMBS = '../thumbs/valise/';
    const DRAG_THRESHOLD = 6;

    const $ = id => document.getElementById(id);
    const items = JSON.parse($('bag-items').textContent);
    const gear = [...document.querySelectorAll('.gear')];
    const stage = $('bag-stage');
    const bag = $('bag-center');
    const tag = $('tag');

    let category = 'all';
    let current = 0;
    let packed = false;

    // Nom d'une catégorie, avec un objet du sac pour icône
    function categoryLabel(name) {
        const img = document.createElement('img');
        img.src = `${THUMBS}${CATEGORIES[name].icon}.png.webp`;
        img.alt = '';
        return [img, CATEGORIES[name][SiteLang.get()]];
    }

    // === Ranger / vider le sac ===
    // Distance de chaque objet au centre du sac, pour qu'il en sorte et y retourne
    function aimAtBag() {
        const cx = bag.offsetLeft + bag.offsetWidth / 2;
        const cy = bag.offsetTop + bag.offsetHeight / 2;
        gear.forEach(el => {
            el.style.setProperty('--to-bag-x', `${cx - el.offsetLeft - el.offsetWidth / 2}px`);
            el.style.setProperty('--to-bag-y', `${cy - el.offsetTop - el.offsetHeight / 2}px`);
        });
    }

    function setPacked(value) {
        packed = value;
        aimAtBag();
        stage.classList.toggle('is-packed', packed);
        gear.forEach(el => {
            el.inert = packed;
            // Un objet déplacé à la souris reprend sa place
            if (packed) {
                el.style.removeProperty('--drag-x');
                el.style.removeProperty('--drag-y');
            }
        });
        bag.classList.remove('is-shaking');
        void bag.offsetWidth; // relance l'animation
        bag.classList.add('is-shaking');
        render();
    }

    // === Filtres ===
    function setCategory(name) {
        category = name;
        document.body.dataset.cat = name;
        if (packed) setPacked(false);
        gear.forEach(el => el.classList.toggle('is-off', name !== 'all' && el.dataset.cat !== name));
        render();
    }

    const filters = Object.keys(CATEGORIES).map(name => {
        const button = document.createElement('button');
        button.type = 'button';
        button.addEventListener('click', () => setCategory(name));
        button.dataset.cat = name;
        return button;
    });
    $('bag-filters').append(...filters);

    // === Fiche ===
    function visibleIndexes() {
        const list = items.map((_, i) => i).filter(i => category === 'all' || items[i].cat === category);
        return list.includes(current) ? list : items.map((_, i) => i);
    }

    function openTag(index) {
        current = index;
        renderTag();
        if (!tag.open) tag.showModal();
    }

    function move(step) {
        const list = visibleIndexes();
        current = list[(list.indexOf(current) + step + list.length) % list.length];
        renderTag();
        // Relance l'animation de l'objet
        const img = $('tag-img');
        img.style.animation = 'none';
        void img.offsetWidth;
        img.style.animation = '';
    }

    function renderTag() {
        const item = items[current];
        const list = visibleIndexes();
        $('tag-img').src = gear[current].querySelector('img').src;
        $('tag-name').textContent = SiteLang.text(item.name);
        $('tag-desc').textContent = SiteLang.text(item.desc);
        $('tag-cat').replaceChildren(...categoryLabel(item.cat));
        $('tag-count').textContent = `${list.indexOf(current) + 1}/${list.length}`;
        $('tag-stamp').textContent = SiteLang.text(item.stamp);
        $('tag-stamp').hidden = !item.stamp;
        tag.dataset.cat = item.cat;
    }

    $('tag-close').addEventListener('click', () => tag.close());
    $('tag-prev').addEventListener('click', () => move(-1));
    $('tag-next').addEventListener('click', () => move(1));
    tag.addEventListener('click', e => { if (e.target === tag) tag.close(); });
    tag.addEventListener('close', () => gear[current].focus({ preventScroll: true }));
    tag.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
    });

    let touchX = null;
    tag.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    tag.addEventListener('touchend', e => {
        if (touchX === null) return;
        const delta = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
    });

    // === Clic pour ouvrir, glisser à la souris pour déplacer ===
    let topLayer = 10;
    gear.forEach((el, index) => {
        let drag = null;
        let moved = false;

        el.addEventListener('pointerdown', e => {
            moved = false;
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            drag = {
                x: e.clientX - (parseFloat(el.style.getPropertyValue('--drag-x')) || 0),
                y: e.clientY - (parseFloat(el.style.getPropertyValue('--drag-y')) || 0),
                startX: e.clientX,
                startY: e.clientY
            };
            el.setPointerCapture(e.pointerId);
        });
        el.addEventListener('pointermove', e => {
            if (!drag) return;
            if (!moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
            if (!moved) el.style.zIndex = ++topLayer;
            moved = true;
            el.classList.add('is-dragged');
            el.style.setProperty('--drag-x', `${e.clientX - drag.x}px`);
            el.style.setProperty('--drag-y', `${e.clientY - drag.y}px`);
        });
        const drop = () => {
            drag = null;
            el.classList.remove('is-dragged');
        };
        el.addEventListener('pointerup', drop);
        el.addEventListener('pointercancel', drop);

        el.addEventListener('click', e => {
            // e.detail vaut 0 au clavier : jamais un glisser
            if (moved && e.detail !== 0) return;
            openTag(index);
        });
    });
    bag.addEventListener('click', () => setPacked(!packed));

    // === Textes ===
    function render() {
        const labels = LABELS[SiteLang.get()];

        filters.forEach(button => {
            const name = button.dataset.cat;
            const count = document.createElement('small');
            count.textContent = name === 'all' ? items.length : items.filter(({ cat }) => cat === name).length;
            button.replaceChildren(...categoryLabel(name), count);
            button.setAttribute('aria-pressed', name === category);
        });

        $('bag-hint').textContent = packed ? labels.unpack : labels.pack;
        bag.setAttribute('aria-label', packed ? labels.unpack : labels.pack);
        for (const name of ['close', 'prev', 'next']) $(`tag-${name}`).setAttribute('aria-label', labels[name]);
        if (tag.open) renderTag();
    }
    window.addEventListener('languageChanged', render);

    // === Arrivée : le sac se vide ===
    document.body.dataset.cat = category;
    aimAtBag();
    stage.classList.add('is-packed', 'is-instant');
    render();
    void stage.offsetWidth;
    setTimeout(() => {
        stage.classList.remove('is-instant');
        setPacked(false);
    }, 350);
    window.addEventListener('resize', aimAtBag);
})();
