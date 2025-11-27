import axios from "axios";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { weatherCodeToString, getConditionLabel, getTempCategory } from "../utils/weatherHelpers.js";
import { ClothesLook } from "../models/Clothes.js"
import dotenv from "dotenv"
dotenv.config();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const geminiModel = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

const DEAPI_KEY = process.env.DEAPI_KEY;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getAiSuggestions(user, weatherData) {
  const { gender, location } = user;
  const { current } = weatherData;
  const maxTemp = weatherData.daily?.temperature_2m_max?.[0] ?? weatherData.current.temperature;
  const minTemp = weatherData.daily?.temperature_2m_min?.[0] ?? weatherData.current.feels_like;
  const wind = current?.wind_speed ?? 5;
  const humidity = current?.humidity ?? 50;
  const condition = weatherCodeToString(current?.weather_code ?? 0);

  const contextString = `
    USER PROFILE:
    - Gender: ${gender || "General/Unisex"}
    - City: ${location?.city || "Unknown Location"}
    
    TODAY'S FORECAST (Whole Day Context):
    - Overall Condition: ${condition}
    - Peak Temperature (Day High): ${maxTemp}°C
    - Lowest Temperature (Morning/Night): ${minTemp}°C
    - Max Wind Speed: ${wind} km/h
    - Average Humidity: ${humidity}%
  `;

  const prompt = `
    You are "DripAI," a professional fashion stylist.
    Your role is to curate an outfit and activity plan for the ENTIRE DAY based on the forecast.

    **INPUT DATA:**
    ${contextString}

    **STYLING LOGIC (CRITICAL):**
    1. **Temperature Range:** The user will experience a range from ${minTemp}°C to ${maxTemp}°C. 
       - If the gap is large (>10°C), suggest LAYERS (e.g., "Jacket over T-shirt") so they can adjust.
       - If Max Temp > 30°C, prioritize breathable fabrics (Linen, Cotton) for the base layer.
    2. **Condition Check:** If condition mentions Rain/Drizzle, shoes MUST be waterproof/appropriate.
    3. **Vibe:** Keep it "Modern, Clean, & Practical."

    **OUTPUT REQUIREMENT:**
    Return ONLY a valid JSON object. Do not add markdown formatting.
    
    Use this EXACT schema:
    {
      "imagePrompt": "A professional fashion product photography shot (flat lay/knolling style) of a cohesive outfit for a ${gender || "person"}. \n\n**Items:** [List 3-4 core items, e.g., 'Navy Linen Shirt, Beige Chino Shorts, Leather Slides']. \n\n**Visual Style:** Neatly arranged on a clean, matte light-grey background. Soft, diffused studio lighting (softbox). High resolution, 8k, sharp fabric textures. \n\n**Negative Prompt:** NO human models, NO body parts, NO mannequins, NO floating items, NO text.",
      
      "weatherTip": "A short, punchy 2-5 word weather vibe check (e.g., 'Hot sun, cool breeze').",
      
      "whatToWear": {
        "outfit": [
          "Specific Item 1 (Color + Fabric)", 
          "Specific Item 2", 
          "Specific Item 3", 
          "Shoes"
        ],
        "dontForget": ["Accessory 1", "Accessory 2", "Accessory 3"]
      },
      
      "activitySuggestion": [
        {
          "activity": "Activity Name (Max 3-4 words)",
          "description": "One sentence explaining why this fits today's weather.",
          "whatToBring": ["Item 1", "Item 2", "Item 3"],
          "dontForget": ["Item 1", "Item 2"],
          "activityImagePrompt": "A cinematic, photorealistic wide shot of [Activity Name]. \n\n**Scene:** [Describe setting to match weather]. \n\n**Atmosphere:** Candid, authentic, high detail, 8k. \n\n**Negative Prompt:** text, watermark, blurry, illustration."
        },
        {
          "activity": "Alternative Activity (Max 3-4 words)",
          "description": "One sentence explanation.",
          "whatToBring": ["Item 1", "Item 2"],
          "dontForget": ["Item 1", "Item 2"],
          "activityImagePrompt": "A cinematic, photorealistic wide shot of [Activity Name]..."
        }
      ]
    }
  `;

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    const cleanedText = text.replace(/```json|```/g, "").trim();

    return JSON.parse(cleanedText);
  } catch (e) {
    console.error("Gemini Error:", e);
    if (e.status === 503) {
      console.error("Model may be overloaded or the name is incorrect. Trying to list models...");
    }
    throw new Error("Failed to get AI suggestions from Gemini.");
  }
}


