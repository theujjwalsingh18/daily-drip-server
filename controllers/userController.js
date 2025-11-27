import { User } from "../models/User.js";

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password -refreshTokenHash -telegramVerifyCode");
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const updateProfile = async (req, res) => {
  try {
    const { fullName, picture, location, lat, lon, gender } = req.body;
    const updates = {};
    if (fullName) updates.fullName = fullName;
    if (picture) updates.picture = picture;
    if (gender) updates.gender = gender;
    if (location) {
      if (typeof location === 'object') {
        if (location.city) updates["location.city"] = location.city;
        if (location.state) updates["location.state"] = location.state;
        if (location.country) updates["location.country"] = location.country;
        
      } else if (typeof location === 'string') {
        const parts = location.split(',').map(p => p.trim());
        
        if (parts.length === 1) {
           updates["location.city"] = parts[0];
        } else if (parts.length === 2) {
           updates["location.city"] = parts[0];
           updates["location.country"] = parts[1];
        } else if (parts.length >= 3) {
           updates["location.city"] = parts[0];
           updates["location.state"] = parts[1];
           updates["location.country"] = parts[2];
        }
      }
    }

    if (lat != null) updates["location.lat"] = lat;
    if (lon != null) updates["location.lon"] = lon;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true }
    ).select("-password -refreshTokenHash");

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({ msg: "Profile updated", user });

  } catch (err) {
    console.error("Update Error:", err);
    res.status(500).json({ error: "Server Error" });
  }
};


export const deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ msg: "Account deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const { settings } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { settings },
      { new: true }
    ).select("-password -refreshTokenHash");
    res.json({ msg: "Settings updated", settings: user.settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("settings telegramConnected");
    res.json({ 
        settings: user.settings, 
        telegramConnected: user.telegramConnected 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};