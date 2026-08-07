const { Telegraf } = require("telegraf");
const axios = require("axios");
const pdfParse = require("pdf-parse");

const { getAIResponse } = require("./services/aiService");
const { getStockPrice } = require("./services/stockService");
const { getMarketNews } = require("./services/newsService");
const { getUser, createUser } = require("./services/userService");

const {
    addStock,
    getPortfolio,
    removeStock,
} = require("./services/portfolioService");

const { generateDailyBriefing } = require("./services/dailyBriefingService");

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

const onboardingState = {};

/* =====================================================
   START / ONBOARDING
===================================================== */

bot.start(async (ctx) => {
    try {
        const telegramId = String(ctx.from.id);

        let user = await getUser(telegramId);

        if (!user) {
            user = await createUser(telegramId, ctx.from.first_name || "User");

            onboardingState[telegramId] = "role";

            return ctx.reply(
                `👋 Hi ${ctx.from.first_name || "there"}!

I'm Atlas AI.

What best describes your role?

Investor
Trader
Financial Analyst
Portfolio Manager
Student`,
            );
        }

        if (!user.onboardingCompleted) {
            onboardingState[telegramId] = "role";

            return ctx.reply(
                "Let's complete your financial profile first.\n\n" +
                    "What best describes your role?\n\n" +
                    "Investor\n" +
                    "Trader\n" +
                    "Financial Analyst\n" +
                    "Portfolio Manager\n" +
                    "Student",
            );
        }

        return ctx.reply(
            "👋 Welcome back to Atlas AI!\n\n" +
                "You can ask me about stocks, markets, news, " +
                "your portfolio, or request your daily briefing.",
        );
    } catch (error) {
        console.error("Start Error:", error);

        return ctx.reply("❌ Unable to start Atlas AI.");
    }
});

/* =====================================================
   PDF DOCUMENT
===================================================== */

bot.on("document", async (ctx) => {
    try {
        const document = ctx.message.document;

        if (
            !document.file_name ||
            !document.file_name.toLowerCase().endsWith(".pdf")
        ) {
            return ctx.reply("📄 Please send a PDF financial document.");
        }

        await ctx.reply("📄 PDF received. Analyzing the document...");

        const fileLink = await ctx.telegram.getFileLink(document.file_id);

        const response = await axios.get(fileLink.href, {
            responseType: "arraybuffer",
        });

        const pdfData = await pdfParse(Buffer.from(response.data));

        const extractedText = pdfData.text.trim();

        if (!extractedText) {
            return ctx.reply(
                "❌ I couldn't extract readable text from this PDF.",
            );
        }

        const limitedText = extractedText.slice(0, 12000);

        const prompt = `
You are Atlas AI, a financial research assistant.

Analyze the following document.

Return a concise, professional response with:

📌 Executive Summary
• 3-5 key points

📊 Financial Highlights
• Important numbers, trends or metrics

⚠️ Risks / Concerns
• Important risks mentioned in the document

💡 Investor Takeaway
• What a finance professional should pay attention to

Do not invent information.
Only use information available in the document.

DOCUMENT:
${limitedText}
`;

        const analysis = await getAIResponse(prompt);

        return ctx.reply(`📄 ${document.file_name}\n\n${analysis}`);
    } catch (error) {
        console.error("PDF Error:", error);

        return ctx.reply("❌ Sorry, I couldn't analyze this PDF.");
    }
});

/* =====================================================
   TEXT HANDLER
===================================================== */

