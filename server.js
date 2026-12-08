const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

// Home Route
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Health Check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "AI STUDIO Backend is Running!"
    });
});

// AI Generation Route
app.post("/api/generate", async (req, res) => {

    try {

        const { prompt, mode, ratio } = req.body;

        if (!prompt || !mode) {
            return res.status(400).json({
                success: false,
                message: "Prompt and mode are required."
            });
        }

        const allowedModes = [
            "AI Image Generator",
            "AI Video Generator",
            "Image to Video",
            "AI Avatar",
            "Lip Sync",
            "AI Photo Editor"
        ];

        if (!allowedModes.includes(mode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid AI generation mode."
            });
        }

        // AI Engine will be connected here.

        return res.status(501).json({
            success: false,
            message: "AI Engine is not connected yet. Backend is ready for AI integration.",
            mode: mode,
            prompt: prompt,
            ratio: ratio || "1:1"
        });

    } catch (error) {

        console.error("Generation Error:", error);

        res.status(500).json({
            success: false,
            message: "Something went wrong."
        });

    }

});

// 404 Route
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found."
    });
});

// Server Start
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log("================================");
    console.log("AI STUDIO SERVER RUNNING");
    console.log("Port: " + PORT);
    console.log("================================");
});