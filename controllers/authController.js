// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";
// import { User } from "../models/User.js";
// import { createAccessToken, createRefreshToken, hashToken, compareTokenHash } from "../utils/token.js";
// import { getLocationFromIP } from "../utils/helpers.js";

// const setTokenCookies = (res, accessToken, refreshToken) => {
//   res.cookie("accessToken", accessToken, {
//     httpOnly: true, sameSite: "lax", secure: false, maxAge: 15 * 60 * 1000
//   });
//   res.cookie("refreshToken", refreshToken, {
//     httpOnly: true, sameSite: "lax", secure: false, maxAge: 7 * 24 * 3600 * 1000
//   });
// };

// const getClientIP = (req) => {
//   return req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;
// };


// export const signup = async (req, res) => {
//   try {
//     const { fullName, email, password } = req.body;
//     if (!email || !password) return res.status(400).json({ msg: "Missing fields" });

//     const existing = await User.findOne({ email });
//     if (existing) return res.status(400).json({ msg: "Email exists" });

//     const hashed = await bcrypt.hash(password, 10);
//     const ip = getClientIP(req);
//     const ipLocation = await getLocationFromIP(ip);

//     const user = await User.create({
//       fullName,
//       email,
//       password: hashed,
//       location: {
//         city: ipLocation?.city || null,
//         country: ipLocation?.country || null,
//         lat: ipLocation?.lat || null,
//         lon: ipLocation?.lon || null,
//       }
//     });

//     const accessToken = createAccessToken(user);
//     const refreshToken = createRefreshToken(user);
//     user.refreshTokenHash = await hashToken(refreshToken);
//     await user.save();

//     setTokenCookies(res, accessToken, refreshToken);
//     res.json({ user: { id: user._id, fullName: user.fullName, email: user.email } });
//   } catch (e) {
//     res.status(500).json({ error: e.message });
//   }
// };


// export const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     if (!email || !password) return res.status(400).json({ msg: "Missing credentials" });

//     const user = await User.findOne({ email });
//     if (!user || !user.password) return res.status(400).json({ msg: "Invalid credentials" });

//     const ok = await bcrypt.compare(password, user.password);
//     if (!ok) return res.status(400).json({ msg: "Invalid credentials" });

//     if (!user.location?.city) {
//       const ip = getClientIP(req);
//       const ipLocation = await getLocationFromIP(ip);
//       if (ipLocation) {
//         user.location = {
//           city: ipLocation.city,
//           country: ipLocation.country,
//           lat: ipLocation.lat,
//           lon: ipLocation.lon
//         };
//         await user.save();
//       }
//     }

//     const accessToken = createAccessToken(user);
//     const refreshToken = createRefreshToken(user);

//     user.refreshTokenHash = await hashToken(refreshToken);
//     await user.save();

//     setTokenCookies(res, accessToken, refreshToken);

//     res.json({ user: { id: user._id, fullName: user.fullName, email: user.email } });
//   } catch (e) {
//     res.status(500).json({ error: e.message });
//   }
// };


// export const googleAuth = async (req, res) => {
//   try {
//     const { credential, profile } = req.body;
//     if (!credential || !profile) return res.status(400).json({ msg: "Missing Google credentials" });

//     const { email, name, picture, sub, given_name, family_name, email_verified } = profile;

//     let user = await User.findOne({ email });

//     if (!user) {
//       const ip = getClientIP(req);
//       const ipLocation = await getLocationFromIP(ip);

//       user = await User.create({
//         fullName: name,
//         email,
//         googleId: sub,
//         picture,
//         givenName: given_name,
//         familyName: family_name,
//         emailVerified: email_verified,
//         gender: "unisex",
//         location: {
//           city: ipLocation?.city || null,
//           country: ipLocation?.country || null,
//           lat: ipLocation?.lat || null,
//           lon: ipLocation?.lon || null
//         }
//       });
//     } else {
//       user.picture = picture;
//       user.fullName = name;
//       user.googleId = sub;
      
