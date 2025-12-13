/**
 * Automated Fix Verification Script
 * 
 * Prüft ob Label Widget Typography Bug gefixt ist
 * 
 * ERWARTETE ERGEBNISSE:
 * 1. fontSize in inline styles VORHANDEN
 * 2. fontFamily in inline styles VORHANDEN
 * 3. Computed fontSize ≠ 14px (wenn Inspector geändert wurde)
 * 4. Console Logs: [LabelWidget] Props Analysis sichtbar
 */

// STEP 1: Check if app is running
async function checkAppRunning() {
    try {
        const response = await fetch('http://localhost:3000');
        if (response.ok) {
            console.log('✅ App is running at http://localhost:3000');
            return true;
        }
    } catch (error) {
        console.error('❌ App is NOT running!');
        console.log('   → Run: npm run dev');
        return false;
    }
}

// STEP 2: Browser Console Instructions
function generateBrowserTestScript() {
    return `
// === LABEL WIDGET TYPOGRAPHY FIX VERIFICATION ===
(function() {
    console.log('🔍 Verifying Typography Fix...\n');
    
    // Find Widget
    const widget = document.querySelector('[data-widget-type="label"]');
    if (!widget) {
        console.error('❌ NO Label Widget found! Add one in UI Editor first.');
        return;
    }
    
    // Find Text Span
    const span = widget.querySelector('span[data-text-container="true"]');
    if (!span) {
        console.error('❌ NO Text Span found!');
        return;
    }
    
    // Get Styles
    const inline = {
        fontSize: span.style.fontSize,
        fontFamily: span.style.fontFamily,
        fontWeight: span.style.fontWeight,
        color: span.style.color
    };
    
    const computed = window.getComputedStyle(span);
    
    // RESULTS
    console.log('📊 INLINE STYLES (style attribute):');
    console.table(inline);
    
    console.log('\\n📊 COMPUTED STYLES (rendered):');
    console.table({
        fontSize: computed.fontSize,
        fontFamily: computed.fontFamily,
        fontWeight: computed.fontWeight,
        color: computed.color
    });
    
    // VERIFICATION
    console.log('\\n🔬 VERIFICATION:');
    
    let passed = 0;
    let failed = 0;
    
    if (inline.fontSize && inline.fontSize !== '') {
        console.log('✅ fontSize in inline styles:', inline.fontSize);
        passed++;
    } else {
        console.error('❌ fontSize NOT in inline styles!');
        failed++;
    }
    
    if (inline.fontFamily && inline.fontFamily !== '') {
        console.log('✅ fontFamily in inline styles:', inline.fontFamily);
        passed++;
    } else {
        console.error('❌ fontFamily NOT in inline styles!');
        failed++;
    }
    
    if (inline.fontWeight && inline.fontWeight !== '') {
        console.log('✅ fontWeight in inline styles:', inline.fontWeight);
        passed++;
    } else {
        console.warn('⚠️  fontWeight NOT in inline styles (optional)');
    }
    
    if (inline.color && inline.color !== '') {
        console.log('✅ color in inline styles:', inline.color);
        passed++;
    } else {
        console.warn('⚠️  color NOT in inline styles (optional)');
    }
    
    // FINAL RESULT
    console.log('\\n' + '='.repeat(60));
    if (failed === 0) {
        console.log('%c✅ ALL CHECKS PASSED! Typography Fix is working!', 'color: green; font-weight: bold; font-size: 14px;');
    } else {
        console.error('❌ FIX FAILED! ' + failed + ' checks failed.');
        console.log('\\n🔧 Next Steps:');
        console.log('1. Check Console for [LabelWidget] Props Analysis');
        console.log('2. Verify widgetStyles.typography is not undefined');
        console.log('3. Check Column.tsx passes styles prop correctly');
    }
    console.log('='.repeat(60));
    
})();
`;
}

async function main() {
    console.log('🔍 LABEL WIDGET TYPOGRAPHY FIX - VERIFICATION\n');
    console.log('=' .repeat(60));
    
    // Check if app is running
    await checkAppRunning();
    
    console.log('\n📋 MANUAL VERIFICATION STEPS:\n');
    console.log('1. Open http://localhost:3000 in Browser');
    console.log('2. Add a Label Widget to UI Editor (if not present)');
    console.log('3. Select Label Widget');
    console.log('4. Open Inspector → Typography');
    console.log('5. Change fontSize to "48px"');
    console.log('6. Change fontFamily to "Arial"');
    console.log('7. Open Browser DevTools Console (F12)');
    console.log('8. Run the verification script below:\n');
    
    console.log('=' .repeat(60));
    console.log(generateBrowserTestScript());
    console.log('=' .repeat(60));
    
    console.log('\n📊 EXPECTED RESULTS:\n');
    console.log('✅ fontSize in inline styles: "48px"');
    console.log('✅ fontFamily in inline styles: "Arial"');
    console.log('✅ Computed fontSize: "48px" (text should be visibly larger)');
    console.log('✅ Computed fontFamily: "Arial"');
    console.log('✅ Console Logs: [LabelWidget] Props Analysis visible');
    
    console.log('\n🔧 IF TEST FAILS:\n');
    console.log('1. Check Console for [LabelWidget] Props Analysis logs');
    console.log('2. Check if widgetStyles.typography is undefined');
    console.log('3. Check if styles prop is being passed to LabelWidget');
    console.log('4. Check Column.tsx Line 311: styles: widgetData.styles');
    
    console.log('\n✅ Verification script ready!');
    console.log('   Copy the script above and paste into Browser Console');
}

main();
