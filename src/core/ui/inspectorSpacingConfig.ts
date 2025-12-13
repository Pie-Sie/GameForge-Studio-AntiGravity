// Spacing-Konfiguration für Inspector (RightSidebar)
// Adjust values here to tune all relevant Abstände without editing component code.
export interface InspectorSpacingConfig {
  panelPadding: string;
  sectionMarginBottom: string;
  inputMarginBottom: string;
  groupHeaderMarginBottom: string;
  groupHeaderPaddingBottom: string;
  tabContentPadding: string;
  bottomSpacing: string; // ⭐ Abstand am Ende des Inspectors (unten)
  dynamicSpacerMinPx: number;
  dynamicSpacerBufferPx: number;
}

// ⭐ HIER ÄNDERN: Alle Spacing-Werte für Inspector
export const INSPECTOR_SPACING: InspectorSpacingConfig = {
  panelPadding: '1rem',               // Gesamt-Innenabstand des Inspector-Panels
  sectionMarginBottom: '1.5rem',      // Abstand zwischen Sections (z.B. Position, Sprite, etc.)
  inputMarginBottom: '0.5rem',        // Abstand zwischen Input-Feldern
  groupHeaderMarginBottom: '1rem',    // Abstand unter Gruppen-Überschriften
  groupHeaderPaddingBottom: '0.5rem', // Padding unter Gruppen-Überschriften
  tabContentPadding: '1rem',          // Padding im Tab-Inhalt
  bottomSpacing: '10rem',              // ⭐ Abstand am Ende (unten) – ändere hier für mehr/weniger Freiraum am Ende!
  dynamicSpacerMinPx: 8,              // Mindesthöhe Dynamischer Spacer
  dynamicSpacerBufferPx: 8            // Zusätzlicher Puffer unter letztem Element
};

// Kompakte Variante:
// export const INSPECTOR_SPACING: InspectorSpacingConfig = {
//   panelPadding: '0.75rem',
//   sectionMarginBottom: '1rem',
//   inputMarginBottom: '0.4rem',
//   groupHeaderMarginBottom: '0.75rem',
//   groupHeaderPaddingBottom: '0.4rem',
//   tabContentPadding: '0.75rem',
//   bottomSpacing: '0.5rem',
//   dynamicSpacerMinPx: 4,
//   dynamicSpacerBufferPx: 4
// };
