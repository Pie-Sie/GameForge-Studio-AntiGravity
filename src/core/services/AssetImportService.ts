/**
 * AssetImportService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_ASSET_IMPORT__?: boolean;
    __TRIGGER_ASSET_IMPORT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_ASSET_IMPORT__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [ZIP File Upload]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ importZipPackage()      │ → Loads ZIP as ArrayBuffer
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ JSZip.loadAsync()       │ → Extracts ZIP contents
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Validate Required Files │ → manifest.json, design.json, README.md
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Parse & Validate        │ → JSON parsing + field validation
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ WindowDefinitionService │ → Save to project if projectId given
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - ZIP package extraction (JSZip)
 * - Manifest validation (type, name, version, displayMode)
 * - Preview image handling (PNG to Blob)
 * - Integration with WindowDefinitionService
 */

import JSZip from 'jszip';
import { WindowDefinitionService } from './WindowDefinitionService';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('asset-import', () => {
    console.log('[AssetImportService] 🎯 TRIGGERED - Static service for ZIP import');
});

export interface ImportResult {
  success: boolean;
  errors?: string[];
  warnings?: string[];
  details?: any;
  imported?: {
    designId?: string;
    designName?: string;
  };
}

export interface ImportManifest {
  type: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category: string;
  displayMode: 'function' | 'window' | 'popup' | 'hover';
  dependencies: string[];
  createdAt: string;
}

export class AssetImportService {
  /**
   * Importiert ein Widget-Package aus einer .zip-Datei (als ArrayBuffer)
   * @param zipData - ArrayBuffer der .zip-Datei
   * @param projectId - Projekt-ID für WindowDefinitionService
   */
  static async importZipPackage(zipData: ArrayBuffer, projectId?: string): Promise<ImportResult> {
    try {
      const zip = await JSZip.loadAsync(zipData);
      
      // Erwartete Dateien prüfen (preview.png optional)
      const requiredFiles = ['manifest.json', 'design.json', 'README.md'];
      const missing = requiredFiles.filter(f => !zip.file(f));
      if (missing.length > 0) {
        return { success: false, errors: [`Fehlende Dateien: ${missing.join(', ')}`] };
      }
      const warnings: string[] = [];
      const hasPreview = !!zip.file('preview.png');
      if (!hasPreview) {
        warnings.push('Kein Vorschaubild (preview.png) im Paket gefunden – Import wird fortgesetzt.');
      }
      
      // manifest.json parsen
      const manifestStr = await zip.file('manifest.json')!.async('string');
      const manifest: ImportManifest = JSON.parse(manifestStr);
      
      // Validierung: Required Fields
      const requiredManifestFields = ['type', 'name', 'version', 'author', 'displayMode'];
      const missingFields = requiredManifestFields.filter(f => !(f in manifest));
      if (missingFields.length > 0) {
        return { success: false, errors: [`Fehlende Manifest-Felder: ${missingFields.join(', ')}`] };
      }
      
      // design.json parsen
      const designStr = await zip.file('design.json')!.async('string');
      const design = JSON.parse(designStr);
      
      // preview.png als Blob (optional)
      let previewBlob: Blob | undefined;
      let previewUrl: string | undefined;
      if (hasPreview) {
        previewBlob = await zip.file('preview.png')!.async('blob');
        previewUrl = URL.createObjectURL(previewBlob);
      }
      
      // README.md als Text
  const readme = await zip.file('README.md')!.async('string');
      
      // Integration in WindowDefinitionService (wenn projectId vorhanden)
      let designId: string | undefined;
      if (projectId) {
        // Map displayMode to customWidget.displayMode
        const mapDisplayMode = (mode: string): 'window' | 'popup-hover' | 'inline' => {
          if (mode === 'window') return 'window';
          if (mode === 'popup' || mode === 'hover') return 'popup-hover';
          return 'inline';
        };
        
        const windowDef = {
          id: `imported-${manifest.name.toLowerCase().replace(/\s/g, '-')}-${Date.now()}`,
          name: manifest.name,
          layout: design.layout || [],
          frameConfig: design.frameConfig || { width: 400, height: 300, backgroundColor: '#1a1a1a' },
          displayMode: manifest.displayMode,
          previewImageUrl: previewUrl,
          // Store import metadata in customWidget for backward compatibility
          customWidget: {
            displayMode: mapDisplayMode(manifest.displayMode),
            category: manifest.category || 'Imported',
            author: manifest.author,
            version: manifest.version,
            description: manifest.description,
            createdAt: manifest.createdAt || new Date().toISOString()
          }
        };
        
        await WindowDefinitionService.getInstance().save(projectId, windowDef);
        designId = windowDef.id;
      }
      
      return { 
        success: true, 
        warnings: warnings.length ? warnings : undefined,
        details: { manifest, design, previewBlob, readme },
        imported: {
          designId: designId,
          designName: manifest.name
        }
      };
    } catch (e: any) {
      return { success: false, errors: [e.message || 'Unbekannter Fehler beim Import'] };
    }
  }
}
