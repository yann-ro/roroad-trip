# Roroad Trip

Carte interactive du voyage, en français, anglais et espagnol : https://yann-ro.github.io/roroad-trip/

## Commandes

- `make up` : lance le site en local sur http://localhost:4000/roroad-trip/
- `make check` : vérifie le contenu avant de publier (JSON, photos, traductions, traces)
- `make tracks` : met à jour les traces GPX de la carte (déjà inclus dans `make up`)
- `make compress FILE=video.mov` : compresse une vidéo

## Ajouter du contenu

- **Une étape** : `assets/json/journey/<pays>.json`
- **Un point d'intérêt** : `assets/json/point_of_interest/<pays>.json`
- **Une trace** : déposer le `.gpx` dans `assets/gpx/<trek|para|kite>/`, avec une vidéo `.mp4` (ou une photo `.jpeg` pour le kite) du même nom, l'ajouter à la liste dans `assets/js/main.js`, puis `make tracks` et commiter `assets/json/tracks.json`
- **Une page** : `assets/subpages/`, puis `subpage_path` dans l'étape
