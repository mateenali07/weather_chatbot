const axios = require('axios');

const key = "17b8364403dd45a9aa0140538251812";

async function identify() {
    // Try WeatherAPI.com
    try {
        await axios.get(`http://api.weatherapi.com/v1/current.json?key=${key}&q=London`);
        console.log("PROVIDER: WeatherAPI");
        return;
    } catch (e) { }

    // Try OpenWeatherMap
    try {
        await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=London&appid=${key}`);
        console.log("PROVIDER: OpenWeatherMap");
        return;
    } catch (e) { }

    console.log("PROVIDER: Unknown/Invalid");
}

identify();
