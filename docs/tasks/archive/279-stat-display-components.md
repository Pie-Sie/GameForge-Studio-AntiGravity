# Task 279: Stat Display Components - UI für Stats

**Phase:** 1.2 Stat System  
**Priority:** 🟡 HIGH  
**Geschätzte Zeit:** 12-14 Stunden  
**Abhängigkeiten:** Task 270, 273

## 🎯 Ziel
React Components für Stat-Anzeige: StatBar, StatLabel, StatTooltip, StatInspector.

---

## 📋 Components

### 1. StatBar Component

**Features:**
- Horizontal Bar (aktuell / max)
- Color-Coding (grün → gelb → rot)
- Optional Label + Wert
- Animated Transitions

**Props:**
```typescript
interface StatBarProps {
  entityId: string;
  statKey: string;
  maxStatKey?: string; // z.B. "health" / "maxHealth"
  showLabel?: boolean;
  showValue?: boolean;
  color?: string;
  height?: number;
  animate?: boolean;
}
```

**Implementierung:**
```typescript
// src/components/stats/StatBar.tsx

export const StatBar: React.FC<StatBarProps> = ({
  entityId,
  statKey,
  maxStatKey,
  showLabel = true,
  showValue = true,
  color,
  height = 20,
  animate = true
}) => {
  const statManager = StatManager.getInstance();
  const [currentValue, setCurrentValue] = useState(0);
  const [maxValue, setMaxValue] = useState(100);

  useEffect(() => {
    const updateValues = () => {
      setCurrentValue(statManager.getStat(entityId, statKey));
      if (maxStatKey) {
        setMaxValue(statManager.getStat(entityId, maxStatKey));
      }
    };

    updateValues();

    // EventBus Listener
    const unsubscribe = EventBus.getInstance().on('stat:changed', (event) => {
      if (event.entityId === entityId && 
          (event.statKey === statKey || event.statKey === maxStatKey)) {
        updateValues();
      }
    });

    return () => unsubscribe();
  }, [entityId, statKey, maxStatKey]);

  const percentage = (currentValue / maxValue) * 100;
  const barColor = color ?? getColorByPercentage(percentage);

  return (
    <div className="stat-bar">
      {showLabel && <label>{statKey}</label>}
      <div className="stat-bar-container" style={{ height }}>
        <div 
          className={`stat-bar-fill ${animate ? 'animated' : ''}`}
          style={{ 
            width: `${percentage}%`, 
            backgroundColor: barColor 
          }}
        />
      </div>
      {showValue && <span>{currentValue} / {maxValue}</span>}
    </div>
  );
};

function getColorByPercentage(p: number): string {
  if (p > 66) return '#4caf50'; // Grün
  if (p > 33) return '#ff9800'; // Orange
  return '#f44336'; // Rot
}
```

### 2. StatLabel Component

**Features:**
- Einfache Text-Anzeige
- Optional Icon
- Tooltip on Hover

**Props:**
```typescript
interface StatLabelProps {
  entityId: string;
  statKey: string;
  showIcon?: boolean;
  format?: (value: number) => string;
  onClick?: () => void;
}
```

**Implementierung:**
```typescript
// src/components/stats/StatLabel.tsx

export const StatLabel: React.FC<StatLabelProps> = ({
  entityId,
  statKey,
  showIcon = false,
  format = (v) => String(v),
  onClick
}) => {
  const statManager = StatManager.getInstance();
  const [value, setValue] = useState(0);
  const definition = statManager.getStatDefinition(statKey);

  useEffect(() => {
    const updateValue = () => {
      setValue(statManager.getStat(entityId, statKey));
    };

    updateValue();

    const unsubscribe = EventBus.getInstance().on('stat:changed', (event) => {
      if (event.entityId === entityId && event.statKey === statKey) {
        updateValue();
      }
    });

    return () => unsubscribe();
  }, [entityId, statKey]);

  return (
    <div className="stat-label" onClick={onClick}>
      {showIcon && definition?.icon && <img src={definition.icon} alt={statKey} />}
      <span className="stat-name">{definition?.displayName ?? statKey}</span>
      <span className="stat-value">{format(value)}</span>
    </div>
  );
};
```

### 3. StatTooltip Component

**Features:**
- Hover → Details anzeigen
- Base Value, Modifiers, Final Value
- Calculation Steps

**Props:**
```typescript
interface StatTooltipProps {
  entityId: string;
  statKey: string;
  children: React.ReactNode;
}
```

