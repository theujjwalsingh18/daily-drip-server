import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { ClothesLook } from "../models/Clothes.js";

dotenv.config();

const BATCH_CONFIG = {
    folderPath: "C:/Users/theujjwalsingh18/Downloads/DailyDrip-Images/tempCategory-Freezing/",
    tempCategory: "Freezing",
    condition: "Clear"
};

if (process.env.CLOUDINARY_URL) {
    const url = process.env.CLOUDINARY_URL;
    const [auth, cloudName] = url.split('@');
    const [apiKey, apiSecret] = auth.replace('cloudinary://', '').split(':');
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
} else {
    console.error("❌ CLOUDINARY_URL missing from .env");
    process.exit(1);
}

async function runBatchUpload() {
    try {
        console.log("🔌 Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ Connected.");
        const files = fs.readdirSync(BATCH_CONFIG.folderPath);
        console.log(`📂 Found ${files.length} files in folder.`);

        for (const file of files) {
            if (!file.match(/\.(jpg|jpeg|png|webp)$/i)) continue;

            const fullPath = path.join(BATCH_CONFIG.folderPath, file);

            let gender = "unisex";
            const lowerName = file.toLowerCase();
            if (lowerName.startsWith("m") || lowerName.startsWith("man")) gender = "male";
            if (lowerName.startsWith("f") || lowerName.startsWith("woman")) gender = "female";

            console.log(`\nProcessing: ${file} (${gender})...`);

            try {
                const uploadResult = await cloudinary.uploader.upload(fullPath, {
                    folder: "daily-drip-images/Freezing/Clear",
                    transformation: [{ width: 800, height: 1067, crop: "fill", quality: "auto", fetch_format: "auto" }]
                });

                await ClothesLook.create({
                    imageUrl: uploadResult.secure_url,
                    publicId: uploadResult.public_id,
                    gender: gender,
                    condition: BATCH_CONFIG.condition,
                    tempCategory: BATCH_CONFIG.tempCategory,
                });

                console.log(`   ✅ Saved to DB!`);
            } catch (err) {
                console.error(`   ❌ Failed to upload ${file}:`, err.message);
            }
        }

        console.log("\n🎉 BATCH COMPLETE!");

    } catch (error) {
        console.error("Global Error:", error);
    } finally {
        mongoose.disconnect();
    }
}

runBatchUpload();