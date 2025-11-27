import axios from "axios";
import axiosRetry from "axios-retry";

const TOMORROW_KEY = process.env.TOMORROW_KEY; 
const TIMEOUT = Number(process.env.WEATHER_TIMEOUT_MS || 45000);

const client = axios.create({
  timeout: TIMEOUT,
  headers: { "User-Agent": "DailyDrip/1.0 (+https://daily-drip.app)" }
});

axiosRetry(client, {
  retries: Number(process.env.WEATHER_RETRIES || 2),
  retryDelay: axiosRetry.exponentialDelay
});


function buildTomorrowUrl(lat, lon) {
  return (
    `https://api.tomorrow.io/v4/timelines?location=${lat},${lon}` +
    `&fields=temperature,temperatureApparent,windSpeed,weatherCode,humidity,` +
    `cloudCover,precipitationProbability&timesteps=1h&units=metric&timezone=auto&apikey=${TOMORROW_KEY}`
  );
}

async function fetchTomorrow(lat, lon) {
  if (!TOMORROW_KEY) return null;

  try {
    const url = buildTomorrowUrl(lat, lon);
    const r = await client.get(url);
    const timeline = r.data?.data?.timelines?.[0];
    
    if (!timeline || !timeline.intervals) return null;

    const i0 = timeline.intervals[0]?.values;

    return {
      current: {
        temperature: i0.temperature,
        humidity: i0.humidity,
        wind: i0.windSpeed, 
        weathercode: i0.weatherCode,
        precipitation: i0.precipitationProbability
      }
    };
  } catch (e) {
    console.warn("⚠️ Tomorrow.io fetch failed (using fallback):", e.message);
    return null;
  }
}

async function fetchOpenMeteo(lat, lon) {
  const currentParams = [
    "temperature_2m", "relative_humidity_2m", "apparent_temperature",
    "is_day", "weather_code", "surface_pressure", "precipitation",
    "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m"
  ].join(",");

  const hourlyParams = [
    "temperature_2m", "relative_humidity_2m", "apparent_temperature",
    "weather_code", "surface_pressure", "cloud_cover", "wind_speed_10m",
    "is_day", "precipitation", "precipitation_probability",
    "visibility", "uv_index", "dew_point_2m"
  ].join(",");

  const dailyParams = [
    "weather_code", "temperature_2m_max", "temperature_2m_min",
    "precipitation_sum", "precipitation_hours", "precipitation_probability_max",
    "sunrise", "sunset", "uv_index_max", "wind_speed_10m_max",
    "wind_gusts_10m_max", "winddirection_10m_dominant"
  ].join(",");

  const url = 
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&timezone=auto&forecast_days=15` +
    `&current=${currentParams}&hourly=${hourlyParams}&daily=${dailyParams}`;

  try {
    const r = await client.get(url);
    const data = r.data;

    return {
      current: {
        temperature: data.current.temperature_2m,
        feels_like: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        wind_speed: data.current.wind_speed_10m,
        wind_direction: data.current.wind_direction_10m,
        weather_code: data.current.weather_code, 
        is_day: data.current.is_day,
        precipitation: data.current.precipitation,
        pressure: data.current.surface_pressure
      },
      daily: data.daily, 
      hourly: data.hourly 
    };
  } catch (e) {
    console.error("❌ Open-Meteo Fetch Error:", e.message);
    throw new Error("Failed to fetch weather data.");
  }
}


function mergeWeather(open, tmrw) {
  if (!tmrw) return { provider: "open-meteo", data: open };

  return {
    provider: "ensemble",
    data: {
      ...open, 
      
      current: {
        ...open.current,
        wind_speed: (open.current.wind_speed + (tmrw.current.wind || open.current.wind_speed)) / 2,
        precipitation: tmrw.current.precipitation ?? open.current.precipitation,
        weathercode: open.current.weather_code, 

        time: new Date().toISOString()
      }
    }
  };
}

export async function reverseGeocode(lat, lon) {
  try {
    const urlOSM = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    
    const resOSM = await axios.get(urlOSM, {
      headers: { "User-Agent": "DailyDrip/1.0 (contact@dailydrip.app)" },
      timeout: 3000 
    });

    const addr = resOSM.data.address || {};
    return {
      city: addr.county || addr.city || addr.village || null,
      state: addr.state || null,
      country: addr.country || null
    };

  } catch (err) {
    console.warn("⚠️ OpenStreetMap failed. Switching to BigDataCloud Fallback...");
    try {
      const urlBDC = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
      
      const resBDC = await axios.get(urlBDC, { timeout: 3000 });
      const data = resBDC.data;

      return {
        city: data.city || data.locality || null,
        state: data.principalSubdivision || null,
        country: data.countryName || null
      };

    } catch (err2) {
      console.error("❌ All Geocoding providers failed:", err2.message);
      return { city: null, state: null, country: null };
    }
  }
}

export async function fetchWeatherForLocation(latRaw, lonRaw) {
  const lat = Number(latRaw);
  const lon = Number(lonRaw);

  const [openResult, tmrwResult] = await Promise.allSettled([
    fetchOpenMeteo(lat, lon),
    fetchTomorrow(lat, lon)
  ]);

  if (openResult.status === "rejected") {
    throw new Error("Primary weather provider failed");
  }

  const openData = openResult.value;
  const tmrwData = tmrwResult.status === "fulfilled" ? tmrwResult.value : null;

  return mergeWeather(openData, tmrwData);
}