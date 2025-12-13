/**
 * Documentation Link Checker & Fixer
 * 
 * Scannt alle .md Dateien und prüft interne Links
 * Kann Links automatisch fixen wenn --fix flag gesetzt ist
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LinkIssue {
    file: string;
    line: number;
    linkText: string;
    linkTarget: string;
    issue: 'broken' | 'outdated' | 'relative-path';
    suggestion?: string;
}

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(PROJECT_ROOT, 'docs');

// Bekannte Pfad-Migrationen (alt → neu)
const PATH_MIGRATIONS: Record<string, string> = {
    'MANUEL_MODE_TEST_GUIDE.md': 'docs/tests/MANUEL_MODE_TEST_GUIDE.md',
    'LABEL_WIDGET_BROWSER_TEST.md': 'docs/widgets/LABEL_WIDGET_BROWSER_TEST.md',
    'WIDGET_DEVELOPMENT_GUIDELINES.md': 'docs/WIDGET_DEVELOPMENT_GUIDELINES.md',
    'MASTERPLAN.md': 'docs/MASTERPLAN.md',
    'NODE_OUTPUT_CATEGORIES.md': 'docs/NODE_OUTPUT_CATEGORIES.md',
    'PLANNING_NODE_INTEGRATION_SERVICE.md': 'docs/PLANNING_NODE_INTEGRATION_SERVICE.md',
};

function findAllMarkdownFiles(dir: string): string[] {
    const results: string[] = [];
    const items = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const item of items) {
        const fullPath = path.join(dir, item.name);
        
        if (item.isDirectory()) {
            // Skip node_modules, .git, etc.
            if (!item.name.startsWith('.') && item.name !== 'node_modules') {
                results.push(...findAllMarkdownFiles(fullPath));
            }
        } else if (item.name.endsWith('.md')) {
            results.push(fullPath);
        }
    }
    
    return results;
}

function extractLinks(content: string): Array<{ text: string; target: string; line: number }> {
    const links: Array<{ text: string; target: string; line: number }> = [];
    const lines = content.split('\n');
    
    // Markdown Link: [text](target)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    
    lines.forEach((line, index) => {
        let match;
        while ((match = linkRegex.exec(line)) !== null) {
            const text = match[1];
            const target = match[2];
            
            // Nur interne Links prüfen (keine http://, mailto:, etc.)
            if (!target.startsWith('http://') && 
                !target.startsWith('https://') && 
                !target.startsWith('mailto:') &&
                !target.startsWith('#')) {
                links.push({ text, target, line: index + 1 });
            }
        }
    });
    
    return links;
}

function checkLinkExists(linkTarget: string, sourceFile: string): boolean {
    // Resolve relativ zum Source-File
    const resolvedPath = path.resolve(path.dirname(sourceFile), linkTarget);
    return fs.existsSync(resolvedPath);
}

function suggestFix(linkTarget: string): string | undefined {
    const basename = path.basename(linkTarget);
    
    // Prüfe bekannte Migrationen
    if (PATH_MIGRATIONS[basename]) {
        return PATH_MIGRATIONS[basename];
    }
    
    // Suche File im docs/ Verzeichnis
    const allFiles = findAllMarkdownFiles(DOCS_DIR);
    const match = allFiles.find(f => path.basename(f) === basename);
    
    if (match) {
        return path.relative(PROJECT_ROOT, match);
    }
    
    return undefined;
}

function scanFile(filePath: string): LinkIssue[] {
    const content = fs.readFileSync(filePath, 'utf-8');
    const links = extractLinks(content);
    const issues: LinkIssue[] = [];
    
    for (const link of links) {
        const exists = checkLinkExists(link.target, filePath);
        
        if (!exists) {
            const suggestion = suggestFix(link.target);
            issues.push({
                file: path.relative(PROJECT_ROOT, filePath),
                line: link.line,
                linkText: link.text,
                linkTarget: link.target,
                issue: 'broken',
                suggestion
            });
        }
    }
    
    return issues;
}

function fixLinks(filePath: string, issues: LinkIssue[]): number {
    let content = fs.readFileSync(filePath, 'utf-8');
    let fixCount = 0;
    
    // Sort by line (descending) to avoid offset issues
    const sortedIssues = issues.sort((a, b) => b.line - a.line);
    
    for (const issue of sortedIssues) {
        if (!issue.suggestion) continue;
        
        // Replace link target
        const oldLink = `](${issue.linkTarget})`;
        const newLink = `](${issue.suggestion})`;
        
        const newContent = content.replace(oldLink, newLink);
        
        if (newContent !== content) {
            content = newContent;
            fixCount++;
        }
    }
    
    if (fixCount > 0) {
        fs.writeFileSync(filePath, content, 'utf-8');
    }
    
    return fixCount;
}

async function main() {
    const args = process.argv.slice(2);
    const shouldFix = args.includes('--fix');
    
    console.log('🔍 DOCUMENTATION LINK CHECKER\n');
    console.log('=' .repeat(60));
    
    // Find all markdown files
    const markdownFiles = findAllMarkdownFiles(PROJECT_ROOT);
    console.log(`\n📄 Found ${markdownFiles.length} markdown files\n`);
    
    // Scan all files
    let allIssues: LinkIssue[] = [];
    
    for (const file of markdownFiles) {
        const issues = scanFile(file);
        allIssues.push(...issues);
    }
    
    // Report issues
    if (allIssues.length === 0) {
        console.log('✅ NO BROKEN LINKS FOUND!\n');
        return;
    }
    
    console.log(`❌ Found ${allIssues.length} broken link(s):\n`);
    
    // Group by file
    const issuesByFile = allIssues.reduce((acc, issue) => {
        if (!acc[issue.file]) acc[issue.file] = [];
        acc[issue.file].push(issue);
        return acc;
    }, {} as Record<string, LinkIssue[]>);
    
    for (const [file, issues] of Object.entries(issuesByFile)) {
        console.log(`\n📄 ${file}:`);
        for (const issue of issues) {
            console.log(`   Line ${issue.line}: [${issue.linkText}](${issue.linkTarget})`);
            if (issue.suggestion) {
                console.log(`   ✅ Suggestion: ${issue.suggestion}`);
            } else {
                console.log(`   ⚠️  No fix found - file may be deleted or moved`);
            }
        }
    }
    
    // Fix if requested
    if (shouldFix) {
        console.log('\n' + '='.repeat(60));
        console.log('\n🔧 APPLYING FIXES...\n');
        
        let totalFixed = 0;
        
        for (const [file, issues] of Object.entries(issuesByFile)) {
            const fixableIssues = issues.filter(i => i.suggestion);
            if (fixableIssues.length === 0) continue;
            
            const filePath = path.join(PROJECT_ROOT, file);
            const fixCount = fixLinks(filePath, fixableIssues);
            totalFixed += fixCount;
            
            console.log(`✅ ${file}: Fixed ${fixCount} link(s)`);
        }
        
        console.log(`\n✅ Total: Fixed ${totalFixed} link(s)`);
    } else {
        console.log('\n' + '='.repeat(60));
        console.log('\n💡 Run with --fix to automatically fix broken links');
    }
    
    console.log('\n' + '='.repeat(60));
}

main().catch(console.error);
