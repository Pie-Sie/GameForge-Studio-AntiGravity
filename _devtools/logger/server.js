import express from "express";
import fs from "fs";
import path from "path";
import cors from "cors"; 
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8080; 
const LOG_FILE_PATH = path.join(__dirname, "console.log");

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.text({ limit: "10mb" }));

// WICHTIG: Erlaubt das Laden der client.js direkt von diesem Server
app.use(express.static(__dirname));

const colors = { reset: "\x1b[0m", log: "\x1b[32m", warn: "\x1b[33m", error: "\x1b[31m", fatal: "\x1b[35m", debug: "\x1b[36m" };

app.post("/log", (req, res) => {
    try {
        let logEntry = req.body;
        if (typeof logEntry === "string") {
            try { logEntry = JSON.parse(logEntry); } catch (e) {}
        }

        let location = "";
        if (logEntry.trace && logEntry.trace !== "N/A") {
             const match = logEntry.trace.match(/([^\/]+\.(js|html|ts|vue|jsx):\d+(?::\d+)?)/);
             location = match ? match[1] : "script";
        }

        const level = (logEntry.level || "INFO").toUpperCase();
        const timeStr = logEntry.timeStr || new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const fileLine = `[${timeStr}] ${location.padEnd(25)} | [${level}] ${logEntry.message}\n`;
        fs.appendFileSync(LOG_FILE_PATH, fileLine);

        const color = colors[logEntry.level] || colors.reset;
        console.log(`${color}[${timeStr}] [${level}] ${location}: ${logEntry.message}${colors.reset}`);

    } catch (e) { console.error(e); }
    res.status(204).send();
});

// CLEAR LOG ENDPOINT - wird bei jedem Page Reload aufgerufen
app.post("/clear", (req, res) => {
    try {
        const timestamp = new Date().toISOString();
        fs.writeFileSync(LOG_FILE_PATH, `--- LOG CLEARED AT ${timestamp} (Page Reload) ---\n`);
        console.log(colors.warn + `\n--- LOG CLEARED (Page Reload at ${timestamp}) ---\n` + colors.reset);
    } catch (e) { 
        console.error("Failed to clear log:", e); 
    }
    res.status(204).send();
});

try { fs.writeFileSync(LOG_FILE_PATH, ""); } catch (e) {}

app.listen(PORT, () => {
    console.log(colors.debug + `\n--- LOG-SERVER BEREIT auf Port ${PORT} (ESM Mode) ---` + colors.reset);
    console.log(`Script-URL: http://localhost:${PORT}/client.js`);
});