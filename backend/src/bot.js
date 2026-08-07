const { Telegraf } = require("telegraf");
const axios = require("axios");

const { getAIResponse } = require("./services/aiService");
const { getStockPrice } = require("./services/stockService");
const { getMarketNews } = require("./services/newsService");
const { getUser, createUser } = require("./services/userService");

const {
    addStock,
    getPortfolio,
    removeStock,
} = require("./services/portfolioService");

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// Temporary onboarding state
const onboardingState = {};

// ==========================================
// START
// ==========================================

bot.start(async (ctx) => {
    try {
        const telegramId = String(ctx.from.id);

        let user = await getUser(telegramId);

        if (!user) {
            user = await createUser(telegramId, ctx.from.first_name || "User");
        }

        onboardingState[telegramId] = "role";

        return ctx.reply(
            `👋 Hi ${ctx.from.first_name || "there"}!\n\n` +
                `I'm Atlas AI, your personal financial assistant.\n\n` +
                `Before we begin, what best describes your role?\n\n` +
                `Investor\n` +
                `Trader\n` +
                `Financial Analyst\n` +
                `Portfolio Manager\n` +
                `Student`,
        );
    } catch (error) {
        console.error("Start Error:", error);
        return ctx.reply("❌ Something went wrong. Please try again.");
    }
});
const fs = require("fs");
const path = require("path");
const { transcribeVoice } = require("./services/voiceService");

bot.on("voice", async (ctx) => {
    try {
        await ctx.reply("🎤 Voice received. Processing...");

        const fileId = ctx.message.voice.file_id;

        // Get Telegram file URL
        const fileLink = await ctx.telegram.getFileLink(fileId);

        // Download directory
        const uploadDir = path.join(__dirname, "../uploads");

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, `${Date.now()}-${fileId}.ogg`);

        // Download voice file
        const response = await axios.get(fileLink.href, {
            responseType: "arraybuffer",
        });

        fs.writeFileSync(filePath, response.data);

        console.log("🎤 Voice downloaded:", filePath);

        // Transcribe
        const transcript = await transcribeVoice(filePath, "ogg");

        console.log("📝 Transcript:", transcript);

        if (!transcript || !transcript.trim()) {
            return ctx.reply(
                "❌ I couldn't understand the voice message. Please try again.",
            );
        }

        await ctx.reply(`📝 I heard:\n"${transcript}"`);

        // Send transcript to Atlas AI
        const aiReply = await getAIResponse(transcript);

        await ctx.reply(aiReply);

        // Delete temporary audio
        fs.unlink(filePath, (err) => {
            if (err) {
                console.error("File delete error:", err.message);
            }
        });
    } catch (error) {
        console.error("Voice Error:", error.response?.data || error.message);

        await ctx.reply("❌ Sorry, I couldn't process your voice message.");
    }
});

// ==========================================
// TEXT MESSAGES
// ==========================================

