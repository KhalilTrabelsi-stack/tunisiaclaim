export const environment = {
  production: true,
  apiUrl: '/api/v1',
  // Côté serveur SSR uniquement : URL absolue du backend (jamais exposée au navigateur).
  serverApiUrl: 'http://localhost:8080/api/v1',
  // Production cloud : démo OFF (vraies données via l'API). Repasser à true uniquement en prévisualisation locale.
  demoFallback: false,
  // Vide = carte placeholder + lien Google Maps externe (clé injectée au déploiement).
  googleMapsApiKey: '',
};
