
import { Project, SyntaxKind, JsxElement, JsxSelfClosingElement, Node } from 'ts-morph';
import * as fs from 'fs';
import * as path from 'path';

// Output directory
const OUT_DIR = path.resolve('docs/architecture/UI_Elements');
if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
}

// Data structures
const ui_elements: any[] = [];
const texts: any[] = [];
const dyn_texts: any[] = []; // New array for dynamic texts
const buttons: any[] = [];
const scrollbars: any[] = [];
const columns: any[] = [];

// Map to track Node -> UI ID for parent linking
// const nodeUiIdMap = new Map<Node, string>();

// Initialize Project
console.log("Initializing Project...");
const project = new Project({
    tsConfigFilePath: 'tsconfig.json',
    skipAddingFilesFromTsConfig: true,
});

// Add source files
const patterns = [
    'src/core/ui/**/*.tsx',
    'src/components/**/*.tsx'
];
project.addSourceFilesAtPaths(patterns);

let uiCounter = 1;

function getUiId() {
    return `ui_${uiCounter++.toString().padStart(4, '0')
} `;
}

// Map to store temporary references to look up parents
// Key = `unique_id_of_node` -> `ui_id`
// Node ID = FilePath + ":" + StartPos

function getNodeKey(node: Node): string {
    return `${ node.getSourceFile().getFilePath() }:${ node.getStart() } `;
}

const posUiIdMap = new Map<string, string>();

