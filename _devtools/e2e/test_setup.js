const puppeteer = require('puppeteer');
const config = require('./config');

(async () => {
    console.log('🚀 Starting Puppeteer Setup Test...');
    try {
        const browser = await puppeteer.launch({
            ...config,
            headless: 'new' // Force headless for this quick check
        });
        const page = await browser.newPage();
        await page.goto('http://localhost:3000');
        const title = await page.title();
        console.log(`✅ Page Title: ${title}`);
        await browser.close();
        console.log('✅ Puppeteer Setup Verified!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Puppeteer Setup Failed:', error);
        process.exit(1);
    }
})();
