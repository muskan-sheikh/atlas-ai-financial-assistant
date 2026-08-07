const Portfolio = require("../models/Portfolio");

async function addStock(userId, symbol, quantity) {
    const stock = await Portfolio.create({
        userId,
        symbol,
        quantity,
    });

    return stock;
}

async function getPortfolio(userId) {
    return await Portfolio.find({ userId });
}

async function removeStock(userId, symbol) {
    return await Portfolio.findOneAndDelete({
        userId,
        symbol: symbol.toUpperCase(),
    });
}

module.exports = {
    addStock,
    getPortfolio,
    removeStock,
};
