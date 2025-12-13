/**
 * DatabaseFieldsPanel.tsx
 * 
 * Zeigt DB-Felder an, die ein selektierter Node verwendet.
 * Inspector-Integration für Task 1.5.10.5
 * 
 * DEBUG FLAGS:
 * - window.__DEBUG_DATABASE_FIELDS_PANEL__ (boolean) - Aktiviert detaillierte Logs
 */

import React, { useState, useEffect } from 'react';
import SchemaAnalyzerService, { FieldUsage } from '../../services/SchemaAnalyzerService';
import { EventBus } from '../../ecs/EventBus';

interface DatabaseFieldsPanelProps {
  nodeId: string;
  nodeName?: string;
}

const DEBUG = () => window.__DEBUG_DATABASE_FIELDS_PANEL__ ?? false;

const DatabaseFieldsPanel: React.FC<DatabaseFieldsPanelProps> = ({ nodeId, nodeName }) => {
  const [fieldUsages, setFieldUsages] = useState<FieldUsage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFieldUsages = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (DEBUG()) {
          console.log(`[DatabaseFieldsPanel] Loading field usages for node: ${nodeId}`);
        }

        // Analyze node references to get field usages
        const analyzer = SchemaAnalyzerService.getInstance();
        const graph = (window as any).__CURRENT_GRAPH__; // Needs to be provided by parent context
        
        if (!graph) {
          setError('No graph available for analysis');
          return;
        }

        const nodeRef = {
          nodeId,
          nodeType: '', // Will be determined by analysis
          nodeName: nodeName || 'Unknown',
        };

        // Get all field usages by this node
        const usages: FieldUsage[] = [];
        
        // Iterate through all collections and fields to find usages
        const collections = await analyzer.getCollections();
        for (const collection of collections) {
          const collectionUsage = await analyzer.getCollectionUsage(collection);
          if (collectionUsage && collectionUsage.fields) {
            collectionUsage.fields.forEach((fieldUsage) => {
              // Check if this node is mentioned in any operation
              if (
                fieldUsage.creates?.some(ref => ref.nodeId === nodeId) ||
                fieldUsage.reads?.some(ref => ref.nodeId === nodeId) ||
                fieldUsage.updates?.some(ref => ref.nodeId === nodeId) ||
                fieldUsage.deletes?.some(ref => ref.nodeId === nodeId)
              ) {
                usages.push(fieldUsage);
              }
            });
          }
        }

        if (DEBUG()) {
          console.log(`[DatabaseFieldsPanel] Found ${usages.length} field usages for node ${nodeId}`, usages);
        }

        setFieldUsages(usages);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        if (DEBUG()) {
          console.error(`[DatabaseFieldsPanel] Error loading field usages:`, err);
        }
        setError(errorMsg);
      } finally {
        setIsLoading(false);
      }
    };

    loadFieldUsages();
  }, [nodeId, nodeName]);

  const handleOpenInDatabaseEditor = () => {
    if (DEBUG()) {
      console.log(`[DatabaseFieldsPanel] Opening DatabaseEditor for node: ${nodeId}`);
    }
    EventBus.getInstance().publish('database-editor:open', { 
      sourceNodeId: nodeId,
      focusNode: nodeName 
    });
  };

  if (isLoading) {
    return (
      <div style={styles.container}>
        <h6 style={styles.header}>🗄️ Database Fields (Loading...)</h6>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <h6 style={styles.header}>🗄️ Database Fields</h6>
        <div style={styles.errorMessage}>⚠️ {error}</div>
      </div>
    );
  }

  if (fieldUsages.length === 0) {
    return (
      <div style={styles.container}>
        <h6 style={styles.header}>🗄️ Database Fields</h6>
        <div style={styles.noFields}>Dieser Node verwendet keine Datenbankfelder.</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.headerWithButton}>
        <h6 style={styles.header}>🗄️ Database Fields ({fieldUsages.length})</h6>
        <button style={styles.openButton} onClick={handleOpenInDatabaseEditor} title="Open Database Editor">
          📊
        </button>
      </div>

      <div style={styles.fieldsList}>
        {fieldUsages.map((usage, idx) => (
          <div key={`${usage.collection}-${usage.field}-${idx}`} style={styles.fieldItem}>
            <div style={styles.fieldName}>
              <strong>{usage.collection}</strong> <span style={styles.fieldType}>{usage.field}</span>
            </div>

            <div style={styles.operations}>
              {usage.creates && usage.creates.length > 0 && (
                <div style={styles.operation}>
                  <span style={styles.operationLabel}>➕ Erstellt:</span>
                  <span style={styles.operationCount}>{usage.creates.length}</span>
                </div>
              )}
              {usage.reads && usage.reads.length > 0 && (
                <div style={styles.operation}>
                  <span style={styles.operationLabel}>📖 Gelesen:</span>
                  <span style={styles.operationCount}>{usage.reads.length}</span>
                </div>
              )}
              {usage.updates && usage.updates.length > 0 && (
                <div style={styles.operation}>
                  <span style={styles.operationLabel}>✏️ Geändert:</span>
                  <span style={styles.operationCount}>{usage.updates.length}</span>
                </div>
              )}
              {usage.deletes && usage.deletes.length > 0 && (
                <div style={styles.operation}>
                  <span style={styles.operationLabel}>❌ Gelöscht:</span>
                  <span style={styles.operationCount}>{usage.deletes.length}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div style={styles.footer}>
        <small style={styles.footerText}>
          💡 Klicke auf 📊 um diese Felder im Database Editor zu bearbeiten
        </small>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    backgroundColor: '#3a3a3a',
    borderRadius: '4px',
    marginBottom: '1rem',
    border: '1px solid #4a4a4a',
  },
  headerWithButton: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#4a4a4a',
    padding: '0.75rem',
    borderBottom: '1px solid #333',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
  },
  header: {
    margin: 0,
    fontSize: '0.9rem',
    color: '#eee',
    fontWeight: 'bold',
  },
  openButton: {
    background: '#0e639c',
    border: '1px solid #0e639c',
    borderRadius: '3px',
    color: 'white',
    padding: '0.25rem 0.5rem',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  fieldsList: {
    padding: '0.75rem',
    fontSize: '0.85rem',
  },
  fieldItem: {
    backgroundColor: '#4a4a4a',
    padding: '0.5rem 0.75rem',
    marginBottom: '0.5rem',
    borderRadius: '3px',
    border: '1px solid #5a5a5a',
  },
  fieldName: {
    marginBottom: '0.5rem',
    color: '#eee',
  },
  fieldType: {
    color: '#999',
    fontSize: '0.8rem',
    marginLeft: '0.25rem',
  },
  operations: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  operation: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: '#bbb',
    fontSize: '0.8rem',
  },
  operationLabel: {
    fontWeight: 'normal',
  },
  operationCount: {
    backgroundColor: '#5a5a5a',
    padding: '0.125rem 0.375rem',
    borderRadius: '3px',
    color: '#fff',
    fontFamily: 'monospace',
  },
  errorMessage: {
    color: '#ff6b6b',
    padding: '0.75rem',
    fontSize: '0.85rem',
  },
  noFields: {
    color: '#999',
    padding: '0.75rem',
    fontSize: '0.85rem',
    fontStyle: 'italic',
  },
  footer: {
    padding: '0.5rem 0.75rem',
    borderTop: '1px solid #5a5a5a',
    backgroundColor: '#3a3a3a',
  },
  footerText: {
    color: '#888',
  },
};

export default DatabaseFieldsPanel;
