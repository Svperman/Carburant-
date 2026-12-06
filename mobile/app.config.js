// Reprend app.json. EXPO_BASE_URL permet de publier la version web ailleurs
// que sur /app (serveur local) : « /Carburant- » pour GitHub Pages.
module.exports = ({ config }) => {
  if (process.env.EXPO_BASE_URL) {
    config.experiments = { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL };
  }
  return config;
};
