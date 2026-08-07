const mongoose = require("mongoose");

const portfolioSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
        },
        symbol: {
            type: String,
            required: true,
            uppercase: true,
        },
        quantity: {
            type: Number,
            required: true,
        },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model("Portfolio", portfolioSchema);
