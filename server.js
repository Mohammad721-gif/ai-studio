const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.static(__dirname));

// HOME
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "AI STUDIO Backend is Running!"
    });
});

// AI IMAGE GENERATOR
app.post("/api/generate", async (req, res) => {
    try {
        const { prompt, mode, ratio } = req.body;

        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter an image prompt."
            });
        }

        // MODE NAME FIX
        const selectedMode = String(mode || "")
            .toLowerCase()
            .replace(/[\s_-]/g, "");

        const allowedModes = [
            "aiimagegenerator",
            "texttoimage",
            "texttoimagegenerator"
        ];

        if (!allowedModes.includes(selectedMode)) {
            return res.status(400).json({
                success: false,
                message: "Currently AI Image Generator is available. Other tools are coming soon."
            });
        }

        // HUGGING FACE TOKEN
        const HF_TOKEN = process.env.HF_TOKEN;

        if (!HF_TOKEN) {
            return res.status(500).json({
                success: false,
                message: "Hugging Face token is missing in Render."
            });
        }

        const { InferenceClient } =
            await import("@huggingface/inference");

        const client = new InferenceClient(HF_TOKEN);

        // IMAGE DIMENSIONS
        const dimensions = {
            "1:1": [1024, 1024],
            "16:9": [1024, 576],
            "9:16": [576, 1024],
            "4:3": [1024, 768]
        };

        const selectedRatio = dimensions[ratio]
            ? ratio
            : "1:1";

        const [width, height] =
            dimensions[selectedRatio];

        // GENERATE IMAGE
        const imageBlob = await client.textToImage({
            provider: "auto",
            model: "black-forest-labs/FLUX.1-schnell",
            inputs: prompt.trim(),
            parameters: {
                width: width,
                height: height,
                num_inference_steps: 5
            }
        });

        const buffer = Buffer.from(
            await imageBlob.arrayBuffer()
        );

        const imageUrl =
            "data:image/png;base64," +
            buffer.toString("base64");

        return res.json({
            success: true,
            message: "AI Image Generated Successfully!",
            image: imageUrl,
            mode: "AI Image Generator",
            ratio: selectedRatio
        });

    } catch (error) {
        console.error("AI Generation Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message ||
                "Image generation failed. Please try again."
        });
    }
});

// 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

// SERVER START
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log("================================");
    console.log("AI STUDIO SERVER RUNNING");
    console.log("Hugging Face Integration Ready");
    console.log("Port: " + PORT);
    console.log("================================");
});