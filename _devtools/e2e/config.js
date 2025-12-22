const path = require('path');

module.exports = {
    headless: false, // Default to headed for "Proof" visibility, or 'new' for headless
    defaultViewport: { width: 1280, height: 800 },
    slowMo: 50, // Slow down operations for visibility
    timeout: 30000,
    userDataDir: path.join(__dirname, '.puppeteer_data'),
    launchArgs: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-infobars',
        '--window-position=0,0',
        '--ignore-certificate-errors',
        '--ignore-certificate-errors-spki-list',
        '--disable-web-security' // Allow accessing localhost with random ports if needed
    ]
};
