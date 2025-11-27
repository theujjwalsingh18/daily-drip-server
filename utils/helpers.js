import axios from "axios";

export async function getLocationFromIP(ip) {
  try {
    if (!ip || ip === "::1") return null;

    const res = await axios.get(`http://ip-api.com/json/${ip}`);
    const data = res.data;

    if (data.status !== "success") return null;

    return {
      city: data.city,
      country: data.country,
      lat: data.lat,
      lon: data.lon
    };
  } catch (e) {
    console.log("IP lookup error:", e.message);
    return null;
  }
}

export function round05Key(lat, lon) {
  const l1 = (Math.round(parseFloat(lat) * 2) / 2).toFixed(1);
  const l2 = (Math.round(parseFloat(lon) * 2) / 2).toFixed(1);
  return `${l1}:${l2}`;
}