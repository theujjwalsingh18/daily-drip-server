import mongoose from "mongoose";

const clothSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true }, 
  publicId: { type: String }, 
  gender: { type: String, enum: ["male", "female", "unisex"], required: true },
  condition: { 
    type: String, 
    enum: ["Clear", "Cloudy", "Rain", "Snow", "Drizzle", "Thunderstorm"], 
    required: true 
  },
  tempCategory: { 
    type: String, 
    enum: ["Freezing", "Cold", "Mild", "Warm", "Hot"], 
    required: true 
  },
  style: { type: String, default: "Casual" }
});

clothSchema.index({ gender: 1, condition: 1, tempCategory: 1 });
export const ClothesLook = mongoose.model("ClothesDB", clothSchema);