/**
 * DataflowDebuggingPanel
 * 
 * Hauptpanel für das Dataflow Debugging System im Admin-Bereich.
 * Zeigt alle Services in einer Blender-ähnlichen Listendarstellung mit Checkboxen
 * zur Aktivierung/Deaktivierung von Debug-Konsolen-Ausgaben.
 * 
 * FEATURES:
 * - ✅ Debug-Flags aktivieren/deaktivieren (dauerhaft)
 * - 🎯 Einmal-Trigger (manueller Debug-Output)
 * - ⏱️ Auto-Trigger nach X Sekunden
 * 
 * EXECUTION FLOW:
 * 
 *   [SystemTestPanel SubTab Click]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Component Mount  │ → DEBUG: "[DataflowPanel] Mounted"
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Load Registry    │ → DEBUG: "[DataflowPanel] Loading X services"
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Render List      │ → Categories + Services mit Checkboxen + Trigger-Buttons
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   [User Toggle/Trigger Click]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Toggle/Trigger   │ → DEBUG: "[DataflowPanel] Toggle/Trigger: SERVICE = ON/OFF"
 *   └──────────────────┘
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { DataflowServiceRegistry } from './DataflowServiceRegistry';
import { DebugServiceEntry, ServiceCategoryGroup, SERVICE_CATEGORIES, ServiceCategory, TriggerTestResult } from './types';
import './dataflow-debugging.css';

// Debug Flag
declare global {
  interface Window {
    __DEBUG_DATAFLOW_PANEL__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_DATAFLOW_PANEL__ ?? false;

/**
 * DataflowDebuggingPanel Component
 */
