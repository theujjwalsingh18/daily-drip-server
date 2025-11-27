import { User } from "../models/User.js";
import { OutfitHistory } from "../models/OutfitHistory.js";
import { fetchWeatherForLocation } from "./weatherServices.js";
import { getAiSuggestions, generateImage, getRandomFallbackImage } from "./aiServices.js";
import { uploadImage, deleteImage } from "./imageStore.js";
import { connection } from "../config/queue.js";

export async function generateDailyDripForUser(user, isManualTrigger = false) {
  const logPrefix = `[${user.email}]`;
  const lockKey = `lock:generate:${user._id}`;

  const acquiredLock = await connection.set(lockKey, "LOCKED", "EX", 60, "NX");
  if (!acquiredLock) {
    console.warn(`${logPrefix} ⏳ Request ignored. Generation already in progress.`);
    return null;
  }

  console.log(`${logPrefix} 🚀 Starting generation (Lock Acquired)...`);

  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const existingLog = await OutfitHistory.findOne({
      user: user._id,
      date: { $gte: startOfDay }
    });

    if (existingLog) {
      console.log(`${logPrefix} ✅ Already generated for today.`);
      return existingLog; 
    }

    if (!user.location?.lat || !user.location?.lon) {
      console.warn(`${logPrefix} ⚠️ Skipping: No location set.`);
      return null;
    }

    const weatherResponse = await fetchWeatherForLocation(user.location.lat, user.location.lon);
    const weatherData = weatherResponse.data;
    const maxTemp = weatherData.daily?.temperature_2m_max?.[0] ?? weatherData.current.temperature;
    const minTemp = weatherData.daily?.temperature_2m_min?.[0] ?? weatherData.current.feels_like;
    const dailyCode = weatherData.daily?.weather_code?.[0] ?? weatherData.current.weather_code;

    const dailySummaryForAI = {
      current: {
        temperature: maxTemp,
        feels_like: minTemp,
        weather_code: dailyCode,
        wind_speed: weatherData.current.wind_speed,
        humidity: weatherData.current.humidity
      }
    };

    const aiContent = await getAiSuggestions(user, dailySummaryForAI);
    let finalOutfitUrl = "";
    let isFallback = false;

    try {
      const outfitBuffer = await generateImage(aiContent.imagePrompt);
      console.log(`${logPrefix} ☁️ Uploading Outfit to Cloudinary...`);
      const uploadResult = await uploadImage(outfitBuffer, "daily-drip-outfits");
      
      if (!uploadResult || !uploadResult.secure_url) {
        throw new Error("Cloudinary upload returned empty.");
      }
      finalOutfitUrl = uploadResult.secure_url;

    } catch (err) {
      console.warn(`${logPrefix} ⚠️ Live Gen Failed. Using Fallback DB.`);
      finalOutfitUrl = await getRandomFallbackImage(user.gender, weatherData);
      isFallback = true;
      
      if (!finalOutfitUrl) {
        finalOutfitUrl = "https://res.cloudinary.com/demo/image/upload/v1/fashion_sample.jpg";
      }
    }

    const newLog = await OutfitHistory.create({
      user: user._id,
      date: new Date(),
      weather: {
        temp: weatherData.current.temperature,
        condition: String(weatherData.current.weather_code),
        description: aiContent.weatherTip || "Clear Sky",
        location: user.location.city
      },
      outfitImageUrl: finalOutfitUrl,
      isFallback: isFallback,
      suggestions: {
        outfit: aiContent.whatToWear?.outfit || [],
        dontForget: aiContent.whatToWear?.dontForget || [],
        weatherTip: aiContent.weatherTip || ""
      }
    });

    await updateUserActivity(user._id, aiContent);

    return newLog;

  } catch (error) {
    console.error(`${logPrefix} ❌ CRITICAL ERROR:`, error.message);
    throw error;
  } finally {
    await connection.del(lockKey);
  }
}

async function updateUserActivity(userId, aiContent) {
  const suggestions = aiContent.activitySuggestion || [];
  if (suggestions.length === 0) return;

  try {
    const userDoc = await User.findById(userId);
    if (!userDoc) return;

    console.log(`   🏃 Updating Activities for ${userDoc.email}...`);
    const oldPrimary = userDoc.dailyActivities?.[0];
    if (oldPrimary?.imagePublicId) {
      await deleteImage(oldPrimary.imagePublicId);
    }

    const newActivities = [];
    for (let i = 0; i < suggestions.length; i++) {
      const item = suggestions[i];
      let imgUrl = null;
      let publicId = null;
      if (item.activityImagePrompt) {
        try {
          const buffer = await generateImage(item.activityImagePrompt);
          console.log(`   ☁️ Uploading Activity ${i + 1}...`);
          const upload = await uploadImage(buffer, "daily-drip-activities");
          
          if (upload && upload.secure_url) {
            imgUrl = upload.secure_url;
            publicId = upload.public_id;
          }
        } catch (err) {
          console.warn(`   ⚠️ Activity Image Gen failed: ${err.message}`);
          const encodedTitle = encodeURIComponent(item.activity).replace(/%20/g, "+");
          imgUrl = `https://placehold.co/800x600/e36a5c/ffffff?text=${encodedTitle}`;
        }
      } else {
        const encodedTitle = encodeURIComponent(item.activity).replace(/%20/g, "+");
        imgUrl = `https://placehold.co/800x600/64748b/ffffff?text=${encodedTitle}`;
      }

      newActivities.push({
        title: item.activity,
        description: item.description,
        whatToBring: item.whatToBring || [],
        dontForget: item.dontForget || [],
        imageUrl: imgUrl,
        imagePublicId: publicId
      });
    }

    userDoc.dailyActivities = newActivities;
    userDoc.lastActivityUpdate = new Date();
    userDoc.markModified('dailyActivities'); 
    await userDoc.save();
    console.log(`   ✅ Saved ${newActivities.length} activities.`);
  } catch (e) {
    console.warn(`   ⚠️ Activity update failed: ${e.message}`);
  }
}

export async function runDailyBatch() {
  console.log("🔥 STARTING DAILY BATCH JOB...");
  try {
    const users = await User.find({
      "location.lat": { $ne: null },
      "location.lon": { $ne: null }
    });

    console.log(`📋 Found ${users.length} users to process.`);

    for (const user of users) {
      await generateDailyDripForUser(user, false);
      await new Promise(r => setTimeout(r, 2000)); 
    }
    console.log("🏁 DAILY BATCH JOB FINISHED.");
  } catch (error) {
    console.error("❌ Batch Job Failed:", error);
  }
}