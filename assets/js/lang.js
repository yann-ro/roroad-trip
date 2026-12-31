// Gestion de la langue, partagée par la carte et toutes les sous-pages.
// Chargé dans le <head> pour que la page s'affiche directement dans la bonne langue.
(function () {
    const LANGS = ['fr', 'en', 'es'];
    const KEY = 'user-lang';

    function read() {
        try {
            const saved = localStorage.getItem(KEY);
            if (LANGS.includes(saved)) return saved;
        } catch { /* stockage bloqué (navigation privée) */ }

        // Première visite : langue du navigateur, sinon anglais
        const browserLang = (navigator.language || 'fr').slice(0, 2).toLowerCase();
        return LANGS.includes(browserLang) ? browserLang : 'en';
    }

    let current = read();

    function apply() {
        document.documentElement.lang = current;
        document.documentElement.dataset.lang = current;
    }

    window.SiteLang = {
        get: () => current,

        set(lang) {
            if (!LANGS.includes(lang)) return;
            current = lang;
            try { localStorage.setItem(KEY, lang); } catch { /* idem */ }
            apply();
            window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
        },

        // Texte d'un champ JSON : "texte" ou { fr, en, es }, avec repli sur le français
        text(field, lang = current) {
            if (!field) return '';
            if (typeof field === 'string') return field;
            return field[lang] || field.fr || Object.values(field)[0] || '';
        }
    };

    // Retour arrière depuis une sous-page où la langue a changé
    window.addEventListener('pageshow', e => {
        if (e.persisted && read() !== current) window.SiteLang.set(read());
    });

    apply();
})();
