const fs = require("fs");
const pdf = require("pdf-parse");
const { getAIResponse } = require("./aiService");

async function analyzePDF(filePath) {
    try {
        console.log("Reading PDF:", filePath);

        const dataBuffer = fs.readFileSync(filePath);

        const pdfData = await pdf(dataBuffer);

        console.log("PDF parsed successfully");
        console.log("Text length:", pdfData.text.length);

        const prompt = `
You are Atlas AI, a financial assistant.

Analyze the following financial document and provide:
1. Summary
2. Key Financial Insights
3. Risks
4. Recommendations

Document:
${pdfData.text}
`;

        const analysis = await getAIResponse(prompt);

        return analysis;
    } catch (error) {
        console.error("PDF SERVICE ERROR:");
        console.error(error);
        throw error;
    }
}

module.exports = { analyzePDF };
