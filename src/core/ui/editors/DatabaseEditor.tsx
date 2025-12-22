/**
 * DatabaseEditor.tsx
 * 
 * Visueller Datenbank-Editor für Template-Admins.
 * Zeigt Collections, Schema und Node-Referenzen.
 * 
 * DEBUG FLAGS:
 * - window.__DEBUG_DATABASE_EDITOR__ (boolean) - Aktiviert detaillierte Logs
 * - window.__TRIGGER_DATABASE_EDITOR__ (function) - Manueller Trigger
 */

import React, { useState, useEffect } from 'react';
import SchemaAnalyzerService, { CollectionUsage, FieldUsage, NodeRef } from '../../services/SchemaAnalyzerService';
import DatabaseSchemaService from '../../services/DatabaseSchemaService';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
import { DBConnectionDialog, DBConnection } from './DBConnectionDialog';
import { EventBus } from '../../ecs/EventBus';
import { DatabaseConfigService } from '../../services/DatabaseConfigService';
import { DatabaseLayerPanel } from '../database/DatabaseLayerPanel';
import './DatabaseEditor.css';

// ============================================================================
// DEBUG SYSTEM
// ============================================================================

declare global {
  interface Window {
    __DEBUG_DATABASE_EDITOR__?: boolean;
    __TRIGGER_DATABASE_EDITOR__?: () => void;
  }
}

const DEBUG = () => window.__DEBUG_DATABASE_EDITOR__ ?? false;

// ============================================================================
// INTERFACES
// ============================================================================

interface DatabaseEditorProps {
  onClose: () => void;
}

interface CollectionSchema {
  name: string;
  fields: FieldSchema[];
}

interface FieldSchema {
  name: string;
  type: string;
  required: boolean;
  default?: any;
}

// ============================================================================
// COMPONENT
// ============================================================================

