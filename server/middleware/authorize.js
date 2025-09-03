// middleware/authorize.js
function authorize(...allowedRoles) {
  return (req, res, next) => {
    try {
      const userRole = req.user?.role; // req.user is set in authenticate middleware
      if (!userRole || !allowedRoles.includes(userRole)) {
        return res.status(403).json({ message: "Forbidden: Access denied" });
      }
      next();
    } catch (err) {
      return res.status(500).json({ message: "Authorization error", error: err.message });
    }
  };
}

module.exports = authorize;