bot.on("text", async (ctx) => {
    try {
        const userMessage = ctx.message.text.trim();
        const lowerMessage = userMessage.toLowerCase();
        const telegramId = String(ctx.from.id);

        /* =================================================
           GET USER
        ================================================= */

        let user = await getUser(telegramId);

        if (!user) {
            user = await createUser(telegramId, ctx.from.first_name || "User");

            onboardingState[telegramId] = "role";

            return ctx.reply(
                `👋 Hi ${ctx.from.first_name || "there"}!

I'm Atlas AI.

What best describes your role?

Investor
Trader
Financial Analyst
Portfolio Manager
Student`,
            );
        }

        /* =================================================
           ONBOARDING
        ================================================= */

        if (!user.onboardingCompleted) {
            if (!onboardingState[telegramId]) {
                onboardingState[telegramId] = "role";
            }

            /* ROLE */

            if (onboardingState[telegramId] === "role") {
                user.role = userMessage;

                await user.save();

                onboardingState[telegramId] = "companies";

                return ctx.reply(
                    `📈 Great!

Which companies or stocks do you follow?

Example:
Apple, Tesla, Nvidia`,
                );
            }

            /* COMPANIES */

            if (onboardingState[telegramId] === "companies") {
                user.companies = userMessage
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean);

                await user.save();

                onboardingState[telegramId] = "sector";

                return ctx.reply(
                    `🏦 Which financial sectors interest you?

Example:
AI, Banking, EV, Healthcare`,
                );
            }

            /* SECTORS */

            if (onboardingState[telegramId] === "sector") {
                user.sectors = userMessage
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean);

                await user.save();

                onboardingState[telegramId] = "time";

                return ctx.reply(
                    `⏰ When would you like to receive your daily market briefing?

Example:
9:00 AM`,
                );
            }

            /* BRIEFING TIME */

            if (onboardingState[telegramId] === "time") {
                user.briefingTime = userMessage;
                user.onboardingCompleted = true;

                await user.save();

                delete onboardingState[telegramId];

                return ctx.reply(
                    `✅ Your financial profile is ready!

I'll personalize your financial intelligence based on your role, companies and sectors.

You can now ask me things like:

"Give me my daily briefing"

"What's happening with Apple?"

"Compare Apple and Microsoft"

"What are today's major market events?"`,
                );
            }
        }

        /* =================================================
           ADD STOCK
        ================================================= */

        if (lowerMessage.startsWith("/add")) {
            const parts = userMessage.split(/\s+/);

            if (parts.length !== 3) {
                return ctx.reply("Please use:\n/add AAPL 5");
            }

            const symbol = parts[1].toUpperCase();
            const quantity = Number(parts[2]);

            if (!Number.isFinite(quantity) || quantity <= 0) {
                return ctx.reply("Please enter a valid quantity.");
            }

            await addStock(telegramId, symbol, quantity);

            return ctx.reply(`✅ Added ${quantity} shares of ${symbol}`);
        }

        /* =================================================
           VIEW PORTFOLIO
        ================================================= */

        if (lowerMessage === "/portfolio") {
            const stocks = await getPortfolio(telegramId);

            if (!stocks || stocks.length === 0) {
                return ctx.reply("📂 Your portfolio is empty.");
            }

            let message = "📈 Your Portfolio\n\n";

            stocks.forEach((stock) => {
                message += `• ${stock.symbol} - ${stock.quantity} shares\n`;
            });

            return ctx.reply(message);
        }

        /* =================================================
           REMOVE STOCK
        ================================================= */

        if (lowerMessage.startsWith("/remove")) {
            const parts = userMessage.split(/\s+/);

            if (parts.length !== 2) {
                return ctx.reply("Please use:\n/remove AAPL");
            }

            const symbol = parts[1].toUpperCase();

            await removeStock(telegramId, symbol);

            return ctx.reply(`🗑 ${symbol} removed from your portfolio`);
        }

        /* =================================================
           STOCK PRICE
        ================================================= */

        if (lowerMessage.startsWith("price ")) {
            const parts = userMessage.split(/\s+/);
            const symbol = parts[1];

            if (!symbol) {
                return ctx.reply("Example: price AAPL");
            }

            const result = await getStockPrice(symbol.toUpperCase());

            return ctx.reply(result);
        }

        /* =================================================
           FINANCIAL NEWS
        ================================================= */

        if (
            lowerMessage === "news" ||
            lowerMessage.includes("latest market news") ||
            lowerMessage.includes("market news") ||
            lowerMessage.includes("financial news") ||
            lowerMessage.includes("latest financial news")
        ) {
            const news = await getMarketNews();

            return ctx.reply(news);
        }

        /* =================================================
           MARKET-MOVING EVENTS
        ================================================= */

        if (
            lowerMessage.includes("market-moving") ||
            lowerMessage.includes("market moving") ||
            lowerMessage.includes("market movers") ||
            lowerMessage.includes("biggest market") ||
            lowerMessage.includes("major market events") ||
            lowerMessage.includes("market-moving events") ||
            lowerMessage.includes("market events today") ||
            lowerMessage.includes("market events") ||
            lowerMessage.includes("today's market") ||
            lowerMessage.includes("today market")
        ) {
            await ctx.reply("🔎 Fetching the latest market-moving news...");

            const news = await getMarketNews();

            return ctx.reply(news);
        }

        /* =================================================
           DAILY FINANCIAL BRIEFING
        ================================================= */

        if (
            lowerMessage.includes("daily briefing") ||
            lowerMessage.includes("daily brief") ||
            lowerMessage.includes("market briefing") ||
            lowerMessage.includes("morning briefing") ||
            lowerMessage.includes("today's briefing") ||
            lowerMessage.includes("today briefing")
        ) {
            const currentUser = await getUser(telegramId);

            if (!currentUser || !currentUser.onboardingCompleted) {
                return ctx.reply(
                    "Please complete your financial profile first.",
                );
            }

            await ctx.reply("📊 Preparing your personalized market brief...");

            const briefing = await generateDailyBriefing(currentUser);

            return ctx.reply(briefing);
        }

        /* =================================================
           NATURAL FINANCE CHAT
        ================================================= */

        const personalizedPrompt = `
You are Atlas AI, a personalized financial intelligence assistant.

User profile:
Role: ${user.role || "Finance Professional"}

Companies followed:
${(user.companies || []).join(", ") || "None"}

Financial sectors:
${(user.sectors || []).join(", ") || "None"}

User message:
${userMessage}

Answer specifically for this user.

Rules:
- Be concise and easy to scan.
- Use bullets when useful.
- Do not give guaranteed investment returns.
- Do not invent live financial data.
- If live data is required and unavailable, say so clearly.
- Explain financial concepts simply.
- Focus on useful information for a finance professional.
`;

        const reply = await getAIResponse(personalizedPrompt);

        return ctx.reply(reply);
    } catch (error) {
        console.error("Bot Error:", error);

        return ctx.reply(
            "❌ Something went wrong while processing your request.",
        );
    }
});

/* =====================================================
   VOICE MESSAGE
===================================================== */

bot.on("voice", async (ctx) => {
    try {
        await ctx.reply("🎤 Voice received. Processing...");

        return ctx.reply(
            "🎤 I received your voice message.\n\n" +
                "Voice transcription is currently being processed.",
        );
    } catch (error) {
        console.error("Voice Error:", error);

        return ctx.reply("❌ Sorry, I couldn't process your voice message.");
    }
});

/* =====================================================
   EXPORT BOT
===================================================== */

module.exports = bot;
