const { Telegraf } = require("telegraf");
const { getAIResponse } = require("./services/aiService");
const { getStockPrice } = require("./services/stockService");
const { getMarketNews } = require("./services/newsService");
const {
    addStock,
    getPortfolio,
    removeStock,
} = require("./services/portfolioService");

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

bot.start((ctx) => {
    ctx.reply(
        "👋 Welcome to Atlas AI Financial Assistant!\n\n" +
            "Available Commands:\n\n" +
            "📈 price AAPL\n" +
            "📰 news\n" +
            "➕ /add AAPL 5\n" +
            "📂 /portfolio\n" +
            "❌ /remove AAPL\n\n" +
            "Or ask me any finance question.",
    );
});

bot.on("text", async (ctx) => {
    try {
        const userMessage = ctx.message.text.trim();

        // ==========================
        // Add Stock
        // ==========================
        if (userMessage.startsWith("/add")) {
            const parts = userMessage.split(" ");

            if (parts.length !== 3) {
                return ctx.reply("Usage:\n/add AAPL 5");
            }

            const symbol = parts[1].toUpperCase();
            const quantity = Number(parts[2]);

            await addStock(ctx.from.id.toString(), symbol, quantity);

            return ctx.reply(`✅ Added ${quantity} shares of ${symbol}`);
        }

        // ==========================
        // View Portfolio
        // ==========================
        if (userMessage === "/portfolio") {
            const stocks = await getPortfolio(ctx.from.id.toString());

            if (stocks.length === 0) {
                return ctx.reply("📂 Your portfolio is empty.");
            }

            let message = "📈 Your Portfolio\n\n";

            stocks.forEach((stock) => {
                message += `• ${stock.symbol} - ${stock.quantity} shares\n`;
            });

            return ctx.reply(message);
        }

        // ==========================
        // Remove Stock
        // ==========================
        if (userMessage.startsWith("/remove")) {
            const parts = userMessage.split(" ");

            if (parts.length !== 2) {
                return ctx.reply("Usage:\n/remove AAPL");
            }

            const symbol = parts[1].toUpperCase();

            await removeStock(ctx.from.id.toString(), symbol);

            return ctx.reply(`🗑 ${symbol} removed from portfolio`);
        }

        // ==========================
        // Stock Price
        // ==========================
        if (userMessage.toLowerCase().startsWith("price ")) {
            const symbol = userMessage.split(" ")[1].toUpperCase();

            const result = await getStockPrice(symbol);

            return ctx.reply(result);
        }

        // ==========================
        // Financial News
        // ==========================
        if (userMessage.toLowerCase() === "news") {
            const news = await getMarketNews();

            return ctx.reply(news);
        }

        // ==========================
        // AI Chat
        // ==========================
        const reply = await getAIResponse(userMessage);

        return ctx.reply(reply);
    } catch (error) {
        console.error("Bot Error:", error);
        ctx.reply("❌ Something went wrong.");
    }
});

module.exports = bot;
