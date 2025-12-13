# Asset Registry API - Dokumentation

**Version:** 1.0  
**Zweck:** Export von registrierten Widgets, Nodes und Functions für externe Duplicate Detection  
**Zielgruppe:** Externe Developer Portals, CI/CD Systeme

---

## 📋 Übersicht

Das Asset Registry API liefert eine aktuelle Liste aller in GameForge Studio registrierten Assets (Widgets, Nodes, Functions). **Externe Systeme** können diese Liste nutzen um Duplikate zu erkennen **BEVOR** neue Assets entwickelt werden.

### Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│ EXTERNAL DEVELOPER PORTAL                                       │
│                                                                 │
│ 1. Developer: "Ich will TooltipWidget entwickeln"              │
│ 2. Portal: GET /api/asset-registry?type=widgets                │
│    └─> GameForge Studio liefert Widget-Liste                   │
│ 3. Portal: Semantic Search gegen Beschreibungen                │
│    └─> "hover help contextual" vs alle widget.description      │
│ 4. Portal findet: "ButtonWidget" (description: "...hover...")  │
│    └─> Similarity Score: 0.73 (DUPLICATE!)                     │
│ 5. Portal zeigt Developer:                                     │
│    "❌ Ähnliches Widget existiert: ButtonWidget"               │
│    "Möchtest du stattdessen ButtonWidget erweitern?"           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔌 API Endpoints

### 1. Get Complete Registry

**Endpoint:** `GET /api/asset-registry`

