const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        telegramId: {
            type: String,
            required: true,
            unique: true,
        },

        name: String,

        role: String,

        companies: [String],

        sectors: [String],

        briefingTime: String,

        onboardingCompleted: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model("User", userSchema);