bot.on("text", async (ctx) => {
    try {
        const userMessage = ctx.message.text.trim();
        const telegramId = String(ctx.from.id);

        // ==========================================
        // GET USER
        // ==========================================

        let user = await getUser(telegramId);

        if (!user) {
            user = await createUser(telegramId, ctx.from.first_name || "User");

            onboardingState[telegramId] = "role";

            return ctx.reply(
                `👋 Hi ${ctx.from.first_name || "there"}!\n\n` +
                    `I'm Atlas AI.\n\n` +
                    `What best describes your role?\n\n` +
                    `Investor\n` +
                    `Trader\n` +
                    `Financial Analyst\n` +
                    `Portfolio Manager\n` +
                    `Student`,
            );
        }

        // ==========================================
        // ONBOARDING
        // ==========================================

        if (!user.onboardingCompleted) {
            // If no state exists, start onboarding
            if (!onboardingState[telegramId]) {
                onboardingState[telegramId] = "role";

                return ctx.reply(
                    "What best describes your role?\n\n" +
                        "Investor\n" +
                        "Trader\n" +
                        "Financial Analyst\n" +
                        "Portfolio Manager\n" +
                        "Student",
                );
            }

            // ------------------------------------------
            // ROLE
            // ------------------------------------------

            if (onboardingState[telegramId] === "role") {
                user.role = userMessage;

                await user.save();

                onboardingState[telegramId] = "companies";

                return ctx.reply(
                    "📈 Great!\n\n" +
                        "Which companies or stocks do you follow?\n\n" +
                        "Example:\n" +
                        "Apple, Tesla, Nvidia",
                );
            }

            // ------------------------------------------
            // COMPANIES
            // ------------------------------------------

            if (onboardingState[telegramId] === "companies") {
                user.companies = userMessage
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean);

                await user.save();

                onboardingState[telegramId] = "sector";

                return ctx.reply(
                    "🏦 Which financial sectors interest you?\n\n" +
                        "Example:\n" +
                        "AI, Banking, EV, Healthcare",
                );
            }

            // ------------------------------------------
            // SECTOR
            // ------------------------------------------

            if (onboardingState[telegramId] === "sector") {
                user.sectors = userMessage
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean);

                await user.save();

                onboardingState[telegramId] = "time";

                return ctx.reply(
                    "⏰ When would you like to receive your daily market briefing?\n\n" +
                        "Example:\n" +
                        "9:00 AM",
                );
            }

            // ------------------------------------------
            // BRIEFING TIME
            // ------------------------------------------

            if (onboardingState[telegramId] === "time") {
                user.briefingTime = userMessage;
                user.onboardingCompleted = true;

                await user.save();

                delete onboardingState[telegramId];

                return ctx.reply(
                    "✅ You're all set!\n\n" +
                        "I've saved your financial profile.\n\n" +
                        "You can now ask me about:\n" +
                        "📈 Stocks\n" +
                        "📰 Market news\n" +
                        "💼 Your portfolio\n" +
                        "📊 Financial research\n" +
                        "📄 Financial documents",
                );
            }
        }

        // ==========================================
        // ADD STOCK
        // ==========================================

        if (userMessage.toLowerCase().startsWith("/add")) {
            const parts = userMessage.split(/\s+/);

            if (parts.length !== 3) {
                return ctx.reply("Please use:\n\n/add AAPL 5");
            }

            const symbol = parts[1].toUpperCase();
            const quantity = Number(parts[2]);

            if (!Number.isFinite(quantity) || quantity <= 0) {
                return ctx.reply("❌ Please enter a valid quantity.");
            }

            await addStock(telegramId, symbol, quantity);

            return ctx.reply(
                `✅ Added ${quantity} shares of ${symbol} to your portfolio.`,
            );
        }

        // ==========================================
        // PORTFOLIO
        // ==========================================

        if (
            userMessage.toLowerCase() === "/portfolio" ||
            userMessage.toLowerCase() === "my portfolio"
        ) {
            const stocks = await getPortfolio(telegramId);

            if (!stocks || stocks.length === 0) {
                return ctx.reply("📂 Your portfolio is currently empty.");
            }

            let message = "📈 Your Portfolio\n\n";

            stocks.forEach((stock) => {
                message += `• ${stock.symbol} — ${stock.quantity} shares\n`;
            });

            return ctx.reply(message);
        }

        // ==========================================
        // REMOVE STOCK
        // ==========================================

        if (userMessage.toLowerCase().startsWith("/remove")) {
            const parts = userMessage.split(/\s+/);

            if (parts.length !== 2) {
                return ctx.reply("Please use:\n\n/remove AAPL");
            }

            const symbol = parts[1].toUpperCase();

            await removeStock(telegramId, symbol);

            return ctx.reply(`🗑 ${symbol} removed from your portfolio.`);
        }

        // ==========================================
        // STOCK PRICE
        // ==========================================

        if (userMessage.toLowerCase().startsWith("price ")) {
            const parts = userMessage.split(/\s+/);

            if (!parts[1]) {
                return ctx.reply("Example:\n\nprice AAPL");
            }

            const symbol = parts[1].toUpperCase();

            const result = await getStockPrice(symbol);

            return ctx.reply(result);
        }

        // ==========================================
        // NEWS
        // ==========================================

        if (
            userMessage.toLowerCase() === "news" ||
            userMessage.toLowerCase() === "market news"
        ) {
            const news = await getMarketNews();

            return ctx.reply(news);
        }

        // ==========================================
        // NATURAL PORTFOLIO QUERY
        // ==========================================

        if (
            userMessage.toLowerCase().includes("what stocks do i own") ||
            userMessage.toLowerCase().includes("show my stocks") ||
            userMessage.toLowerCase().includes("my holdings")
        ) {
            const stocks = await getPortfolio(telegramId);

            if (!stocks || stocks.length === 0) {
                return ctx.reply(
                    "📂 You don't have any stocks in your portfolio yet.",
                );
            }

            let message = "📈 Your current holdings:\n\n";

            stocks.forEach((stock) => {
                message += `• ${stock.symbol} — ${stock.quantity} shares\n`;
            });

            return ctx.reply(message);
        }

        // ==========================================
        // AI CHAT
        // ==========================================

        const personalizedMessage = `
You are Atlas AI, a concise and professional financial assistant.

User profile:
Role: ${user.role || "Unknown"}
Companies followed: ${
            Array.isArray(user.companies)
                ? user.companies.join(", ")
                : "Not specified"
        }
Sectors: ${
            Array.isArray(user.sectors)
                ? user.sectors.join(", ")
                : "Not specified"
        }

User question:
${userMessage}

Answer clearly and concisely.
Use short sections or bullets when helpful.
Do not give unnecessarily long explanations.
If the user asks for investment advice, explain important risks and avoid presenting uncertain information as guaranteed.
`;

        const reply = await getAIResponse(personalizedMessage);

        return ctx.reply(reply);
    } catch (error) {
        console.error("Bot Error:", error);

        return ctx.reply(
            "❌ Something went wrong while processing your request.",
        );
    }
});

// ==========================================
// ERROR HANDLER
// ==========================================

bot.catch((error, ctx) => {
    console.error(`Telegram error for ${ctx?.update?.update_id}:`, error);
});

// ==========================================
// EXPORT
// ==========================================

module.exports = bot;
