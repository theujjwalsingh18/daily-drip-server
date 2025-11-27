import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  fullName: String,
  gender: {
    type: String,
    enum: ["male", "female", "unisex"],
    default: "unisex"
  },
  email: { type: String, required: true, unique: true },
  password: String,
  googleId: String,
  picture: String,
  streak: { type: Number, default: 0 },
  lastActiveDate: { type: Date, default: null },
  givenName: String,
  familyName: String,
  emailVerified: Boolean,
  refreshTokenHash: String,
  location: {
    city: { type: String, default: null },
    state: { type: String, default: null },
    country: { type: String, default: null },
    lat: Number,
    lon: Number,
  },
  settings: {
    dailyEmail: { type: Boolean, default: true },
    dailyTelegram: { type: Boolean, default: false },
  },
  telegramChatId: String,
  telegramConnected: { type: Boolean, default: false },
  telegramVerifyCode: String,
  dailyActivities: [{
    title: { type: String },
    description: { type: String },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    whatToBring: [{ type: String }],
    dontForget: [{ type: String }]
  }],
  lastActivityUpdate: { type: Date }
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);
