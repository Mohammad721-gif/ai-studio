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
        message: "AI STUDIO Backend is Running!",
        provider: "Cloudflare Workers AI"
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

        // MODE CHECK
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

        // CLOUDFLARE CREDENTIALS
        const CF_ACCOUNT_ID = process.env.CF_ACCOUNT_ID;
        const CF_API_TOKEN = process.env.CF_API_TOKEN;

        if (!CF_ACCOUNT_ID || !CF_API_TOKEN) {
            return res.status(500).json({
                success: false,
                message: "Cloudflare credentials are missing in Render."
            });
        }

        // CLOUDFLARE MODEL
        const MODEL = "@cf/black-forest-labs/flux-1-schnell";

        const API_URL =
            `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/${MODEL}`;

        // GENERATE IMAGE
        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Authorization": `Bearer ${CF_API_TOKEN}`,
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                prompt: prompt.trim(),
                steps: 4
            }),

            signal: AbortSignal.timeout(120000)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            console.error("Cloudflare Error:", data);

            const errorMessage =
                data.errors?.map(e => e.message).join(", ") ||
                "Cloudflare image generation failed.";

            return res.status(response.status || 500).json({
                success: false,
                message: errorMessage
            });
        }

        // GET GENERATED IMAGE
        const imageBase64 = data.result?.image;

        if (!imageBase64) {
            return res.status(500).json({
                success: false,
                message: "Cloudflare did not return an image."
            });
        }

        const imageUrl =
            "data:image/jpeg;base64," + imageBase64;

        return res.json({
            success: true,
            message: "AI Image Generated Successfully!",
            image: imageUrl,
            mode: "AI Image Generator",
            ratio: ratio || "1:1",
            provider: "Cloudflare Workers AI"
        });

    } catch (error) {
        console.error("AI Generation Error:", error);

        return res.status(500).json({
            success: false,
            message: error.name === "TimeoutError"
                ? "Image generation timed out. Please try again."
                : error.message || "Image generation failed."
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
    console.log("Cloudflare Workers AI Ready");
    console.log("Port: " + PORT);
    console.log("================================");
});