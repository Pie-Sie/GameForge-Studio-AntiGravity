(function() {
    const LOG_SERVER_URL = "http://localhost:8080/log";

    function sendLog(level, message, trace) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
        const data = { 
            timestamp: now.toISOString(),
            timeStr: timeStr,
            level, 
            message, 
            trace: trace || "N/A" 
        };

        // FETCH statt sendBeacon (besseres Error-Handling)
        fetch(LOG_SERVER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data),
            keepalive: true // Wichtig damit Logs beim Seite-Verlassen noch rausgehen
        }).catch(err => {
            // WICHTIG: Error ausgeben, damit wir sehen wenn Server nicht läuft
            if (window.__loggerErrorShown !== true) {
                originalConsole.error("[DevLogger] ❌ Server nicht erreichbar (http://localhost:8080):", err.message);
                window.__loggerErrorShown = true; // Nur einmal anzeigen
            }
        });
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

    // Original Methoden speichern, um Rekursion zu vermeiden
    const originalConsole = {
        log: console.log,
        warn: console.warn,
        error: console.error
    };

    window.onerror = (msg, src, line, col) => { 
        sendLog("fatal", "Uncaught: " + msg, `${src}:${line}:${col}`); 
        return false; 
    };
    window.onunhandledrejection = (e) => sendLog("fatal", "Promise Rejection: " + e.reason, "Async");

    ["log", "warn", "error"].forEach(method => {
        console[method] = function(...args) {
            // 1. Original im Browser ausführen
            originalConsole[method].apply(console, args);
            
            // 2. Trace
            const err = new Error();
            const stack = err.stack ? err.stack.split("\n") : [];
            let trace = "N/A";
            for (let i = 1; i < stack.length; i++) {
                if (!stack[i].includes("client.js")) { trace = stack[i].trim(); break; }
            }

            // 3. Senden
            const msg = args.map(a => (typeof a === "object" ? safeStringify(a) : String(a))).join(" ");
            sendLog(method, msg, trace);
        };
    });
    
    // Test-Ping beim Laden (verwende originalConsole um Rekursion zu vermeiden)
    originalConsole.log("[DevTools] Logger Client wird initialisiert...");
    
    // Ping NACH kurzer Verzögerung, damit console-Override aktiv ist
    setTimeout(() => {
        sendLog("debug", "✅ Logger Client verbunden und bereit", "client.js:init");
        originalConsole.log("[DevTools] ✅ Logger aktiv und sendet an http://localhost:8080");
    }, 100);
})();