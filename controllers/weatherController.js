import { fetchWeatherForLocation, reverseGeocode } from "../services/weatherServices.js";
import { get, set } from "../chache.js";
import { round05Key } from "../utils/helpers.js";

const CACHE_TTL = Number(process.env.CACHE_TTL_SECONDS || 1200);
const LONG_CACHE_TTL = 60 * 60 * 24 * 7;


export const getWeather = async (req, res) => {
    const { lat, lon } = req.query;
    if (!lat || !lon) return res.status(400).json({ error: "lat & lon required" });

    const key = `weather:${round05Key(lat, lon)}`;

    try {
        const cached = await get(key);
        if (cached) return res.json({ source: "cache", ...cached });

        const w = await fetchWeatherForLocation(lat, lon);
        await set(key, w, CACHE_TTL);

        return res.json({ source: "live", ...w });
    } catch (err) {
        console.error("Weather fetch error:", err.message);
        const fallback = await get(key);
        if (fallback) return res.json({ source: "cache-fallback", ...fallback });
        return res.status(500).json({ error: "Failed to fetch weather" });
    }
};

export const getReverseGeo = async (req, res) => {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
        return res.status(400).json({ error: "Latitude and Longitude required" });
    }

    try {
        const cacheKey = `rev:${round05Key(lat, lon)}`;
        const cachedLocation = await get(cacheKey);

        if (cachedLocation) {
            return res.json(cachedLocation);
        }

        const geoData = await reverseGeocode(lat, lon);
        const locationParts = [geoData.city, geoData.state, geoData.country].filter(Boolean);
        const locationString = locationParts.length > 0 ? locationParts.join(", ") : "Unknown Location";
        const responseData = { location: locationString, details: geoData };
        await set(cacheKey, responseData, LONG_CACHE_TTL);

        res.json(responseData);

    } catch (err) {
        console.error("Geocode Error:", err.message);
        res.status(500).json({ error: "Geocoding service unavailable" });
    }
};


export const getCombined = async (req, res) => {
    const { lat, lon } = req.query;
    if (!lat || !lon) return res.status(400).json({ error: "lat & lon required" });

    const weatherKey = `weather:${round05Key(lat, lon)}`;
    const revKey = `rev:${round05Key(lat, lon)}`;

    try {
        const combinedKey = `combined:${round05Key(lat, lon)}`;
        const combinedCached = await get(combinedKey);
        if (combinedCached) return res.json({ source: "cache", ...combinedCached });

        let weatherData;
        const cachedWeather = await get(weatherKey);

        if (cachedWeather) {
            weatherData = cachedWeather;
        } else {
            weatherData = await fetchWeatherForLocation(lat, lon);
            await set(weatherKey, weatherData, CACHE_TTL);
        }

        let locationData = await get(revKey);
        if (!locationData) {
            locationData = await reverseGeocode(lat, lon);
            await set(revKey, locationData, LONG_CACHE_TTL);
        }

        const payload = {
            location: locationData,
            weather: weatherData.data || weatherData
        };

        return res.json({ source: cachedWeather ? "cache" : "live", ...payload });

    } catch (err) {
        console.error("Combined Error:", err.message);
        const fallback = await get(weatherKey);
        if (fallback) {
            const location = await get(revKey) || { city: null };
            return res.json({ source: "cache-fallback", location, weather: fallback.data || fallback });
        }
        return res.status(500).json({ error: "Failed to fetch combined data" });
    }
};