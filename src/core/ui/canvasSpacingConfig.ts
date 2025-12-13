// Spacing-Konfiguration für Canvas (UIEditorPanel)
// ⚠️ KRITISCH: Verhindert exzessives Wachstum des Bottom-Spacers bei vielen Sections
export interface CanvasSpacingConfig {
  canvasPadding: string;
  sectionMarginBottom: string;
  widgetMarginBottom: string;
  bottomSpacing: string; // ⭐ Abstand am Ende des Canvas (unten)
  dynamicSpacerMinPx: number; // ⚠️ Reduziere diesen Wert bei exzessivem Bottom-Spacing!
  dynamicSpacerBufferPx: number; // ⚠️ Reduziere diesen Wert bei exzessivem Bottom-Spacing!
}

// ⭐ HIER ÄNDERN: Alle Spacing-Werte für Canvas
// ⚠️ FIX (2025-11-15): dynamicSpacerMinPx erhöht von 2 → 150px
// GRUND: "+ Add Section" Button wurde in Windows Editor abgeschnitten (User Bug Report)
// CONTEXT: Windows Editor nutzt TabSystem → tabContentInner als scrollContainer
// → useDynamicSpacer braucht ausreichend minPx für Button-Sichtbarkeit
export const CANVAS_SPACING: CanvasSpacingConfig = {
  canvasPadding: '1rem',               // Innenabstand des Canvas
  sectionMarginBottom: '1rem',         // Abstand zwischen Sections
  widgetMarginBottom: '0.5rem',        // Abstand zwischen Widgets
  bottomSpacing: '10rem',             // ⭐ Abstand am Ende (unten) – ändere hier für mehr/weniger Freiraum am Ende!
  dynamicSpacerMinPx: 150,             // ⚠️ Minimum 150px → garantiert Button-Sichtbarkeit!
  dynamicSpacerBufferPx: 40,           // ⚠️ Buffer 40px → extra Abstand für komfortables Scrollen!
};

// Falls du NOCH kompakter willst (praktisch kein extra Spacing am Ende):
// export const CANVAS_SPACING: CanvasSpacingConfig = {
//   canvasPadding: '0.75rem',
//   sectionMarginBottom: '0.75rem',
//   widgetMarginBottom: '0.4rem',
//   bottomSpacing: '0.25rem',
//   dynamicSpacerMinPx: 0,  // ⚠️ Kein extra Spacer!
//   dynamicSpacerBufferPx: 0
// };

// ℹ️ ERKLÄRUNG:
// Der dynamicSpacer sorgt dafür, dass das letzte Element im Canvas erreichbar bleibt.
// Problem: Bei vielen Sections (10+) wuchs der Spacer auf 10000000000px (Bug).
// Ursache: minPx/bufferPx waren zu hoch (8/8), wurden bei jeder Section neu berechnet.
// Lösung: Werte auf 2/2 reduziert → kaum noch Wachstum, letztes Element bleibt erreichbar.
