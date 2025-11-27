
export function weatherCodeToString(code) {
    const codes = {
        "0": "Unknown", "1000": "Clear, Sunny", "1100": "Mostly Clear",
        "1101": "Partly Cloudy", "1102": "Mostly Cloudy", "1001": "Cloudy",
        "2000": "Fog", "2100": "Light Fog", "4000": "Drizzle", "4001": "Rain",
        "4200": "Light Rain", "4201": "Heavy Rain", "5000": "Snow",
        "5001": "Light Snow", "5100": "Flurries", "5101": "Heavy Snow",
        "6000": "Freezing Drizzle", "6001": "Freezing Rain", "6200": "Light Freezing Rain",
        "6201": "Heavy Freezing Rain", "7000": "Ice Pellets", "7101": "Heavy Ice Pellets",
        "7102": "Light Ice Pellets", "8000": "Thunderstorm"
    };
    return codes[code?.toString()] || "Unknown Condition";
}

export function getConditionLabel(weatherCode) {
    const code = String(weatherCode);

    if (["0", "1", "2", "3", "1000", "1100", "1101"].includes(code)) return "Clear";

    if (code.match(/^(4|5|6|8|9)/)) return "Rain";

    if (code.startsWith("7")) return "Snow";

    return "Cloudy";
}

export function getTempCategory(temp) {
    if (temp < 5) return "Freezing";
    if (temp < 15) return "Cold";
    if (temp < 25) return "Mild";
    if (temp < 35) return "Warm";
    return "Hot";
}

export function getWeatherIconUrl(weatherCode) {
    const code = String(weatherCode);
    let icon = "02d";

    if (code === "0") icon = "01d";
    else if (code === "1" || code === "2") icon = "02d";
    else if (code === "3") icon = "04d";
    else if (code === "45" || code === "48") icon = "50d";
    else if (code.startsWith("5")) icon = "09d";
    else if (code.startsWith("6") || code.startsWith("8")) icon = "10d";
    else if (code.startsWith("7")) icon = "13d";
    else if (code.startsWith("9")) icon = "11d";

    return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}