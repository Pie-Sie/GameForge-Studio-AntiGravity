/**
 * Google Fonts List for Inspector Font Select
 * 
 * Popular fonts for UI/Game Development
 * Source: Google Fonts (https://fonts.google.com/)
 */

export const GOOGLE_FONTS = [
    // Sans-Serif (UI-Friendly)
    'Roboto',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Poppins',
    'Inter',
    'Nunito',
    'Raleway',
    'Ubuntu',
    'Work Sans',
    
    // Serif (Elegant)
    'Merriweather',
    'Playfair Display',
    'Lora',
    'PT Serif',
    'Crimson Text',
    
    // Display (Gaming/Fantasy)
    'Press Start 2P',
    'Orbitron',
    'Audiowide',
    'Bungee',
    'Righteous',
    'Permanent Marker',
    'Creepster',
    
    // Monospace (Code/Tech)
    'Roboto Mono',
    'Source Code Pro',
    'Fira Code',
    'JetBrains Mono',
    'Courier Prime',
    
    // Default System Fonts
    'Arial',
    'Helvetica',
    'Times New Roman',
    'Courier New',
    'Georgia',
    'Verdana',
    'inherit' // Uses parent font
];

/**
 * Google Fonts CDN URLs
 * Load these in index.html or dynamically
 */
export const GOOGLE_FONTS_CDN = [
    'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700;900&display=swap',
    'https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;600;700;800&display=swap',
    'https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700;900&display=swap',
    'https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600;700;800&display=swap',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700;800&display=swap',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800&display=swap',
    'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap',
    'https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap',
    'https://fonts.googleapis.com/css2?family=Audiowide&display=swap',
    'https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@300;400;600;700&display=swap'
];

/**
 * Font Categories for Inspector Grouping
 */
export const FONT_CATEGORIES = {
    'System Fonts': ['Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana', 'inherit'],
    'Sans-Serif (UI)': ['Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Inter', 'Nunito', 'Raleway', 'Ubuntu', 'Work Sans'],
    'Serif (Elegant)': ['Merriweather', 'Playfair Display', 'Lora', 'PT Serif', 'Crimson Text'],
    'Display (Gaming)': ['Press Start 2P', 'Orbitron', 'Audiowide', 'Bungee', 'Righteous', 'Permanent Marker', 'Creepster'],
    'Monospace (Code)': ['Roboto Mono', 'Source Code Pro', 'Fira Code', 'JetBrains Mono', 'Courier Prime']
};
