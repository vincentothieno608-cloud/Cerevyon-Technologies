function createRequireRecentAuth({ maxAgeSeconds = 300, now = () => Date.now() / 1000 } = {}) {
  return function requireRecentAuth(req, res, next) {
    const authTime = Number(req.authTime);
    const currentTime = now();
    if (
      req.authTime === null
      || req.authTime === undefined
      || req.authTime === ''
      || !Number.isFinite(authTime)
      || authTime > currentTime
      || currentTime - authTime > maxAgeSeconds
    ) {
      return res.status(401).json({ error: 'Reauthenticate before continuing.' });
    }
    return next();
  };
}

module.exports = createRequireRecentAuth();
module.exports.createRequireRecentAuth = createRequireRecentAuth;
