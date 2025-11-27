import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

export const createAccessToken = (user) => {
  return jwt.sign({ sub: user._id }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });
};

export const createRefreshToken = (user) => {
  return jwt.sign({ sub: user._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
};

export const hashToken = async (token) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(token, salt);
};

export const compareTokenHash = async (token, hash) => {
  return bcrypt.compare(token, hash);
};
