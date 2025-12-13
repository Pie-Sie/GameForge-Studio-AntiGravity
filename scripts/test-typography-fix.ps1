# PowerShell Script: Automated Label Widget Typography Fix Test
# Opens browser and displays test instructions

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "🔍 LABEL WIDGET TYPOGRAPHY FIX - AUTOMATED TEST" -ForegroundColor Cyan
Write-Host "============================================================`n" -ForegroundColor Cyan

# Step 1: Check if app is running
Write-Host "📊 Step 1: Checking if Dev Server is running..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -ErrorAction Stop
    Write-Host "✅ Dev Server is running!`n" -ForegroundColor Green
} catch {
    Write-Host "❌ Dev Server NOT running!" -ForegroundColor Red
    Write-Host "   → Starting Dev Server..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\OneDrive\Apps\GameForge-Studio; npm run dev"
    Write-Host "   → Waiting 15 seconds for server to start..." -ForegroundColor Yellow
    Start-Sleep -Seconds 15
}

# Step 2: Open browser
Write-Host "🌐 Step 2: Opening Browser..." -ForegroundColor Yellow
Start-Process "http://localhost:3000"
Start-Sleep -Seconds 3

# Step 3: Display test instructions
Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "📋 MANUAL TEST INSTRUCTIONS" -ForegroundColor Cyan
Write-Host "============================================================`n" -ForegroundColor Cyan

Write-Host "1️⃣  ADD LABEL WIDGET:" -ForegroundColor White
Write-Host "   → Click 'Add Widget' in UI Editor" -ForegroundColor Gray
Write-Host "   → Select 'Label Widget'" -ForegroundColor Gray
Write-Host "   → Widget should appear with default text`n" -ForegroundColor Gray

Write-Host "2️⃣  OPEN INSPECTOR:" -ForegroundColor White
Write-Host "   → Click on Label Widget to select it" -ForegroundColor Gray
Write-Host "   → Inspector panel opens on right side`n" -ForegroundColor Gray

Write-Host "3️⃣  CHANGE TYPOGRAPHY:" -ForegroundColor White
Write-Host "   → Scroll to 'Typography' section" -ForegroundColor Gray
Write-Host "   → Set fontSize: 48px" -ForegroundColor Gray
Write-Host "   → Set fontFamily: Arial" -ForegroundColor Gray
Write-Host "   → Set color: #FF0000 (red)`n" -ForegroundColor Gray

Write-Host "4️⃣  VERIFY VISUAL CHANGE:" -ForegroundColor White
Write-Host "   ✅ Text should be LARGER (48px)" -ForegroundColor Green
Write-Host "   ✅ Text should use ARIAL font" -ForegroundColor Green
Write-Host "   ✅ Text should be RED color`n" -ForegroundColor Green

Write-Host "5️⃣  OPEN BROWSER DEVTOOLS (F12):" -ForegroundColor White
Write-Host "   → Press F12 to open DevTools" -ForegroundColor Gray
Write-Host "   → Go to 'Console' tab`n" -ForegroundColor Gray

Write-Host "6️⃣  RUN VERIFICATION SCRIPT:" -ForegroundColor White
Write-Host "   → Copy the script below" -ForegroundColor Gray
Write-Host "   → Paste into Console and press Enter`n" -ForegroundColor Gray

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "COPY THIS SCRIPT TO BROWSER CONSOLE:" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Cyan

$script = @"
// === LABEL WIDGET TYPOGRAPHY FIX VERIFICATION ===
(function() {
    console.log('🔍 Verifying Typography Fix...\n');
    
    const widget = document.querySelector('[data-widget-type="label"]');
    if (!widget) {
        console.error('❌ NO Label Widget found!');
        return;
    }
    
    const span = widget.querySelector('span[data-text-container="true"]');
    if (!span) {
        console.error('❌ NO Text Span found!');
        return;
    }
    
    const inline = {
        fontSize: span.style.fontSize || 'NOT SET ❌',
        fontFamily: span.style.fontFamily || 'NOT SET ❌',
        color: span.style.color || 'NOT SET ❌'
    };
    
    const computed = window.getComputedStyle(span);
    
    console.log('📊 INLINE STYLES:');
    console.table(inline);
    
    console.log('\n📊 COMPUTED STYLES:');
    console.table({
        fontSize: computed.fontSize,
        fontFamily: computed.fontFamily,
        color: computed.color
    });
    
    console.log('\n🔬 VERIFICATION:');
    let passed = 0, failed = 0;
    
    if (inline.fontSize && inline.fontSize !== 'NOT SET ❌') {
        console.log('✅ fontSize in inline styles:', inline.fontSize);
        passed++;
    } else {
        console.error('❌ fontSize NOT in inline styles!');
        failed++;
    }
    
    if (inline.fontFamily && inline.fontFamily !== 'NOT SET ❌') {
        console.log('✅ fontFamily in inline styles:', inline.fontFamily);
        passed++;
    } else {
        console.error('❌ fontFamily NOT in inline styles!');
        failed++;
    }
    
    if (inline.color && inline.color !== 'NOT SET ❌') {
        console.log('✅ color in inline styles:', inline.color);
        passed++;
    } else {
        console.error('❌ color NOT in inline styles!');
        failed++;
    }
    
    console.log('\n' + '='.repeat(60));
    if (failed === 0) {
        console.log('%c✅ ALL CHECKS PASSED! Fix is working!', 'color: green; font-weight: bold; font-size: 16px;');
    } else {
        console.error('❌ FIX FAILED! ' + failed + ' checks failed.');
    }
    console.log('='.repeat(60));
})();
"@

Write-Host $script -ForegroundColor White

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "📊 EXPECTED RESULTS:" -ForegroundColor Yellow
Write-Host "============================================================`n" -ForegroundColor Cyan

Write-Host "✅ fontSize in inline styles: '48px'" -ForegroundColor Green
Write-Host "✅ fontFamily in inline styles: 'Arial'" -ForegroundColor Green
Write-Host "✅ color in inline styles: 'rgb(255, 0, 0)'" -ForegroundColor Green
Write-Host "✅ Computed fontSize: '48px'" -ForegroundColor Green
Write-Host "✅ ALL CHECKS PASSED!" -ForegroundColor Green

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "🔧 IF TEST FAILS:" -ForegroundColor Red
Write-Host "============================================================`n" -ForegroundColor Cyan

Write-Host "1. Check Console for [LabelWidget] Props Analysis" -ForegroundColor Gray
Write-Host "2. Check if widgetStyles.typography is undefined" -ForegroundColor Gray
Write-Host "3. Clear browser cache and reload (Ctrl+Shift+R)" -ForegroundColor Gray
Write-Host "4. Check Anwendungsarchitektur.json for data flow" -ForegroundColor Gray

Write-Host "`n✅ Test script ready! Waiting for your results...`n" -ForegroundColor Green

# Keep window open
Read-Host "Press Enter to close this window"
