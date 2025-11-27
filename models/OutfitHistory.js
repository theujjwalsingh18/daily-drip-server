import mongoose from "mongoose";

const outfitHistorySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    date: {
        type: Date,
        default: Date.now,
        index: true
    },

    weather: {
        temp: { type: Number, required: true },
        condition: { type: String, required: true },
        description: { type: String },
        location: { type: String }
    },

    suggestions: {
        outfit: [{ type: String }],
        dontForget: [{ type: String }],
        weatherTip: { type: String }
    },

    outfitImageUrl: { type: String, required: true },
    isFallback: { type: Boolean, default: false },

}, { timestamps: true });

outfitHistorySchema.index({ user: 1, date: -1 });

export const OutfitHistory = mongoose.model("OutfitHistory", outfitHistorySchema);