**Response:**
```json
{
  "success": true,
  "data": {
    "widgets": [
      {
        "id": "button",
        "name": "Button",
        "description": "Generic customizable button widget with image/CSS styling and target support (Node/Window/Popup).",
        "category": "widgets",
        "type": "widget",
        "metadata": {
          "version": "1.0.0",
          "author": "GameForge Studio",
          "tags": ["button", "ui", "input"],
          "properties": ["label", "imageUrl", "targetType", "targetId"]
        }
      },
      {
        "id": "label",
        "name": "Label",
        "description": "Pure text display widget with text presets, mini-markup support, and element type toggle.",
        "category": "widgets",
        "type": "widget",
        "metadata": {
          "version": "1.0.0",
          "author": "GameForge Studio",
          "tags": ["label", "text", "display"],
          "properties": ["text", "targetElement"]
        }
      }
    ],
    "nodes": [
      {
        "id": "calculate-stat",
        "name": "CalculateStatNode",
        "description": "Calculates derived stats from base stats using formulas (e.g., MaxHP = Vitality * 10)",
        "category": "stats",
        "type": "node",
        "metadata": {
          "version": "1.0.0",
          "author": "GameForge Studio",
          "tags": ["stats", "calculation", "formula"],
          "properties": ["formula", "inputs", "output"]
        }
      }
    ],
    "functions": [
      {
        "id": "quest-system",
        "name": "Quest System",
        "description": "Complete quest management system with tasks, priorities, time tracking, and rewards",
        "category": "gameplay",
        "type": "function",
        "metadata": {
          "version": "1.0.0",
          "author": "GameForge Studio",
          "tags": ["quest", "task", "management", "gameplay"],
          "properties": ["tasks", "priorities", "deadlines", "rewards"]
        }
      }
    ],
    "timestamp": "2025-11-14T12:34:56.789Z",
    "version": "1.0.0"
  },
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

---

### 2. Get Assets by Type

**Endpoint:** `GET /api/asset-registry?type={type}`

**Parameters:**
- `type` (string): `'widgets'`, `'nodes'`, or `'functions'`

**Example:** `GET /api/asset-registry?type=widgets`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "button",
      "name": "Button",
      "description": "Generic customizable button widget...",
      "category": "widgets",
      "type": "widget",
      "metadata": { ... }
    },
    {
      "id": "label",
      "name": "Label",
      "description": "Pure text display widget...",
      "category": "widgets",
      "type": "widget",
      "metadata": { ... }
    }
  ],
  "count": 2,
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

---

### 3. Get Single Asset

**Endpoint:** `GET /api/asset-registry/{id}`

**Example:** `GET /api/asset-registry/button`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "button",
    "name": "Button",
    "description": "Generic customizable button widget with image/CSS styling and target support (Node/Window/Popup).",
    "category": "widgets",
    "type": "widget",
    "metadata": {
      "version": "1.0.0",
      "author": "GameForge Studio",
      "tags": ["button", "ui", "input"],
      "properties": ["label", "imageUrl", "targetType", "targetId"]
    }
  },
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

**Not Found:**
```json
{
  "success": false,
  "error": "Asset not found: tooltip",
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

---

### 4. Refresh Registry

**Endpoint:** `POST /api/asset-registry/refresh`

**Zweck:** Invalidiert Cache und generiert frische Liste

**Response:**
```json
{
  "success": true,
  "message": "Registry refreshed successfully",
  "stats": {
    "widgets": 12,
    "nodes": 8,
    "functions": 5
  },
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

---

## 🔍 Abgleich-Workflow (Externes System)

### Empfohlene Abgleich-Strategie

**1. Beschreibungs-Abgleich (Semantic Search)**

```javascript
// Externes System (Developer Portal Backend)
async function checkForDuplicates(newAsset) {
    // 1. Hole aktuelle Registry
    const response = await fetch('http://gameforge-studio.local/api/asset-registry?type=widgets');
    const { data: existingWidgets } = await response.json();
    
    // 2. Semantic Search gegen alle Beschreibungen
    const similarities = existingWidgets.map(widget => ({
        asset: widget,
        score: calculateSimilarity(newAsset.description, widget.description)
    }));
    
    // 3. Sortiere nach Score (höchster zuerst)
    similarities.sort((a, b) => b.score - a.score);
    
    // 4. Prüfe Threshold (z.B. 0.7 = 70% ähnlich)
    const threshold = 0.7;
    const duplicates = similarities.filter(s => s.score >= threshold);
    
    if (duplicates.length > 0) {
        return {
            isDuplicate: true,
            message: `Ähnliches Widget gefunden: ${duplicates[0].asset.name}`,
            similarity: duplicates[0].score,
            existingAsset: duplicates[0].asset
        };
    }
    
    return { isDuplicate: false };
}

// Similarity Berechnung (Beispiel: Cosine Similarity)
function calculateSimilarity(desc1, desc2) {
    // Implementierung mit NLP Library (z.B. natural, compromise, tensorflow.js)
    // Oder externe API (OpenAI Embeddings, Cohere, etc.)
    return 0.85; // Beispiel-Score
}
```

**2. Tag-Abgleich (Keyword Matching)**

```javascript
function checkTagOverlap(newAsset, existingAssets) {
    const newTags = new Set(newAsset.tags);
    
    const overlaps = existingAssets.map(asset => {
        const existingTags = new Set(asset.metadata.tags);
        const intersection = [...newTags].filter(tag => existingTags.has(tag));
        const overlap = intersection.length / Math.max(newTags.size, existingTags.size);
        
        return { asset, overlap, sharedTags: intersection };
    });
    
    // Mehr als 60% Tag-Überschneidung = Potential Duplicate
    return overlaps.filter(o => o.overlap > 0.6);
}
```

**3. Name-Abgleich (Fuzzy Matching)**

```javascript
function checkNameSimilarity(newName, existingAssets) {
    const levenshtein = require('fast-levenshtein');
    
    const similarities = existingAssets.map(asset => ({
        asset,
        distance: levenshtein.get(newName.toLowerCase(), asset.name.toLowerCase())
    }));
    
    // Levenshtein Distance < 3 = sehr ähnlich
    return similarities.filter(s => s.distance < 3);
}
```

---

## 🧪 Testen der API (Lokal)

### Browser Console Test

```javascript
// 1. GameForge Studio öffnen (http://localhost:3000)
// 2. F12 → Console
// 3. API testen

// Import API
const api = window.GameForge.AssetRegistryAPI;

// Get complete registry
const registry = api.handleRequest('GET', '/api/asset-registry');
console.log('Complete Registry:', registry);

// Get only widgets
const widgets = api.handleRequest('GET', '/api/asset-registry', { type: 'widget' });
console.log('Widgets:', widgets);

// Get single asset
const button = api.handleRequest('GET', '/api/asset-registry/button');
console.log('Button Widget:', button);

// Refresh registry
const refresh = api.handleRequest('POST', '/api/asset-registry/refresh');
console.log('Refresh Result:', refresh);
```

### CLI Script Test

```bash
# Export complete registry to JSON file
npx tsx scripts/export-asset-registry.ts

# Output: asset-registry.json
```

---

## 📊 Response Format Details

### AssetRegistryEntry Schema

```typescript
interface AssetRegistryEntry {
    id: string;              // Unique identifier (e.g., "button", "calculate-stat")
    name: string;            // Display name (e.g., "Button", "CalculateStatNode")
    description: string;     // Detailed description (für Abgleich!)
    category: string;        // Category (e.g., "widgets", "stats", "gameplay")
    type: 'widget' | 'node' | 'function';
    metadata?: {
        version?: string;    // Asset version
        author?: string;     // Creator
        tags?: string[];     // Keywords für Matching
        properties?: string[]; // Property names
    };
}
```

### Wichtige Felder für Abgleich

1. **description** - Hauptfeld für Semantic Search
   - Detaillierte Beschreibung des Zwecks
   - Sollte Use Cases enthalten
   - Beispiel: "Button widget for triggering actions, opening windows, or calling nodes"

2. **metadata.tags** - Keyword Matching
   - Extrahierte Keywords aus description
   - Manuell hinzugefügte Tags
   - Beispiel: `["button", "ui", "input", "action"]`

3. **metadata.properties** - Funktionalitäts-Abgleich
   - Welche Properties hat das Asset?
   - Ähnliche Properties = ähnliche Funktionalität
   - Beispiel: `["label", "onClick", "targetType"]`

---

## 🚀 Integration Beispiel

### External Developer Portal (React)

```typescript
// hooks/useAssetRegistry.ts
import { useState, useEffect } from 'react';

export function useAssetRegistry(type?: 'widget' | 'node' | 'function') {
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchAssets() {
            const url = type 
                ? `http://gameforge-studio.local/api/asset-registry?type=${type}`
                : 'http://gameforge-studio.local/api/asset-registry';
            
            const response = await fetch(url);
            const { data } = await response.json();
            
            setAssets(type ? data : data.widgets); // or data.nodes, data.functions
            setLoading(false);
        }
        
        fetchAssets();
    }, [type]);

    return { assets, loading };
}

