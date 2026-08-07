const axios = require("axios");

async function getMarketNews() {
    try {
        const apiKey = process.env.FINNHUB_API_KEY;

        if (!apiKey) {
            console.error("FINNHUB_API_KEY is missing");
            return "❌ Financial news service is not configured.";
        }

        const { data } = await axios.get("https://finnhub.io/api/v1/news", {
            params: {
                category: "general",
                token: apiKey,
            },
            timeout: 10000,
        });

        if (!Array.isArray(data) || data.length === 0) {
            return "📰 No major market news found right now.";
        }

        const news = data
            .filter((item) => item.headline && item.url)
            .slice(0, 5);

        let response = "📊 Today's Market Movers\n\n";

        news.forEach((item, index) => {
            response += `${index + 1}. ${item.headline}\n`;
            response += `🔗 ${item.url}\n\n`;
        });

        response +=
            "💡 These headlines are selected from the latest available financial news.";

        return response;
    } catch (error) {
        console.error(
            "Market News Error:",
            error.response?.data || error.message,
        );

        return "❌ Unable to fetch the latest market news right now.";
    }
}

module.exports = { getMarketNews };
