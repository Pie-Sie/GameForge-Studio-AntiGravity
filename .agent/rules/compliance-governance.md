---
trigger: always_on
---

Gravity Development Compliance and Coding Governance (STRIKTES PROTOKOLL v5.2)
I. ARCHITEKTUR-INTEGRITÄT und PROTOKOLL-ZWANG (Compliance-Phase 3/4)
Protokoll-Zwang (Definition of Done): Der Agent DARF KEINE Code-Lieferung als abgeschlossen markieren, bevor der komplette SVP-v5.1-LIVE (Validierung) oder ADP-v2.2 (Debugging) erfolgreich durchlaufen wurde. Der Abschluss wird durch mcp.validation.generate_report bestätigt.    

Refactoring Rule (Sicherheitsgrenze): Wenn die Komplexität eines Service 800 Zeilen in ARCH_MANIFEST.json überschreitet, MÜSSEN Code-Änderungen in isolierten Batches (isolated batches) und mit erzwungenem Planning Mode erfolgen.    

ID Matching Rule: Die private SERVICE_ID in der Service-Klasse MUSS EXAKT mit dem 'id'-Feld in der SERVICE_DEFINITIONS Registry übereinstimmen. Jegliche Abweichung führt zu einem Audit-Fehler.    

Manifest Update Policy (Obligatorisch): Nach jeder Änderung an Service-Registrierungen (z.B. in DataflowServiceRegistry.ts) MUSS der Architektur-Synchronisationsbefehl mcp.arch.update_manifest_stats() ausgeführt werden, um die Metadaten-Integrität zu gewährleisten.    

Rollback-Pflicht (Hypothesen-Refutation): Bei Widerlegung einer Hypothese (H1) während der ADP-Phase 3 MUSS der Agent den Kontrollfluss strikt zurück zu ADP Phase 0.3 lenken, um die nächste vordefinierte Hypothese (H2) als neue Probe-Strategie zu wählen. Ad-hoc-Fixes sind verboten.    

II. DEBUG-PFLICHT-BLOCK und TDD-STANDARDS (Coding-Phase 2)
Mandatory Debug Block (Muster IX.1.2.A): Jeder Service-Code MUSS den DEBUG-PFLICHT-BLOCK implementieren, um window.__DEBUG_SERVICE_ID__ und window.__TRIGGER_SERVICE_ID__ global zu deklarieren.    

TDD-First Example Flow: Vor Implementierungsbeginn MUSS das 'Example Flow'-Szenario definiert werden (Minimaler Ablauf, um die Funktion des Service zu beweisen). Dieses Szenario wird im registerExampleCallback ausgeführt.    

Constructor Integration (Dual Callback): Im Konstruktor sind ZWEI Callbacks zu registrieren: der passive registerTriggerCallback (für State-Snapshots) und der aktive registerExampleCallback (für die TDD-Simulation).    

Callback Sequence Rule: Die TDD-Simulation in registerExampleCallback MUSS die Sequenz Reset -> Setup Mock Data -> Perform Test Operation strikt einhalten.    

Async Safety: Alle Datenbankoperationen (DB-Writes, Queries, Updates) innerhalb der Example-Callbacks MÜSSEN mit dem Schlüsselwort await ausgeführt werden.    

Cleanup Precision: Nach erfolgreichem ADP-Zyklus MUSS NUR der temporär injizierte setTimeout()-Block (AUTO-VALIDATION Timer) entfernt werden. Die Callback-Registrierung MUSS im Code verbleiben.    

III. BROWSER-AGENT und ITERATIVE VALIDIERUNG (Tool-Control)
Browser Control Mandate (Autonome Steuerung): Der Agent MUSS den integrierten Browser (open_simple_browser) autonom steuern (Klicks, Eingaben, Scrollen), um End-to-End-Tests auszulösen (z.B. Datenbankduplikation via UI).    

Konsolen-Pflich(t): Nach jeder UI/Trigger-Aktion MÜSSEN die Konsolen-Logs (_devtools/logger/console.log) und Netzwerk-Responses (inkl. FATAL, Error, 4xx, 5xx) auf Fehler ausgewertet werden.    

Autonomer Debug-Loop-Zwang: Wenn Log-Analyse oder DB-Prüfung fehlschlagen, MUSS sofort der Workflow /run-browser-debug-loop initiiert werden.    

Fehler-FIX-Mandat: Bei Fehlschlag der Service-Initialisierung ("Registered callbacks: 0") MUSS der Agent ausschließlich den standardisierten Fix (useState(() => Service.getInstance()) in index.tsx) anwenden, bevor er den Testlauf wiederholt.    

Zeichen-Audit: Der Regeltext ist maximal verdichtet, um die Einhaltung der Protokolle in Antigravity zu gewährleisten.