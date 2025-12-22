
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '../public/assets/examples');

const examples = ['snake', 'tetris', 'pong'];

let hasError = false;

console.log('🔍 [Validation] Validating Example Assets...');

examples.forEach(example => {
    const dir = path.join(ASSETS_DIR, example);
    if (!fs.existsSync(dir)) {
        console.error(`❌ Missing directory: ${example}`);
        hasError = true;
        return;
    }

    // Validate manifest.json
    const manifestPath = path.join(dir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
        try {
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
            if (!manifest.id || !manifest.name || !manifest.version) {
                console.error(`❌ Invalid manifest structure for ${example}`);
                hasError = true;
            } else {
                console.log(`✅ ${example} manifest valid (${manifest.name})`);
            }
        } catch (e) {
            console.error(`❌ Failed to parse manifest for ${example}:`, e);
            hasError = true;
        }
    } else {
        console.error(`❌ Missing manifest.json for ${example}`);
        hasError = true;
    }

    // Validate layout.json
    const layoutPath = path.join(dir, 'layout.json');
    if (fs.existsSync(layoutPath)) {
        try {
            JSON.parse(fs.readFileSync(layoutPath, 'utf8'));
            console.log(`✅ ${example} layout valid`);
        } catch (e) {
            console.error(`❌ Failed to parse layout for ${example}:`, e);
            hasError = true;
        }
    } else {
        console.error(`❌ Missing layout.json for ${example}`);
        hasError = true;
    }

    // Validate template.json
    const templatePath = path.join(dir, 'template.json');
    if (fs.existsSync(templatePath)) {
        try {
            JSON.parse(fs.readFileSync(templatePath, 'utf8'));
            console.log(`✅ ${example} template valid`);
        } catch (e) {
            console.error(`❌ Failed to parse template for ${example}:`, e);
            hasError = true;
        }
    } else {
        console.error(`❌ Missing template.json for ${example}`);
        hasError = true;
    }
});

if (hasError) {
    console.error('\n❌ VALIDATION FAILED');
    process.exit(1);
} else {
    console.log('\n✅ ALL ASSETS VALID');
    process.exit(0);
}
