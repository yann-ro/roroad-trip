// Charge plusieurs fichiers JSON (des listes) et les met bout à bout.
// Un fichier cassé est signalé dans la console sans bloquer les autres pays.
export async function loadJsonFiles(urls) {
    const lists = await Promise.all(urls.map(async url => {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error(`Erreur lors du chargement de ${url} :`, error);
            return [];
        }
    }));

    return lists.flat();
}

// Adresse complète d'un fichier du site, quelle que soit la page d'où on l'appelle
export function siteUrl(path) {
    return new URL(`../../${path}`, import.meta.url).href;
}

// Miniature créée par "make thumbs"
export function thumbPath(path) {
    return `${path.replace('assets/images/', 'assets/thumbs/')}.webp`;
}