//       if (!user.location?.city) {
//         const ip = getClientIP(req);
//         const ipLocation = await getLocationFromIP(ip);
//         if (ipLocation) {
//             user.location = {
//                 city: ipLocation.city,
//                 country: ipLocation.country,
//                 lat: ipLocation.lat,
//                 lon: ipLocation.lon
//             };
//         }
//       }
//       await user.save();
//     }

//     const accessToken = createAccessToken(user);
//     const refreshToken = createRefreshToken(user);

//     user.refreshTokenHash = await hashToken(refreshToken);
//     await user.save();

//     setTokenCookies(res, accessToken, refreshToken);
//     res.json({ user });

//   } catch (e) {
//     console.error("Google auth failed", e.message);
//     res.status(500).json({ msg: "Google auth failed", error: e.message });
//   }
// };


// export const refresh = async (req, res) => {
//   try {
//     const refreshToken = req.cookies?.refreshToken;
//     if (!refreshToken) return res.status(401).json({ msg: "No refresh token" });

//     const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
//     const user = await User.findById(payload.sub);

//     if (!user || !user.refreshTokenHash) return res.status(401).json({ msg: "Invalid" });

//     const ok = await compareTokenHash(refreshToken, user.refreshTokenHash);
//     if (!ok) return res.status(401).json({ msg: "Invalid refresh token" });

//     const accessToken = createAccessToken(user);
//     const newRefresh = createRefreshToken(user);
//     user.refreshTokenHash = await hashToken(newRefresh);
//     await user.save();

//     setTokenCookies(res, accessToken, newRefresh);
//     res.json({ ok: true });

//   } catch (e) {
//     res.status(401).json({ error: e.message });
//   }
// };


// export const logout = async (req, res) => {
//   try {
//     const refreshToken = req.cookies?.refreshToken;
//     if (refreshToken) {
//       try {
//         const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
//         await User.findByIdAndUpdate(payload.sub, { $unset: { refreshTokenHash: "" } });
//       } catch (e) {}
//     }
//     res.clearCookie("accessToken");
//     res.clearCookie("refreshToken");
//     res.json({ ok: true });
//   } catch (e) {
//     res.status(500).json({ error: e.message });
//   }
// };


// export const getMe = async (req, res) => {
//   res.json({ user: req.user });
// };

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/User.js";
import { createAccessToken, createRefreshToken, hashToken, compareTokenHash } from "../utils/token.js";
import { getLocationFromIP } from "../utils/helpers.js";
import { uploadImage } from "../services/imageStore.js";
import axios from "axios";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const setTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, {
    httpOnly: true, sameSite: "lax", secure: false, maxAge: 15 * 60 * 1000
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true, sameSite: "lax", secure: false, maxAge: 7 * 24 * 3600 * 1000
  });
};

const getClientIP = (req) => {
  return req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;
};

const validateEmail = (email) => {
  return String(email)
    .toLowerCase()
    .match(
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    );
};

