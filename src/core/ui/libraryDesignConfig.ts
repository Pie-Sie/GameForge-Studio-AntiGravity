// Design-Konfiguration für LibraryPanel (Schriftarten, Größen, Input-Felder, Farben)
// Anpassbar ohne Code-Änderungen im Component selbst.
export interface LibraryDesignConfig {
  // Schriftarten
  fontFamily: string;
  fontFamilyHeading: string;
  
  // Schriftgrößen
  fontSizeSearch: string;
  fontSizeGroupHeader: string;
  fontSizeCardTitle: string;
  fontSizeCardDescription: string;
  
  // Input-Felder
  inputPadding: string;
  inputBorderRadius: string;
  inputBorderColor: string;
  inputBackgroundColor: string;
  inputTextColor: string;
  
  // Buttons
  buttonPadding: string;
  buttonBorderRadius: string;
  buttonBackgroundColor: string;
  buttonActiveBackgroundColor: string;
  buttonTextColor: string;
  buttonBorderColor: string;
  
  // Category Headers
  categoryHeaderFontWeight: string;
  categoryHeaderTextTransform: string;
  categoryHeaderColor: string;
  categoryHeaderBorderColor: string;
  
  // Cards
  cardBorderRadius: string;
  cardBackgroundColor: string;
  cardBackgroundColorHover: string;
  cardBackgroundColorSelected: string;
  cardBorderColor: string;
  cardShadow: string;
  
  // Overflow
  contentOverflowY: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten vertikal
  contentOverflowX: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten horizontal
  
  // Container Dimensionen
  contentMinHeight: string;    // Mindesthöhe des Scroll-Containers
  contentMaxHeight: string;    // Maximale Höhe des Scroll-Containers
  contentWidth: string;        // Breite (meist 100% oder auto)
  contentDisplay: string;      // Display-Type (flex | block | grid)
  contentFlexDirection: 'column' | 'row'; // Flex-Richtung wenn display=flex
}

// ⭐ HIER ÄNDERN: Alle Design-Werte für Library Panel
export const LIBRARY_DESIGN: LibraryDesignConfig = {
  // Schriftarten
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontFamilyHeading: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  
  // Schriftgrößen
  fontSizeSearch: '0.9rem',        // Suchfeld
  fontSizeGroupHeader: '0.7rem',   // Kategorie-Überschriften
  fontSizeCardTitle: '0.85rem',    // Kachel-Titel
  fontSizeCardDescription: '0.75rem', // Kachel-Beschreibung
  
  // Input-Felder (Suchfeld)
  inputPadding: '0.5rem',
  inputBorderRadius: '4px',
  inputBorderColor: '#555',
  inputBackgroundColor: '#2a2a2a',
  inputTextColor: '#eee',
  
  // Buttons (Ansicht-Toggle)
  buttonPadding: '0.5rem',
  buttonBorderRadius: '4px',
  buttonBackgroundColor: '#555',
  buttonActiveBackgroundColor: '#007acc',
  buttonTextColor: '#eee',
  buttonBorderColor: '#666',
  
  // Category Headers
  categoryHeaderFontWeight: 'normal',
  categoryHeaderTextTransform: 'uppercase',
  categoryHeaderColor: '#ccc',
  categoryHeaderBorderColor: '#343434',
  
  // Cards (ComponentCard)
  cardBorderRadius: '6px',
  cardBackgroundColor: '#2a2a2a',
  cardBackgroundColorHover: '#333',
  cardBackgroundColorSelected: '#007acc',
  cardBorderColor: '#444',
  cardShadow: '0 2px 4px rgba(0,0,0,0.2)',
  
  // Overflow (Scrollbar-Verhalten)
  contentOverflowY: 'auto',   // ⭐ Vertikaler Scrollbalken (auto | scroll | hidden)
  contentOverflowX: 'hidden', // ⭐ Horizontaler Scrollbalken (meist hidden)
  
  // Container Dimensionen
  contentMinHeight: '0',       // ⭐ Mindesthöhe (wichtig für flex-children!)
  contentMaxHeight: '100vh',   // ⭐ Maximale Höhe
  contentWidth: '100%',        // ⭐ Breite
  contentDisplay: 'flex',      // ⭐ Display-Type
  contentFlexDirection: 'column', // ⭐ Flex-Richtung
};

// Kompakte Variante (kleinere Schrift, engere Abstände)
// export const LIBRARY_DESIGN: LibraryDesignConfig = {
//   fontFamily: 'Inter, system-ui, sans-serif',
//   fontFamilyHeading: 'Inter, system-ui, sans-serif',
//   fontSizeSearch: '0.8rem',
//   fontSizeGroupHeader: '0.65rem',
//   fontSizeCardTitle: '0.8rem',
//   fontSizeCardDescription: '0.7rem',
//   inputPadding: '0.4rem',
//   inputBorderRadius: '3px',
//   inputBorderColor: '#555',
//   inputBackgroundColor: '#2a2a2a',
//   inputTextColor: '#eee',
//   buttonPadding: '0.4rem',
//   buttonBorderRadius: '3px',
//   buttonBackgroundColor: '#555',
//   buttonActiveBackgroundColor: '#007acc',
//   buttonTextColor: '#eee',
//   buttonBorderColor: '#666',
//   categoryHeaderFontWeight: 'normal',
//   categoryHeaderTextTransform: 'uppercase',
//   categoryHeaderColor: '#ccc',
//   categoryHeaderBorderColor: '#343434',
//   cardBorderRadius: '4px',
//   cardBackgroundColor: '#2a2a2a',
//   cardBackgroundColorHover: '#333',
//   cardBackgroundColorSelected: '#007acc',
//   cardBorderColor: '#444',
//   cardShadow: '0 1px 3px rgba(0,0,0,0.15)',
// };