export async function generateImage(prompt, negativePrompt = "") {
  try {
    console.log("   🎨 Triggering DeAPI Generation...");
    const triggerResponse = await axios.post(
      "https://api.deapi.ai/api/v1/client/txt2img",
      {
        prompt,
        negative_prompt: negativePrompt,
        model: "Flux1schnell",
        width: 768,
        height: 1024,
        steps: 4,
        seed: Math.floor(Math.random() * 999999999),
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${DEAPI_KEY}`,
        },
      }
    );

    const requestId = triggerResponse.data?.data?.request_id;
    if (!requestId) throw new Error("DeAPI did not return a request_id");

    console.log(`   ⏳ Job ID: ${requestId}. Polling for result...`);
    let status = "pending";
    let imageUrl = null;
    let attempts = 0;
    const maxAttempts = 40;

    while (status !== "done" && status !== "success") {
      if (attempts >= maxAttempts) throw new Error("Image generation timed out.");

      await sleep(5000);

      const statusResponse = await axios.get(
        `https://api.deapi.ai/api/v1/client/request-status/${requestId}`,
        {
          headers: { Authorization: `Bearer ${DEAPI_KEY}` }
        }
      );

      status = statusResponse.data?.data?.status;
      if (status === "done" || status === "success") {
        imageUrl = statusResponse.data.data.result_url || statusResponse.data.data.result; // They sometimes vary keys
      } else if (status === "failed" || status === "error") {
        throw new Error("DeAPI generation failed.");
      }

      attempts++;
    }

    console.log("✅ Image Ready:", imageUrl);
    const imageResponse = await axios.get(imageUrl, { responseType: "arraybuffer" });
    return Buffer.from(imageResponse.data);

  } catch (err) {
    console.error("❌ DeAPI Error:", err.response?.data || err.message);
    throw err;
  }
}

export async function getRandomFallbackImage(userGender, weatherData) {
  try {
    const dayMaxTemp = weatherData.daily?.temperature_2m_max?.[0] ?? weatherData.current.temperature;
    const dayWeatherCode = weatherData.daily?.weather_code?.[0] ?? weatherData.current.weather_code;
    const tempCat = getTempCategory(dayMaxTemp);
    const conditionLabel = getConditionLabel(dayWeatherCode);
    const gender = userGender ? userGender.toLowerCase() : "male";

    console.log(`🔍 Fallback Search: [${gender}] | Temp: ${dayMaxTemp}°C (${tempCat}) | Code: ${dayWeatherCode} (${conditionLabel})`);
    const exactMatch = await ClothesLook.aggregate([
      {
        $match: {
          gender: gender,
          condition: conditionLabel,
          tempCategory: tempCat
        }
      },
      { $sample: { size: 1 } }
    ]);

    if (exactMatch.length > 0) {
      console.log("✅ Found Cached Image:", exactMatch[0].imageUrl);
      return exactMatch[0].imageUrl;
    }
    console.warn("⚠️ No exact match. Searching by Temperature only...");
    const looseMatch = await ClothesLook.aggregate([
      {
        $match: {
          gender: gender,
          tempCategory: tempCat
        }
      },
      { $sample: { size: 1 } }
    ]);

    if (looseMatch.length > 0) return looseMatch[0].imageUrl;

    return null;

  } catch (error) {
    console.error("DB Selection Error:", error);
    return null;
  }
}