const jwt = require("jsonwebtoken");

const verifyToken = (roles = []) => {
  return (req, res, next) => {
    let token;

    // ✅ Prefer Bearer token in Authorization header
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies?.token) {
      // ✅ Fallback to token in cookies
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ isError: true, message: "Unauthorized. No token found." });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;

      if (roles.length && !roles.includes(decoded.role)) {
        return res.status(403).json({ isError: true, message: "Access Denied" });
      }

      next();
    } catch (error) {
      return res.status(401).json({ isError: true, message: "Invalid or expired token" });
    }
  };
};

module.exports = verifyToken;
