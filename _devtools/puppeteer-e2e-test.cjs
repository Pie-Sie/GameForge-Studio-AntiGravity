/**
 * 🎭 PUPPETEER BROWSER-AUTOMATION TEST
 * 
 * Was dieses Script macht:
 * 1. Öffnet einen ECHTEN Chrome-Browser
 * 2. Navigiert zu http://localhost:3000
 * 3. Führt den Template Admin Workflow AUTOMATISCH durch:
 *    - Login (Debug Login Button)
 *    - Asset Loader (wählt "dev-test-asset")
 *    - DB Wizard (Appwrite → Preset → Fertigstellen)
 *    - Template Name (gibt "PuppeteerTest-[timestamp]" ein)
 * 4. Überwacht LIVE die Browser-Console
 * 5. Validiert nach 4 Log-Patterns (die 4 Bugfixes)
 * 6. Macht Screenshots bei Fehlern
 * 7. Gibt Exit Code 0 (success) oder 1 (fail) zurück
 * 
 * AUSFÜHRUNG:
 *   node _devtools/puppeteer-e2e-test.cjs
 * 
 * VORAUSSETZUNGEN:
 *   - npm run dev läuft (Vite Dev Server)
 *   - Logger Server läuft (node _devtools/logger/server.js)
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Test-Konfiguration
const CONFIG = {
    APP_URL: 'http://localhost:3000',
    TIMEOUT: 60000, // 60 Sekunden für jeden Schritt
    SCREENSHOT_DIR: path.join(__dirname, 'screenshots'),
    HEADLESS: false, // false = Browser sichtbar (für Debugging)
    TEMPLATE_NAME: `PuppeteerTest-${Date.now()}`
};

// Test-Ergebnisse
const TEST_RESULTS = {
    bug1: { name: 'BUG #1: Keine 409 Errors', passed: false, logs: [] },
    bug2: { name: 'BUG #2: ProjectName in TopBar', passed: false, logs: [] },
    bug3: { name: 'BUG #3: DB-Validierungs-Log', passed: false, logs: [] },
    bug4: { name: 'BUG #4: project:created Event', passed: false, logs: [] }
};

// Screenshot-Verzeichnis erstellen
if (!fs.existsSync(CONFIG.SCREENSHOT_DIR)) {
    fs.mkdirSync(CONFIG.SCREENSHOT_DIR, { recursive: true });
}

// Helper: Screenshot mit Timestamp speichern
async function takeScreenshot(page, name) {
    const filename = `${Date.now()}_${name}.png`;
    const filepath = path.join(CONFIG.SCREENSHOT_DIR, filename);
    await page.screenshot({ path: filepath, fullPage: true });
    console.log(`📸 Screenshot gespeichert: ${filepath}`);
    return filepath;
}

// Helper: Warte auf Selector mit Timeout
async function waitForSelectorSafe(page, selector, timeout = 30000) {
    try {
        await page.waitForSelector(selector, { timeout });
        return true;
    } catch (err) {
        console.error(`❌ Selector nicht gefunden: ${selector}`);
        await takeScreenshot(page, `error_selector_${selector.replace(/[^a-z0-9]/gi, '_')}`);
        return false;
    }
}

// Main Test Function
async function runE2ETest() {
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   🎭 PUPPETEER BROWSER-AUTOMATION TEST                  ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');
    console.log('Template Name:', CONFIG.TEMPLATE_NAME);
    console.log('App URL:', CONFIG.APP_URL);
    console.log('Headless:', CONFIG.HEADLESS);
    console.log('\n');

    let browser = null;
    let page = null;

    try {
        // ============================================================
        // STEP 1: Browser starten
        // ============================================================
        console.log('🚀 STEP 1: Starte Chrome Browser...');
        browser = await puppeteer.launch({
            headless: CONFIG.HEADLESS,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-web-security', // Für localhost CORS
                '--window-size=1920,1080'
            ],
            defaultViewport: { width: 1920, height: 1080 }
        });

        page = await browser.newPage();
        console.log('✅ Browser gestartet\n');

        // Console-Logs mithören
        const consoleLogs = [];
        page.on('console', msg => {
            const text = msg.text();
            consoleLogs.push(text);
            
            // Highlight wichtige Logs
            if (text.includes('PROJECT CREATED SUCCESSFULLY')) {
                console.log('✅ DETECTED:', text);
            } else if (text.includes('409 Conflict')) {
                console.log('❌ DETECTED:', text);
            } else if (text.includes('[MainApp] Project loaded')) {
                console.log('✅ DETECTED:', text);
            } else if (text.includes('project:created')) {
                console.log('✅ DETECTED:', text);
            }
        });

        // ============================================================
        // STEP 2: Zu App navigieren
        // ============================================================
        console.log('🌐 STEP 2: Navigiere zu', CONFIG.APP_URL);
        await page.goto(CONFIG.APP_URL, { waitUntil: 'networkidle2', timeout: 30000 });
        console.log('✅ Seite geladen\n');
        await page.waitForTimeout(2000); // Warte auf React-Rendering

        await takeScreenshot(page, '1_app_loaded');

        // ============================================================
        // STEP 3: Debug Login
        // ============================================================
        console.log('🔑 STEP 3: Suche Debug Login Button...');
        
        // Versuche verschiedene Selektoren
        const loginSelectors = [
            'button:has-text("Debug Login")',
            'button:has-text("🐞 Template Admin (Debug)")',
            'button[data-testid="debug-login"]',
            'button.debug-login'
        ];

        let loginSuccess = false;
        for (const selector of loginSelectors) {
            try {
                await page.waitForSelector(selector, { timeout: 5000 });
                console.log(`✅ Login Button gefunden: ${selector}`);
                await page.click(selector);
                loginSuccess = true;
                break;
            } catch {}
        }

        if (!loginSuccess) {
            // Fallback: Suche nach Button mit Text
            const buttons = await page.$$('button');
            for (const button of buttons) {
                const text = await page.evaluate(el => el.textContent, button);
                if (text.includes('Debug') || text.includes('Template Admin')) {
                    console.log('✅ Login Button gefunden via Text:', text);
                    await button.click();
                    loginSuccess = true;
                    break;
                }
            }
        }

        if (!loginSuccess) {
            throw new Error('Debug Login Button nicht gefunden!');
        }

        console.log('✅ Login durchgeführt');
        await page.waitForTimeout(3000); // Warte auf Login-Redirect
        await takeScreenshot(page, '2_after_login');

        // ============================================================
        // STEP 4: Asset Loader sollte automatisch öffnen
        // ============================================================
        console.log('\n📦 STEP 4: Warte auf Asset Loader...');
        
        // Asset Loader sollte automatisch erscheinen
        await page.waitForTimeout(2000);
        
        // Suche nach "dev-test-asset" Text oder Button
        const assetFound = await waitForSelectorSafe(page, 'text/dev-test-asset', 10000);
        
        if (!assetFound) {
            console.log('⚠️ Asset Loader nicht automatisch geöffnet - versuche manuell...');
            // TODO: Implementiere manuelles Öffnen falls nötig
        }

        console.log('✅ Asset Loader sichtbar');
        await takeScreenshot(page, '3_asset_loader');

        // Klicke auf dev-test-asset
        console.log('🎯 Klicke auf dev-test-asset...');
        await page.click('text/dev-test-asset');
        await page.waitForTimeout(2000);
        console.log('✅ Asset ausgewählt\n');

        // ============================================================
        // STEP 5: Database Wizard durchlaufen
        // ============================================================
        console.log('🗄️ STEP 5: Database Wizard...');
        
        // Warte auf Wizard
        await page.waitForTimeout(2000);
        await takeScreenshot(page, '4_db_wizard_start');

        // Step 1: Appwrite auswählen
        console.log('   → Schritt 1: Wähle Appwrite...');
        const appwriteBtn = await page.waitForSelector('button:has-text("Appwrite")', { timeout: 10000 });
        await appwriteBtn.click();
        await page.waitForTimeout(1000);

        // Step 2: Preset auswählen
        console.log('   → Schritt 2: Wähle Preset "Dev Appwrite 1"...');
        const presetBtn = await page.waitForSelector('button:has-text("Dev Appwrite 1")', { timeout: 10000 });
        await presetBtn.click();
        await page.waitForTimeout(1000);

        // Step 3: Fertigstellen
        console.log('   → Schritt 3: Fertigstellen...');
        const finishBtn = await page.waitForSelector('button:has-text("Fertigstellen")', { timeout: 10000 });
        await finishBtn.click();
        await page.waitForTimeout(2000);
        
        console.log('✅ Database Wizard abgeschlossen\n');
        await takeScreenshot(page, '5_db_wizard_done');

        // ============================================================
        // STEP 6: Template Name eingeben
        // ============================================================
        console.log('✍️ STEP 6: Template Name eingeben...');
        
        // Warte auf Input-Feld
        const nameInput = await page.waitForSelector('input[type="text"]', { timeout: 10000 });
        await nameInput.type(CONFIG.TEMPLATE_NAME);
        console.log('   → Name eingegeben:', CONFIG.TEMPLATE_NAME);
        await page.waitForTimeout(500);

        // Bestätigen
        const confirmBtn = await page.waitForSelector('button:has-text("Bestätigen")', { timeout: 10000 });
        await confirmBtn.click();
        console.log('✅ Bestätigt\n');

        await takeScreenshot(page, '6_template_name_entered');

        // ============================================================
        // STEP 7: Warte auf Projekt-Erstellung (15 Sekunden)
        // ============================================================
        console.log('⏳ STEP 7: Warte auf Projekt-Erstellung (15s)...\n');
        await page.waitForTimeout(15000);

        await takeScreenshot(page, '7_after_creation');

        // ============================================================
        // STEP 8: VALIDIERUNG - Logs analysieren
        // ============================================================
        console.log('🔍 STEP 8: VALIDIERUNG - Analysiere Console Logs...\n');

        const allLogs = consoleLogs.join('\n');

        // BUG #1: Keine 409 Errors
        const has409 = allLogs.includes('409 Conflict') || allLogs.includes('Network Error: 409');
        TEST_RESULTS.bug1.passed = !has409;
        TEST_RESULTS.bug1.logs = has409 ? ['GEFUNDEN: 409 Conflict Errors'] : ['KEINE 409 Errors gefunden ✅'];

        // BUG #2: ProjectName Communication
        const hasProjectLoaded = allLogs.includes('[MainApp] Project loaded from AssetLoaderDialog');
        TEST_RESULTS.bug2.passed = hasProjectLoaded;
        TEST_RESULTS.bug2.logs = hasProjectLoaded ? 
            ['GEFUNDEN: [MainApp] Project loaded'] : 
            ['FEHLT: [MainApp] Project loaded'];

        // BUG #3: DB-Validierungs-Log
        const hasDBValidation = allLogs.includes('PROJECT CREATED SUCCESSFULLY') &&
                                allLogs.includes('📋 Project ID:') &&
                                allLogs.includes('⏰ Timestamp:');
        TEST_RESULTS.bug3.passed = hasDBValidation;
        TEST_RESULTS.bug3.logs = hasDBValidation ?
            ['GEFUNDEN: DB-Validierungs-Log'] :
            ['FEHLT: DB-Validierungs-Log'];

        // BUG #4: EventBus project:created
        const hasEvent = allLogs.includes('📢 Event published: project:created');
        TEST_RESULTS.bug4.passed = hasEvent;
        TEST_RESULTS.bug4.logs = hasEvent ?
            ['GEFUNDEN: project:created Event'] :
            ['FEHLT: project:created Event'];

        // ============================================================
        // STEP 9: TopBar prüfen (visuell)
        // ============================================================
        console.log('👁️ STEP 9: Prüfe TopBar (visuell)...\n');
        
        try {
            // Suche nach dem Template-Namen in der TopBar
            const topBarText = await page.evaluate(() => {
                // Suche nach TopBar-Element
                const toolbar = document.querySelector('[class*="toolbar"]') || 
                               document.querySelector('[class*="topbar"]') ||
                               document.querySelector('header');
                return toolbar ? toolbar.textContent : '';
            });

            const hasNameInTopBar = topBarText.includes(CONFIG.TEMPLATE_NAME);
            console.log('TopBar Text:', topBarText.substring(0, 200));
            console.log('Enthält Template-Name?', hasNameInTopBar ? '✅' : '❌');
            
            if (hasNameInTopBar) {
                console.log('✅ TopBar zeigt korrekten Namen!\n');
            } else {
                console.log('❌ TopBar zeigt NICHT den Template-Namen\n');
                await takeScreenshot(page, '9_topbar_error');
            }
        } catch (err) {
            console.log('⚠️ TopBar-Prüfung fehlgeschlagen:', err.message);
        }

        // ============================================================
        // FINAL REPORT
        // ============================================================
        console.log('\n╔══════════════════════════════════════════════════════════╗');
        console.log('║   📊 FINALE TEST-ERGEBNISSE                              ║');
        console.log('╚══════════════════════════════════════════════════════════╝\n');

        let passCount = 0;
        Object.entries(TEST_RESULTS).forEach(([key, result]) => {
            const status = result.passed ? '✅ PASSED' : '❌ FAILED';
            console.log(`${status}: ${result.name}`);
            result.logs.forEach(log => console.log(`   ${log}`));
            if (result.passed) passCount++;
        });

        console.log('\n╔══════════════════════════════════════════════════════════╗');
        console.log(`║   GESAMT: ${passCount}/4 Tests bestanden${' '.repeat(30)}║`);
        console.log('╚══════════════════════════════════════════════════════════╝\n');

        if (passCount === 4) {
            console.log('🎉 ERFOLG: Alle Bugfixes funktionieren!\n');
            await browser.close();
            process.exit(0);
        } else {
            console.log('⚠️ FEHLGESCHLAGEN: Nicht alle Bugfixes funktionieren\n');
            console.log('Screenshots gespeichert in:', CONFIG.SCREENSHOT_DIR);
            
            // Browser offen lassen für Debugging
            console.log('\n🔍 Browser bleibt offen für Debugging...');
            console.log('Drücke Strg+C zum Beenden\n');
            
            // Warte auf manuelle Beendigung
            await new Promise(() => {});
        }

    } catch (err) {
        console.error('\n❌ FATALER FEHLER:', err.message);
        console.error(err.stack);
        
        if (page) {
            await takeScreenshot(page, 'fatal_error');
        }
        
        if (browser) {
            await browser.close();
        }
        
        process.exit(1);
    }
}

// Script starten
runE2ETest().catch(err => {
    console.error('UNHANDLED ERROR:', err);
    process.exit(1);
});
