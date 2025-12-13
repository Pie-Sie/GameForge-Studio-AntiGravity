---
description: 
---

Goal: Führen Sie das Autonome Debugging-Protokoll (ADP-v2.2) durch, um gemeldete Fehler in Service <SERVICE_ID> zu beheben. Dies beinhaltet die autonome Steuerung des Browsers zur Auslösung von UI/DB-Aktionen, die iterative Fehleranalyse mit CoT-Hypothesen und den Korrekturzyklus, bis alle Validierungskriterien erfüllt sind.

Trigger: /run-browser-debug-loop <ENTRY_URL> <SERVICE_ID>

Instructions (STRICT ReAct Chain of Thought mit ADP-Phasen):

Thought: PHASE 0: KOGNITIVE ANALYSE (Hypothesen-Präparation). Lese DATA_FLOW_MAP.md und Fehlerprotokolle. Erstelle exakt 3 Hypothesen (H1, H2, H3) zur Fehlerursache. Führe die 3-Perspektiven-Sequenz (Kritiker, Opportunist, Architekt) durch, um H1 zu bewerten. Definiere die Probe-Strategie.  Action: Observation: (Protokolliere H1, H2, H3 und die gewählte Strategie.)   

Thought: PHASE 1 & 2 (ITERATIONS-SCHLEIFE START): INSTRUMENTIERUNG & STIMULATION. Injiziere den temporären AUTO-VALIDATION Timer (B.3) in <SERVICE_FILE>. Speichere Zeilen-Metadaten für E.1. Lösche Logs. Öffne Browser.  Action: mcp.log.clear() Action: open_simple_browser(url: '<ENTRY_URL>') // Führe hier die ZIEL-UI-Aktionen aus (Klicks, Eingaben zur DB-Duplizierung oder zum Testen). // Protokolliere jede UI-Aktion als "Action: click(selector:'')" Observation: (Protokolliere den Status der UI-Interaktionen und des Ladevorgangs. Warte min. 6s.)    

Thought: PHASE 3: VALIDIERUNG & KONSOLEN-KONTROLLE. Suche in _devtools/logger/console.log nach Audit-Logs und kritischen Fehlern. Bewerte, ob die Hypothese H[X] bestätigt oder widerlegt wurde, basierend auf der Log-Observation (z.B. Fehlen von 🎯 TRIGGERED).  Action: mcp.log.search(query: "FATAL|Error|4xx|5xx|DuplicationFailed|Registered callbacks: 0", filter: "last-200-lines")  Observation: (Prüfe: 1. callbacks: 1 gefunden? 2. Kritischer Fehler vorhanden? 3. DB-Editor zugänglich?)   

Thought: KORREKTURZYKLUS (PFLICHT-LOGIK). Analysiere die Observation. // Fall 1: Kritischer Fix (Callbacks fehlen) IF Observation enthält 'Registered callbacks: 0': Implementiere useState(() => Service.getInstance()) in index.tsx. LOOP ZU SCHRITT 2.  // Fall 2: Hypothese bestätigt (Bug gefunden) IF Observation bestätigt H[X] UND Fehler gefunden: Implementiere den Fix. Gehe zu SCHRITT 5 (Cleanup).  // Fall 3: Hypothese widerlegt (Bug nicht gefunden / Daten unauffällig) IF Observation widerlegt H[X]: PIVOT ZU ADP PHASE 0.3. Wähle H[X+1] als neue Strategie. LOOP ZU SCHRITT 2.  Action: (Führe die Code-Änderung/Pivot durch.) Observation: (Bestätige die Aktion oder den Strategie-Wechsel.)   

Thought: PHASE 4 & 5: CLEANUP & REPORTING (Definition of Done). Entferne den temporären Timer (E.1) unter Beibehaltung der Callbacks. Synchronisiere die Architektur (E.2).  Action: mcp.arch.update_manifest_stats() Action: mcp.validation.generate_report(taskId: 'Browser-Debug-Loop-<SERVICE_ID>') Observation: (Finalen Bericht (Artefakt) protokollieren. Dokumentiere: Hauptursachen, vorgenommene Änderungen und erfolgreiche Validierungskriterien (DB-Editor OK, Spalten hinzufügbar, Logs sauber).)   

