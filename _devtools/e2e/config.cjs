const path = require('path');

module.exports = {
    headless: false,
    defaultViewport: { width: 1280, height: 800 },
    slowMo: 50,
    timeout: 30000,
    userDataDir: path.join(__dirname, '.puppeteer_data'),
    launchArgs: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-infobars',
        '--window-position=0,0',
        '--ignore-certificate-errors',
        '--ignore-certificate-errors-spki-list',
        '--disable-web-security'
    ]
};
