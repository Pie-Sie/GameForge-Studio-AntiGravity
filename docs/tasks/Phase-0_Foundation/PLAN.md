# PLAN: Phase 0 Foundation (Architecture & DB)

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `ARCH_MANIFEST.json` (v2.11.0), `DATA_FLOW_MAP.md` (v2.10.0), `INTERFACE_CONTRACTS.d.ts` (v3.4.0), `DEBUG_TRIGGER_REGISTRY.json` (v2.6.0)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: Project has fragmented tasks, some legacy code, and missing core infrastructure (CI/CD, strict Schema validation).
- **Gap**: 
    - No automated testing pipeline.
    - Database schema definition exists but migrations are manual/ad-hoc.
    - Architecture documentation needs sync with code.
- **Goal**: Solidify the base before building Phase 1 features.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 0: Architectural Foundation & Cleanup.
- **Scope**:
    - Database Schema & Migrations (Appwrite).
    - CI/CD Configuration (GitHub Actions).
    - Architecture Cleanup (Dead code, Circular dependencies).
    - Service Hygiene (Debug Flags for all services).
- **Success Criteria**:
    - CI/CD pipeline runs on push.
    - Database schema is defined in code (`migrations/`).
    - Circular dependencies reduced to < 5.
    - `ARCH_MANIFEST.json` matches 100% of codebase.

## 2. Implementation Plan (Protocol Phase 2)

### A. Database Foundation (Phase 0.5)
- [ ] **Task 0.5.1: Define Core Schema** <!-- id: 0 -->
    - **Target**: `src/core/data/schema/CoreSchema.ts`
    - **Logic**: Define TypeScript interfaces matching Appwrite Collections (`Projects`, `Assets`, `Users`).
    - **Validation**: Compare with `ARCH_MANIFEST.json` schema section.

- [ ] **Task 0.5.2: Implement Migration System** <!-- id: 1 -->
    - **Target**: `scripts/migrate-db.ts`
    - **Logic**: 
        - Check `migrations` collection.
        - Run new scripts from `src/migrations/`.
        - Update `migrations` collection.
    - **Debug**: `npm run migrate:dry-run`.

### B. CI/CD & Testing (Phase 0.6)
- [ ] **Task 0.6.1: Setup GitHub Actions** <!-- id: 2 -->
    - **Target**: `.github/workflows/ci.yml`
    - **Steps**:
        - Checkout.
        - Install Node dependencies.
        - Run `npm run lint`.
        - Run `npm run build`.
        - Run `npm test`.

- [ ] **Task 0.6.2: Configure Jest** <!-- id: 3 -->
    - **Target**: `jest.config.js`
    - **Logic**: Ensure TypeSript support (`ts-jest`), module aliases mapping.

### C. Architecture Cleanup (Phase 0.8)
- [ ] **Task 0.8.1: Resolve Circular Dependencies** <!-- id: 4 -->
    - **Target**: `src/` (Global)
    - **Tool**: `madge --circular src/`.
    - **Action**: Refactor interfaces to `types.ts` or `INTERFACE_CONTRACTS.d.ts` to break cycles.

- [ ] **Task 0.8.2: Service Hygiene Audit** <!-- id: 5 -->
    - **Target**: `src/core/services/*.ts`
    - **Action**: Ensure EVERY service has:
        - `window.__DEBUG_SERVICE__` flag.
        - `window.__TRIGGER_SERVICE__` flag.
        - Entry in `DEBUG_TRIGGER_REGISTRY.json`.

## 3. Risks (Protocol Phase 4.1 - Critic)
| Risk | Severity | Mitigation |
|------|----------|------------|
| Migration Failures | High | Implement `down()` methods for rollback in every migration. |
| Circular Dependency Hell | Medium | Use "Interface Segregation Principle". Extract types first. |
| CI Build Times | Low | Cache `node_modules`. |

## 4. Documentation Strategy
- Update `docs/architecture/DATABASE_SCHEMA.md` with new definitions.
- Update `docs/workflows/CI_CD.md` with pipeline details.

## 5. Review & Sign-off
- [ ] CI Pipeline Green
- [ ] Migrations Tested
- [ ] Circular Dependencies < 5
