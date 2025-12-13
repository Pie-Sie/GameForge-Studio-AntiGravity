/**
 * PHASE 4: SECTION COMPONENTS EXTRAKTION (2025-11-29)
 * 
 * Error Boundary for LayersPanel Sections.
 * Verhindert dass ein Fehler in einer Section das gesamte Panel zum Absturz bringt.
 * 
 * @module SectionErrorBoundary
 * @phase 4
 * @risk LOW
 */

import React from 'react';

/**
 * Props for SectionErrorBoundary component
 */
export interface SectionErrorBoundaryProps {
  /** Name der Section (für Fehler-Logging) */
  sectionName: string;
  /** Child components */
  children: React.ReactNode;
  /** Optional: Error callback */
  onError?: (error: Error, sectionName: string) => void;
}

/**
 * State for SectionErrorBoundary
 */
interface SectionErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary Component for LayersPanel Sections
 * 
 * **Features:**
 * - Isolierte Fehlerbehandlung (eine Section crasht, Rest funktioniert)
 * - Retry-Button für Benutzer
 * - Error-Logging zu LayersPanelDebug (optional)
 * - Fallback UI mit Fehlermeldung
 * 
 * **ADP-v2.1 Compliance:**
 * - Error-Logging: `window.LayersPanelDebug?.logError(sectionName, error)`
 */
export class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[SECTION-ERROR] [${this.props.sectionName}]`, error, errorInfo);
    this.props.onError?.(error, this.props.sectionName);

    // Optional: Report to DebugRegistry
    if (typeof window !== 'undefined' && window.LayersPanelDebug?.logError) {
      window.LayersPanelDebug.logError(this.props.sectionName, error);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: '8px',
            color: '#ff6b6b',
            fontSize: '12px',
            backgroundColor: '#2d1515',
            border: '1px solid #ff6b6b',
            borderRadius: 4,
            margin: '4px 0'
          }}
        >
          <div style={{ marginBottom: 4 }}>
            ⚠️ <strong>{this.props.sectionName}</strong> konnte nicht geladen werden
          </div>
          {this.state.error && (
            <div style={{ fontSize: 10, color: '#ccc', marginBottom: 8 }}>
              {this.state.error.message}
            </div>
          )}
          <button
            onClick={this.handleRetry}
            style={{
              padding: '4px 8px',
              fontSize: 10,
              backgroundColor: '#444',
              color: '#fff',
              border: '1px solid #666',
              borderRadius: 3,
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default SectionErrorBoundary;
