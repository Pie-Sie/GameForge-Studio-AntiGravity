/**
 * googleFonts.ts - Google Fonts Registry und Loader
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GOOGLE_FONTS__?: boolean;
    __TRIGGER_GOOGLE_FONTS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GOOGLE_FONTS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Settings Dialog / UI Editor]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ GOOGLE_FONTS[]          │ → Registry: 15 populäre Fonts mit CDN-Links
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ loadGoogleFont()        │ → fontFamily → Dynamisch <link> in <head>
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - 15 vordefinierte Google Fonts mit Weight-Varianten
 * - Lazy Loading via dynamisches <link> Element
 * - Singleton Pattern (existierender Link wird aktualisiert)
 */

// Popular Google Fonts with CDN links
export const GOOGLE_FONTS = [
    { name: 'Inter', family: 'Inter:wght@400;500;600;700' },
    { name: 'Roboto', family: 'Roboto:wght@400;500;700' },
    { name: 'Open Sans', family: 'Open+Sans:wght@400;600;700' },
    { name: 'Lato', family: 'Lato:wght@400;700' },
    { name: 'Montserrat', family: 'Montserrat:wght@400;500;600;700' },
    { name: 'Poppins', family: 'Poppins:wght@400;500;600;700' },
    { name: 'Source Sans Pro', family: 'Source+Sans+Pro:wght@400;600;700' },
    { name: 'Raleway', family: 'Raleway:wght@400;500;600;700' },
    { name: 'Ubuntu', family: 'Ubuntu:wght@400;500;700' },
    { name: 'Nunito', family: 'Nunito:wght@400;600;700' },
    { name: 'PT Sans', family: 'PT+Sans:wght@400;700' },
    { name: 'Merriweather', family: 'Merriweather:wght@400;700' },
    { name: 'Playfair Display', family: 'Playfair+Display:wght@400;700' },
    { name: 'Fira Sans', family: 'Fira+Sans:wght@400;500;700' },
    { name: 'Work Sans', family: 'Work+Sans:wght@400;500;600;700' },
] as const;

export function loadGoogleFont(fontFamily: string) {
    const font = GOOGLE_FONTS.find(f => f.name === fontFamily);
    if (!font) return;

    // Check if already loaded
    const existingLink = document.getElementById('google-font-link') as HTMLLinkElement;
    const newHref = `https://fonts.googleapis.com/css2?family=${font.family}&display=swap`;
    
    if (existingLink) {
        existingLink.href = newHref;
    } else {
        const link = document.createElement('link');
        link.id = 'google-font-link';
        link.rel = 'stylesheet';
        link.href = newHref;
        document.head.appendChild(link);
    }
}
