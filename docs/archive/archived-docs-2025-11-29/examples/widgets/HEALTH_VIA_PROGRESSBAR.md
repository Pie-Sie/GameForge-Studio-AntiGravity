# Health via ProgressBar (Datengesteuert)

**Asset Context:** Self-Organization Asset - First Real Asset  
**Status:** Production-Ready (Phase 1 Complete)  
**Test Validation:** ✅ `scripts/[TEST]_health-progressbar-runtime.ts`

Ziel: Health-Bar ohne eigenes Widget – Nutzung des bestehenden `ProgressBarWidget` mit Node-Integration (3 Modi).

**CRITICAL:** This is NOT a simulation! This is the FIRST REAL ASSET being built in GameForge Studio. The Health System is part of the Self-Organization Asset's gamification features (Character health tied to task completion, XP rewards, achievements). Pattern established here will be used for ALL future assets.

## Voraussetzungen
- Widget: `progress-bar` (Kategorie: Layout)
- Nodes:
  - Separate Mode: `GetCurrentHealthNode` + `GetMaxHealthNode`
  - Combined Mode: `CalculateStatNode` (emittiert nun zusätzlich `node:state:<id>`)
- ECS: Entity besitzt `HealthComponent` (maxHealth/currentHealth)

## Schritt-für-Schritt (Separate Mode – empfohlen)
1. ProgressBar im Windows Editor platzieren.
2. Inspector → `nodeMode = separate`.
3. Node-IDs setzen:
   - `currentValueNodeId = <ID von GetCurrentHealthNode>`
   - `maxValueNodeId = <ID von GetMaxHealthNode>`
4. `calculationMethod = division` (oder `percentage`).
5. Styles/Label optional anpassen.

Erwartung: Balken aktualisiert sich live, wenn `currentHealth`/`maxHealth` im ECS ändern.

## Schritt-für-Schritt (Combined Mode)
1. ProgressBar platzieren.
2. Inspector → `nodeMode = combined`.
3. `combinedNodeId = <ID von CalculateStatNode>`.
4. Node konfigurieren (baseValue/maxValue/modifier) oder Events triggern.

Erwartung: Balken reagiert auf `node:state:<id>` mit `{ currentValue, maxValue, percentage }`.

## Troubleshooting
- Kein Update? Prüfen:
  - Node-IDs korrekt gesetzt?
  - Entity ID stimmt (Nodes → `entityId` Input)?
  - Console: EventBus-Events (`node:state:<id>`) kommen an?
- Falsche Werte?
  - `GetCurrentHealthNode`/`GetMaxHealthNode` lesen aus `HealthComponent` (World → ComponentManager). Entity muss HealthComponent besitzen.

## Validierung (Kurztest)
- Setze `ModifyHealthActionNode` auf eine Entity und feuere negative/positive `amount`.
- Beobachte ProgressBar: Prozentwert und Füllung ändern sich entsprechend.

## Runtime Integration Test (REAL - NOT MOCKED)

**Script:** `scripts/[TEST]_health-progressbar-runtime.ts`

**Test Results (2025-11-18):**
```
[TEST] === Self-Organization Asset: Health System Runtime Test ===
[SUCCESS] ECS World initialized, RuntimeContext registered
[SUCCESS] HealthComponent registered
[SUCCESS] Entity created: 0 with HP=75/100
[SUCCESS] GetCurrentHealthNode: Correct value (75) emitted via node:state event
[SUCCESS] GetMaxHealthNode: Correct value (100) emitted via node:state event
[SUCCESS] CalculateStatNode: node:state event emission confirmed (75/100, 75%)
[SUCCESS] Separate Mode: ProgressBar receives correct separate events
[SUCCESS] Combined Mode: ProgressBar receives correct combined event
[SUCCESS] Self-Organization Asset: Health System foundation is PRODUCTION-READY
```

**What This Validates:**
- ✅ GetCurrentHealthNode/GetMaxHealthNode use REAL ECS (not mocks)
- ✅ HealthComponent data correctly retrieved from ComponentManager
- ✅ EventBus `node:state:*` events emitted correctly
- ✅ ProgressBar integration patterns work (Separate + Combined modes)
- ✅ Pattern is production-ready for Template Admins to use NOW

**Critical Bug Fixed:**
- GetCurrentHealthNode/GetMaxHealthNode had entityId=0 falsy value bug
- Changed `inputs.entityId || ''` to `inputs.entityId ?? ''`
- See: `docs/BUGLOG.md` for details

## Self-Organization Asset Context

**Why This Matters:**
- This is the FIRST REAL ASSET being built (not a prototype)
- Health System = Part of gamification (Character stats tied to task completion)
- Pattern established here used for XP/Level system, Achievement system, etc.
- Template Admins can use ProgressBar + Health nodes TODAY in production mods

**Next Steps:**
1. ✅ Health System runtime validation (DONE)
2. 🔄 Extend to XP/Level system (same pattern)
3. 🔄 Create TaskCompletionNode (triggers Drop System)
4. 🔄 Integrate with Drop System (Task → Game Mod rewards)

**Reference:** See `docs/assets/SELF_ORGANIZATION_ASSET.md` for complete context.