console.log("Analyzing files...");
project.getSourceFiles().forEach(sourceFile => {
    const filePath = sourceFile.getFilePath();
    const relativePath = path.relative(process.cwd(), filePath);
    
    // Skip node_modules if somehow included
    if (relativePath.includes('node_modules')) return;

    // We do a single pass. forEachDescendant is preorder (parent first).
    
    sourceFile.forEachDescendant(node => {
        // 1. IDENTIFY ELEMENTS (Containers, Buttons, Generics)
        if (Node.isJsxElement(node) || Node.isJsxSelfClosingElement(node)) {
            const id = getUiId();
            const nodeKey = getNodeKey(node);
            posUiIdMap.set(nodeKey, id); // Register ID
            
            let tagName = '';
            let attributes: Node[] = [];
            
            if (Node.isJsxElement(node)) {
                tagName = node.getOpeningElement().getTagNameNode().getText();
                attributes = node.getOpeningElement().getAttributes();
            } else if (Node.isJsxSelfClosingElement(node)) {
                tagName = node.getTagNameNode().getText();
                attributes = node.getAttributes();
            }

            // Buttons
            if (tagName.toLowerCase().includes('button') || tagName === 'Btn') {
                 const line = node.getStartLineNumber();
                 let actionHandler = '';
                 let styleClass = '';
                 
                 attributes.forEach(attr => {
                     if (Node.isJsxAttribute(attr)) {
                         const name = (attr as any).getName ? (attr as any).getName() : (attr as any).getNameNode?.().getText();
                         
                         if (name === 'onClick') {
                             actionHandler = attr.getInitializer()?.getText() || 'handler';
                         }
                         if (name === 'className') {
                             styleClass = attr.getInitializer()?.getText() || '';
                         }
                         if (name === 'style') {
                             styleClass = 'inline-style';
                         }
                     }
                 });

                 buttons.push({
                     ui_id: id,
                     label_key: `button_label_${ id } `, // Placeholder
                     action_handler: actionHandler,
                     source_file: relativePath,
                     source_line: line,
                     style_class: styleClass
                 });
                 ui_elements.push({
                     ui_id: id,
                     type: 'button',
                     source_file: relativePath,
                     source_line: line
                 });
            }
            // Columns / Containers (Broad definition)
            else if (tagName.includes('Col') || tagName.includes('Row') || tagName.includes('Grid') || tagName.includes('Panel') || tagName.includes('Container') || tagName.includes('Div') || tagName === 'div') {
                const line = node.getStartLineNumber();
                let styleClass = '';
                 attributes.forEach(attr => {
                     if (Node.isJsxAttribute(attr)) {
                         const name = (attr as any).getName ? (attr as any).getName() : (attr as any).getNameNode?.().getText();
                         if (name === 'className') styleClass = attr.getInitializer()?.getText() || '';
                     }
                 });

                columns.push({
                    ui_id: id,
                    source_file: relativePath,
                    source_line: line,
                    style_class: styleClass,
                    component_type: tagName
                });
                 ui_elements.push({
                     ui_id: id,
                     type: 'container',
                     source_file: relativePath,
                     source_line: line
                 });
            }
            // Other Elements (Labels, Spans, etc.)
            else {
                 ui_elements.push({
                     ui_id: id,
                     type: 'element',
                     component_type: tagName,
                     source_file: relativePath,
                     source_line: node.getStartLineNumber()
                 });
            }

            // Scrollbars (Heuristic check for style overflow)
             attributes.forEach(attr => {
                 if (Node.isJsxAttribute(attr)) {
                     const name = (attr as any).getName ? (attr as any).getName() : (attr as any).getNameNode?.().getText();
                     
                     if (name === 'style') {
                         const styleText = attr.getInitializer()?.getText() || '';
                         if (styleText.includes('overflow') || styleText.includes('scroll')) {
                            const line = node.getStartLineNumber();
                            scrollbars.push({
                                ui_id: id,
                                source_file: relativePath,
                                source_line: line,
                                style_snippet: styleText,
                                component: tagName,
                                parent_ui_id: id 
                            });
                         }
                     }
                 }
             });
        }
        
        // 2. IDENTIFY TEXTS (Static)
        else if (Node.isJsxText(node)) {
            const text = node.getText().trim();
            if (text && !text.match(/^[\s\n]*$/)) {
                 const id = getUiId();
                 const line = node.getStartLineNumber();
                 
                 // Look up parent
                 let parentId = null;
                 let current = node.getParent();
                 while (current) {
                     const key = getNodeKey(current);
                     if (posUiIdMap.has(key)) {
                         parentId = posUiIdMap.get(key);
                         break;
                     }
                     current = current.getParent();
                 }

                 let styleRef = "inherit";
                 let parentType = "";
                 const parent = node.getParent();
                 if (Node.isJsxElement(parent)) {
                     const attrs = parent.getOpeningElement().getAttribute('style');
                     if (attrs) styleRef = "inline-style";
                     const className = parent.getOpeningElement().getAttribute('className');
                     if (className) styleRef = className.getText();
                     parentType = parent.getOpeningElement().getTagNameNode().getText();
                 } else if (Node.isJsxSelfClosingElement(parent)) {
                     parentType = parent.getTagNameNode().getText();
                 }

                 texts.push({
                     i18n_key: `extracted.${ path.basename(filePath, '.tsx').replace(/\./g, '_') }.${ line } `,
                     source_text: text,
                     source_file: relativePath,
                     source_line: line,
                     style_class: styleRef,
                     ui_id: id,
                     parent_ui_id: parentId,
                     parent_component: parentType
                 });
                 ui_elements.push({
                     ui_id: id,
                     type: 'text',
                     source_file: relativePath,
                     source_line: line,
                     i18n_key: `extracted.${ path.basename(filePath, '.tsx').replace(/\./g, '_') }.${ line } `,
                     style_reference: styleRef,
                     parent_ui_id: parentId
                 });
            }
        }

        // 3. IDENTIFY TEXT ATTRIBUTES
        else if (Node.isJsxAttribute(node)) {
            const name = (node as any).getName ? (node as any).getName() : '';
            if (['label', 'title', 'placeholder', 'alt'].includes(name)) {
                const initializer = node.getInitializer();
                if (initializer && Node.isStringLiteral(initializer)) {
                    const text = initializer.getLiteralText();
                    const id = getUiId();
                    const line = node.getStartLineNumber();
                    
                     // Look up parent element for this attribute
                     let parentId = null;
                     let current = node.getParent(); // JsxAttribute -> JsxOpeningElement -> JsxElement
                     while (current) {
                         const key = getNodeKey(current);
                         if (posUiIdMap.has(key)) {
                             parentId = posUiIdMap.get(key);
                             break;
                         }
                         current = current.getParent();
                     }

                    texts.push({
                        i18n_key: `extracted.${ path.basename(filePath, '.tsx').replace(/\./g, '_') }.${ name }.${ line } `,
                        source_text: text,
                        source_file: relativePath,
                        source_line: line,
                        style_class: "attribute",
                        ui_id: id,
                        parent_ui_id: parentId
                    });
                     ui_elements.push({
                         ui_id: id,
                         type: 'text-attribute',
                         source_file: relativePath,
                         source_line: line,
                         i18n_key: `extracted.${ path.basename(filePath, '.tsx').replace(/\./g, '_') }.${ name }.${ line } `,
                         parent_ui_id: parentId
                     });
                }
            }
        }

        // 4. IDENTIFY DYNAMIC TEXTS (JsxExpression)
        else if (Node.isJsxExpression(node)) {
            const expr = node.getExpression();
            if (expr) {
                // Ensure it is significant (not just an empty brace)
                const textContent = expr.getText();
                
                 // Look up parent
                 let parentId = null;
                 let current = node.getParent();
                 while (current) {
                     const key = getNodeKey(current);
                     if (posUiIdMap.has(key)) {
                         parentId = posUiIdMap.get(key);
                         break;
                     }
                     current = current.getParent();
                 }

                // Determine context
                let context = 'content';
                const parent = node.getParent();
                if (Node.isJsxAttribute(parent)) {
                    const parentName = (parent as any).getName ? (parent as any).getName() : '';
                    if (['label', 'title', 'placeholder', 'alt'].includes(parentName)) {
                         context = `attribute:${ parentName } `;
                    } else {
                        // Ignore events and style objects
                        return;
                    }
                } 
                
                // Only consider it "Dynamic Text" if it's content or a text-like attribute.
                if (context === 'content' || context.startsWith('attribute:')) {
                    const id = getUiId();
                    const line = node.getStartLineNumber();

                    // Try to find parent style (same logic as texts)
                    let styleRef = "inherit";
                    let parentType = "";
                    const parentNode = node.getParent();
                    if (Node.isJsxElement(parentNode)) {
                         const attrs = parentNode.getOpeningElement().getAttribute('style');
                         if (attrs) styleRef = "inline-style";
                         const className = parentNode.getOpeningElement().getAttribute('className');
                         if (className) styleRef = className.getText();
                         parentType = parentNode.getOpeningElement().getTagNameNode().getText();
                    } else if (Node.isJsxSelfClosingElement(parentNode)) {
                         parentType = parentNode.getTagNameNode().getText();
                    }

                    dyn_texts.push({
                        ui_id: id,
                        i18n_key: `extracted_dyn.${ path.basename(filePath, '.tsx').replace(/\./g, '_') }.${ line } `,
                        source_expression: textContent,
                        context: context,
                        source_file: relativePath,
                        source_line: line,
                        style_class: styleRef,
                        parent_ui_id: parentId,
                        parent_component: parentType
                    });
                    
                    ui_elements.push({
                        ui_id: id,
                        type: 'dynamic-text',
                        source_file: relativePath,
                        source_line: line,
                        style_reference: styleRef,
                        parent_ui_id: parentId
                    });
                }
            }
        }
    });
});

console.log(`Analyzed ${ project.getSourceFiles().length } files.`);
console.log(`Found ${ texts.length } texts, ${ dyn_texts.length } dynamic texts, ${ buttons.length } buttons, ${ columns.length } columns, ${ scrollbars.length } scrollbars.`);

fs.writeFileSync(path.join(OUT_DIR, 'ui_overview.json'), JSON.stringify(ui_elements, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'texts.json'), JSON.stringify(texts, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'dyn_texts.json'), JSON.stringify(dyn_texts, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'buttons.json'), JSON.stringify(buttons, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'scrollbars.json'), JSON.stringify(scrollbars, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'columns.json'), JSON.stringify(columns, null, 2));

console.log('JSON generation complete.');
