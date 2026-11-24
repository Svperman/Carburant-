/**
 * Limite une route coûteuse (téléchargements, synchronisations) à un appel
 * toutes les `minutes` minutes : ces routes POST sont publiques, et chaque
 * appel relançait un téléchargement complet.
 */
module.exports = function cooldown(minutes) {
  let last = 0;
  return (req, res, next) => {
    const wait = last + minutes * 60 * 1000 - Date.now();
    if (wait > 0) {
      return res.status(429).json({
        success: false,
        error: `Mise à jour déjà lancée récemment, réessayez dans ${Math.ceil(wait / 60000)} min.`,
      });
    }
    last = Date.now();
    next();
  };
};
