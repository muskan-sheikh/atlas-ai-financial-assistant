const axios = require("axios");

async function getStockPrice(symbol) {
    try {
        const apiKey = process.env.FINNHUB_API_KEY;

        const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;

        const { data } = await axios.get(url);

        if (!data || data.c === 0) {
            return "Stock not found.";
        }

        return `
📈 ${symbol.toUpperCase()}

💰 Current Price: $${data.c}
📊 High: $${data.h}
📉 Low: $${data.l}
🕒 Previous Close: $${data.pc}
`;
    } catch (error) {
        console.error(error);
        return "Unable to fetch stock price.";
    }
}

module.exports = { getStockPrice };
