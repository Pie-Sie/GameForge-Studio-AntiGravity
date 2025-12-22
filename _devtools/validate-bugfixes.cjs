/**
 * AUTOMATED BUGFIX VALIDATION TEST
 * Tests all 4 bug fixes with actual workflow execution
 */
const sdk = require('node-appwrite');
const fs = require('fs');
const path = require('path');

const ENDPOINT = 'http://72.60.34.15/v1';
const PROJECT_ID = '690af549003ce1ecac70';
const TEST_EMAIL = 'template-admin@test.local';
const TEST_PASSWORD = 'SecurePass123!';
const GAMEFORGE_DB = '693495690036682201fb';

const client = new sdk.Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const account = new sdk.Account(client);
const databases = new sdk.Databases(client);

const CONSOLE_LOG = path.join(__dirname, 'logger', 'console.log');

// Helper: Read last N lines from console.log
function readLastNLines(n = 200) {
    if (!fs.existsSync(CONSOLE_LOG)) return '';
    const content = fs.readFileSync(CONSOLE_LOG, 'utf8');
    const lines = content.split('\n');
    return lines.slice(-n).join('\n');
}

// Helper: Wait for specific log entry
async function waitForLog(pattern, timeout = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        const logs = readLastNLines(300);
        if (pattern instanceof RegExp ? pattern.test(logs) : logs.includes(pattern)) {
            return true;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    return false;
}

// Helper: Extract value from log
function extractFromLog(pattern) {
    const logs = readLastNLines(300);
    const match = logs.match(pattern);
    return match ? match[1] : null;
}

async function runTests() {
    console.log('\n🧪 AUTOMATED BUGFIX VALIDATION STARTING...\n');
    console.log('═══════════════════════════════════════════════════════');
    
    let session = null;
    let testProjectId = null;
    const testResults = {
        bug1: { name: 'BUG #1: 409 Conflict Errors gefiltert', passed: false },
        bug2: { name: 'BUG #2: ProjectName in TopBar', passed: false },
        bug3: { name: 'BUG #3: DB-Validierungs-Log', passed: false },
        bug4: { name: 'BUG #4: Template Manager Refresh', passed: false }
    };

    try {
        // ============================================================
        // TEST 1: Login als Template Admin
        // ============================================================
        console.log('\n📋 TEST STEP 1: Login als Template Admin...');
        
        try {
            await account.deleteSession('current').catch(() => {});
        } catch {}
        
        session = await account.createEmailPasswordSession(TEST_EMAIL, TEST_PASSWORD);
        console.log('✅ Login erfolgreich:', session.userId);
        
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // ============================================================
        // TEST 2: Template instantiation simulieren
        // ============================================================
        console.log('\n📋 TEST STEP 2: Warte auf Template Instantiation Logs...');
        console.log('   (Browser muss manuell: Asset Loader → DB Wizard → Template Name eingeben)');
        console.log('   Warte 60 Sekunden auf Benutzer-Aktion...\n');
        
        // Warte auf Project Creation Log
        const foundCreation = await waitForLog('PROJECT CREATED SUCCESSFULLY', 60000);
        
        if (!foundCreation) {
            console.log('❌ TIMEOUT: Keine Project Creation gefunden');
            console.log('   User muss manuell: Asset Loader öffnen → Template erstellen');
            throw new Error('Manual action required - no project creation detected');
        }
        
        console.log('✅ Project Creation Log gefunden!');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // ============================================================
        // VALIDATION: BUG #1 - Keine 409 Errors
        // ============================================================
        console.log('\n🔍 VALIDIERE BUG #1: 409 Conflict Errors...');
        const logs = readLastNLines(500);
        const has409Errors = logs.includes('409 Conflict') || logs.includes('Network Error: 409');
        
        if (!has409Errors) {
            console.log('✅ BUG #1 FIXED: Keine 409 Errors im Log');
            testResults.bug1.passed = true;
        } else {
            console.log('❌ BUG #1 FAILED: 409 Errors noch sichtbar');
        }
        
        // ============================================================
        // VALIDATION: BUG #3 - DB-Validierungs-Log
        // ============================================================
        console.log('\n🔍 VALIDIERE BUG #3: DB-Validierungs-Log...');
        const hasValidationLog = logs.includes('✅ PROJECT CREATED SUCCESSFULLY') &&
                                 logs.includes('📋 Project ID:') &&
                                 logs.includes('📝 Template Name:') &&
                                 logs.includes('⏰ Timestamp:');
        
        if (hasValidationLog) {
            console.log('✅ BUG #3 FIXED: DB-Validierungs-Log vorhanden');
            testResults.bug3.passed = true;
            
            // Extract Project ID
            const projectIdMatch = logs.match(/📋 Project ID: ([a-z0-9]+)/);
            if (projectIdMatch) {
                testProjectId = projectIdMatch[1];
                console.log('   Project ID:', testProjectId);
            }
        } else {
            console.log('❌ BUG #3 FAILED: DB-Validierungs-Log fehlt');
            console.log('   Erwartet: ✅ PROJECT CREATED SUCCESSFULLY');
        }
        
        // ============================================================
        // VALIDATION: BUG #2 - ProjectName Communication
        // ============================================================
        console.log('\n🔍 VALIDIERE BUG #2: ProjectName Communication...');
        const hasProjectLoaded = logs.includes('[MainApp] Project loaded from AssetLoaderDialog:');
        
        if (hasProjectLoaded) {
            console.log('✅ BUG #2 FIXED: onProjectLoaded callback wurde aufgerufen');
            testResults.bug2.passed = true;
        } else {
            console.log('❌ BUG #2 FAILED: onProjectLoaded callback nicht gefunden');
        }
        
        // ============================================================
        // VALIDATION: BUG #4 - Template Manager Event
        // ============================================================
        console.log('\n🔍 VALIDIERE BUG #4: Template Manager Event...');
        const hasEventPublished = logs.includes('📢 Event published: project:created');
        const hasEventReceived = logs.includes('[TemplateManager] 📢 Event received: project:created');
        
        if (hasEventPublished) {
            console.log('✅ Event published: project:created');
            testResults.bug4.passed = true;
        } else {
            console.log('❌ Event published fehlt');
        }
        
        if (hasEventReceived) {
            console.log('✅ Template Manager empfing Event');
        } else {
            console.log('⚠️  Template Manager empfing Event nicht (muss geöffnet sein)');
        }
        
        // ============================================================
        // DATABASE VERIFICATION
        // ============================================================
        if (testProjectId) {
            console.log('\n🗄️  DATENBANK-VERIFIKATION...');
            try {
                // Try TA's private DB first
                const taConfig = JSON.parse(fs.readFileSync(
                    path.join(__dirname, '..', 'src', 'core', 'services', 'database-configs.json'),
                    'utf8'
                )).find(c => c.name === 'Dev Appwrite 1');
                
                if (taConfig) {
                    const taClient = new sdk.Client()
                        .setEndpoint(taConfig.credentials.endpoint)
                        .setProject(taConfig.credentials.projectId)
                        .setKey(taConfig.credentials.apiKey);
                    const taDb = new sdk.Databases(taClient);
                    
                    const project = await taDb.getDocument(
                        taConfig.credentials.databaseId,
                        'projects',
                        testProjectId
                    );
                    console.log('✅ Projekt in TA-DB gefunden:', project.name);
                    console.log('   Template:', project.templateId);
                }
            } catch (dbErr) {
                console.log('⚠️  DB-Verifikation fehlgeschlagen:', dbErr.message);
            }
        }
        
    } catch (err) {
        console.error('\n❌ TEST FEHLER:', err.message);
    } finally {
        // Cleanup
        try {
            if (session) {
                await account.deleteSession('current');
            }
        } catch {}
        
        // ============================================================
        // FINAL REPORT
        // ============================================================
        console.log('\n═══════════════════════════════════════════════════════');
        console.log('📊 TEST RESULTS:');
        console.log('═══════════════════════════════════════════════════════\n');
        
        let passCount = 0;
        Object.entries(testResults).forEach(([key, result]) => {
            const status = result.passed ? '✅ PASSED' : '❌ FAILED';
            console.log(`${status}: ${result.name}`);
            if (result.passed) passCount++;
        });
        
        console.log('\n═══════════════════════════════════════════════════════');
        console.log(`GESAMT: ${passCount}/4 Tests bestanden`);
        console.log('═══════════════════════════════════════════════════════\n');
        
        if (passCount === 4) {
            console.log('🎉 ALLE BUGFIXES VALIDIERT!');
        } else {
            console.log('⚠️  EINIGE BUGFIXES FEHLGESCHLAGEN - Logs prüfen!');
        }
        
        // Print relevant log excerpt
        console.log('\n📄 RELEVANTE LOG-AUSZÜGE:\n');
        const relevantLogs = readLastNLines(100);
        console.log(relevantLogs);
    }
}

runTests().catch(err => {
    console.error('FATAL ERROR:', err);
    process.exit(1);
});
