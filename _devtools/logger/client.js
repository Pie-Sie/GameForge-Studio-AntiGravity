(function() {
    const LOG_SERVER_URL = "http://localhost:8080/log";
    const CLEAR_LOG_URL = "http://localhost:8080/clear";

    // CLEAR LOG ON PAGE LOAD
    fetch(CLEAR_LOG_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'page_reload', timestamp: new Date().toISOString() })
    }).catch(() => { /* Server might not be running */ });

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
        log: console.log.bind(console),
        warn: console.warn.bind(console),
        error: console.error.bind(console)
    };

    // Override SOFORT (synchron)
    ["log", "warn", "error"].forEach(method => {
        console[method] = function(...args) {
            // 1. Original im Browser ausführen
            originalConsole[method](...args);
            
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

    window.onerror = (msg, src, line, col, error) => { 
        const errorMsg = error && error.stack ? error.stack : msg;
        sendLog("fatal", "Uncaught: " + errorMsg, `${src}:${line}:${col}`); 
        return false; 
    };
    window.onunhandledrejection = (e) => {
        const reason = e.reason && e.reason.stack ? e.reason.stack : String(e.reason);
        sendLog("fatal", "Promise Rejection: " + reason, "Async");
    };

    // Capture script loading errors (like 500 Internal Server Error)
    window.addEventListener('error', (event) => {
        if (event.target && (event.target.tagName === 'SCRIPT' || event.target.tagName === 'LINK')) {
            const src = event.target.src || event.target.href || 'unknown';
            sendLog("error", `Resource Load Error: ${src}`, "ResourceLoader");
        }
    }, true); // Use capture phase to catch resource errors

    // NETWORK ERROR LOGGING (fängt 401, 404, 500 etc. ab)
    const originalFetch = window.fetch;
    window.fetch = function(...args) {
        const url = typeof args[0] === 'string' ? args[0] : args[0].url;
        return originalFetch.apply(this, args).then(response => {
            if (!response.ok) {
                // Ignore 401 on /account (expected when not logged in)
                if (response.status === 401 && url.includes('/v1/account')) {
                    return response;
                }
                // Ignore 409 on /attributes/ (expected when attributes already exist)
                if (response.status === 409 && url.includes('/attributes/')) {
                    return response;
                }
                sendLog("error", `Network Error: ${response.status} ${response.statusText} - ${url}`, "fetch");
            }
            return response;
        }).catch(err => {
            sendLog("error", `Network Failed: ${err.message} - ${url}`, "fetch");
            throw err;
        });
    };

    // XMLHttpRequest logging
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this._url = url;
        this._method = method;
        return originalXHROpen.apply(this, [method, url, ...rest]);
    };
    XMLHttpRequest.prototype.send = function(...args) {
        this.addEventListener('load', function() {
            if (this.status >= 400) {
                // Ignore 401 on /account (expected when not logged in)
                if (this.status === 401 && this._url.includes('/v1/account')) {
                    return;
                }
                // Ignore 409 on /attributes/ (expected when attributes already exist)
                if (this.status === 409 && this._url.includes('/attributes/')) {
                    return;
                }
                sendLog("error", `XHR Error: ${this.status} ${this.statusText} - ${this._method} ${this._url}`, "XHR");
            }
        });
        this.addEventListener('error', function() {
            sendLog("error", `XHR Failed: ${this._method} ${this._url}`, "XHR");
        });
        return originalXHRSend.apply(this, args);
    };
    
    // Test-Ping beim Laden (verwende originalConsole um Rekursion zu vermeiden)
    originalConsole.log("[DevTools] Logger Client wird initialisiert...");
    
    // Ping NACH kurzer Verzögerung, damit console-Override aktiv ist
    setTimeout(() => {
        sendLog("debug", "✅ Logger Client verbunden und bereit", "client.js:init");
        originalConsole.log("[DevTools] ✅ Logger aktiv und sendet an http://localhost:8080");
    }, 200);
})();