// components/DuplicateChecker.tsx
import { useAssetRegistry } from '../hooks/useAssetRegistry';

export function DuplicateChecker({ newAssetDescription }) {
    const { assets, loading } = useAssetRegistry('widget');
    const [duplicates, setDuplicates] = useState([]);

    useEffect(() => {
        if (!loading && newAssetDescription) {
            // Semantic Search
            const similar = assets
                .map(asset => ({
                    asset,
                    score: calculateSimilarity(newAssetDescription, asset.description)
                }))
                .filter(s => s.score > 0.7)
                .sort((a, b) => b.score - a.score);
            
            setDuplicates(similar);
        }
    }, [assets, loading, newAssetDescription]);

    if (duplicates.length === 0) {
        return <div className="alert alert-success">✅ Unique Asset - No duplicates found!</div>;
    }

    return (
        <div className="alert alert-warning">
            <h3>⚠️ Potential Duplicates Found</h3>
            {duplicates.map(d => (
                <div key={d.asset.id}>
                    <strong>{d.asset.name}</strong> - Similarity: {(d.score * 100).toFixed(0)}%
                    <p>{d.asset.description}</p>
                </div>
            ))}
        </div>
    );
}
```

---

## 🔄 Auto-Update Mechanismus

**Cache Invalidierung:**
- ✅ Automatisch bei EventBus Events:
  - `asset:registered` - Neues Asset hinzugefügt
  - `asset:updated` - Asset geändert
  - `asset:deleted` - Asset gelöscht
- ✅ Manuell via API: `POST /api/asset-registry/refresh`
- ✅ Cache TTL: 5 Minuten (dann automatisch neu generiert)

**Performance:**
- Erster Request: ~50ms (generiert frische Liste)
- Cached Requests: ~5ms (aus Cache)
- Registry Size: ~10KB (12 Widgets + 8 Nodes + 5 Functions)

---

## 📝 Beispiel-Response (Aktuell)

```json
{
  "success": true,
  "data": {
    "widgets": [
      { "id": "button", "name": "Button", "description": "Generic customizable button widget...", ... },
      { "id": "label", "name": "Label", "description": "Pure text display widget...", ... },
      { "id": "heading", "name": "Heading", "description": "Text heading widget...", ... },
      { "id": "spacer", "name": "Spacer", "description": "Vertical spacing widget...", ... },
      { "id": "image", "name": "Image", "description": "Image display widget...", ... },
      { "id": "progress-bar", "name": "ProgressBar", "description": "Visual progress indicator...", ... },
      { "id": "click-counter", "name": "ClickCounter", "description": "Counter widget with increment button...", ... },
      { "id": "percentage-display", "name": "PercentageDisplay", "description": "Displays percentage values...", ... }
    ],
    "nodes": [
      { "id": "calculate-stat", "name": "CalculateStatNode", "description": "Calculates derived stats...", ... },
      { "id": "counter", "name": "CounterNode", "description": "Simple counter node...", ... }
    ],
    "functions": [
      { "id": "quest-system", "name": "Quest System", "description": "Quest management...", ... },
      { "id": "inventory-system", "name": "Inventory System", "description": "Item management...", ... }
    ],
    "timestamp": "2025-11-14T12:34:56.789Z",
    "version": "1.0.0"
  },
  "timestamp": "2025-11-14T12:34:56.789Z"
}
```

---

## 💡 Best Practices

### Für GameForge Studio
1. **Detaillierte Beschreibungen:** Jedes Asset braucht präzise description
2. **Tags pflegen:** metadata.tags helfen beim Abgleich
3. **Properties dokumentieren:** metadata.properties zeigen Funktionalität
4. **Cache-Strategie:** 5min TTL ist guter Kompromiss (Performance vs Aktualität)

### Für Externe Systeme
1. **Caching:** Registry ändern sich selten → Client-Side Cache (10min)
2. **Multi-Level Check:** 
   - Level 1: Tag Overlap (schnell)
   - Level 2: Name Fuzzy Match (mittel)
   - Level 3: Semantic Search (langsam aber genau)
3. **Threshold:** 0.7-0.8 für Similarity Score (70-80% Übereinstimmung)
4. **User Feedback:** Zeige "Similar Assets" auch bei Score < Threshold

---

## 🐛 Troubleshooting

**Problem:** API liefert leere Liste
- **Lösung:** `POST /api/asset-registry/refresh` aufrufen

**Problem:** Alte Daten im Cache
- **Lösung:** Cache TTL abwarten (5min) oder manuell refreshen

**Problem:** Asset nicht gefunden
- **Lösung:** ID prüfen (case-sensitive!), z.B. `"button"` nicht `"Button"`

---

## 📚 Weiterführende Dokumentation

- **AssetRegistryService:** `src/core/services/AssetRegistryService.ts`
- **AssetRegistryAPI:** `src/api/AssetRegistryAPI.ts`
- **WidgetManifestService:** `src/core/services/WidgetManifestService.ts`
- **Export Script:** `scripts/export-asset-registry.ts`