**Implementierung:**
```typescript
// src/components/stats/StatTooltip.tsx

export const StatTooltip: React.FC<StatTooltipProps> = ({
  entityId,
  statKey,
  children
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const statManager = StatManager.getInstance();
  const details = statManager.getStatCalculationDetails(entityId, statKey);

  return (
    <div 
      className="stat-tooltip-container"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {children}
      
      {showTooltip && details && (
        <div className="stat-tooltip">
          <h4>{statKey}</h4>
          <p><strong>Base:</strong> {details.baseValue}</p>
          <p><strong>Final:</strong> {details.finalValue}</p>
          
          {details.modifiers.length > 0 && (
            <>
              <h5>Modifiers:</h5>
              <ul>
                {details.modifiers.map(m => (
                  <li key={m.id}>
                    {m.type} {m.value} ({m.source})
                  </li>
                ))}
              </ul>
            </>
          )}

          <h5>Calculation:</h5>
          <pre>{details.calculationSteps.join('\n')}</pre>
        </div>
      )}
    </div>
  );
};
```

### 4. StatInspector Component

**Features:**
- Liste aller Stats eines Entity
- Bearbeitbar (Admin Mode)
- Drag & Drop Modifier hinzufügen
- Live-Update

**Props:**
```typescript
interface StatInspectorProps {
  entityId: string;
  editable?: boolean;
  filter?: (stat: Stat) => boolean;
}
```

**Implementierung:**
```typescript
// src/components/stats/StatInspector.tsx

export const StatInspector: React.FC<StatInspectorProps> = ({
  entityId,
  editable = false,
  filter
}) => {
  const statManager = StatManager.getInstance();
  const [stats, setStats] = useState<Map<string, Stat>>(new Map());

  useEffect(() => {
    const updateStats = () => {
      const allStats = statManager.getAllStats(entityId);
      setStats(filter ? new Map([...allStats].filter(([_, s]) => filter(s))) : allStats);
    };

    updateStats();

    const unsubscribe = EventBus.getInstance().on('stat:changed', (event) => {
      if (event.entityId === entityId) {
        updateStats();
      }
    });

    return () => unsubscribe();
  }, [entityId, filter]);

  const handleStatChange = (statKey: string, newValue: number) => {
    if (editable) {
      statManager.setStat(entityId, statKey, newValue);
    }
  };

  return (
    <div className="stat-inspector">
      <h3>Stats</h3>
      <div className="stat-list">
        {Array.from(stats.entries()).map(([key, stat]) => (
          <div key={key} className="stat-item">
            <StatTooltip entityId={entityId} statKey={key}>
              <StatLabel entityId={entityId} statKey={key} showIcon />
            </StatTooltip>
            
            {editable && !stat.isDerived && (
              <input 
                type="number"
                value={stat.baseValue}
                onChange={(e) => handleStatChange(key, Number(e.target.value))}
              />
            )}

            <StatBar 
              entityId={entityId} 
              statKey={key}
              showValue={false}
              height={10}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
```

---

## 🎨 Styling (CSS)

```css
/* src/components/stats/Stats.css */

.stat-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0;
}

.stat-bar-container {
  flex: 1;
  background: #2a2a2a;
  border-radius: 4px;
  overflow: hidden;
}

.stat-bar-fill {
  height: 100%;
  transition: width 0.3s ease, background-color 0.3s ease;
}

.stat-bar-fill.animated {
  animation: pulse 0.5s ease;
}

.stat-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background 0.2s;
}

.stat-label:hover {
  background: rgba(255, 255, 255, 0.1);
}

.stat-tooltip {
  position: absolute;
  background: #1e1e1e;
  border: 1px solid #444;
  border-radius: 4px;
  padding: 12px;
  z-index: 1000;
  min-width: 200px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.stat-inspector {
  padding: 16px;
  background: #252525;
  border-radius: 8px;
}

.stat-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  background: #2a2a2a;
  border-radius: 4px;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

---

## 🧪 Testing (16 Tests)
- StatBar renders correctly
- StatBar updates on stat change
- StatBar color changes by percentage
- StatLabel displays value
- StatLabel format function
- StatTooltip shows on hover
- StatTooltip hides on leave
- StatTooltip displays modifiers
- StatInspector lists all stats
- StatInspector filter works
- StatInspector edit mode
- StatInspector read-only mode
- EventBus integration
- Performance: 100 StatBars
- Accessibility (ARIA labels)
- Responsive design

---

## ✅ DoD
- [ ] Alle 4 Components implementiert
- [ ] CSS Styling vollständig
- [ ] 16 Tests bestehen
- [ ] Responsive
- [ ] Accessible
