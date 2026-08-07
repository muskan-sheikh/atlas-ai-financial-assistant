const express = require("express");
const cors = require("cors");

const uploadRoute = require("./routes/upload");

const app = express();

app.use(cors());
app.use(express.json());

// PDF Upload API
app.use("/api/upload", uploadRoute);

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Atlas AI Financial Assistant API Running",
    });
});

module.exports = app;
