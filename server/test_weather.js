const axios = require('axios');

async function testChat() {
    try {
        console.log("Sending question: 'What is the weather of Karachi?'");
        const response = await axios.post('http://localhost:5000/api/chat', {
            message: "What is the weather of Karachi?",
            history: []
        });
        console.log("Bot Response:", response.data.text);
    } catch (error) {
        console.error("Error:", error.message);
        if (error.response) console.error("Data:", error.response.data);
    }
}

testChat();
