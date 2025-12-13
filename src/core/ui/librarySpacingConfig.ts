// Central spacing configuration for LibraryPanel.
// Adjust values here to tune all relevant Abstände (spacing) without editing component code.
// Jede Änderung wirkt sofort nach Reload (Hot Reload by Vite) auf LibraryPanel.
export interface LibrarySpacingConfig {
  panelPadding: string;
  searchMarginBottom: string;
  searchGap: string;
  searchPadding: string;
  headerMarginTop: string;
  headerMarginBottom: string;
  headerPaddingY: string; // vertical padding inside group header
  gridGap: string;
  listGap: string;
  contentPaddingRight: string;
  bottomSpacing: string; // ★ Abstand am Ende des Panels (unten)
  dynamicSpacerMinPx: number;
  dynamicSpacerBufferPx: number;
}

// OPTIMIZED: Kompakte Darstellung - Abstände reduziert gemäß SUP-TODO Bugfix (2025-11-18)
export const LIBRARY_SPACING: LibrarySpacingConfig = {
  panelPadding: '0.75rem',         // Gesamt-Innenabstand des Panels (reduziert)
  searchMarginBottom: '0.4rem',    // Abstand unter der Suchleiste (reduziert)
  searchGap: '0.3rem',             // Horizontaler Abstand zwischen Suchfeld & Buttons
  searchPadding: '0 0.2rem',       // Innenabstand der Suchleiste (reduziert)
  headerMarginTop: '0.4rem',       // Abstand vor einer Kategorie-Überschrift (< 0.5rem ✓)
  headerMarginBottom: '0.3rem',    // Abstand nach einer Kategorie-Überschrift (< 0.5rem ✓)
  headerPaddingY: '0.25rem',       // Vertikales Padding im Header (< 0.5rem ✓)
  gridGap: '0.5rem',               // Abstand zwischen Cards im Grid-Modus (≤ 0.5rem ✓)
  listGap: '0.3rem',               // Abstand zwischen Einträgen im Listen-Modus (≤ 0.3rem ✓)
  contentPaddingRight: '0',        // ★ BUGFIX: Kein manuelles Padding - scrollbar-gutter entfernt!
  bottomSpacing: '11rem',           // ★ BUGFIX: Minimaler Bottom Spacing (statt 15rem!)
  dynamicSpacerMinPx: 4,           // ★ Stress-Test: 4px minPx (letztes Element erreichbar)
  dynamicSpacerBufferPx: 4         // Zusätzlicher Puffer unter letztem Element
};

// Empfohlene kompaktere Variante (falls Nutzer direkt engere Darstellung wollen):
// export const LIBRARY_SPACING: LibrarySpacingConfig = {
//   panelPadding: '0.65rem',
//   searchMarginBottom: '0.4rem',
//   searchGap: '0.3rem',
//   searchPadding: '0 0.2rem',
//   headerMarginTop: '0.45rem',
//   headerMarginBottom: '0.25rem',
//   headerPaddingY: '0.25rem',
//   gridGap: '0.45rem',
//   listGap: '0.3rem',
//   contentPaddingRight: '10px',
//   dynamicSpacerMinPx: 2,
//   dynamicSpacerBufferPx: 2
// };
