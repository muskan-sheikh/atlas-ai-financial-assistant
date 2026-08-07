const { getAIResponse } = require("./aiService");
const { getStockPrice } = require("./stockService");
const { getMarketNews } = require("./newsService");

async function generateDailyBriefing(user) {
    try {
        const companies = user.companies || [];
        const sectors = user.sectors || [];
        const role = user.role || "Finance Professional";

        let stockData = "";

        // Get prices for user's followed companies
        for (const company of companies.slice(0, 5)) {
            try {
                const price = await getStockPrice(company);
                stockData += `\n${price}\n`;
            } catch (error) {
                console.error(`Price error for ${company}:`, error.message);
            }
        }

        // Get latest financial news
        let news = "";

        try {
            news = await getMarketNews();
        } catch (error) {
            console.error("News error:", error.message);
        }

        const prompt = `
You are Atlas AI, a concise financial intelligence assistant.

Create a personalized daily market briefing.

User profile:
Role: ${role}
Followed companies: ${companies.join(", ") || "None"}
Interested sectors: ${sectors.join(", ") || "None"}

Latest stock information:
${stockData || "No stock data available"}

Latest financial news:
${news || "No news available"}

Rules:
- Keep the briefing short and useful.
- Do not spam the user.
- Focus only on information relevant to this user's profile.
- Highlight important market-moving events.
- Mention stock movements when useful.
- Mention relevant sectors or companies.
- If nothing important is available, clearly say:
  "No major updates for your watchlist today."
- Do not invent financial data.
- Do not give guaranteed investment advice.

Format:

📊 Daily Financial Brief

🔥 Market Movers
• ...

📰 Important News
• ...

👀 Watchlist
• ...

💡 Takeaway
...
`;

        return await getAIResponse(prompt);
    } catch (error) {
        console.error("Daily briefing error:", error);
        return "⚠️ Unable to generate today's briefing.";
    }
}

module.exports = { generateDailyBriefing };
