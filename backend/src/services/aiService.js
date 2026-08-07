const OpenAI = require("openai");

const client = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
});

async function getAIResponse(userMessage) {
    const completion = await client.chat.completions.create({
        model: "openai/gpt-oss-20b:free",
        messages: [
            {
                role: "system",
                content: "You are Atlas AI, a helpful financial assistant.",
            },
            {
                role: "user",
                content: userMessage,
            },
        ],
    });

    return completion.choices[0].message.content;
}

module.exports = { getAIResponse };
