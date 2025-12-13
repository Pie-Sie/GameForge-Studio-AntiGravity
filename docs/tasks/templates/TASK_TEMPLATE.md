# Task <ID>: <Title>

**Status:** ⏳ OPEN | 🏗️ IN PROGRESS | ✅ DONE
**Assignee:** AI Agent
**Phase:** <Phase Name>

## 📋 Context
> **MANDATORY: Read these files BEFORE starting the task:**
> - `docs/architecture/ARCH_MANIFEST.json` (Architecture Overview)
> - `docs/architecture/DATA_FLOW_MAP.md` (Critical Paths)
> - `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Type Definitions)
> - `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Commands)

## 🎯 Goal
<Concrete definition of done>

## 📜 Strict Protocols
> **Must be followed during execution:**
> - `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` (Validation Rules)
> - `docs/workflows/DEVELOPMENT_PROTOCOL.md` (Implementation Rules)

## ⚠️ Debug Obligation (MANDATORY)
> **EVERY Task must fulfill these debug requirements:**

### 1. Debug Flag & Trigger Support
```typescript
declare global {
  interface Window {
    __DEBUG_<SERVICE_NAME>__?: boolean;
    __TRIGGER_<SERVICE_NAME>__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_<SERVICE_NAME>__ ?? false;
```

### 2. Console Logs
```typescript
if (DEBUG()) console.log('[<SERVICE>] Step X: ...', { data });
```

### 3. ASCII Execution Flow (Add to file header)
```typescript
/**
 * EXECUTION FLOW:
 * [Trigger] -> [Step 1] -> [Step 2] -> [Output]
 */
```

### 4. Architecture Updates
- Update `ARCH_MANIFEST.json`
- Update `DATA_FLOW_MAP.md`
- Update `INTERFACE_CONTRACTS.d.ts`
- Update `DEBUG_TRIGGER_REGISTRY.json`
- Update `PLAN.md` (Mark task as done)

## 📝 Sub-Tasks (Atomic Steps)
- [ ] **Analysis**: Read relevant code files & architecture docs
- [ ] **Implementation**: Step 1 <Details>
- [ ] **Implementation**: Step 2 <Details>
- [ ] **Verification**: Auto-QA or Manual Test
- [ ] **Documentation**: Update system docs

## 🐛 Validation
- [ ] **Protocol**: Run `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md`
- [ ] **Log Check**: Verify `_devtools/logger/console.log`
