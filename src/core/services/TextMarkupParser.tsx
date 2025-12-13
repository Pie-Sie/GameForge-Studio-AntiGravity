/**
 * Text Markup Parser
 * 
 * Parst Mini-Markup für Inline-Text-Styling:
 * - x^2^ → <sup>2</sup> (Superscript)
 * - H~2~O → H<sub>2</sub>O (Subscript)
 * - **bold** → <strong>bold</strong> (Bold)
 * - *italic* → <em>italic</em> (Italic)
 * - __underline__ → <u>underline</u> (Underline)
 * - ~~strike~~ → <s>strike</s> (Strikethrough)
 * 
 * Usage:
 * const parsed = TextMarkupParser.parse("H~2~O is water");
 * // Result: JSX elements with <sub>, <sup>, etc.
 */

import React from 'react';

export interface MarkupToken {
    type: 'text' | 'sup' | 'sub' | 'bold' | 'italic' | 'underline' | 'strike';
    content: string;
}

export class TextMarkupParser {
    /**
     * Parse Text mit Mini-Markup → React Elements
     */
    static parse(text: string): React.ReactNode[] {
        const tokens = this.tokenize(text);
        return tokens.map((token, idx) => this.renderToken(token, idx));
    }

    /**
     * Tokenize Text (Markup → Tokens)
     */
    private static tokenize(text: string): MarkupToken[] {
        const tokens: MarkupToken[] = [];
        let remaining = text;
        let position = 0;

        // Regex für alle Markup-Typen (greedy matching, längste zuerst)
        const patterns = [
            { regex: /\*\*(.+?)\*\*/g, type: 'bold' as const },      // **bold**
            { regex: /__(.+?)__/g, type: 'underline' as const },     // __underline__
            { regex: /~~(.+?)~~/g, type: 'strike' as const },        // ~~strike~~
            { regex: /\*(.+?)\*/g, type: 'italic' as const },        // *italic*
            { regex: /\^(.+?)\^/g, type: 'sup' as const },           // ^super^
            { regex: /~(.+?)~/g, type: 'sub' as const }              // ~sub~
        ];

        while (remaining.length > 0) {
            let matched = false;

            // Versuche alle Patterns
            for (const pattern of patterns) {
                const regex = new RegExp(pattern.regex.source, 'g');
                regex.lastIndex = 0;
                const match = regex.exec(remaining);

                if (match && match.index === 0) {
                    // Match gefunden am Start
                    tokens.push({
                        type: pattern.type,
                        content: match[1]
                    });
                    remaining = remaining.slice(match[0].length);
                    position += match[0].length;
                    matched = true;
                    break;
                }
            }

            if (!matched) {
                // Kein Match → nächstes Zeichen als Text
                // Suche nächste Position mit potentiellem Markup
                let nextMarkupPos = remaining.length;
                for (const pattern of patterns) {
                    const regex = new RegExp(pattern.regex.source);
                    regex.lastIndex = 0;
                    const match = regex.exec(remaining.slice(1));
                    if (match) {
                        nextMarkupPos = Math.min(nextMarkupPos, match.index + 1);
                    }
                }

                const textChunk = remaining.slice(0, nextMarkupPos);
                if (textChunk.length > 0) {
                    // Merge mit vorherigem Text-Token wenn möglich
                    if (tokens.length > 0 && tokens[tokens.length - 1].type === 'text') {
                        tokens[tokens.length - 1].content += textChunk;
                    } else {
                        tokens.push({ type: 'text', content: textChunk });
                    }
                }
                remaining = remaining.slice(nextMarkupPos);
                position += nextMarkupPos;
            }
        }

        return tokens;
    }

    /**
     * Render Token als React Element
     */
    private static renderToken(token: MarkupToken, key: number): React.ReactNode {
        switch (token.type) {
            case 'sup':
                return <sup key={key}>{token.content}</sup>;
            case 'sub':
                return <sub key={key}>{token.content}</sub>;
            case 'bold':
                return <strong key={key}>{token.content}</strong>;
            case 'italic':
                return <em key={key}>{token.content}</em>;
            case 'underline':
                return <u key={key}>{token.content}</u>;
            case 'strike':
                return <s key={key}>{token.content}</s>;
            case 'text':
            default:
                return token.content;
        }
    }

    /**
     * Info Text für User (Markup-Hilfe)
     */
    static readonly HELP_TEXT = `
Mini-Markup Syntax:

Subscript (H₂O):    H~2~O
Superscript (x²):   x^2^
Bold:               **bold**
Italic:             *italic*
Underline:          __underline__
Strikethrough:      ~~strike~~

Examples:
- "H~2~O" → H₂O (water formula)
- "E=mc^2^" → E=mc² (Einstein's equation)
- "**Important**: This is __underlined__"
    `.trim();
}
