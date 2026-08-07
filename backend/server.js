require("dotenv").config();

const app = require("./src/app");
const bot = require("./src/bot");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;

// Connect MongoDB
connectDB();

bot.launch()
    .then(() => {
        console.log("🤖 Telegram Bot Started");
    })
    .catch((err) => {
        console.error("Bot Error:", err);
    });

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
