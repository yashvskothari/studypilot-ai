import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Put this before any route that needs a logged-in user. It sets req.user.
export default async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Please log in to continue." });

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Your session expired. Please log in again." });
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.verified) return res.status(401).json({ message: "Account not found. Please log in again." });

    // Password changed after this token was issued -> old session is no longer valid.
    if (user.passwordChangedAt && Math.floor(user.passwordChangedAt.getTime() / 1000) > payload.iat) {
      return res.status(401).json({ message: "Your password changed. Please log in again." });
    }

    req.user = user;
    next();
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
}