export const signup = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) return res.status(400).json({ msg: "All fields are required." });
    if (!validateEmail(email)) return res.status(400).json({ msg: "Invalid email format." });
    if (password.length < 8) return res.status(400).json({ msg: "Password must be at least 8 characters." });
    if (fullName.replace(/\s/g, '').length > 20) return res.status(400).json({ msg: "Name cannot exceed 20 characters (excluding spaces)." });

    const existing = await User.findOne({ email });
    if (existing) {
        if (!existing.password) {
            return res.status(400).json({ msg: "This email is linked with Google. Please login with Google." });
        }
        return res.status(400).json({ msg: "Email already exists. Please login." });
    }

    const hashed = await bcrypt.hash(password, 10);

    const ip = getClientIP(req);
    const ipLocation = await getLocationFromIP(ip);

    const user = await User.create({
      fullName,
      email,
      password: hashed,
      location: {
        city: ipLocation?.city || null,
        country: ipLocation?.country || null,
        lat: ipLocation?.lat || null,
        lon: ipLocation?.lon || null,
      }
    });
    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);
    user.refreshTokenHash = await hashToken(refreshToken);
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);
    res.json({ user: { id: user._id, fullName: user.fullName, email: user.email } });

  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "Please enter email and password." });
    if (!validateEmail(email)) return res.status(400).json({ msg: "Invalid email format." });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "No account found with this email." });

    if (!user.password) {
        return res.status(400).json({ msg: "This account is linked with Google. Please login with Google." });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ msg: "Incorrect password." });
    if (!user.location?.city) {
      const ip = getClientIP(req);
      const ipLocation = await getLocationFromIP(ip);
      if (ipLocation) {
        user.location = {
          city: ipLocation.city,
          country: ipLocation.country,
          lat: ipLocation.lat,
          lon: ipLocation.lon
        };
        await user.save();
      }
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    user.refreshTokenHash = await hashToken(refreshToken);
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);

    res.json({ user: { id: user._id, fullName: user.fullName, email: user.email } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};


export const googleAuth = async (req, res) => {
  try {
    const { credential, profile } = req.body;
    if (!credential || !profile) return res.status(400).json({ msg: "Missing Google credentials" });

    const { email, name, picture, sub, given_name, family_name, email_verified } = profile;

    let user = await User.findOne({ email });
    let profilePicUrl = picture;
    const isCloudinaryUrl = (url) => url && url.includes("res.cloudinary.com");

    if (!user || !isCloudinaryUrl(user.picture)) {
       try {
         console.log("☁️ Uploading Google Profile Pic to Cloudinary...");
         const response = await axios.get(picture, { responseType: 'arraybuffer' });
         const buffer = Buffer.from(response.data);
         const uploadRes = await uploadImage(buffer, "daily-drip-avatars");
         profilePicUrl = uploadRes.secure_url;
       } catch (err) {
         console.warn("⚠️ Failed to upload Google Avatar to Cloudinary:", err.message);
         profilePicUrl = picture; 
       }
    }

    if (!user) {
      const ip = getClientIP(req);
      const ipLocation = await getLocationFromIP(ip);

      user = await User.create({
        fullName: name,
        email,
        googleId: sub,
        picture: profilePicUrl,
        givenName: given_name,
        familyName: family_name,
        emailVerified: email_verified,
        gender: "unisex",
        location: {
          city: ipLocation?.city || null,
          country: ipLocation?.country || null,
          lat: ipLocation?.lat || null,
          lon: ipLocation?.lon || null
        }
      });
    } else {
      if (!isCloudinaryUrl(user.picture)) {
         user.picture = profilePicUrl;
      }
      user.fullName = name;
      user.googleId = sub;
      
      if (!user.location?.city) {
        const ip = getClientIP(req);
        const ipLocation = await getLocationFromIP(ip);
        if (ipLocation) {
            user.location = {
                city: ipLocation.city,
                country: ipLocation.country,
                lat: ipLocation.lat,
                lon: ipLocation.lon
            };
        }
      }
      await user.save();
    }

    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    user.refreshTokenHash = await hashToken(refreshToken);
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);
    res.json({ user });

  } catch (e) {
    console.error("Google auth failed", e.message);
    res.status(500).json({ msg: "Google auth failed", error: e.message });
  }
};


export const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.status(401).json({ msg: "No refresh token" });

    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.sub);

    if (!user || !user.refreshTokenHash) return res.status(401).json({ msg: "Invalid" });

    const ok = await compareTokenHash(refreshToken, user.refreshTokenHash);
    if (!ok) return res.status(401).json({ msg: "Invalid refresh token" });

    const accessToken = createAccessToken(user);
    const newRefresh = createRefreshToken(user);
    user.refreshTokenHash = await hashToken(newRefresh);
    await user.save();

    setTokenCookies(res, accessToken, newRefresh);
    res.json({ ok: true });

  } catch (e) {
    res.status(401).json({ error: e.message });
  }
};

export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      try {
        const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        await User.findByIdAndUpdate(payload.sub, { $unset: { refreshTokenHash: "" } });
      } catch (e) {}
    }
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

export const getMe = async (req, res) => {
  res.json({ user: req.user });
};