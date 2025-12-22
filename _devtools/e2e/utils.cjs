const config = require('./config.cjs');

async function clickByText(page, text, selector = '*') {
    const found = await page.$$eval(selector, (elements, textToFind) => {
        const el = elements.find(e => e.textContent && e.textContent.includes(textToFind));
        if (el) {
            el.click();
            return true;
        }
        return false;
    }, text);
    return found;
}

async function loginAsTemplateAdmin(page) {
    console.log('[Utils] Navigating to Home...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });

    // Check if already logged in
    const isLoggedIn = await page.evaluate(() => {
        return !!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Logout'));
    });

    if (isLoggedIn) {
        console.log('[Utils] Already logged in.');
        return;
    }

    console.log('[Utils] Clicking "Debug: Template Admin (Reset DB)"...');
    const success = await clickByText(page, 'Debug: Template Admin', 'button');

    if (!success) {
        console.log('Available buttons:', await page.$$eval('button', btns => btns.map(b => b.textContent)));
        throw new Error('Debug Login Button not found!');
    }

    await new Promise(r => setTimeout(r, 2000)); // Wait for login
}

const puppeteer = require('puppeteer');

async function getBrowser() {
    return await puppeteer.launch(config);
}

module.exports = {
    getBrowser,
    loginAsTemplateAdmin,
    clickByText,
    CORE_URL: 'http://localhost:3000'
};
