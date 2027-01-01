# Roroad Trip

Carte interactive du voyage, en français, anglais et espagnol : https://yann-ro.github.io/roroad-trip/

## Commandes

- `make up` : lance le site en local sur http://localhost:4000/roroad-trip/
- `make check` : vérifie le contenu avant de publier (JSON, photos, traductions, traces)
- `make tracks` : met à jour les traces GPX de la carte (déjà inclus dans `make up`)
- `make thumbs` : crée les miniatures des nouvelles photos (déjà inclus dans `make up`, demande ImageMagick)
- `make compress FILE=video.mov` : compresse une vidéo

## Ajouter du contenu

- **Une étape** : `assets/json/journey/<pays>.json`
- **Un point d'intérêt** : `assets/json/point_of_interest/<pays>.json`
- **Une trace** : déposer le `.gpx` dans `assets/gpx/<trek|para|kite>/`, avec une vidéo `.mp4` (ou une photo `.jpeg` pour le kite) du même nom, l'ajouter à la liste dans `assets/js/main.js`, puis `make tracks` et commiter `assets/json/tracks.json`
- **Un objet de la valise** : un PNG détouré dans `assets/images/valise/`, l'ajouter à la liste de `assets/subpages/dans-ma-valise.md` avec sa catégorie (`tech`, `fringues`, `pleinair` ou `bazar`), puis `make thumbs` et commiter `assets/thumbs/`
- **Une photo** : dans `assets/images/`, puis `make thumbs` et commiter `assets/thumbs/`
- **Un pays** : créer ses deux fichiers JSON et l'ajouter dans `assets/js/countries.js`
- **Une page** : `assets/subpages/`, puis `subpage_path` dans l'étape et une entrée dans `_data/recits.yml`
