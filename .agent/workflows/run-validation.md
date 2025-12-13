---
description: 
---

**Goal:** Führen Sie das vollständige, atomare 5-Phasen Selbstvalidierungsprotokoll für den Service <SERVICE_ID> (z.B. 'stat-manager') durch. Dieser Workflow dient als finale Qualitätskontrolle nach Implementierung oder Korrektur. Bei einem Fehler MUSS der Agent den ADP-Workflow (/run-browser-debug-loop) initiieren.

**Trigger:** /run-validation <SERVICE_ID>

**Instructions (STRICT ReAct Chain of Thought mit SVP-Phasen):**

1. **Thought:** PHASE 1: LOG ANALYSE (Runtime Check). Ziel: Verifiziere, ob der `SUCCESS` Marker in den Logs existiert. Prüfe kritische `FATAL|Error` Logs. [5, 5] **Action:** mcp.log.search(query: "", filter: "SUCCESS") **Observation:** (Resultat prüfen. WENN kein SUCCESS ODER FATAL/Error gefunden → Abbruch SVP, Pivot zu Action: /run-browser-debug-loop <SERVICE_ID>.)
  
2. **Thought:** PHASE 2: TRIGGER TESTING (Snapshot Check). Ziel: Erzwinge die Ausführung des TDD/Example Flows und erhalte den State-Snapshot zur Datenvalidierung.  **Action:** mcp.app.execute_command(id: 'trigger-<SERVICE_ID>') **Observation:** (Resultat prüfen auf '🎯 TRIGGERED - State: {...}'. WENN Snapshot fehlt oder Daten inkorrekt → Abbruch SVP, Pivot zu Action: /run-browser-debug-loop <SERVICE_ID>.)   
  
3. **Thought:** PHASE 3: ARCHITEKTUR-INTEGRITÄT. Ziel: Prüfe die Einhaltung der Compliance-Regeln (Manifest, DataFlow, Debug Registry).  **Action:** mcp.arch.validate_service(id: '<SERVICE_ID>') **Observation:** (Prüfe, ob alle 3 Checks ✅ sind. WENN Fehlschlag → Action: mcp.arch.update_manifest_stats(). Wiederhole validate_service. Bei erneutem Fehlschlag: Abbruch SVP.)   
  
4. **Thought:** PHASE 4: DATENBANK-VALIDIERUNG. Ziel: Verifiziere die Persistenz der Daten, die in Phase 2 erzeugt wurden. Führe gezielte Abfragen durch und prüfe auf Duplikate/Schema-Integrität. [5, 5] **Action:** mcp.db.query(collection: 'ASSET_REGISTRY', where: 'name=TestAsset') // Beispiel-Query **Observation:** (Prüfe, ob die erwarteten Dokumente existieren und keine Duplikate vorliegen. WENN Fehler → Abbruch SVP, Pivot zu Action: /run-browser-debug-loop <SERVICE_ID>.)
  
5. **Thought:** PHASE 5: FINAL SIGN-OFF. Ziel: Generiere das finale, strukturierte Artefakt für den Manager Surface.  **Action:** mcp.validation.generate_report(taskId: 'SVP-v5.1-<SERVICE_ID>') **Observation:** (Report-Link ausgeben und als Artefakt im Manager Surface bereitstellen. Der Report MUSS die Bestätigung aller 4 Phasen enthalten.)