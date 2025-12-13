import React, { useState, useEffect, useRef } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { LoggedEvent, EventBusStats } from '../../debug/EventBusLogger';
import styles from './EventBusLoggerPanel.module.css';

interface EventBusLoggerPanelProps {
    className?: string;
}

export const EventBusLoggerPanel: React.FC<EventBusLoggerPanelProps> = ({
    className = ''
}) => {
    const [events, setEvents] = useState<LoggedEvent[]>([]);
    const [isEnabled, setIsEnabled] = useState(false);
    const [filter, setFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'subscribe' | 'unsubscribe' | 'publish'>('all');
    const [stats, setStats] = useState<EventBusStats | null>(null);
    const [autoScroll, setAutoScroll] = useState(true);
    
    const eventBus = EventBus.getInstance();
    const logger = eventBus.getLogger();
    const eventsEndRef = useRef<HTMLDivElement>(null);
    const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // Auto-refresh events and stats
    useEffect(() => {
        const refreshData = () => {
            if (isEnabled) {
                const currentEvents = logger.getEventHistory();
                const currentStats = logger.getStats();
                
                setEvents(currentEvents);
                setStats(currentStats);
                
                // Auto-scroll to bottom if enabled
                if (autoScroll && eventsEndRef.current) {
                    eventsEndRef.current.scrollIntoView({ behavior: 'smooth' });
                }
            }
        };

        if (isEnabled) {
            // Initial load
            refreshData();
            
            // Set up interval refresh
            refreshIntervalRef.current = setInterval(refreshData, 500);
        }

        return () => {
            if (refreshIntervalRef.current) {
                clearInterval(refreshIntervalRef.current);
                refreshIntervalRef.current = null;
            }
        };
    }, [isEnabled, autoScroll, logger]);

    const handleToggleLogging = () => {
        if (isEnabled) {
            eventBus.disableLogging();
            setIsEnabled(false);
            setEvents([]);
            setStats(null);
        } else {
            eventBus.enableLogging();
            setIsEnabled(true);
        }
    };

    const handleClearHistory = () => {
        logger.clearHistory();
        setEvents([]);
        setStats(null);
    };

    const handleExportHistory = () => {
        const exportData = logger.exportHistory();
        const blob = new Blob([exportData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `eventbus-log-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    };

    const getFilteredEvents = () => {
        return events.filter(event => {
            // Text filter
            if (filter && !event.eventName.toLowerCase().includes(filter.toLowerCase())) {
                return false;
            }
            
            // Type filter
            if (typeFilter !== 'all' && event.type !== typeFilter) {
                return false;
            }
            
            return true;
        });
    };

    const getEventIcon = (event: LoggedEvent) => {
        switch (event.type) {
            case 'subscribe': return '🔗';
            case 'unsubscribe': return '❌';
            case 'publish': return '📡';
            default: return '📊';
        }
    };

    const getEventTypeColor = (type: string) => {
        switch (type) {
            case 'subscribe': return '#4CAF50';
            case 'unsubscribe': return '#f44336';
            case 'publish': return '#2196F3';
            default: return '#9E9E9E';
        }
    };

    const formatTimestamp = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString('de-DE', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 3
        });
    };

    const formatPayload = (payload: any) => {
        if (payload === null || payload === undefined) {
            return 'null';
        }
        
        if (typeof payload === 'string' && payload.length > 50) {
            return `"${payload.substring(0, 47)}..."`;
        }
        
        try {
            const str = JSON.stringify(payload);
            return str.length > 100 ? `${str.substring(0, 97)}...` : str;
        } catch {
            return String(payload);
        }
    };

    const filteredEvents = getFilteredEvents();

    return (
        <div className={`${styles.eventBusLoggerPanel} ${className}`}>
            {/* Header Controls */}
            <div className={styles.header}>
                <div className={styles.titleSection}>
                    <h3>🔧 EventBus Logger</h3>
                    <span className={`${styles.status} ${isEnabled ? styles.enabled : styles.disabled}`}>
                        {isEnabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                </div>
                
                <div className={styles.controls}>
                    <button 
                        className={`${styles.toggleButton} ${isEnabled ? styles.stop : styles.start}`}
                        onClick={handleToggleLogging}
                    >
                        {isEnabled ? '⏸️ Stop' : '▶️ Start'} Logging
                    </button>
                    
                    <button 
                        className={styles.clearButton}
                        onClick={handleClearHistory}
                        disabled={!isEnabled || events.length === 0}
                    >
                        🗑️ Clear
                    </button>
                    
                    <button 
                        className={styles.exportButton}
                        onClick={handleExportHistory}
                        disabled={!isEnabled || events.length === 0}
                    >
                        💾 Export
                    </button>
                </div>
            </div>

            {/* Stats Section */}
            {stats && isEnabled && (
                <div className={styles.stats}>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Total Events:</span>
                        <span className={styles.statValue}>{stats.totalEvents}</span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Active Listeners:</span>
                        <span className={styles.statValue}>{stats.activeListeners}</span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Avg Duration:</span>
                        <span className={styles.statValue}>{stats.averageEventDuration.toFixed(2)}ms</span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Memory:</span>
                        <span className={styles.statValue}>{(stats.memoryUsage / 1024).toFixed(1)}KB</span>
                    </div>
                </div>
            )}

            {/* Filter Controls */}
            {isEnabled && (
                <div className={styles.filters}>
                    <input
                        type="text"
                        placeholder="Filter events by name..."
                        className={styles.filterInput}
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                    
                    <select
                        className={styles.typeFilter}
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value as any)}
                    >
                        <option value="all">All Types</option>
                        <option value="subscribe">Subscriptions</option>
                        <option value="unsubscribe">Unsubscriptions</option>
                        <option value="publish">Publications</option>
                    </select>
                    
                    <label className={styles.autoScrollToggle}>
                        <input
                            type="checkbox"
                            checked={autoScroll}
                            onChange={(e) => setAutoScroll(e.target.checked)}
                        />
                        Auto-scroll
                    </label>
                </div>
            )}

            {/* Events List */}
            <div className={styles.eventsContainer}>
                {!isEnabled && (
                    <div className={styles.placeholder}>
                        <p>📊 EventBus logging is disabled</p>
                        <p>Click "Start Logging" to begin tracking EventBus activity</p>
                    </div>
                )}
                
                {isEnabled && filteredEvents.length === 0 && (
                    <div className={styles.placeholder}>
                        <p>🔍 No events match the current filter</p>
                        <p>Try adjusting the filter or wait for new events</p>
                    </div>
                )}
                
                {isEnabled && filteredEvents.length > 0 && (
                    <div className={styles.eventsList}>
                        {filteredEvents.map((event, index) => (
                            <div key={event.id} className={styles.eventItem}>
                                <div className={styles.eventHeader}>
                                    <span className={styles.eventIcon}>
                                        {getEventIcon(event)}
                                    </span>
                                    <span 
                                        className={styles.eventType}
                                        style={{ color: getEventTypeColor(event.type) }}
                                    >
                                        {event.type.toUpperCase()}
                                    </span>
                                    <span className={styles.eventTime}>
                                        {formatTimestamp(event.timestamp)}
                                    </span>
                                </div>
                                
                                <div className={styles.eventName}>
                                    {event.eventName}
                                </div>
                                
                                <div className={styles.eventDetails}>
                                    {event.nodeId && (
                                        <span className={styles.nodeId}>
                                            Node: {event.nodeId}
                                        </span>
                                    )}
                                    
                                    {event.listenerCount !== undefined && (
                                        <span className={styles.listenerCount}>
                                            Listeners: {event.listenerCount}
                                        </span>
                                    )}
                                    
                                    {event.duration !== undefined && (
                                        <span className={styles.duration}>
                                            {event.duration.toFixed(2)}ms
                                        </span>
                                    )}
                                </div>
                                
                                {event.payload !== undefined && (
                                    <div className={styles.payload}>
                                        <span className={styles.payloadLabel}>Payload:</span>
                                        <code className={styles.payloadValue}>
                                            {formatPayload(event.payload)}
                                        </code>
                                    </div>
                                )}
                            </div>
                        ))}
                        
                        <div ref={eventsEndRef} />
                    </div>
                )}
            </div>
        </div>
    );
};