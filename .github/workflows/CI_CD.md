# CI/CD Pipeline - GameForge Studio

> **Version:** 1.0.0  
> **Erstellt:** 2025-11-30  
> **Status:** ✅ Aktiv

---

## 📋 ÜBERSICHT

Die CI/CD Pipeline automatisiert Qualitätssicherung und Build-Prozesse für GameForge Studio.

### Pipeline-Struktur

```
┌─────────────────────────────────────────────────────────────────────┐
│                      GitHub Actions Workflow                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────┐      ┌─────────┐      ┌─────────┐      ┌───────────┐  │
│  │  Lint   │ ───► │  Test   │ ───► │  Build  │      │ Migration │  │
│  │ & Type  │      │  (Jest) │      │ (Vite)  │      │  Check    │  │
│  └─────────┘      └─────────┘      └─────────┘      └───────────┘  │
│       │                │                │                │         │
│       ▼                ▼                ▼                ▼         │
│   TypeScript       Coverage         dist/           Syntax OK      │
│   Errors           Report           Artifacts                      │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 TRIGGER

| Event | Branches | Beschreibung |
|-------|----------|--------------|
| `push` | main, develop | Automatisch bei jedem Push |
| `pull_request` | main | Bei PRs gegen main Branch |
| `workflow_dispatch` | - | Manueller Trigger möglich |

---

## 📦 JOBS

### 1. Lint & Type Check (🔍)

**Zweck:** Code-Qualität und TypeScript-Typen prüfen

```yaml
steps:
  - npm ci --legacy-peer-deps
  - npx tsc --noEmit
```

**Status:** `continue-on-error: true` (Soft-fail während Type-Cleanup)

### 2. Unit Tests (🧪)

**Zweck:** Jest Unit Tests ausführen mit Coverage

```yaml
steps:
  - npm test -- --passWithNoTests --ci --coverage
```

**Artifacts:** `coverage/` Report wird hochgeladen

### 3. Build (🏗️)

**Zweck:** Produktions-Build mit Vite

```yaml
steps:
  - npm run build
```

**Artifacts:** `dist/` Ordner wird hochgeladen (7 Tage)

### 4. Migration Check (🗄️)

**Zweck:** Migration-Scripts auf Syntax-Fehler prüfen  
**Trigger:** Nur bei Pull Requests

```yaml
steps:
  - npx tsc scripts/migrations/*.ts --noEmit --skipLibCheck
```

---

## 🔧 LOKALE AUSFÜHRUNG

### Tests lokal ausführen

```bash
# Alle Tests
npm test

# Mit Coverage
npm run test:coverage

# Watch-Mode
npm run test:watch
```

### Build lokal prüfen

```bash
npm run build
```

### TypeScript Check

```bash
npx tsc --noEmit
```

---

## 📊 COVERAGE THRESHOLDS

Ziel-Coverage für kritische Bereiche:

| Bereich | Ziel | Aktuell |
|---------|------|---------|
| `src/core/ecs/` | 80% | TBD |
| `src/core/graph/` | 70% | TBD |
| `src/core/services/` | 60% | TBD |
| Gesamt | 50% | TBD |

---

## 🚨 TROUBLESHOOTING

### TypeScript Fehler

```bash
# Zeige alle Fehler
npx tsc --noEmit 2>&1 | head -50

# Nur bestimmte Dateien
npx tsc src/core/ecs/*.ts --noEmit
```

### Jest Fehler

```bash
# Verbose Output
npm test -- --verbose

# Einzelner Test
npm test -- EntityManager.test.ts
```

### Node Version

Die Pipeline verwendet Node.js 20. Lokal:

```bash
node -v  # Sollte v20.x sein
nvm use 20
```

---

## 📝 ÄNDERUNGSLOG

| Datum | Version | Änderung |
|-------|---------|----------|
| 2025-11-30 | 1.0.0 | Initial CI Pipeline erstellt |
