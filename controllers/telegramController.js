import { User } from "../models/User.js";
import crypto from "crypto";

export const telegramInit = async (req, res) => {
  try {
    const verifyCode = crypto.randomInt(100000, 999999).toString();
    await User.findByIdAndUpdate(req.user._id, {
      telegramVerifyCode: verifyCode,
      telegramConnected: false
    });
    res.json({ 
      msg: "Verification code generated", 
      verifyCode 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const telegramVerify = async (req, res) => {
  try {
    const { code, chatId } = req.body;
    if (!code || !chatId) return res.status(400).json({ msg: "Missing data" });

    const user = await User.findOne({ telegramVerifyCode: code });
    if (!user) return res.status(400).json({ msg: "Invalid verify code" });

    user.telegramChatId = chatId;
    user.telegramConnected = true;
    user.telegramVerifyCode = null;
    user.settings.dailyTelegram = true; 
    
    await user.save();

    res.json({ msg: "Telegram connected successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const telegramToggle = async (req, res) => {
  try {
    const { enabled } = req.body;
    const user = await User.findById(req.user._id);
    
    if (!user.telegramConnected) {
        return res.status(400).json({ msg: "Telegram not connected" });
    }

    user.settings.dailyTelegram = enabled;
    await user.save();
    
    res.json({ msg: `Telegram ${enabled ? "enabled" : "disabled"}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const telegramDisconnect = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.telegramConnected = false;
    user.settings.dailyTelegram = false;
    user.telegramChatId = null;
    await user.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};