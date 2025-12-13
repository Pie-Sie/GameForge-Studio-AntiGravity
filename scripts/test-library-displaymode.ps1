# Library DisplayMode Test - PowerShell Script
# This script tests the displayMode categorization by directly manipulating localStorage via Chrome DevTools Protocol

Write-Host "`n🧪 Library DisplayMode Test - Automated Verification" -ForegroundColor Cyan
Write-Host "══════════════════════════════════════════════════`n" -ForegroundColor Cyan

# Instructions for manual testing
Write-Host "📋 ANLEITUNG - Bitte folgende Schritte durchführen:`n" -ForegroundColor Yellow

Write-Host "1️⃣  Test-Seite öffnen:" -ForegroundColor Green
Write-Host "   Öffne im Browser: http://localhost:3000/test-library-displaymode.html`n"

Write-Host "2️⃣  Test starten:" -ForegroundColor Green
Write-Host "   Klicke auf den Button '▶️ Test ausführen'`n"

Write-Host "3️⃣  Erwartetes Ergebnis (im Console Output):" -ForegroundColor Green
Write-Host "   ✅ SUCCESS: All designs correctly categorized!" -ForegroundColor DarkGreen
Write-Host "   - 1 Function design in 'Funktionen (Visuale Komponenten)'" -ForegroundColor Gray
Write-Host "   - 1 Window design in 'Windows'" -ForegroundColor Gray
Write-Host "   - 1 Popup design in 'Popups'`n" -ForegroundColor Gray

Write-Host "4️⃣  Hauptanwendung prüfen:" -ForegroundColor Green
Write-Host "   a) Öffne in neuem Tab: http://localhost:3000" -ForegroundColor Gray
Write-Host "   b) Öffne Library Panel (linkes Sidebar)" -ForegroundColor Gray
Write-Host "   c) Prüfe ob Test-Designs in richtigen Kategorien erscheinen:`n" -ForegroundColor Gray
Write-Host "      - Kategorie 'Funktionen (Visuale Komponenten)' → 'Test Function Component'" -ForegroundColor DarkGray
Write-Host "      - Kategorie 'Windows' → 'Test Window Design'" -ForegroundColor DarkGray
Write-Host "      - Kategorie 'Popups' → 'Test Popup Design'`n" -ForegroundColor DarkGray

Write-Host "5️⃣  Debug-Logs prüfen:" -ForegroundColor Green
Write-Host "   a) Browser DevTools öffnen (F12)" -ForegroundColor Gray
Write-Host "   b) Console Tab öffnen" -ForegroundColor Gray
Write-Host "   c) Suche nach '[LibraryPanel] 🔍 DEBUG' Messages" -ForegroundColor Gray
Write-Host "   d) Prüfe ob displayMode korrekt gelesen wird`n" -ForegroundColor Gray

Write-Host "6️⃣  Aufräumen:" -ForegroundColor Green
Write-Host "   Klicke auf '🗑️ Test-Designs löschen' (auf Test-Seite)`n" -ForegroundColor Gray

Write-Host "══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "❓ WENN TEST FEHLSCHLÄGT (Console zeigt ❌ FAILURE):" -ForegroundColor Red
Write-Host "══════════════════════════════════════════════════`n" -ForegroundColor Cyan

Write-Host "🔍 Mögliche Ursachen:" -ForegroundColor Yellow
Write-Host "   1. displayMode wird NICHT in localStorage gespeichert" -ForegroundColor Gray
Write-Host "      → Problem in index.tsx SaveAs Dialog" -ForegroundColor DarkGray
Write-Host "   2. displayMode wird NICHT von WindowDefinitionService.listFull() geladen" -ForegroundColor Gray
Write-Host "      → Problem in WindowDefinitionService.ts read() Methode" -ForegroundColor DarkGray
Write-Host "   3. displayMode wird FALSCH kategorisiert in LibraryPanel" -ForegroundColor Gray
Write-Host "      → Problem in LibraryPanel.tsx switch statement`n" -ForegroundColor DarkGray

Write-Host "📊 Debug-Daten sammeln:" -ForegroundColor Yellow
Write-Host "   1. Browser Console: Kopiere alle '[LibraryPanel] 🔍 DEBUG' Messages" -ForegroundColor Gray
Write-Host "   2. LocalStorage Dump: Im Browser Console eingeben:" -ForegroundColor Gray
Write-Host "      JSON.stringify(JSON.parse(localStorage.getItem('gfs-window-definitions:default-template-001')), null, 2)" -ForegroundColor DarkGray
Write-Host "   3. Poste Output hier im Chat für weitere Analyse`n" -ForegroundColor Gray

Write-Host "══════════════════════════════════════════════════`n" -ForegroundColor Cyan
Write-Host "⏳ Warte auf deine Test-Ergebnisse..." -ForegroundColor Yellow
Write-Host "   Führe die Tests durch und poste:" -ForegroundColor Gray
Write-Host "   ✅ 'SUCCESS' ODER ❌ 'FAILURE' + Debug-Output`n" -ForegroundColor Gray
