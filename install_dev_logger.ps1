# Integrations-Script V3 (Fix für ES-Modules "require is not defined")
$ErrorActionPreference = "Stop"

Write-Host "--- Integriere Dev-Logger V3 (ESM Mode) ---" -ForegroundColor Cyan

# 1. Erstelle isolierten Ordner
$devDir = "_devtools/logger"
if (-not (Test-Path $devDir)) {
    New-Item -ItemType Directory -Force -Path $devDir | Out-Null
}

# 2. Abhängigkeiten prüfen (express + cors)
Write-Host "Prüfe Abhängigkeiten..." -ForegroundColor Yellow
if (-not (Test-Path "package.json")) { npm init -y | Out-Null }
npm list express cors --depth=0 > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    npm install express cors --save-dev | Out-Null
}

# 3. Erstelle SERVER.JS (JETZT MIT MODERNEM ESM IMPORT)
$serverPath = Join-Path $devDir "server.js"
$serverCode = '@
import express from "express";
import fs from "fs";
import path from "path";
import cors from "cors"; 
import { fileURLToPath } from "url";

// Fix für __dirname in ES-Modulen
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8080; 
const LOG_FILE_PATH = path.join(__dirname, "console.log");

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.text({ limit: "10mb" }));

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
        
        // In Datei schreiben
        const fileLine = `${location.padEnd(25)} | [${level}] ${logEntry.message}\n`;
        fs.appendFileSync(LOG_FILE_PATH, fileLine);

        // Ins Terminal schreiben
        const color = colors[logEntry.level] || colors.reset;
        console.log(`${color}[${level}] ${location}: ${logEntry.message}${colors.reset}`);

    } catch (e) { console.error(e); }
    res.status(204).send();
});

// Logfile Reset beim Start
try { fs.writeFileSync(LOG_FILE_PATH, ""); } catch (e) {}

app.listen(PORT, () => {
    console.log(colors.debug + `\n--- LOG-SERVER BEREIT auf Port ${PORT} (ESM Mode) ---` + colors.reset);
    console.log(`Log-Datei: ${LOG_FILE_PATH}`);
});
@'
Set-Content -Path $serverPath -Value $serverCode -Encoding UTF8

# 4. Erstelle CLIENT.JS (Unverändert, Client läuft im Browser)
$clientPath = Join-Path $devDir "client.js"
$clientCode = '@
(function() {
    const LOG_SERVER_URL = "http://localhost:8080/log";

    function sendLog(level, message, trace) {
        const data = { timestamp: new Date().toISOString(), level, message, trace: trace || "N/A" };
        navigator.sendBeacon(LOG_SERVER_URL, new Blob([JSON.stringify(data)], {type : "application/json"}));
    }

    const safeStringify = (obj) => {
        const seen = new WeakSet();
        return JSON.stringify(obj, (k, v) => {
            if (typeof v === "object" && v !== null) {
                if (seen.has(v)) return "[Circular]";
                seen.add(v);
            }
            return v;
        });
    };

    window.onerror = (msg, src, line, col) => { 
        sendLog("fatal", "Uncaught: " + msg, `${src}:${line}:${col}`); 
        return false; 
    };
    window.onunhandledrejection = (e) => sendLog("fatal", "Promise Rejection: " + e.reason, "Async");

    ["log", "warn", "error"].forEach(method => {
        const original = console[method];
        console[method] = function(...args) {
            original.apply(console, args);
            const err = new Error();
            const stack = err.stack ? err.stack.split("\n") : [];
            let trace = "N/A";
            for (let i = 1; i < stack.length; i++) {
                if (!stack[i].includes("client.js")) { trace = stack[i].trim(); break; }
            }
            const msg = args.map(a => (typeof a === "object" ? safeStringify(a) : String(a))).join(" ");
            sendLog(method, msg, trace);
        };
    });
    console.log("[DevTools] Logger verbunden mit " + LOG_SERVER_URL);
})();
@'
Set-Content -Path $clientPath -Value $clientCode -Encoding UTF8

Write-Host "--- Installation V3 (ESM) erfolgreich! ---" -ForegroundColor Green
Write-Host "Starten Sie den Server jetzt:"
Write-Host "node _devtools/logger/server.js" -ForegroundColor Cyan