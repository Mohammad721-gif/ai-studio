const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "AI STUDIO Backend is Running!"
    });
});

// AI GENERATION
app.post("/api/generate", async (req, res) => {

    try {

        const { prompt, mode, ratio } = req.body;

        if (!prompt || !mode) {
            return res.status(400).json({
                success: false,
                message: "Prompt and mode are required."
            });
        }

        if (mode !== "AI Image Generator") {
            return res.status(400).json({
                success: false,
                message: "Abhi AI Image Generator available hai. Baaki tools jald aayenge."
            });
        }

        const HF_TOKEN = process.env.HF_TOKEN;

        if (!HF_TOKEN) {
            return res.status(500).json({
                success: false,
                message: "Hugging Face API token missing hai."
            });
        }

        const { InferenceClient } =
            await import("@huggingface/inference");

        const client = new InferenceClient(HF_TOKEN);

        const dimensions = {
            "1:1": [1024, 1024],
            "16:9": [1024, 576],
            "9:16": [576, 1024],
            "4:3": [1024, 768]
        };

        const [width, height] =
            dimensions[ratio] || dimensions["1:1"];

        const imageBlob = await client.textToImage({
            model: "black-forest-labs/FLUX.1-schnell",
            inputs: prompt,
            parameters: {
                width,
                height
            }
        });

        const buffer = Buffer.from(
            await imageBlob.arrayBuffer()
        );

        const imageUrl =
            "data:image/png;base64," +
            buffer.toString("base64");

        res.json({
            success: true,
            message: "AI Image Generated Successfully!",
            image: imageUrl,
            mode: mode,
            ratio: ratio || "1:1"
        });

    } catch (error) {

        console.error("AI Generation Error:", error);

        res.status(500).json({
            success: false,
            message: error.message ||
                "AI image generation failed."
        });

    }

});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log("================================");
    console.log("AI STUDIO SERVER RUNNING");
    console.log("Port: " + PORT);
    console.log("================================");
});