const DatabaseEditor: React.FC<DatabaseEditorProps> = ({ onClose }) => {
  const [collections, setCollections] = useState<string[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [collectionUsage, setCollectionUsage] = useState<CollectionUsage | null>(null);
  const [selectedField, setSelectedField] = useState<string | null>(null);
  const [fieldUsage, setFieldUsage] = useState<FieldUsage | null>(null);
  const [showNewCollectionDialog, setShowNewCollectionDialog] = useState(false);
  const [showNewFieldDialog, setShowNewFieldDialog] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('string');

  // DB Connection State
  const [connectedDB, setConnectedDB] = useState<DBConnection | null>(null);
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);

  // Left Panel disabled state
  const [leftPanelDisabled, setLeftPanelDisabled] = useState(true);

  // Data Preview State
  const [collectionData, setCollectionData] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // ==========================================================================
  // DEBUG TRIGGER REGISTRATION
  // ==========================================================================

  useEffect(() => {
    window.__TRIGGER_DATABASE_EDITOR__ = () => {
      console.log('[DatabaseEditor] 🎯 MANUAL TRIGGER');
      console.log('[DatabaseEditor] State:', {
        timestamp: new Date().toISOString(),
        collections: collections.length,
        selectedCollection,
        selectedField,
      });
    };

    DataflowServiceRegistry.registerTriggerCallback('database-editor', () => {
      console.log('[DatabaseEditor] 🎯 DATAFLOW TRIGGER');
      logCurrentState();
    });

    if (DEBUG()) console.log('[DatabaseEditor] Debug trigger registered');

    return () => {
      delete window.__TRIGGER_DATABASE_EDITOR__;
    };
  }, [collections, selectedCollection, selectedField]);

  // ==========================================================================
  // LIFECYCLE
  // ==========================================================================

  useEffect(() => {
    // 1. Check DatabaseConfigService (Global App Config)
    const activeConfig = DatabaseConfigService.getInstance().getActiveConfig();
    if (activeConfig) {
      if (DEBUG()) console.log('[DatabaseEditor] Found active config from Service:', activeConfig.name);
      setConnectedDB({
        type: 'service', // Custom type 'service' to indicate managed by ConfigService
        name: activeConfig.name,
        connectionString: 'Managed'
      });
      setShowConnectionDialog(false);
      // Load collections immediately
      // Note: loadCollections is called by next useEffect or we can call it here if we depend on connectedDB state
    } else {
      // 2. Check localStorage for manual connection
      const savedConnection = localStorage.getItem('db-editor-connection');
      if (savedConnection) {
        try {
          const connection = JSON.parse(savedConnection);
          setConnectedDB(connection);
        } catch (err) {
          console.error('[DatabaseEditor] Failed to restore connection:', err);
        }
      } else {
        setShowConnectionDialog(true);
      }
    }

    // 3. Listen for Config Changes (e.g. from Asset Wizard)
    const handleConfigChange = (config: any) => {
      if (DEBUG()) console.log('[DatabaseEditor] Config changed event received:', config.name);
      setConnectedDB({
        type: 'service',
        name: config.name,
        connectionString: 'Managed'
      });
      setShowConnectionDialog(false);
      setTimeout(() => loadCollections(), 100);
    };

    EventBus.getInstance().subscribe('database:config_changed', handleConfigChange);

    loadCollections();

    return () => {
      EventBus.getInstance().unsubscribe('database:config_changed', handleConfigChange);
    };
  }, []);

  useEffect(() => {
    if (selectedCollection) {
      loadCollectionUsage(selectedCollection);
      loadCollectionData(selectedCollection);
    }
  }, [selectedCollection]);

  useEffect(() => {
    if (selectedCollection && selectedField) {
      loadFieldUsage(selectedCollection, selectedField);
    }
  }, [selectedCollection, selectedField]);

  // ==========================================================================
  // DATA LOADING
  // ==========================================================================

  // ==========================================================================
  // DATA LOADING
  // ==========================================================================

  const loadCollections = async () => {
    if (DEBUG()) console.log('[DatabaseEditor] Loading collections...');

    // 1. Try Live Service (Mocked or Real)
    try {
      // We use the service directly. It handles config check internally (or we handle error).
      const service = DatabaseSchemaService.getInstance();
      const result = await service.listCollections();

      if (result.success && Array.isArray(result.data)) {
        setCollections(result.data);
        if (DEBUG()) console.log('[DatabaseEditor] ✅ Collections loaded from Service:', result.data);
        return;
      }
    } catch (e) {
      console.warn('[DatabaseEditor] Service load failed, falling back to analyzer', e);
    }

    // 2. Fallback: Schema Analyzer (Static Analysis of Code)
    const cols = SchemaAnalyzerService.getCollections();
    setCollections(cols);
    if (DEBUG()) console.log('[DatabaseEditor] ✅ Collections loaded from Analyzer:', cols);
  };

  const loadCollectionUsage = async (collection: string) => {
    if (DEBUG()) console.log('[DatabaseEditor] Loading collection usage:', collection);

    // 1. Try Analyzer (Static Code Analysis)
    let usage = SchemaAnalyzerService.getCollectionUsage(collection);

    // 2. Fallback: Live DB Schema (If Analyzer has no data)
    if (!usage) {
      if (DEBUG()) console.log('[DatabaseEditor] Analyzer has no data, fetching live schema...');
      try {
        // Determine field types from live DB
        const res = await DatabaseSchemaService.getInstance().listAttributes(collection);
        if (res.success && Array.isArray(res.data)) {
          // Construct synthetic Usage object
          const fieldsMap = new Map();

          res.data.forEach((attr: any) => {
            fieldsMap.set(attr.key, {
              collection: collection,
              field: attr.key,
              // Empty usage lists since we don't have code references
              creates: [], reads: [], updates: [], deletes: []
            });
          });

          usage = {
            collection: collection,
            fields: fieldsMap,
            totalNodes: 0
          };
        }
      } catch (e) {
        console.warn('[DatabaseEditor] Failed to load live schema:', e);
      }
    }

    setCollectionUsage(usage);
    if (DEBUG()) console.log('[DatabaseEditor] ✅ Collection usage set:', usage);
  };

  const loadFieldUsage = (collection: string, field: string) => {
    if (DEBUG()) console.log('[DatabaseEditor] Loading field usage:', { collection, field });
    const usage = SchemaAnalyzerService.getFieldUsage(collection, field);
    setFieldUsage(usage);
    if (DEBUG()) console.log('[DatabaseEditor] ✅ Field usage loaded:', usage);
  };

  const loadCollectionData = async (collection: string) => {
    if (DEBUG()) console.log('[DatabaseEditor] Loading collection data:', collection);
    setLoadingData(true);
    setCollectionData([]);

    try {
      const service = DatabaseSchemaService.getInstance();
      const result = await service.listDocuments(collection, 25); // Limit to 25 rows

      if (result.success && Array.isArray(result.data)) {
        setCollectionData(result.data);
        if (DEBUG()) console.log('[DatabaseEditor] ✅ Collection data loaded:', result.data.length, 'documents');
      } else {
        if (DEBUG()) console.log('[DatabaseEditor] No data or error:', result.message);
      }
    } catch (e) {
      console.warn('[DatabaseEditor] Failed to load collection data:', e);
    } finally {
      setLoadingData(false);
    }
  };

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  const handleDBConnection = (connection: DBConnection) => {
    if (DEBUG()) console.log('[DatabaseEditor] DB Connected:', connection);
    setConnectedDB(connection);
    localStorage.setItem('db-editor-connection', JSON.stringify(connection));

    // Reload collections with new context
    loadCollections();
  };

  const handleDisconnect = () => {
    if (!confirm('Möchten Sie die Datenbank-Verbindung wirklich trennen?')) return;

    if (DEBUG()) console.log('[DatabaseEditor] Disconnecting DB');
    setConnectedDB(null);
    localStorage.removeItem('db-editor-connection');
    setShowConnectionDialog(true);
  };

  const handleSelectCollection = (collection: string) => {
    if (DEBUG()) console.log('[DatabaseEditor] Selected collection:', collection);
    setSelectedCollection(collection);
    setSelectedField(null);
    setFieldUsage(null);
  };

  const handleSelectField = (field: string) => {
    if (DEBUG()) console.log('[DatabaseEditor] Selected field:', field);
    setSelectedField(field);
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      alert('Bitte geben Sie einen Collection-Namen ein.');
      return;
    }

    if (DEBUG()) console.log('[DatabaseEditor] Creating collection:', newCollectionName);

    const result = await DatabaseSchemaService.getInstance().createCollection(newCollectionName);
    if (result.success) {
      // alert(`Collection "${newCollectionName}" erfolgreich erstellt.`);
      setNewCollectionName('');
      setShowNewCollectionDialog(false);
      loadCollections();
    } else {
      alert(`Fehler beim Erstellen der Collection: ${result.message}`);
    }
  };

  const handleDeleteCollection = async (collection: string) => {
    if (!confirm(`Möchten Sie die Collection "${collection}" wirklich löschen?`)) {
      return;
    }

    if (DEBUG()) console.log('[DatabaseEditor] Deleting collection:', collection);

    const result = await DatabaseSchemaService.getInstance().deleteCollection(collection);
    if (result.success) {
      setSelectedCollection(null);
      setCollectionUsage(null);
      setSelectedField(null);
      setFieldUsage(null);
      loadCollections();
    } else {
      alert(`Fehler beim Löschen der Collection: ${result.message}`);
    }
  };

  const handleCreateField = async () => {
    if (!selectedCollection) {
      alert('Bitte wählen Sie zuerst eine Collection aus.');
      return;
    }

    if (!newFieldName.trim()) {
      alert('Bitte geben Sie einen Feld-Namen ein.');
      return;
    }

    if (DEBUG())
      console.log('[DatabaseEditor] Creating field:', {
        collection: selectedCollection,
        field: newFieldName,
        type: newFieldType,
      });

    const result = await DatabaseSchemaService.getInstance().createField(selectedCollection, newFieldName, newFieldType);
    if (result.success) {
      setNewFieldName('');
      setNewFieldType('string');
      setShowNewFieldDialog(false);
      loadCollectionUsage(selectedCollection);
    } else {
      alert(`Fehler beim Erstellen des Feldes: ${result.message}`);
    }
  };

  const handleDeleteField = async (field: string) => {
    if (!selectedCollection) return;

    if (!confirm(`Möchten Sie das Feld "${field}" wirklich löschen?`)) {
      return;
    }

    if (DEBUG())
      console.log('[DatabaseEditor] Deleting field:', { collection: selectedCollection, field });

    const result = await DatabaseSchemaService.getInstance().deleteField(selectedCollection, field);
    if (result.success) {
      setSelectedField(null);
      setFieldUsage(null);
      loadCollectionUsage(selectedCollection);
    } else {
      alert(`Fehler beim Löschen des Feldes: ${result.message}`);
    }
  };

  const handleJumpToNode = (nodeRef: NodeRef) => {
    if (DEBUG()) console.log('[DatabaseEditor] Jumping to node:', nodeRef);

    EventBus.getInstance().publish('navigate:node', nodeRef.nodeId);
  };

  // ==========================================================================
  // HELPERS
  // ==========================================================================

  const logCurrentState = () => {
    console.log('[DatabaseEditor] 📊 CURRENT STATE:', {
      timestamp: new Date().toISOString(),
      collections: collections.length,
      selectedCollection,
      selectedField,
      collectionUsage: collectionUsage
        ? {
          collection: collectionUsage.collection,
          fieldsCount: collectionUsage.fields.size,
          totalNodes: collectionUsage.totalNodes,
        }
        : null,
      fieldUsage: fieldUsage
        ? {
          collection: fieldUsage.collection,
          field: fieldUsage.field,
          creates: fieldUsage.creates.length,
          reads: fieldUsage.reads.length,
          updates: fieldUsage.updates.length,
          deletes: fieldUsage.deletes.length,
        }
        : null,
    });
  };

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <div className="database-editor">
      {/* DB CONNECTION DIALOG */}
      <DBConnectionDialog
        isOpen={showConnectionDialog}
        onClose={() => setShowConnectionDialog(false)}
        onConnect={handleDBConnection}
      />

      {/* HEADER */}
      <div className="database-editor-header">
        <h2>🗄️ DB Editor</h2>
        {connectedDB && (
          <div className="db-connection-badge">
            <span className="db-connection-icon">{connectedDB.type === 'asset' ? '📦' : '📋'}</span>
            <span className="db-connection-name">{connectedDB.name}</span>
            <button
              className="btn-disconnect"
              onClick={handleDisconnect}
              title="Verbindung trennen"
            >
              ⚡
            </button>
          </div>
        )}
        {!connectedDB && (
          <button
            className="btn-primary btn-sm"
            onClick={() => setShowConnectionDialog(true)}
          >
            📌 Datenbank verknüpfen
          </button>
        )}
        {/* NEW: Clean Dev Database Button */}
        {connectedDB && connectedDB.type === 'service' && (
          <button
            className="btn-danger btn-sm"
            style={{ marginLeft: '10px' }}
            onClick={async () => {
              if (confirm('⚠️ ACHTUNG: Dies löscht ALLE Collections in der Datenbank! Nur für Dev/Test nutzen.\n\nFortfahren?')) {
                const loading = true; // Could add loading state
                try {
                  const res = await DatabaseSchemaService.getInstance().resetDatabase();
                  if (res.success) {
                    alert('Datenbank wurde zurückgesetzt.');
                    loadCollections(); // Refresh
                  } else {
                    alert('Fehler beim Reset: ' + res.message);
                  }
                } catch (e) { alert('Reset failed'); }
              }
            }}
          >
            🔥 RESET DB
          </button>
        )}
        <button className="btn-close" onClick={onClose}>
          ×
        </button>
      </div>

      {/* MAIN LAYOUT */}
      <div className="database-editor-body">
        {/* LEFT PANEL: COLLECTIONS (DISABLED BY DEFAULT) */}
        {/* LEFT PANEL: LAYER PANEL (NEW) */}
        {/* LEFT PANEL: REMOVED (Moved to Sidebar) */}


        {/* MIDDLE PANEL: SCHEMA */}
        <div className="database-editor-panel schema-panel">
          <div className="panel-header">
            <h3>Schema</h3>
            {selectedCollection && (
              <button className="btn-primary btn-sm" onClick={() => setShowNewFieldDialog(true)}>
                + Feld
              </button>
            )}
          </div>
          <div className="panel-body">
            {!selectedCollection ? (
              <div className="empty-state">Wählen Sie eine Collection aus</div>
            ) : !collectionUsage ? (
              <div className="empty-state">Lade Schema...</div>
            ) : (
              <table className="schema-table">
                <thead>
                  <tr>
                    <th>Feldname</th>
                    <th>Typ</th>
                    <th>Nutzung</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from(collectionUsage.fields.entries()).map(([fieldName, usage]) => (
                    <tr
                      key={fieldName}
                      className={`schema-row ${selectedField === fieldName ? 'selected' : ''}`}
                      onClick={() => handleSelectField(fieldName)}
                    >
                      <td>{fieldName}</td>
                      <td>
                        <span className="field-type-badge">string</span>
                      </td>
                      <td>
                        {usage.creates.length > 0 && (
                          <span className="usage-badge usage-creates">C:{usage.creates.length}</span>
                        )}
                        {usage.reads.length > 0 && (
                          <span className="usage-badge usage-reads">R:{usage.reads.length}</span>
                        )}
                        {usage.updates.length > 0 && (
                          <span className="usage-badge usage-updates">U:{usage.updates.length}</span>
                        )}
                        {usage.deletes.length > 0 && (
                          <span className="usage-badge usage-deletes">D:{usage.deletes.length}</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn-delete-inline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteField(fieldName);
                          }}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: REFERENZEN */}
        <div className="database-editor-panel references-panel">
          <div className="panel-header">
            <h3>Node-Referenzen</h3>
          </div>
          <div className="panel-body">
            {!selectedField || !fieldUsage ? (
              <div className="empty-state">Wählen Sie ein Feld aus</div>
            ) : (
              <div className="references-list">
                {fieldUsage.creates.length > 0 && (
                  <div className="reference-group">
                    <h4>✏️ Erstellt von ({fieldUsage.creates.length})</h4>
                    <ul>
                      {fieldUsage.creates.map((nodeRef) => (
                        <li key={nodeRef.nodeId} onClick={() => handleJumpToNode(nodeRef)}>
                          <span className="node-ref-name">{nodeRef.nodeName}</span>
                          <span className="node-ref-type">{nodeRef.nodeType}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fieldUsage.reads.length > 0 && (
                  <div className="reference-group">
                    <h4>👁️ Gelesen von ({fieldUsage.reads.length})</h4>
                    <ul>
                      {fieldUsage.reads.map((nodeRef) => (
                        <li key={nodeRef.nodeId} onClick={() => handleJumpToNode(nodeRef)}>
                          <span className="node-ref-name">{nodeRef.nodeName}</span>
                          <span className="node-ref-type">{nodeRef.nodeType}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fieldUsage.updates.length > 0 && (
                  <div className="reference-group">
                    <h4>✏️ Geändert von ({fieldUsage.updates.length})</h4>
                    <ul>
                      {fieldUsage.updates.map((nodeRef) => (
                        <li key={nodeRef.nodeId} onClick={() => handleJumpToNode(nodeRef)}>
                          <span className="node-ref-name">{nodeRef.nodeName}</span>
                          <span className="node-ref-type">{nodeRef.nodeType}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fieldUsage.deletes.length > 0 && (
                  <div className="reference-group">
                    <h4>🗑️ Gelöscht von ({fieldUsage.deletes.length})</h4>
                    <ul>
                      {fieldUsage.deletes.map((nodeRef) => (
                        <li key={nodeRef.nodeId} onClick={() => handleJumpToNode(nodeRef)}>
                          <span className="node-ref-name">{nodeRef.nodeName}</span>
                          <span className="node-ref-type">{nodeRef.nodeType}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* DATA PREVIEW PANEL (NEW) */}
        <div className="database-editor-panel data-preview-panel">
          <div className="panel-header">
            <h3>📊 Daten-Vorschau</h3>
            {selectedCollection && (
              <button
                className="btn-secondary btn-sm"
                onClick={() => loadCollectionData(selectedCollection)}
                title="Daten neu laden"
              >
                🔄
              </button>
            )}
          </div>
          <div className="panel-body">
            {!selectedCollection ? (
              <div className="empty-state">Wählen Sie eine Collection aus</div>
            ) : loadingData ? (
              <div className="empty-state">Lade Daten...</div>
            ) : collectionData.length === 0 ? (
              <div className="empty-state">Keine Daten in dieser Collection</div>
            ) : (
              <div className="data-table-wrapper">
                <table className="data-preview-table">
                  <thead>
                    <tr>
                      {collectionUsage && Array.from(collectionUsage.fields.keys()).map(field => (
                        <th key={field}>{field}</th>
                      ))}
                      {!collectionUsage && collectionData[0] && Object.keys(collectionData[0])
                        .filter(k => !k.startsWith('$'))
                        .map(key => (
                          <th key={key}>{key}</th>
                        ))}
                    </tr>
                  </thead>
                  <tbody>
                    {collectionData.map((doc, idx) => (
                      <tr key={doc.$id || idx}>
                        {collectionUsage && Array.from(collectionUsage.fields.keys()).map(field => (
                          <td key={field} title={String(doc[field] ?? '')}>
                            {doc[field] !== undefined ? String(doc[field]).substring(0, 50) : '-'}
                          </td>
                        ))}
                        {!collectionUsage && Object.entries(doc)
                          .filter(([k]) => !k.startsWith('$'))
                          .map(([key, value]) => (
                            <td key={key} title={String(value ?? '')}>
                              {value !== undefined ? String(value).substring(0, 50) : '-'}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="data-count">
                  {collectionData.length} Dokument{collectionData.length !== 1 ? 'e' : ''} angezeigt
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NEW COLLECTION DIALOG */}
      {showNewCollectionDialog && (
        <div className="modal-overlay" onClick={() => setShowNewCollectionDialog(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Neue Collection</h3>
              <button className="btn-close" onClick={() => setShowNewCollectionDialog(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Collection Name</label>
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="z.B. tasks"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowNewCollectionDialog(false)}>
                Abbrechen
              </button>
              <button className="btn-primary" onClick={handleCreateCollection}>
                Erstellen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW FIELD DIALOG */}
      {showNewFieldDialog && (
        <div className="modal-overlay" onClick={() => setShowNewFieldDialog(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Neues Feld</h3>
              <button className="btn-close" onClick={() => setShowNewFieldDialog(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Feldname</label>
                <input
                  type="text"
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                  placeholder="z.B. title"
                />
              </div>
              <div className="form-group">
                <label>Datentyp</label>
                <select value={newFieldType} onChange={(e) => setNewFieldType(e.target.value)}>
                  <option value="string">String</option>
                  <option value="number">Number</option>
                  <option value="boolean">Boolean</option>
                  <option value="date">Date</option>
                  <option value="array">Array</option>
                  <option value="object">Object</option>
                  <option value="reference">Reference</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowNewFieldDialog(false)}>
                Abbrechen
              </button>
              <button className="btn-primary" onClick={handleCreateField}>
                Erstellen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatabaseEditor;
