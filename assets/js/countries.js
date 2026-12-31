// Pays du voyage, dans l'ordre. "id" est le nom des fichiers JSON de journey/ et point_of_interest/.
export const COUNTRIES = [
    { id: 'transat-aller', flag: '⛵️', name: { fr: 'Transat aller', en: 'Outbound crossing', es: 'Travesía de ida' } },
    { id: 'mexique', flag: '🇲🇽', name: { fr: 'Mexique', en: 'Mexico', es: 'México' } },
    { id: 'guatemala', flag: '🇬🇹', name: { fr: 'Guatemala', en: 'Guatemala', es: 'Guatemala' } },
    { id: 'salvador', flag: '🇸🇻', name: { fr: 'Salvador', en: 'El Salvador', es: 'El Salvador' } },
    { id: 'nicaragua', flag: '🇳🇮', name: { fr: 'Nicaragua', en: 'Nicaragua', es: 'Nicaragua' } },
    { id: 'costa-rica', flag: '🇨🇷', name: { fr: 'Costa Rica', en: 'Costa Rica', es: 'Costa Rica' } },
    { id: 'panama', flag: '🇵🇦', name: { fr: 'Panama', en: 'Panama', es: 'Panamá' } },
    { id: 'colombie', flag: '🇨🇴', name: { fr: 'Colombie', en: 'Colombia', es: 'Colombia' } },
    { id: 'equateur', flag: '🇪🇨', name: { fr: 'Équateur', en: 'Ecuador', es: 'Ecuador' } },
    { id: 'peru', flag: '🇵🇪', name: { fr: 'Pérou', en: 'Peru', es: 'Perú' } },
    { id: 'bolivie', flag: '🇧🇴', name: { fr: 'Bolivie', en: 'Bolivia', es: 'Bolivia' } },
    { id: 'brazil', flag: '🇧🇷', name: { fr: 'Brésil', en: 'Brazil', es: 'Brasil' } },
];

export const journeyFiles = COUNTRIES.map(({ id }) => `assets/json/journey/${id}.json`);
export const poiFiles = COUNTRIES.map(({ id }) => `assets/json/point_of_interest/${id}.json`);
