/**
 * [TEST] Automatisiertes Import-Testskript für Custom Widget Packages
 * Führt Import mit Testpaket durch und gibt Ergebnis als [SUCCESS]/[FAILURE] Log aus
 * 
 * HINWEIS: localStorage Mock für Node.js Test-Environment
 */
import { AssetImportService } from '../src/core/services/AssetImportService.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock localStorage für Node.js Environment
const localStorageMock: Record<string, string> = {};
(global as any).localStorage = {
  getItem: (key: string) => localStorageMock[key] || null,
  setItem: (key: string, value: string) => { localStorageMock[key] = value; },
  removeItem: (key: string) => { delete localStorageMock[key]; },
  clear: () => { Object.keys(localStorageMock).forEach(k => delete localStorageMock[k]); }
};

async function run() {
  console.log('[TEST] Starte automatisierten Import-Test...\n');
  
  const testZipPath = path.resolve(__dirname, 'test-assets', 'TestWidget.zip');
  if (!fs.existsSync(testZipPath)) {
    console.log('[FAILURE] Testpaket nicht gefunden:', testZipPath);
    process.exit(1);
  }
  
  // Test 1: Import OHNE projectId (nur Validierung)
  console.log('[TEST] Test 1: Import ohne projectId (Validierung only)...');
  const zipData = fs.readFileSync(testZipPath);
  const result1 = await AssetImportService.importZipPackage(zipData.buffer);
  
  if (!result1.success) {
    console.log('[FAILURE] Test 1 fehlgeschlagen:', result1.errors);
    process.exit(2);
  }
  console.log('[SUCCESS] Test 1: Validierung erfolgreich');
  console.log('  - Widget Name:', result1.details.manifest.name);
  console.log('  - Version:', result1.details.manifest.version);
  console.log('  - Display Mode:', result1.details.manifest.displayMode);
  console.log('  - Author:', result1.details.manifest.author);
  console.log('');
  
  // Test 2: Import MIT projectId (Registry Integration)
  console.log('[TEST] Test 2: Import mit projectId (Registry Integration)...');
  const testProjectId = 'test-project-' + Date.now();
  const result2 = await AssetImportService.importZipPackage(zipData.buffer, testProjectId);
  
  if (!result2.success) {
    console.log('[FAILURE] Test 2 fehlgeschlagen:', result2.errors);
    process.exit(3);
  }
  
  if (!result2.imported || !result2.imported.designId) {
    console.log('[FAILURE] Test 2: Registry Integration fehlgeschlagen (keine designId)');
    process.exit(4);
  }
  
  console.log('[SUCCESS] Test 2: Registry Integration erfolgreich');
  console.log('  - Design ID:', result2.imported.designId);
  console.log('  - Design Name:', result2.imported.designName);
  console.log('  - Projekt ID:', testProjectId);
  console.log('');
  
  // Test 3: Verifiziere dass Design in WindowDefinitionService gespeichert wurde
  console.log('[TEST] Test 3: Verifiziere WindowDefinitionService...');
  const { WindowDefinitionService } = await import('../src/core/services/WindowDefinitionService.js');
  const savedDesign = await WindowDefinitionService.getInstance().get(testProjectId, result2.imported.designId);
  
  if (!savedDesign) {
    console.log('[FAILURE] Test 3: Design nicht in WindowDefinitionService gefunden');
    process.exit(5);
  }
  
  console.log('[SUCCESS] Test 3: Design erfolgreich gespeichert und abrufbar');
  console.log('  - Gespeicherter Name:', savedDesign.name);
  console.log('  - Display Mode:', savedDesign.displayMode);
  console.log('  - Custom Widget Info:', savedDesign.customWidget);
  console.log('');
  
  console.log('='.repeat(60));
  console.log('[SUCCESS] Alle Tests bestanden!');
  console.log('='.repeat(60));
  console.log('✅ Validierung: OK');
  console.log('✅ Registry Integration: OK');
  console.log('✅ WindowDefinitionService: OK');
  console.log('');
  console.log('Import-Funktion ist vollständig funktionsfähig!');
  
  process.exit(0);
}

run();
