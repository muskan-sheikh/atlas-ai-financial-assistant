const axios = require("axios");

async function getMarketNews() {
    try {
        const apiKey = process.env.FINNHUB_API_KEY;

        const { data } = await axios.get(
            `https://finnhub.io/api/v1/news?category=general&token=${apiKey}`,
        );

        const news = data.slice(0, 5);

        let response = "📰 Latest Financial News\n\n";

        news.forEach((item, index) => {
            response += `${index + 1}. ${item.headline}\n`;
            response += `${item.url}\n\n`;
        });

        return response;
    } catch (error) {
        console.error(error);
        return "Unable to fetch news.";
    }
}

module.exports = { getMarketNews };
