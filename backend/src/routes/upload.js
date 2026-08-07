const express = require("express");
const multer = require("multer");
const path = require("path");
const { analyzePDF } = require("../services/pdfService");

const router = express.Router();

const storage = multer.diskStorage({
    destination: "./uploads",
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

const upload = multer({ storage });

router.post("/", upload.single("pdf"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No PDF uploaded",
            });
        }

        const result = await analyzePDF(req.file.path);

        res.json({
            success: true,
            analysis: result,
        });
    } catch (error) {
        console.error("UPLOAD ERROR:");
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
});

module.exports = router;
