const axios = require("axios");
const fs = require("fs");

async function transcribeVoice(filePath, format = "ogg") {
    try {
        const audioBase64 = fs.readFileSync(filePath).toString("base64");

        const response = await axios.post(
            "https://openrouter.ai/api/v1/audio/transcriptions",
            {
                model: "openai/gpt-4o-mini-transcribe",
                input_audio: {
                    data: audioBase64,
                    format: format,
                },
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json",
                },
            },
        );

        return response.data.text;
    } catch (error) {
        console.error(
            "Voice Transcription Error:",
            error.response?.data || error.message,
        );

        throw new Error("Voice transcription failed");
    }
}

module.exports = { transcribeVoice };