const DataflowDebuggingPanel: React.FC = () => {
  const [categories, setCategories] = useState<ServiceCategoryGroup[]>([]);
  const [searchFilter, setSearchFilter] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<ServiceCategory>>(new Set());
  const [stats, setStats] = useState({ total: 0, enabled: 0 });
  const [autoTriggerInput, setAutoTriggerInput] = useState<Record<string, string>>({});
  const [, forceUpdate] = useState(0); // For auto-trigger countdown refresh
  
  // Run All Tests State
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<TriggerTestResult[] | null>(null);
  const [showResultsModal, setShowResultsModal] = useState(false);
  
  // Example Flow State - tracks which services are currently running example flows
  const [runningExamples, setRunningExamples] = useState<Set<string>>(new Set());
  // Tracks which services have completed their example flow successfully in this session
  const [completedExamples, setCompletedExamples] = useState<Set<string>>(new Set());
  
  // Steps Menu State - only one menu can be open at a time
  const [openStepsMenu, setOpenStepsMenu] = useState<string | null>(null);

  // Initial load and subscribe to changes
  useEffect(() => {
    if (DEBUG()) console.log('[DataflowPanel] Mounted');

    const loadData = () => {
      const state = DataflowServiceRegistry.getState();
      setCategories(state.categories);
      const statistics = DataflowServiceRegistry.getStatistics();
      setStats({ total: statistics.total, enabled: statistics.enabled });
      if (DEBUG()) console.log('[DataflowPanel] Loaded', statistics.total, 'services');
    };

    loadData();
    const unsubscribe = DataflowServiceRegistry.subscribe(loadData);

    // Timer für Auto-Trigger Countdown Updates
    const countdownInterval = setInterval(() => {
      forceUpdate(n => n + 1);
    }, 100);

    return () => {
      unsubscribe();
      clearInterval(countdownInterval);
      if (DEBUG()) console.log('[DataflowPanel] Unmounted');
    };
  }, []);

  // Filter services based on search
  const filteredCategories = useMemo(() => {
    if (!searchFilter) return categories;

    return categories.map(cat => ({
      ...cat,
      services: cat.services.filter(service =>
        service.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        service.filePath.toLowerCase().includes(searchFilter.toLowerCase())
      )
    })).filter(cat => cat.services.length > 0);
  }, [categories, searchFilter]);

  // Toggle category collapse
  const toggleCategoryCollapse = useCallback((categoryId: ServiceCategory) => {
    setCollapsedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  }, []);

  // Toggle single service
  const handleToggleService = useCallback((serviceId: string) => {
    DataflowServiceRegistry.toggleService(serviceId);
    if (DEBUG()) console.log('[DataflowPanel] Toggled service:', serviceId);
  }, []);

  // Toggle all services in category
  const handleToggleCategory = useCallback((category: ServiceCategory, enabled: boolean) => {
    DataflowServiceRegistry.toggleCategory(category, enabled);
    if (DEBUG()) console.log('[DataflowPanel] Toggled category:', category, enabled);
  }, []);

  // Trigger single service (einmalig)
  const handleTriggerService = useCallback((serviceId: string) => {
    DataflowServiceRegistry.triggerService(serviceId);
    if (DEBUG()) console.log('[DataflowPanel] Triggered service:', serviceId);
  }, []);

  // Trigger Example Flow for a service (async - loads mock data then triggers)
  const handleTriggerExample = useCallback(async (serviceId: string) => {
    // Add to running set
    setRunningExamples(prev => new Set(prev).add(serviceId));
    
    try {
      await DataflowServiceRegistry.triggerExample(serviceId);
      if (DEBUG()) console.log('[DataflowPanel] Example flow completed:', serviceId);
      // Mark as completed on success
      setCompletedExamples(prev => new Set(prev).add(serviceId));
    } catch (e) {
      console.error('[DataflowPanel] Example flow failed:', serviceId, e);
      // Remove from completed on error
      setCompletedExamples(prev => {
        const next = new Set(prev);
        next.delete(serviceId);
        return next;
      });
    } finally {
      // Remove from running set
      setRunningExamples(prev => {
        const next = new Set(prev);
        next.delete(serviceId);
        return next;
      });
    }
  }, []);

  // Trigger all services in category
  const handleTriggerCategory = useCallback((category: ServiceCategory) => {
    DataflowServiceRegistry.triggerCategory(category);
    if (DEBUG()) console.log('[DataflowPanel] Triggered category:', category);
  }, []);

  // Set Auto-Trigger für einen Service
  const handleSetAutoTrigger = useCallback((serviceId: string, seconds: number) => {
    DataflowServiceRegistry.setAutoTrigger(serviceId, seconds);
    setAutoTriggerInput(prev => ({ ...prev, [serviceId]: '' }));
    if (DEBUG()) console.log('[DataflowPanel] Auto-trigger set:', serviceId, seconds);
  }, []);

  // Cancel Auto-Trigger
  const handleCancelAutoTrigger = useCallback((serviceId: string) => {
    DataflowServiceRegistry.setAutoTrigger(serviceId, 0);
    if (DEBUG()) console.log('[DataflowPanel] Auto-trigger cancelled:', serviceId);
  }, []);

  // Enable/Disable all
  const handleEnableAll = useCallback(() => {
    DataflowServiceRegistry.enableAll();
  }, []);

  const handleDisableAll = useCallback(() => {
    DataflowServiceRegistry.disableAll();
  }, []);

  // Run All Tests Handler
  const handleRunAllTests = useCallback(async () => {
    setIsRunningTests(true);
    setTestResults(null);
    
    try {
      const results = await DataflowServiceRegistry.triggerAllWithResults();
      setTestResults(results);
      setShowResultsModal(true);
    } catch (e) {
      console.error('[DataflowPanel] Run All Tests failed:', e);
    } finally {
      setIsRunningTests(false);
    }
  }, []);

  // Copy Results to Clipboard
  const handleCopyResults = useCallback(() => {
    if (!testResults) return;
    
    const passed = testResults.filter(r => r.hasCallback);
    const failed = testResults.filter(r => !r.hasCallback);
    
    let text = `=== DATAFLOW DEBUG TEST RESULTS ===\n`;
    text += `Date: ${new Date().toISOString()}\n`;
    text += `Total: ${testResults.length} services\n`;
    text += `Passed: ${passed.length} ✅\n`;
    text += `Failed: ${failed.length} ❌\n\n`;
    
    text += `=== ✅ SERVICES WITH CALLBACKS (${passed.length}) ===\n`;
    passed.forEach(r => {
      text += `  ✅ ${r.serviceName} (${r.serviceId}) - ${r.callbackCount} callback(s)\n`;
    });
    
    text += `\n=== ❌ SERVICES WITHOUT CALLBACKS (${failed.length}) ===\n`;
    failed.forEach(r => {
      text += `  ❌ ${r.serviceName} (${r.serviceId}) - ${r.category}\n`;
    });
    
    navigator.clipboard.writeText(text).then(() => {
      alert('Ergebnisse in Zwischenablage kopiert! ✅');
    }).catch(err => {
      console.error('Clipboard error:', err);
      alert('Fehler beim Kopieren: ' + err);
    });
  }, [testResults]);

  // Close Results Modal
  const handleCloseResultsModal = useCallback(() => {
    setShowResultsModal(false);
  }, []);

  return (
    <div id="dataflow-debugging-panel" className="dataflow-panel">
      {/* Header */}
      <div className="dataflow-header">
        <h4>🔍 Dataflow Debugging</h4>
        <div className="dataflow-stats">
          <span className="stat-badge">
            {stats.enabled} / {stats.total} aktiv
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="dataflow-description">
        Aktiviere Debug-Konsolen-Ausgaben für einzelne Services. 
        Die Ausgaben erscheinen in der Browser-Konsole (F12).
      </p>

      {/* Controls */}
      <div className="dataflow-controls">
        <input
          type="text"
          placeholder="Services suchen..."
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          className="dataflow-search"
        />
        <div className="dataflow-buttons">
          <button 
            onClick={handleRunAllTests} 
            className="btn-run-all-tests"
            disabled={isRunningTests}
            title="Alle Services durchlaufen und prüfen ob Callbacks registriert sind"
          >
            {isRunningTests ? '⏳ Running...' : '🧪 Run All Tests'}
          </button>
          <button onClick={handleEnableAll} className="btn-enable-all">
            ✅ Alle aktivieren
          </button>
          <button onClick={handleDisableAll} className="btn-disable-all">
            ❌ Alle deaktivieren
          </button>
        </div>
      </div>

      {/* Categories List */}
      <div className="dataflow-categories">
        {filteredCategories.map(category => (
          <div key={category.id} className="dataflow-category">
            {/* Category Header */}
            <div 
              className="category-header"
              onClick={() => toggleCategoryCollapse(category.id)}
            >
              <span className="category-icon">{category.icon}</span>
              <span className="category-name">{category.name}</span>
              <span className="category-count">
                ({category.services.filter(s => s.isEnabled).length}/{category.services.length})
              </span>
              <span className="category-toggle">
                {collapsedCategories.has(category.id) ? '▶' : '▼'}
              </span>
              <div className="category-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className="btn-category-trigger"
                  onClick={() => handleTriggerCategory(category.id)}
                  title="Alle Services triggern"
                >
                  🎯
                </button>
                <button
                  className="btn-category-toggle"
                  onClick={() => handleToggleCategory(category.id, true)}
                  title="Alle aktivieren"
                >
                  ✓
                </button>
                <button
                  className="btn-category-toggle"
                  onClick={() => handleToggleCategory(category.id, false)}
                  title="Alle deaktivieren"
                >
                  ✗
                </button>
              </div>
            </div>

            {/* Services List */}
            {!collapsedCategories.has(category.id) && (
              <div className="category-services">
                {category.services.map(service => (
                  <ServiceRow
                    key={service.id}
                    service={service}
                    onToggle={handleToggleService}
                    onTrigger={handleTriggerService}
                    onTriggerExample={handleTriggerExample}
                    isRunningExample={runningExamples.has(service.id)}
                    isExampleCompleted={completedExamples.has(service.id)}
                    onSetAutoTrigger={handleSetAutoTrigger}
                    onCancelAutoTrigger={handleCancelAutoTrigger}
                    autoTriggerInput={autoTriggerInput[service.id] || ''}
                    onAutoTriggerInputChange={(id, value) => setAutoTriggerInput(prev => ({ ...prev, [id]: value }))}
                    isStepsMenuOpen={openStepsMenu === service.id}
                    onStepsMenuToggle={(isOpen) => setOpenStepsMenu(isOpen ? service.id : null)}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredCategories.length === 0 && (
        <div className="dataflow-empty">
          Keine Services gefunden für "{searchFilter}"
        </div>
      )}

      {/* Test Results Modal */}
      {showResultsModal && testResults && (
        <TestResultsModal 
          results={testResults}
          onClose={handleCloseResultsModal}
          onCopy={handleCopyResults}
        />
      )}
    </div>
  );
};

/**
 * ServiceRow Component
 */
interface ServiceRowProps {
  service: DebugServiceEntry;
  onToggle: (id: string) => void;
  onTrigger: (id: string) => void;
  onTriggerExample: (id: string) => Promise<void>;
  isRunningExample: boolean;
  isExampleCompleted: boolean;
  onSetAutoTrigger: (id: string, seconds: number) => void;
  onCancelAutoTrigger: (id: string) => void;
  autoTriggerInput: string;
  onAutoTriggerInputChange: (id: string, value: string) => void;
  isStepsMenuOpen: boolean;
  onStepsMenuToggle: (isOpen: boolean) => void;
}

const ServiceRow: React.FC<ServiceRowProps> = React.memo(({ 
  service, 
  onToggle, 
  onTrigger,
  onTriggerExample,
  isRunningExample,
  isExampleCompleted,
  onSetAutoTrigger,
  onCancelAutoTrigger,
  autoTriggerInput,
  onAutoTriggerInputChange,
  isStepsMenuOpen,
  onStepsMenuToggle
}) => {
  const stepsButtonRef = React.useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = React.useState<'bottom' | 'top'>('bottom');
  const steps = React.useMemo(() => DataflowServiceRegistry.getSteps(service.id), [service.id, service.lastTriggered]);
  const hasSteps = steps && steps.length > 0;
  const hasActiveAutoTrigger = DataflowServiceRegistry.hasActiveAutoTrigger(service.id);
  const remainingTime = DataflowServiceRegistry.getAutoTriggerRemaining(service.id);

  return (
    <div className={`service-row ${service.isEnabled ? 'enabled' : ''}`}>
      {/* Checkbox für dauerhaftes Aktivieren */}
      <label className="service-checkbox" title="Debug-Logs aktivieren (dauerhaft)">
        <input
          type="checkbox"
          checked={service.isEnabled}
          onChange={() => onToggle(service.id)}
        />
        <span className="checkmark"></span>
      </label>
      
      {/* Service Info */}
      <div className="service-info">
        <span className="service-name">{service.name}</span>
        <span className="service-path">{service.filePath}</span>
      </div>
      
      {/* Trigger Controls */}
      <div className="service-triggers">
        {/* Einmal-Trigger Button */}
        <button 
          className="btn-trigger" 
          onClick={() => onTrigger(service.id)}
          title="Einmal triggern - produziert Debug-Output jetzt"
        >
          🎯
        </button>

        {/* Example Flow Button - nur wenn hasExampleFlow */}
        {service.hasExampleFlow && (
          <button 
            className={`btn-trigger btn-example ${isRunningExample ? 'running' : ''} ${isExampleCompleted ? 'completed' : ''}`}
            onClick={() => !isRunningExample && onTriggerExample(service.id)}
            disabled={isRunningExample}
            title={isRunningExample ? 'Example wird geladen...' : isExampleCompleted ? 'Example Flow erfolgreich ✓ (erneut ausführen)' : 'Example Flow - Lädt Test-Daten und triggert'}
          >
            {isRunningExample ? '⏳' : isExampleCompleted ? '✓' : '🧪'}
          </button>
        )}

        {/* Steps Trigger - Mockup / Smoketest */}
        {hasSteps && (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <button 
              ref={stepsButtonRef}
              className="btn-trigger"
              title="Mockup / Smoketest"
              onClick={() => {
                if (!isStepsMenuOpen && stepsButtonRef.current) {
                  // Calculate if dropdown should open upward using viewport
                  const rect = stepsButtonRef.current.getBoundingClientRect();
                  const viewportHeight = window.innerHeight;
                  const dropdownHeight = (steps.length * 36) + 60; // approx height per step + header
                  // Check space below button relative to viewport bottom
                  const spaceBelow = viewportHeight - rect.bottom - 20; // 20px safety margin
                  setDropdownPosition(spaceBelow < dropdownHeight ? 'top' : 'bottom');
                }
                onStepsMenuToggle(!isStepsMenuOpen);
              }}
            >
              🌫️
            </button>
            {isStepsMenuOpen && (
              <div style={{ 
                position: 'fixed', 
                right: stepsButtonRef.current ? (window.innerWidth - stepsButtonRef.current.getBoundingClientRect().right) : 0,
                top: dropdownPosition === 'bottom' && stepsButtonRef.current 
                  ? stepsButtonRef.current.getBoundingClientRect().bottom + 4 
                  : undefined,
                bottom: dropdownPosition === 'top' && stepsButtonRef.current 
                  ? (window.innerHeight - stepsButtonRef.current.getBoundingClientRect().top + 4) 
                  : undefined,
                zIndex: 9999, 
                background: '#1f2937', 
                border: '1px solid #374151', 
                borderRadius: 4, 
                padding: 8, 
                minWidth: 220,
                maxHeight: '300px',
                overflowY: 'auto' as const,
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ color: '#cbd5e1', fontSize: 12 }}>Steps</strong>
                  <button
                    className="btn-set-auto"
                    title="Alle Steps der Reihe nach ausführen"
                    onClick={() => {
                      onStepsMenuToggle(false);
                      DataflowServiceRegistry.triggerAllSteps(service.id);
                    }}
                  >▶▶</button>
                </div>
                {steps.map(s => (
                  <button
                    key={s.id}
                    style={{ width: '100%', textAlign: 'left', marginBottom: 4, background: '#111827', color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, padding: '4px 6px', cursor: 'pointer' }}
                    title={`Step: ${s.name}`}
                    onClick={() => {
                      onStepsMenuToggle(false);
                      DataflowServiceRegistry.triggerStep(service.id, s.id);
                    }}
                  >
                    ▶ {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        
        {/* Auto-Trigger */}
        {hasActiveAutoTrigger ? (
          <div className="auto-trigger-active">
            <span className="countdown">⏱️ {remainingTime}s</span>
            <button 
              className="btn-cancel-auto" 
              onClick={() => onCancelAutoTrigger(service.id)}
              title="Auto-Trigger abbrechen"
            >
              ✕
            </button>
          </div>
        ) : (
          <div className="auto-trigger-input">
            <input
              type="number"
              min="1"
              max="60"
              placeholder="s"
              value={autoTriggerInput || ''}
              onChange={(e) => onAutoTriggerInputChange(service.id, e.target.value)}
              className="auto-trigger-seconds"
              title="Sekunden bis Auto-Trigger"
            />
            <button 
              className="btn-set-auto"
              onClick={() => {
                const seconds = parseInt(autoTriggerInput) || 3;
                onSetAutoTrigger(service.id, seconds);
              }}
              title="Auto-Trigger starten"
              disabled={!autoTriggerInput}
            >
              ⏱️
            </button>
          </div>
        )}
      </div>
      
      {/* Meta Info */}
      <div className="service-meta">
        <span className="service-lines" title="Zeilen Code">
          {service.lineCount} LOC
        </span>
        <span className={`service-status ${service.isEnabled ? 'on' : 'off'}`}>
          {service.isEnabled ? '🟢' : '⚪'}
        </span>
      </div>
    </div>
  );
});

ServiceRow.displayName = 'ServiceRow';

/**
 * TestResultsModal Component
 * Zeigt die Ergebnisse des "Run All Tests" in einem Modal
 */
interface TestResultsModalProps {
  results: TriggerTestResult[];
  onClose: () => void;
  onCopy: () => void;
}

const TestResultsModal: React.FC<TestResultsModalProps> = ({ results, onClose, onCopy }) => {
  const passed = results.filter(r => r.hasCallback);
  const failed = results.filter(r => !r.hasCallback);
  
  // Group failed by category
  const failedByCategory = failed.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {} as Record<string, TriggerTestResult[]>);

  return (
    <div className="test-results-modal-overlay" onClick={onClose}>
      <div className="test-results-modal" onClick={(e) => e.stopPropagation()}>
        <div className="test-results-header">
          <h3>🧪 Test Results</h3>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>
        
        <div className="test-results-summary">
          <div className="summary-stat passed">
            <span className="stat-number">{passed.length}</span>
            <span className="stat-label">✅ Callbacks OK</span>
          </div>
          <div className="summary-stat failed">
            <span className="stat-number">{failed.length}</span>
            <span className="stat-label">❌ Missing Callbacks</span>
          </div>
          <div className="summary-stat total">
            <span className="stat-number">{results.length}</span>
            <span className="stat-label">📊 Total</span>
          </div>
        </div>

        <div className="test-results-content">
          {/* Failed Section */}
          {failed.length > 0 && (
            <div className="results-section failed-section">
              <h4>❌ Services ohne Callbacks ({failed.length})</h4>
              <p className="section-hint">Diese Services haben kein registerTriggerCallback() implementiert:</p>
              {Object.entries(failedByCategory).map(([category, services]) => (
                <div key={category} className="category-results">
                  <h5>{SERVICE_CATEGORIES[category as ServiceCategory]?.icon} {SERVICE_CATEGORIES[category as ServiceCategory]?.name}</h5>
                  <ul>
                    {services.map(r => (
                      <li key={r.serviceId}>
                        <span className="service-name">{r.serviceName}</span>
                        <span className="service-id">({r.serviceId})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          
          {/* Passed Section */}
          <div className="results-section passed-section">
            <h4>✅ Services mit Callbacks ({passed.length})</h4>
            <div className="passed-list">
              {passed.map(r => (
                <span key={r.serviceId} className="passed-badge" title={r.serviceId}>
                  {r.serviceName}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="test-results-footer">
          <button className="btn-copy-results" onClick={onCopy}>
            📋 In Zwischenablage kopieren
          </button>
          <button className="btn-close-results" onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataflowDebuggingPanel;
