export class BackgroundMap {
    constructor(divId, center = [25, -20], zoom = 2) {

        // Les popups s'arrêtent sous la barre de lecture et, sur mobile, à droite des liens ronds
        L.Popup.mergeOptions({ autoPanPaddingTopLeft: window.innerWidth <= 700 ? [56, 120] : [10, 75] });

        this.map = L.map(divId, {
            maxBoundsViscosity: 1.0,
            worldCopyJump: false,
        }).setView(center, zoom);

        this.initLayers();
    }

    initLayers() {

        // Sur un petit écran on dézoome d'un cran pour voir tout le trajet
        const isSmallScreen = window.innerWidth < 600;
        this.map.setView(isSmallScreen ? [5, -65] : [18.121997, -41.225524], isSmallScreen ? 2 : 3);

        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri',
        }).addTo(this.map);

        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
            pane: 'shadowPane',
            opacity: 0.3,
            transparent: true
        }).addTo(this.map);
    }


}


