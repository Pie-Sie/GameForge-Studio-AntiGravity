// Design-Konfiguration für Inspector (RightSidebar)
// Schriftarten, Größen, Input-Felder, Farben
export interface InspectorDesignConfig {
  // Schriftarten
  fontFamily: string;
  fontFamilyHeading: string;
  
  // Schriftgrößen
  fontSizeGroupHeader: string;
  fontSizeLabel: string;
  fontSizeInputValue: string;
  fontSizeTabLabel: string;
  
  // Input-Felder
  inputHeight: string;
  inputPadding: string;
  inputBorderRadius: string;
  inputBorderColor: string;
  inputBackgroundColor: string;
  inputTextColor: string;
  inputFocusBorderColor: string;
  
  // Labels
  labelFontWeight: string;
  labelColor: string;
  labelMarginBottom: string;
  
  // Group Headers
  groupHeaderFontSize: string;
  groupHeaderFontWeight: string;
  groupHeaderColor: string;
  groupHeaderBorderColor: string;
  
  // Buttons
  buttonHeight: string;
  buttonPadding: string;
  buttonBorderRadius: string;
  buttonBackgroundColor: string;
  buttonTextColor: string;
  buttonHoverBackgroundColor: string;
  
  // Tabs
  tabBackgroundColor: string;
  tabActiveBackgroundColor: string;
  tabBorderColor: string;
  tabTextColor: string;
  tabActiveTextColor: string;
  
  // Checkboxes
  checkboxSize: string;
  checkboxAccentColor: string;
  
  // Overflow
  contentOverflowY: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten vertikal
  contentOverflowX: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten horizontal
  
  // Container Dimensionen
  contentHeight: string;       // Höhe des Inspector-Inhalts
  contentWidth: string;        // Breite (meist 100%)
  contentDisplay: string;      // Display-Type (block | flex)
  contentBoxSizing: 'border-box' | 'content-box'; // Box-Sizing-Modell
}

// ⭐ HIER ÄNDERN: Alle Design-Werte für Inspector
export const INSPECTOR_DESIGN: InspectorDesignConfig = {
  // Schriftarten
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontFamilyHeading: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  
  // Schriftgrößen
  fontSizeGroupHeader: '1rem',     // Gruppen-Überschriften (Position, Sprite, etc.)
  fontSizeLabel: '0.85rem',        // Property-Labels
  fontSizeInputValue: '0.9rem',    // Input-Werte
  fontSizeTabLabel: '0.9rem',      // Tab-Labels
  
  // Input-Felder
  inputHeight: '32px',
  inputPadding: '0.5rem',
  inputBorderRadius: '4px',
  inputBorderColor: '#555',
  inputBackgroundColor: '#2a2a2a',
  inputTextColor: '#eee',
  inputFocusBorderColor: '#007acc',
  
  // Labels
  labelFontWeight: '500',
  labelColor: '#ccc',
  labelMarginBottom: '0.25rem',
  
  // Group Headers
  groupHeaderFontSize: '1rem',
  groupHeaderFontWeight: '600',
  groupHeaderColor: '#eee',
  groupHeaderBorderColor: '#444',
  
  // Buttons
  buttonHeight: '32px',
  buttonPadding: '0.5rem 1rem',
  buttonBorderRadius: '4px',
  buttonBackgroundColor: '#007acc',
  buttonTextColor: '#fff',
  buttonHoverBackgroundColor: '#005a9e',
  
  // Tabs
  tabBackgroundColor: '#3e3e42',
  tabActiveBackgroundColor: '#252526',
  tabBorderColor: '#555',
  tabTextColor: '#ccc',
  tabActiveTextColor: '#fff',
  
  // Checkboxes
  checkboxSize: '16px',
  checkboxAccentColor: '#007acc',
  
  // Overflow (Scrollbar-Verhalten)
  contentOverflowY: 'auto',   // ⭐ Vertikaler Scrollbalken (auto | scroll | hidden)
  contentOverflowX: 'hidden', // ⭐ Horizontaler Scrollbalken (meist hidden)
  
  // Container Dimensionen
  contentHeight: '100%',       // ⭐ Höhe (füllt Tab-Inhalt)
  contentWidth: '100%',        // ⭐ Breite
  contentDisplay: 'block',     // ⭐ Display-Type
  contentBoxSizing: 'border-box', // ⭐ Box-Sizing (wichtig für padding!)
};

// Kompakte Variante:
// export const INSPECTOR_DESIGN: InspectorDesignConfig = {
//   fontFamily: 'Inter, system-ui, sans-serif',
//   fontFamilyHeading: 'Inter, system-ui, sans-serif',
//   fontSizeGroupHeader: '0.9rem',
//   fontSizeLabel: '0.8rem',
//   fontSizeInputValue: '0.85rem',
//   fontSizeTabLabel: '0.85rem',
//   inputHeight: '28px',
//   inputPadding: '0.4rem',
//   inputBorderRadius: '3px',
//   inputBorderColor: '#555',
//   inputBackgroundColor: '#2a2a2a',
//   inputTextColor: '#eee',
//   inputFocusBorderColor: '#007acc',
//   labelFontWeight: '500',
//   labelColor: '#ccc',
//   labelMarginBottom: '0.2rem',
//   groupHeaderFontSize: '0.9rem',
//   groupHeaderFontWeight: '600',
//   groupHeaderColor: '#eee',
//   groupHeaderBorderColor: '#444',
//   buttonHeight: '28px',
//   buttonPadding: '0.4rem 0.8rem',
//   buttonBorderRadius: '3px',
//   buttonBackgroundColor: '#007acc',
//   buttonTextColor: '#fff',
//   buttonHoverBackgroundColor: '#005a9e',
//   tabBackgroundColor: '#3e3e42',
//   tabActiveBackgroundColor: '#252526',
//   tabBorderColor: '#555',
//   tabTextColor: '#ccc',
//   tabActiveTextColor: '#fff',
//   checkboxSize: '14px',
//   checkboxAccentColor: '#007acc',
// };
