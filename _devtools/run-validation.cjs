const { spawn } = require('child_process');
const path = require('path');

const VALIDATION_SCRIPTS = [
    { id: 'cleanup', script: 'check_cleanup.cjs', name: 'Cleanup & Reset' },
    { id: 'template', script: 'check_template_visibility.cjs', name: 'Template Visibility (The Save Proof)' },
    { id: 'db', script: 'check_db_record.cjs', name: 'DB Record (The Data Proof)' },
    { id: 'mockup', script: 'check_mockup.cjs', name: 'Dataflow Mockup (The System Proof)' }
];

async function runScript(scriptName) {
    return new Promise((resolve, reject) => {
        const proc = spawn('node', [path.join(__dirname, 'e2e', scriptName)], {
            stdio: 'inherit',
            cwd: path.resolve(__dirname, '..') // Run from root
        });

        proc.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`Script ${scriptName} failed with code ${code}`));
        });
    });
}

(async () => {
    const args = process.argv.slice(2);
    const filter = args.find(a => a.startsWith('--check='))?.split('=')[1];

    console.log('🛡️ STARTING STRICT VALIDATION PROTOCOL 🛡️');
    console.log('=======================================');

    let allPassed = true;

    for (const item of VALIDATION_SCRIPTS) {
        if (filter && filter !== 'all' && filter !== item.id) continue;

        console.log(`\n▶️ RUNNING: ${item.name} ...`);
        try {
            await runScript(item.script);
            console.log(`✅ PASS: ${item.name}`);
        } catch (e) {
            console.error(`❌ FAIL: ${item.name}`);
            allPassed = false;
            // Stop on fail?
            if (process.env.STOP_ON_FAIL !== 'false') break;
        }
    }

    console.log('\n=======================================');
    if (allPassed) {
        console.log('✅✅✅ ALL CHECKS PASSED. SYSTEM VERTRAUENSWÜRDIG. ✅✅✅');
        process.exit(0);
    } else {
        console.error('❌❌❌ VALIDATION FAILED. INTEGRITY COMPROMISED. ❌❌❌');
        process.exit(1);
    }
})();
