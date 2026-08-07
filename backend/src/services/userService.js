const User = require("../models/User");

async function getUser(telegramId) {
    return await User.findOne({ telegramId });
}

async function createUser(telegramId, name) {
    return await User.create({
        telegramId,
        name,
        onboardingCompleted: false,
        companies: [],
        sectors: [],
    });
}

module.exports = {
    getUser,
    createUser,
};