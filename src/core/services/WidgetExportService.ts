/**
 * WidgetExportService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_WIDGET_EXPORT__?: boolean;
    __TRIGGER_WIDGET_EXPORT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_WIDGET_EXPORT__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Export Button Click]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ exportDesignZip()       │ → Main entry point
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ ZipBuilder.addFile()    │ → Add manifest.json, design.json, README.md
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Base64 PNG Decode       │ → Optional preview.png from data URL
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ ZipBuilder.build()      │ → Create ZIP binary (STORE method)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Trigger Download        │ → Create Blob + download link
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Custom ZIP implementation (no external library)
 * - CRC32 checksum calculation
 * - DOS timestamp encoding
 * - Browser download trigger
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('widget-export', () => {
    console.log('[WidgetExportService] 🎯 TRIGGERED - Static service for widget ZIP export');
});

export interface WidgetExportMeta {
    type: 'custom-widget';
    name: string;
    version: string;
    author: string;
    description: string;
    category: string;
    displayMode: 'function' | 'window' | 'popup' | 'hover'; // Updated 2025-11-15
    dependencies?: string[];
    createdAt: string; // ISO
    targetDevices?: string[]; // From WindowDesign metadata
    orientation?: string; // From WindowDesign metadata
}

function textEncoder(str: string): Uint8Array {
    return new TextEncoder().encode(str);
}

// CRC32 Implementation
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(data: Uint8Array): number {
    let c = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
        c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

// Date to DOS time/date
function toDosDateTime(date: Date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = Math.floor(date.getSeconds() / 2); // DOS stores seconds/2

    const dosTime = (hours << 11) | (minutes << 5) | seconds;
    const dosDate = ((year - 1980) << 9) | (month << 5) | day;
    return { dosTime, dosDate };
}

class ZipBuilder {
    private files: { name: string; data: Uint8Array; crc: number; time: number; date: number; offset: number }[] = [];

    addFile(name: string, data: Uint8Array, modDate = new Date()) {
        const { dosTime, dosDate } = toDosDateTime(modDate);
        const crc = crc32(data);
        this.files.push({ name, data, crc, time: dosTime, date: dosDate, offset: 0 });
    }

    build(): Uint8Array {
        const encoder = new TextEncoder();
        const localHeaders: Uint8Array[] = [];
        const fileDatas: Uint8Array[] = [];
        let offset = 0;

        // Build local file headers + data
        for (const f of this.files) {
            f.offset = offset;
            const nameBytes = encoder.encode(f.name);
            const localHeader = new Uint8Array(30 + nameBytes.length);
            const view = new DataView(localHeader.buffer);
            let p = 0;
            view.setUint32(p, 0x04034b50, true); p += 4; // Local file header signature
            view.setUint16(p, 20, true); p += 2; // Version needed to extract
            view.setUint16(p, 0, true); p += 2;   // General purpose bit flag
            view.setUint16(p, 0, true); p += 2;   // Compression method 0 = STORE
            view.setUint16(p, f.time, true); p += 2; // File last mod time
            view.setUint16(p, f.date, true); p += 2; // File last mod date
            view.setUint32(p, f.crc, true); p += 4;  // CRC-32
            view.setUint32(p, f.data.length, true); p += 4; // Compressed size
            view.setUint32(p, f.data.length, true); p += 4; // Uncompressed size
            view.setUint16(p, nameBytes.length, true); p += 2; // File name length
            view.setUint16(p, 0, true); p += 2; // Extra field length
            localHeader.set(nameBytes, 30);

            localHeaders.push(localHeader);
            fileDatas.push(f.data);
            offset += localHeader.length + f.data.length;
        }

        const centralHeaders: Uint8Array[] = [];
        let centralSize = 0;
        for (const f of this.files) {
            const nameBytes = encoder.encode(f.name);
            const hdr = new Uint8Array(46 + nameBytes.length);
            const view = new DataView(hdr.buffer);
            let p = 0;
            view.setUint32(p, 0x02014b50, true); p += 4; // Central directory header signature
            view.setUint16(p, 20, true); p += 2; // Version made by
            view.setUint16(p, 20, true); p += 2; // Version needed
            view.setUint16(p, 0, true); p += 2;  // Flags
            view.setUint16(p, 0, true); p += 2;  // Method STORE
            view.setUint16(p, f.time, true); p += 2;
            view.setUint16(p, f.date, true); p += 2;
            view.setUint32(p, f.crc, true); p += 4;
            view.setUint32(p, f.data.length, true); p += 4;
            view.setUint32(p, f.data.length, true); p += 4;
            view.setUint16(p, nameBytes.length, true); p += 2;
            view.setUint16(p, 0, true); p += 2; // extra len
            view.setUint16(p, 0, true); p += 2; // comment len
            view.setUint16(p, 0, true); p += 2; // disk num
            view.setUint16(p, 0, true); p += 2; // internal attrs
            view.setUint32(p, 0, true); p += 4; // external attrs
            view.setUint32(p, f.offset, true); p += 4; // relative offset of local header
            hdr.set(nameBytes, 46);
            centralHeaders.push(hdr);
            centralSize += hdr.length;
        }

        const end = new Uint8Array(22);
        const endView = new DataView(end.buffer);
        const centralStart = offset;
        endView.setUint32(0, 0x06054b50, true); // End of central dir signature
        endView.setUint16(4, 0, true); // number of this disk
        endView.setUint16(6, 0, true); // disk with start of central dir
        endView.setUint16(8, this.files.length, true); // entries on this disk
        endView.setUint16(10, this.files.length, true); // total entries
        endView.setUint32(12, centralSize, true); // size of central dir
        endView.setUint32(16, centralStart, true); // offset of start of central dir
        endView.setUint16(20, 0, true); // comment length

        // Concatenate all pieces
        const totalSize = offset + centralSize + end.length;
        const out = new Uint8Array(totalSize);
        let pos = 0;
        for (let i = 0; i < localHeaders.length; i++) {
            out.set(localHeaders[i], pos); pos += localHeaders[i].length;
            out.set(fileDatas[i], pos); pos += fileDatas[i].length;
        }
        for (const ch of centralHeaders) { out.set(ch, pos); pos += ch.length; }
        out.set(end, pos);
        return out;
    }
}

export class WidgetExportService {
    private static instance: WidgetExportService;
    static getInstance(): WidgetExportService {
        if (!this.instance) this.instance = new WidgetExportService();
        return this.instance;
    }

    exportDesignZip(opts: { design: any; meta: WidgetExportMeta; readme?: string; previewPngDataUrl?: string }) {
        const { design, meta, readme = '# Widget\n\nGenerated by GameForge Studio.', previewPngDataUrl } = opts;
        const zip = new ZipBuilder();
        zip.addFile('manifest.json', textEncoder(JSON.stringify(meta, null, 2)));
        zip.addFile('design.json', textEncoder(JSON.stringify(design, null, 2)));
        zip.addFile('README.md', textEncoder(readme));

        if (previewPngDataUrl && previewPngDataUrl.startsWith('data:image/png;base64,')) {
            const b64 = previewPngDataUrl.split(',')[1];
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            zip.addFile('preview.png', bytes);
        }

        const bytes = zip.build();
        const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        const blob = new Blob([arrayBuffer as ArrayBuffer], { type: 'application/zip' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        const safeName = meta.name.replace(/[^a-z0-9_-]+/gi, '-');
        a.download = `${safeName}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
    }
}

export default WidgetExportService;
