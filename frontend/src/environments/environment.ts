export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
  serverApiUrl: 'http://localhost:8080/api/v1',
  // Build de prévisualisation : données démo fictives par défaut (backend absent ici).
  demoFallback: true,
  // Vide = carte placeholder + lien Google Maps externe (clé injectée au déploiement).
  googleMapsApiKey: '',
};
