
import { Project, SyntaxKind, JsxText, StringLiteral, Node } from 'ts-morph';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const SOURCE_DIR = 'src';
const OUTPUT_FILE = 'docs/architecture/UI_Elements/texts.json';

interface TextEntry {
    i18n_key: string;
    source_text: string;
    source_file: string;
    source_line: number;
    style_class: string;
    ui_id: string;
    parent_ui_id: string; // Simplified for now, or trace parent
    parent_component: string;
}

const project = new Project({
    tsConfigFilePath: 'tsconfig.json',
    skipAddingFilesFromTsConfig: true,
});

function getStyleClass(node: Node): string {
    const jsxElement = node.getFirstAncestorByKind(SyntaxKind.JsxElement);
    const jsxSelfClosing = node.getFirstAncestorByKind(SyntaxKind.JsxSelfClosingElement);

    let attributes;
    if (jsxElement) {
        attributes = jsxElement.getOpeningElement().getAttributes();
    } else if (jsxSelfClosing) {
        attributes = jsxSelfClosing.getAttributes();
    } else {
        return "unknown";
    }

    // Filter for JsxAttribute only (ignore spread attributes)
    const jsxAttributes = attributes.filter(a => Node.isJsxAttribute(a));

    const classNameAttr = jsxAttributes.find(a => a.getNameNode().getText() === 'className');
    if (classNameAttr) {
        const init = classNameAttr.getInitializer();
        if (init && Node.isStringLiteral(init)) {
            return `className="${init.getLiteralText()}"`;
        }
        return `className={...}`; // dynamic
    }

    const styleAttr = jsxAttributes.find(a => a.getNameNode().getText() === 'style');
    if (styleAttr) {
        return "inline-style";
    }

    return "inherit";
}

function getParentComponent(node: Node): string {
    const jsxElement = node.getFirstAncestorByKind(SyntaxKind.JsxElement);
    if (jsxElement) {
        return jsxElement.getOpeningElement().getTagNameNode().getText();
    }
    const jsxSelfClosing = node.getFirstAncestorByKind(SyntaxKind.JsxSelfClosingElement);
    if (jsxSelfClosing) {
        return jsxSelfClosing.getTagNameNode().getText();
    }
    return "unknown";
}

// Load existing data to preserve IDs if possible
let existingEntries: TextEntry[] = [];
if (fs.existsSync(OUTPUT_FILE)) {
    try {
        existingEntries = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf-8'));
    } catch (e) {
        console.error("Error reading existing file", e);
    }
}

// Build map for quick lookup
// Key: file:line:text -> Entry
const entryMap = new Map<string, TextEntry>();
existingEntries.forEach(e => {
    // Normalize path separators
    const normalizedPath = e.source_file.replace(/\\\\/g, '/').replace(/\\/g, '/');
    const key = `${normalizedPath}:${e.source_text}`; // Line might change, so maybe just file+text?
    // Using file+text+line for now, but line is fragile.
    // Let's use file+text as primary key for preservation if unique.
    // If duplicates exist in file, we might map sequentially.
    // For this script, let's just append new ones if not exact match.
});

const newEntries: TextEntry[] = [];
let uiIdCounter = 10000; // start high to avoid collision or parse max existing

// Parse max ui_id
existingEntries.forEach(e => {
    const match = e.ui_id.trim().match(/ui_(\d+)/);
    if (match) {
        const id = parseInt(match[1]);
        if (id > uiIdCounter) uiIdCounter = id;
    }
});

function normalizePath(p: string) {
    return p.replace(/\\/g, '/');
}

const files = project.addSourceFilesAtPaths(`${SOURCE_DIR}/**/*.tsx`);

console.log(`Scanning ${files.length} files...`);

for (const sourceFile of files) {
    const filePath = path.relative(process.cwd(), sourceFile.getFilePath());

    // Recursive function to walk nodes
    sourceFile.forEachDescendant((node, traversal) => {
        let text = '';
        let shouldAdd = false;

        // 1. JSX Text
        if (Node.isJsxText(node)) {
            text = node.getText().trim();
            if (text.length > 0) {
                shouldAdd = true;
            }
        }
        // 2. String Literal in JSX Expression (e.g. <div>{"Hello"}</div> or ternary)
        else if (Node.isStringLiteral(node)) {
            // Check if it's inside a JSX element or attribute
            const isInJsx = node.getFirstAncestorByKind(SyntaxKind.JsxElement) || node.getFirstAncestorByKind(SyntaxKind.JsxSelfClosingElement);
            // Verify it's not an import path or internal key
            if (isInJsx && !node.getParentIfKind(SyntaxKind.ImportDeclaration)) {
                // Exclude attribute names, include attribute values like title="foo"
                const attr = node.getParentIfKind(SyntaxKind.JsxAttribute);
                if (attr) {
                    // It's the value of an attribute?
                    // <div className="foo"> -> "foo" is valid string literal.
                    // But we usually want VISIBLE text.
                    // Attributes like title, placeholder, alt, aria-label are visible/accessible.
                    const attrName = attr.getNameNode().getText();
                    if (['title', 'placeholder', 'alt', 'aria-label', 'label'].includes(attrName)) {
                        text = node.getLiteralText();
                        shouldAdd = true;
                    }
                } else {
                    // Inside expression? <div>{isTrue ? "Yes" : "No"}</div>
                    // This finds "Yes" and "No".
                    const expr = node.getParentIfKind(SyntaxKind.JsxExpression);
                    if (expr) {
                        text = node.getLiteralText();
                        shouldAdd = true;
                    }
                }
            }
        }

        if (shouldAdd && text) {
            // Check if already exists
            const line = node.getStartLineNumber();
            const normalizedFilePath = normalizePath(filePath);

            // Check exact match in existing
            const existing = existingEntries.find(e =>
                normalizePath(e.source_file) === normalizedFilePath &&
                e.source_text === text &&
                Math.abs(e.source_line - line) < 5 // Fuzzy line match
            );

            if (existing) {
                // Update line number if changed
                existing.source_line = line;
                // Ensure it's in the final list
                if (!newEntries.includes(existing)) {
                    newEntries.push(existing);
                }
            } else {
                // Create new
                uiIdCounter++;
                const cleanFileName = path.basename(filePath, '.tsx');
                const i18n_key = `extracted.${cleanFileName}.${line}`;

                const entry: TextEntry = {
                    i18n_key: i18n_key,
                    source_text: text,
                    source_file: filePath, // Keep generic sep or strictly backslash as per user file?
                    // User file uses double backslash in JSON.
                    // We can convert to that format at write time.
                    source_line: line,
                    style_class: getStyleClass(node),
                    ui_id: `ui_${uiIdCounter} `,
                    parent_ui_id: `ui_${uiIdCounter - 1} `, // Dummy parent logic for now
                    parent_component: getParentComponent(node)
                };
                newEntries.push(entry);
            }
        }
    });
}

// Sort by file and line
newEntries.sort((a, b) => {
    if (a.source_file !== b.source_file) return a.source_file.localeCompare(b.source_file);
    return a.source_line - b.source_line;
});

// Format with double backslashes for Windows path compat if desired, or keep standard.
// The existing file uses "src\\components\\..."
const finalEntries = newEntries.map(e => ({
    ...e,
    source_file: e.source_file.replace(/\//g, '\\\\')
}));

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalEntries, null, 2));
console.log(`Updated ${OUTPUT_FILE} with ${finalEntries.length} entries.`);
