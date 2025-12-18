require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());

const port = 5000;

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// --- Define Tools ---
const tools = {
    add: (a, b) => {
        return a + b;
    },
    subtract: (a, b) => {
        return a - b;
    },
    getWeather: async (location) => {
        try {
            const apiKey = process.env.WEATHER_API_KEY;
            const url = `http://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${location}`;
            const response = await axios.get(url);
            const data = response.data;

            return `Weather in ${data.location.name}, ${data.location.country}: ${data.current.condition.text}, ${data.current.temp_c}°C. (Humidity: ${data.current.humidity}%, Wind: ${data.current.wind_kph} kph)`;
        } catch (error) {
            console.error("WeatherAPI Error:", error.message);
            return "Sorry, I couldn't fetch weather details. Please check the city name.";
        }
    }
};

// Function declarations for Gemini
const functions = [
    {
        name: "add",
        description: "Adds two numbers.",
        parameters: {
            type: "OBJECT",
            properties: {
                a: { type: "NUMBER", description: "First number" },
                b: { type: "NUMBER", description: "Second number" }
            },
            required: ["a", "b"]
        }
    },
    {
        name: "subtract",
        description: "Subtracts two numbers.",
        parameters: {
            type: "OBJECT",
            properties: {
                a: { type: "NUMBER", description: "First number" },
                b: { type: "NUMBER", description: "Second number" }
            },
            required: ["a", "b"]
        }
    },
    {
        name: "getWeather",
        description: "Get the weather for a given location.",
        parameters: {
            type: "OBJECT",
            properties: {
                location: { type: "STRING", description: "City name" }
            },
            required: ["location"]
        }
    }
];


app.post('/api/chat', async (req, res) => {
    try {
        const { message, history } = req.body;

        // For simplicity in this demo, we initialize a new chat model each time or maintain history.
        // We will just use the message + history provided.
        // NOTE: A more robust app would manage history on the backend.

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            tools: [{ functionDeclarations: functions }]
        });

        const chat = model.startChat({
            history: history || [],
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const functionCalls = response.functionCalls();

        if (functionCalls && functionCalls.length > 0) {
            // Handle function calls
            const call = functionCalls[0];
            const name = call.name;
            const args = call.args;

            console.log(`Calling tool: ${name} with args:`, args);

            let toolResult;
            if (tools[name]) {
                toolResult = await tools[name](...Object.values(args));
            } else {
                toolResult = "Error: Tool not found.";
            }

            // Send result back to Gemini
            const result2 = await chat.sendMessage([{
                functionResponse: {
                    name: name,
                    response: { result: toolResult }
                }
            }]);

            const response2 = await result2.response;
            return res.json({ text: response2.text() });
        } else {
            // Normal text response
            return res.json({ text: response.text() });
        }

    } catch (error) {
        console.error("Error calling Gemini:", error.message);

        // --- FALLBACK LOGIC (For demo/invalid key scenarios) ---
        console.log("Switching to Fallback Mode...");
        const lowerMsg = req.body.message.toLowerCase();

        // Fallback: Weather
        if (lowerMsg.includes('weather')) {
            // Match "in [city]" or "of [city]"
            const cityMatch = req.body.message.match(/(?:in|of)\s+([a-zA-Z\s]+)/i);
            const city = cityMatch ? cityMatch[1].trim() : "your location";
            const weather = await tools.getWeather(city);
            return res.json({ text: weather }); // Removed "(Fallback)" tag
        }

        // Fallback: Calculator (Add)
        if (lowerMsg.includes('add') || lowerMsg.includes('plus')) {
            const numbers = lowerMsg.match(/\d+/g);
            if (numbers && numbers.length >= 2) {
                const result = tools.add(parseInt(numbers[0]), parseInt(numbers[1]));
                return res.json({ text: `(Fallback) The answer is ${result}.` });
            }
        }

        // Fallback: General
        if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
            return res.json({ text: "Hello! I am your Weather Assistant. Ask me about any city!" });
        }

        res.json({ text: "I can verify weather for any city. Just ask 'weather of [City Name]'." });
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
