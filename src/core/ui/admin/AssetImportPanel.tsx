/**
 * AssetImportPanel
 * Admin-UI zum Importieren von Custom Widget Packages (.zip)
 * - Drag & Drop Interface
 * - File Picker
 * - Import Status & Feedback
 */

import React, { useState } from 'react';
import { AssetImportService, ImportResult } from '../../services/AssetImportService';

interface AssetImportPanelProps {
  projectId: string;
  onImportSuccess?: (designId: string, designName: string) => void;
}

export const AssetImportPanel: React.FC<AssetImportPanelProps> = ({ projectId, onImportSuccess }) => {
  const [dragActive, setDragActive] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      setResult({ success: false, errors: ['Nur .zip-Dateien werden unterstützt'] });
      return;
    }

    setImporting(true);
    setResult(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const importResult = await AssetImportService.importZipPackage(arrayBuffer, projectId);
      setResult(importResult);

      if (importResult.success && importResult.imported && onImportSuccess) {
        onImportSuccess(importResult.imported.designId!, importResult.imported.designName!);
      }
    } catch (e: any) {
      setResult({ success: false, errors: [e.message || 'Import fehlgeschlagen'] });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Custom Widget Import</h2>
      
      {/* Drag & Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        style={{
          border: dragActive ? '3px dashed #4CAF50' : '2px dashed #ccc',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          backgroundColor: dragActive ? '#f0f8f0' : '#f9f9f9',
          cursor: 'pointer',
          transition: 'all 0.3s ease'
        }}
      >
        <p style={{ fontSize: '18px', margin: '10px 0' }}>
          {dragActive ? '📦 Drop hier!' : '📦 .zip Package hierher ziehen'}
        </p>
        <p style={{ color: '#666', margin: '10px 0' }}>oder</p>
        
        {/* File Picker */}
        <label htmlFor="file-upload" style={{
          display: 'inline-block',
          padding: '10px 20px',
          backgroundColor: '#2196F3',
          color: 'white',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px'
        }}>
          Datei auswählen
        </label>
        <input
          id="file-upload"
          type="file"
          accept=".zip"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      {/* Import Status */}
      {importing && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#fff3cd',
          border: '1px solid #ffc107',
          borderRadius: '4px'
        }}>
          <p>⏳ Importiere Widget Package...</p>
        </div>
      )}

      {/* Success Message */}
      {result && result.success && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#d4edda',
          border: '1px solid #28a745',
          borderRadius: '4px'
        }}>
          <p style={{ fontWeight: 'bold', color: '#155724' }}>✅ Import erfolgreich!</p>
          <p style={{ margin: '5px 0' }}>Widget: {result.imported?.designName}</p>
          <p style={{ margin: '5px 0', fontSize: '12px', color: '#666' }}>
            Design-ID: {result.imported?.designId}
          </p>
          {result.warnings && result.warnings.length > 0 && (
            <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#fffbea', border: '1px solid #ffe58f', borderRadius: '4px' }}>
              <p style={{ fontWeight: 600, color: '#8d6b00', margin: 0 }}>⚠️ Hinweise:</p>
              <ul style={{ margin: '6px 0 0 18px', color: '#8d6b00' }}>
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          <p style={{ marginTop: '10px' }}>
            Das Widget ist jetzt in der Library verfügbar!
          </p>
        </div>
      )}

      {/* Error Message */}
      {result && !result.success && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#f8d7da',
          border: '1px solid #dc3545',
          borderRadius: '4px'
        }}>
          <p style={{ fontWeight: 'bold', color: '#721c24' }}>❌ Import fehlgeschlagen</p>
          {result.errors?.map((err, idx) => (
            <p key={idx} style={{ margin: '5px 0', color: '#721c24' }}>• {err}</p>
          ))}
        </div>
      )}

      {/* Info Box */}
      <div style={{
        marginTop: '20px',
        padding: '15px',
        backgroundColor: '#e7f3ff',
        border: '1px solid #2196F3',
        borderRadius: '4px',
        fontSize: '14px'
      }}>
        <p style={{ fontWeight: 'bold', marginBottom: '8px' }}>📋 Erforderliche Dateien im Package:</p>
        <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
          <li>manifest.json (Widget Metadata)</li>
          <li>design.json (Layout & Konfiguration)</li>
          <li>README.md (Dokumentation)</li>
        </ul>
        <p style={{ marginTop: '6px', color: '#446' }}>
          Optional: preview.png (Vorschaubild). Wenn fehlt, wird der Import mit Hinweis fortgesetzt.
        </p>
      </div>
    </div>
  );
};

export default AssetImportPanel;
