// Design-Konfiguration für Canvas (UIEditorPanel)
// Schriftarten, Größen, Farben, Buttons, Sections
export interface CanvasDesignConfig {
  // Schriftarten
  fontFamily: string;
  fontFamilyHeading: string;
  
  // Schriftgrößen
  fontSizeDefault: string;
  fontSizeButton: string;
  fontSizePlaceholder: string;
  
  // Canvas Background
  canvasBackgroundColor: string;
  containerBackgroundColor: string;
  
  // Sections
  sectionBackgroundColor: string;
  sectionBorderColor: string;
  sectionBorderRadius: string;
  sectionShadow: string;
  
  // Buttons (Add Section, Insert)
  buttonBackgroundColor: string;
  buttonBorderColor: string;
  buttonTextColor: string;
  buttonHoverBackgroundColor: string;
  buttonHoverBorderColor: string;
  buttonBorderRadius: string;
  buttonFontWeight: string;
  
  // Placeholder (Empty Canvas)
  placeholderBackgroundColor: string;
  placeholderBorderColor: string;
  placeholderTextColor: string;
  placeholderBorderStyle: string;
  placeholderBorderRadius: string;
  
  // Drop Indicators
  dropIndicatorBackgroundColor: string;
  dropIndicatorBorderColor: string;
  dropIndicatorTextColor: string;
  
  // Overflow
  containerOverflowY: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten vertikal
  containerOverflowX: 'auto' | 'scroll' | 'hidden'; // Scrollbar-Verhalten horizontal
  
  // Container Dimensionen
  containerMinHeight: string;   // Mindesthöhe des Canvas-Containers
  containerMaxHeight: string;   // Maximale Höhe
  containerWidth: string;       // Breite
  containerDisplay: string;     // Display-Type
  containerFlex: string;        // Flex-Wachstum
  
  // Canvas Dimensionen
  canvasWidth: string;          // Breite des inneren Canvas
  canvasDisplay: string;        // Display-Type (meist flex)
  canvasFlexDirection: 'column' | 'row'; // Flex-Richtung
}

// ⭐ HIER ÄNDERN: Alle Design-Werte für Canvas (UI Editor)
export const CANVAS_DESIGN: CanvasDesignConfig = {
  // Schriftarten
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontFamilyHeading: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  
  // Schriftgrößen
  fontSizeDefault: '0.9rem',
  fontSizeButton: '18px',
  fontSizePlaceholder: '1.2rem',
  
  // Canvas Background
  canvasBackgroundColor: '#2d2d2d',      // Innerer Canvas-Bereich
  containerBackgroundColor: '#1e1e1e',   // Äußerer Container
  
  // Sections
  sectionBackgroundColor: 'transparent',
  sectionBorderColor: '#444',
  sectionBorderRadius: '4px',
  sectionShadow: '0 2px 4px rgba(0,0,0,0.2)',
  
  // Buttons (Add Section, Insert)
  buttonBackgroundColor: 'rgba(0, 122, 204, 0.2)',
  buttonBorderColor: 'rgba(0, 170, 255, 0.4)',
  buttonTextColor: '#00aaff',
  buttonHoverBackgroundColor: 'rgba(0, 122, 204, 0.4)',
  buttonHoverBorderColor: 'rgba(0, 170, 255, 0.6)',
  buttonBorderRadius: '4px',
  buttonFontWeight: 'bold',
  
  // Placeholder (Empty Canvas)
  placeholderBackgroundColor: '#2d2d2d',
  placeholderBorderColor: '#555',
  placeholderTextColor: '#ccc',
  placeholderBorderStyle: 'dashed',
  placeholderBorderRadius: '8px',
  
  // Drop Indicators
  dropIndicatorBackgroundColor: 'rgba(0, 170, 255, 0.2)',
  dropIndicatorBorderColor: '#00aaff',
  dropIndicatorTextColor: '#00aaff',
  
  // Overflow (Scrollbar-Verhalten)
  containerOverflowY: 'auto',   // ⭐ Vertikaler Scrollbalken (auto | scroll | hidden)
  containerOverflowX: 'auto',   // ⭐ Horizontaler Scrollbalken (auto | scroll | hidden)
  
  // Container Dimensionen (äußerer Scroll-Container)
  containerMinHeight: '0',      // ⭐ Mindesthöhe (wichtig für flex!)
  containerMaxHeight: '100vh',  // ⭐ Maximale Höhe
  containerWidth: '100%',       // ⭐ Breite
  containerDisplay: 'block',    // ⭐ Display-Type
  containerFlex: '1',           // ⭐ Flex-Wachstum
  
  // Canvas Dimensionen (innerer Content-Bereich)
  canvasWidth: '100%',          // ⭐ Breite des Canvas
  canvasDisplay: 'flex',        // ⭐ Display-Type (für Sections)
  canvasFlexDirection: 'column', // ⭐ Flex-Richtung (vertikal)
};

// Kompakte/Dunkle Variante:
// export const CANVAS_DESIGN: CanvasDesignConfig = {
//   fontFamily: 'Inter, system-ui, sans-serif',
//   fontFamilyHeading: 'Inter, system-ui, sans-serif',
//   fontSizeDefault: '0.85rem',
//   fontSizeButton: '16px',
//   fontSizePlaceholder: '1.1rem',
//   canvasBackgroundColor: '#252525',
//   containerBackgroundColor: '#1a1a1a',
//   sectionBackgroundColor: 'transparent',
//   sectionBorderColor: '#3a3a3a',
//   sectionBorderRadius: '3px',
//   sectionShadow: '0 1px 3px rgba(0,0,0,0.3)',
//   buttonBackgroundColor: 'rgba(0, 122, 204, 0.15)',
//   buttonBorderColor: 'rgba(0, 170, 255, 0.3)',
//   buttonTextColor: '#0099dd',
//   buttonHoverBackgroundColor: 'rgba(0, 122, 204, 0.35)',
//   buttonHoverBorderColor: 'rgba(0, 170, 255, 0.5)',
//   buttonBorderRadius: '3px',
//   buttonFontWeight: 'bold',
//   placeholderBackgroundColor: '#252525',
//   placeholderBorderColor: '#444',
//   placeholderTextColor: '#aaa',
//   placeholderBorderStyle: 'dashed',
//   placeholderBorderRadius: '6px',
//   dropIndicatorBackgroundColor: 'rgba(0, 170, 255, 0.15)',
//   dropIndicatorBorderColor: '#0099dd',
//   dropIndicatorTextColor: '#0099dd',
//   containerOverflowY: 'auto',
//   containerOverflowX: 'hidden',
// };
