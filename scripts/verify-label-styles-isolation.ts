/**
 * Verifikation: Label Widget Style Isolation
 * 
 * Prüft ob Border/BoxShadow/Background NICHT an Column vererbt werden.
 * 
 * TEST CASES:
 * 1. Label Widget mit Border: Border nur auf <span>, NICHT auf <div>
 * 2. Label Widget mit BoxShadow: Shadow nur auf <span>, NICHT auf <div>
 * 3. Label Widget mit Background: Background nur auf <span>, NICHT auf <div>
 * 4. Column Element: KEINE Border/Shadow/Background Properties
 * 
 * ERWARTETES ERGEBNIS:
 * - <div style="..."> (Container): NUR layout properties (flex, justifyContent, alignItems, width, height, padding, margin)
 * - <span style="..."> (Inner): border, boxShadow, backgroundColor, textGradient, textShadow
 * - Column (.column): KEINE border/boxShadow/background properties
 */

console.log('=== LABEL WIDGET STYLE ISOLATION VERIFICATION ===\n');

// Prüfe ob Label Widget im DOM existiert
const labelWidgets = document.querySelectorAll('[data-widget-id]');
console.log(`Gefundene Widgets: ${labelWidgets.length}`);

if (labelWidgets.length === 0) {
    console.error('❌ KEINE Widgets gefunden! Erstelle manuell ein Label Widget im UI Editor.');
    console.log('\nMANUELLE TEST SCHRITTE:');
    console.log('1. UI Editor öffnen');
    console.log('2. Label Widget hinzufügen');
    console.log('3. Windows Editor öffnen');
    console.log('4. Border Width: 14px');
    console.log('5. Border Color: Purple (#b026ff)');
    console.log('6. Box Shadow: "Glow" Preset');
    console.log('7. Box Shadow Color: Magenta (#ff00ff)');
    console.log('8. Background Highlight: Yellow (#ffff00)');
    console.log('9. Browser Console prüfen (0 Fehler = OK)');
    console.log('10. Label Widget im DOM inspizieren:');
    console.log('    - <div> (Container): KEINE border/boxShadow/backgroundColor');
    console.log('    - <span> (Inner): border + boxShadow + backgroundColor VORHANDEN');
    console.log('11. Column Element inspizieren:');
    console.log('    - KEINE border/boxShadow/background properties\n');
} else {
    labelWidgets.forEach((widget, index) => {
        console.log(`\n--- Widget ${index + 1} ---`);
        const container = widget as HTMLElement;
        const span = container.querySelector('span');
        
        if (!span) {
            console.warn('⚠️ KEINE <span> gefunden in Widget!');
            return;
        }

        const containerStyle = window.getComputedStyle(container);
        const spanStyle = window.getComputedStyle(span);

        console.log('Container (div):');
        console.log(`  border: ${containerStyle.border}`);
        console.log(`  boxShadow: ${containerStyle.boxShadow}`);
        console.log(`  backgroundColor: ${containerStyle.backgroundColor}`);
        console.log(`  display: ${containerStyle.display}`);
        console.log(`  justifyContent: ${containerStyle.justifyContent}`);

        console.log('\nInner (span):');
        console.log(`  border: ${spanStyle.border}`);
        console.log(`  boxShadow: ${spanStyle.boxShadow}`);
        console.log(`  backgroundColor: ${spanStyle.backgroundColor}`);
        console.log(`  display: ${spanStyle.display}`);

        // Validierung
        const containerHasBorder = containerStyle.borderWidth !== '0px';
        const containerHasShadow = containerStyle.boxShadow !== 'none';
        const containerHasBackground = containerStyle.backgroundColor !== 'rgba(0, 0, 0, 0)';

        const spanHasBorder = spanStyle.borderWidth !== '0px';
        const spanHasShadow = spanStyle.boxShadow !== 'none';
        const spanHasBackground = spanStyle.backgroundColor !== 'rgba(0, 0, 0, 0)';

        console.log('\n✅ VALIDIERUNG:');
        if (containerHasBorder) {
            console.error('  ❌ Container hat Border (FEHLER - sollte NICHT da sein)');
        } else {
            console.log('  ✅ Container hat KEINE Border');
        }

        if (containerHasShadow) {
            console.error('  ❌ Container hat Box Shadow (FEHLER - sollte NICHT da sein)');
        } else {
            console.log('  ✅ Container hat KEINE Box Shadow');
        }

        if (containerHasBackground) {
            console.error('  ❌ Container hat Background (FEHLER - sollte NICHT da sein)');
        } else {
            console.log('  ✅ Container hat KEINE Background Color');
        }

        if (spanHasBorder) {
            console.log('  ✅ Span hat Border');
        }
        if (spanHasShadow) {
            console.log('  ✅ Span hat Box Shadow');
        }
        if (spanHasBackground) {
            console.log('  ✅ Span hat Background Color');
        }
    });

    // Prüfe Column Element
    console.log('\n--- COLUMN ELEMENT CHECK ---');
    const columns = document.querySelectorAll('.column');
    if (columns.length > 0) {
        columns.forEach((col, index) => {
            const colStyle = window.getComputedStyle(col);
            console.log(`\nColumn ${index + 1}:`);
            console.log(`  border: ${colStyle.border}`);
            console.log(`  boxShadow: ${colStyle.boxShadow}`);
            console.log(`  backgroundColor: ${colStyle.backgroundColor}`);

            const colHasBorder = colStyle.borderWidth !== '0px';
            const colHasShadow = colStyle.boxShadow !== 'none';
            const colHasBackground = colStyle.backgroundColor !== 'rgba(0, 0, 0, 0)';

            if (colHasBorder || colHasShadow || colHasBackground) {
                console.error('  ❌ Column hat Style-Properties (FEHLER - CSS Vererbung!)');
            } else {
                console.log('  ✅ Column hat KEINE Border/Shadow/Background');
            }
        });
    }
}

console.log('\n=== TEST ABGESCHLOSSEN ===\n');
