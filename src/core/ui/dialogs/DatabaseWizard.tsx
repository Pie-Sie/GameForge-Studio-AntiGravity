
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { databaseConfigService, DatabaseConfigService, DatabaseConfig, DatabaseType, ConnectionTestResult } from '../../services/DatabaseConfigService';

interface DatabaseWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

const DB_TYPES: { type: DatabaseType; label: string; icon: string; description: string }[] = [
  { type: 'appwrite', label: 'Appwrite', icon: '🚀', description: 'Open Source Backend Server' },
  { type: 'firebase', label: 'Firebase', icon: '🔥', description: 'Google Platform' },
  { type: 'mongodb', label: 'MongoDB', icon: '🍃', description: 'NoSQL Database' },
  { type: 'supabase', label: 'Supabase', icon: '⚡', description: 'Open Source Firebase Alternative' },
];

export const DatabaseWizard: React.FC<DatabaseWizardProps> = ({ isOpen, onClose }) => {
  // ... (State remains same)
  const [step, setStep] = useState<number>(1);
  const [config, setConfig] = useState<Partial<DatabaseConfig>>({
    id: crypto.randomUUID(),
    type: 'appwrite',
    name: '',
    credentials: {},
    isActive: false,
    status: 'pending'
  });
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      console.log('[DatabaseWizard] OPENING - Resetting to Step 1');
      setStep(1);
      setConfig({
        id: crypto.randomUUID(),
        type: 'appwrite',
        name: '',
        credentials: {
          endpoint: 'https://cloud.appwrite.io/v1', // Default for Appwrite
        },
        isActive: true, // Default to active for new setup
        status: 'pending'
      });
      setTestResult(null);
    }
  }, [isOpen]);

  // ... (handleTypeSelect, updateCredential remains same)
  const handleTypeSelect = (type: DatabaseType) => {
    console.log('[DatabaseWizard] Type selected:', type);
    setConfig(prev => ({ ...prev, type }));
    console.log('[DatabaseWizard] Moving to step 2');
    setStep(2);
  };

  const updateCredential = (key: string, value: string) => {
    setTestResult(null); // Invalidate previous test results
    setConfig(prev => ({
      ...prev,
      credentials: { ...prev.credentials, [key]: value }
    }));
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      // DUPLICATE CHECK BEFORE TESTING - nur Warnung, kein Blocker
      const allConfigs = databaseConfigService.getAllConfigs();
      const duplicate = allConfigs.find(c =>
        c.type === config.type &&
        c.credentials.endpoint === config.credentials?.endpoint &&
        c.credentials.databaseId === config.credentials?.databaseId
      );

      if (duplicate) {
        // Show warning but continue with test (not blocking)
        console.warn(`⚠️ WARNUNG: Diese Datenbank ist bereits als "${duplicate.name}" konfiguriert!`);
      }

      // Enforce required config structure for test
      const configToTest = config as DatabaseConfig;
      if (!configToTest.name) configToTest.name = "Test Config";

      const result = await databaseConfigService.testConnection(configToTest);
      
      // Combine warning with test result if duplicate exists
      if (duplicate && result.success) {
        setTestResult({
          success: true,
          message: `⚠️ WARNUNG: Diese Datenbank ist bereits als "${duplicate.name}" konfiguriert!\n\nWenn Sie ein anderes Asset mit derselben Datenbank verwenden, können Konflikte entstehen (doppelte IDs, überschriebene Daten).\n\nBitte verwenden Sie für jedes Asset eine separate Datenbank.\n\n✅ Test erfolgreich - Sie können fortfahren.`
        });
      } else {
        setTestResult(result);
      }
      
      if (result.success) {
        setTimeout(() => setStep(4), 1000); // Auto-advance on success
      }
    } catch (e) {
      setTestResult({ success: false, message: 'Test failed: ' + e });
    } finally {
      setIsTesting(false);
    }
  };

  const [errorPopup, setErrorPopup] = useState<string | null>(null);

  const handleSave = async () => {
    if (!config.name) {
      setErrorPopup("Bitte geben Sie einen Namen für diese Datenbank-Konfiguration ein.");
      return;
    }

    await databaseConfigService.saveConfig({
      ...config,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    } as DatabaseConfig);

    if (config.isActive) {
      await databaseConfigService.setActiveConfig(config.id!);
    }

    onClose();
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="dialog-overlay" onClick={(e) => e.stopPropagation()}>
      <div className="database-wizard-dialog">
        <div className="wizard-header">
          <h2>🔌 Connect Database</h2>
          <div className="wizard-steps">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Type</div>
            <div className="step-line"></div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>2. Defs</div>
            <div className="step-line"></div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>3. Test</div>
            <div className="step-line"></div>
            <div className={`step ${step >= 4 ? 'active' : ''}`}>4. Save</div>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="wizard-content">
          {/* STEP 1: TYPE SELECTION */}
          {step === 1 && (
            <div className="step-content">
              <h3>Select Database Type</h3>
              <div className="db-type-grid">
                {DB_TYPES.map(db => (
                  <div
                    key={db.type}
                    className={`db-card ${config.type === db.type ? 'selected' : ''}`}
                    onClick={() => handleTypeSelect(db.type)}
                  >
                    <div className="db-icon">{db.icon}</div>
                    <div className="db-label">{db.label}</div>
                    <div className="db-desc">{db.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: CREDENTIALS */}
          {step === 2 && (
            <div className="step-content">
              <h3>Configure Credentials ({config.type})</h3>
              <div className="form-group">
                <label>Endpoint URL</label>
                <input
                  type="text"
                  className="input-text"
                  value={config.credentials?.endpoint || ''}
                  onChange={e => updateCredential('endpoint', e.target.value)}
                  placeholder="https://..."
                />
              </div>

              {/* DEV BUTTONS */}
              <div className="dev-presets">
                {DatabaseConfigService.getDevPresets()
                  .filter(p => p.config.type === config.type)
                  .map(preset => (
                    <button
                      key={preset.id}
                      className="button small dev-button"
                      onClick={() => {
                        console.log('[DatabaseWizard] Applying preset:', preset.name);
                        setConfig(prev => ({
                          ...prev,
                          ...preset.config,
                          credentials: {
                            ...prev.credentials,
                            ...preset.config?.credentials
                          }
                          // Note: The structure in getDevPresets is slightly different (nested config.config), fixed below
                        }));
                        // Direct fix for structure mismatch in my previous thought vs actual service
                        setConfig(prev => ({
                          ...prev,
                          ...preset.config,
                          name: preset.name, // Auto-fill name from preset
                          credentials: {
                            ...prev.credentials,
                            ...preset.config.credentials
                          }
                        }));
                      }}
                    >
                      ⚡ {preset.name}
                    </button>
                  ))}
              </div>

              <style>{`
                .dev-presets { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
                .dev-button { background: #333; border: 1px solid #555; font-size: 11px; padding: 4px 8px; color: #aaa; }
                .dev-button:hover { background: #444; color: white; border-color: #007acc; }
              `}</style>

              {config.type === 'appwrite' && (
                <>
                  <div className="form-group">
                    <label>Project ID</label>
                    <input
                      type="text"
                      className="input-text"
                      value={config.credentials?.projectId || ''}
                      onChange={e => updateCredential('projectId', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Database ID</label>
                    <input
                      type="text"
                      className="input-text"
                      value={config.credentials?.databaseId || ''}
                      onChange={e => updateCredential('databaseId', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>API Key (Optional for Client)</label>
                    <input
                      type="password"
                      className="input-text"
                      value={config.credentials?.apiKey || ''}
                      onChange={e => updateCredential('apiKey', e.target.value)}
                    />
                  </div>
                </>
              )}

              {config.type === 'firebase' && (
                <>
                  <div className="form-group">
                    <label>Project ID</label>
                    <input
                      type="text"
                      className="input-text"
                      value={config.credentials?.projectId || ''}
                      onChange={e => updateCredential('projectId', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>API Key</label>
                    <input
                      type="password"
                      className="input-text"
                      value={config.credentials?.apiKey || ''}
                      onChange={e => updateCredential('apiKey', e.target.value)}
                    />
                  </div>
                </>
              )}
              {/* Add other types as needed */}
            </div>
          )}

          {/* STEP 3: CONNECTION TEST */}
          {step === 3 && (
            <div className="step-content center-content">
              <h3>Test Connection</h3>
              <p>Verifying connection to {config.credentials?.endpoint || 'server'}...</p>

              <button
                className="button primary large"
                onClick={handleTestConnection}
                disabled={isTesting}
              >
                {isTesting ? 'Testing...' : 'Run Connection Test'}
              </button>

              {testResult && (
                <div className={`status-message ${testResult.success ? 'success' : 'error'}`}>
                  <strong>{testResult.success ? 'Success!' : 'Error:'}</strong> {testResult.message}
                  {testResult.latencyMs && <div>Latency: {testResult.latencyMs}ms</div>}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: SAVE */}
          {step === 4 && (
            <div className="step-content">
              <h3>Finalize Configuration</h3>
              <div className="form-group">
                <label>Configuration Name</label>
                <input
                  type="text"
                  className="input-text"
                  value={config.name || ''}
                  onChange={e => setConfig(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. My Appwrite DB"
                />
              </div>

              <div className="summary-box">
                <div><strong>Type:</strong> {config.type}</div>
                <div><strong>Endpoint:</strong> {config.credentials?.endpoint}</div>
                <div><strong>Project:</strong> {config.credentials?.projectId || 'N/A'}</div>
                <div className="valid-badge">✅ Verified</div>
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="chkActive"
                  checked={config.isActive}
                  onChange={e => setConfig(prev => ({ ...prev, isActive: e.target.checked }))}
                />
                <label htmlFor="chkActive">Set as Active Database now</label>
              </div>
            </div>
          )}
        </div>

        <div className="wizard-footer">
          {step > 1 && (
            <button className="button secondary" onClick={() => setStep(step - 1)}>Back</button>
          )}
          <div style={{ flex: 1 }}></div>

          {step < 2 && (
            <button className="button primary" onClick={() => setStep(step + 1)} disabled={!config.type}>Next</button>
          )}
          {step === 2 && (
            <button className="button primary" onClick={() => setStep(3)}>Next: Test</button>
          )}
          {step === 3 && (
            <button className="button secondary" onClick={() => setStep(4)} disabled={!testResult?.success}>Skip/Next</button>
          )}
          {step === 4 && (
            <button className="button primary" onClick={handleSave}>Save & Finish</button>
          )}
        </div>
      </div>

      <style>{`
        .dialog-overlay {
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.8);
            display: flex; align-items: center; justify-content: center;
            z-index: 20000; backdrop-filter: blur(5px);
        }
        .database-wizard-dialog {
            background: #1e1e1e; width: 600px; height: 500px;
            display: flex; flex-direction: column;
            border-radius: 12px; border: 1px solid #333;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        }
        .wizard-header {
            padding: 20px; border-bottom: 1px solid #333;
            display: flex; flex-direction: column; gap: 10px;
            position: relative;
        }
        .wizard-header h2 { margin: 0; color: white; font-size: 18px; }
        .close-button {
            position: absolute; top: 15px; right: 15px;
            background: none; border: none; color: #666; font-size: 24px; cursor: pointer;
        }
        .wizard-steps {
            display: flex; align-items: center; gap: 10px; font-size: 12px; color: #666;
        }
        .step { padding: 4px 8px; border-radius: 4px; }
        .step.active { background: #007acc; color: white; font-weight: bold; }
        .step-line { flex: 1; height: 1px; background: #333; }
        
        .wizard-content {
            flex: 1; padding: 20px; overflow-y: auto;
        }
        .step-content h3 { margin-top: 0; color: #ddd; margin-bottom: 20px; }
        
        .db-type-grid {
            display: grid; grid-template-columns: 1fr 1fr; gap: 15px;
        }
        .db-card {
            background: #252526; padding: 15px; border-radius: 8px; border: 1px solid #333; cursor: pointer;
            transition: all 0.2s;
        }
        .db-card:hover { background: #2a2a2d; border-color: #555; }
        .db-card.selected { border-color: #007acc; background: rgba(0, 122, 204, 0.1); }
        .db-icon { font-size: 24px; margin-bottom: 10px; }
        .db-label { font-weight: bold; color: white; margin-bottom: 5px; }
        .db-desc { font-size: 11px; color: #888; }
        
        .form-group { margin-bottom: 15px; }
        .form-group label { display: block; margin-bottom: 5px; color: #aaa; font-size: 12px; }
        .input-text {
            width: 100%; padding: 10px; background: #252526; border: 1px solid #333;
            color: white; border-radius: 4px; font-size: 13px;
        }
        .input-text:focus { border-color: #007acc; outline: none; }
        
        .wizard-footer {
            padding: 20px; border-top: 1px solid #333; display: flex; gap: 10px;
        }
        .button {
            padding: 8px 20px; border-radius: 4px; border: none; cursor: pointer; font-weight: 600;
        }
        .button.primary { background: #007acc; color: white; }
        .button.primary:disabled { background: #333; color: #666; cursor: not-allowed; }
        .button.secondary { background: #333; color: #ddd; }
        .button.large { padding: 12px 30px; font-size: 14px; }
        
        .center-content {
            display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center;
        }
        .status-message {
            margin-top: 20px; padding: 15px; border-radius: 6px; text-align: left; width: 100%;
        }
        .status-message.success { background: rgba(76, 175, 80, 0.2); color: #81c784; border: 1px solid #2e7d32; }
        .status-message.error { background: rgba(244, 67, 54, 0.2); color: #e57373; border: 1px solid #c62828; white-space: pre-wrap; }
        
        .summary-box {
            background: #252526; padding: 15px; border-radius: 6px; margin-bottom: 20px;
            font-size: 13px; color: #ccc; display: flex; flex-direction: column; gap: 8px;
        }
        .valid-badge { color: #81c784; margin-top: 5px; font-weight: bold; }
        
        .form-checkbox { display: flex; align-items: center; gap: 10px; color: #ddd; }
        
        .error-popup-overlay {
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 30000;
        }
        .error-popup {
            background: #2a2a2a; border: 1px solid #c62828; border-radius: 8px; padding: 20px; max-width: 400px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .error-popup h4 { margin: 0 0 10px 0; color: #e57373; }
        .error-popup p { color: #ddd; margin: 0 0 15px 0; }
        .error-popup button { background: #c62828; color: white; border: none; padding: 8px 20px; border-radius: 4px; cursor: pointer; }
      `}</style>
      
      {/* Error Popup */}
      {errorPopup && (
        <div className="error-popup-overlay" onClick={() => setErrorPopup(null)}>
          <div className="error-popup" onClick={e => e.stopPropagation()}>
            <h4>⚠️ Hinweis</h4>
            <p>{errorPopup}</p>
            <button onClick={() => setErrorPopup(null)}>OK</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
