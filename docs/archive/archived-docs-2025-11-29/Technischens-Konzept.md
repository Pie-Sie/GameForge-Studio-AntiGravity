# Technisches Konzept Gameforge: Node-basierter Workflow (Visual Scripting)

**ACHTUNG (WICHTIGER HINWEIS):** Die in diesem Dokument verwendeten Beispiele für "Task-System", "Dropsystem", "Währungssystem" und "Kampfsystem" dienen ausschließlich der technischen Veranschaulichung der Node-Architektur, der Datenflüsse und der Erweiterbarkeit. Sie stellen keinen direkten Entwicklungsauftrag für die Implementierung dieser spezifischen Module dar.

**WICHTIGER HINWEIS ZUR ENTWICKLUNGSTIEFE:** Die detaillierte Spezifikation der Code-Architektur der Nodes (z.B. abstrakte Basisklassen, Schnittstellen für Ports) und der Funktionsgraphen-Struktur (z.B. verbindliche Start-Nodes) muss in einem separaten, dedizierten Konzeptdokument (z.B. "Node-API-Definition V1.0") erfolgen. Dieses Dokument skizziert lediglich das Protokoll für deren Integration.

Dieses Dokument fasst die Architektur und Logik für die Entwicklung der modularen Plattform-Anwendung zusammen, basierend auf dem Prinzip des Node-based Workflows (Visual Scripting). Es dient als technische Referenz für Entwickler.

## I. Die Kern-Architektur: Der Graph

Das gesamte System basiert auf einem **Gerichteten Azyklischen Graphen (DAG)**. Jede Software-Funktion wird zur **Designtime** in diesen Graphen zerlegt und zur **Laufzeit** durch eine Engine interpretiert.

### 1. Das Datenmodell (Interne Repräsentation)

| Element | Beschreibung | Technische Speicherung |
| --- | --- | --- |
| Node (Knoten) | Kleinste Logik-Einheit (Variable, mathematische Funktion, Befehl). | JSON-Objekt/Klasse mit: ID, NodeType, Position, Liste von Ports. |
| Port (Anschluss) | Ein- oder Ausgangspunkt für Daten oder Kontrollfluss. | Array von Port-Objekten mit: DataType (z.B. Integer, String), FlowType (Data oder Control). |
| Edge (Verbindung) | Die logische Verknüpfung zwischen zwei Ports. | Referenz (Pfeil) von SourceNode.OutputPort zu TargetNode.InputPort. |
| Funktion | Ein geschlossener, abarbeitbarer Logik-Graph (DAG). | Speicherung des gesamten Graphen-JSONs. |
| Asset | Eine Sammlung mehrerer, vordefinierter Funktions-Graphen. | Ein Bundle, das die Graphen-JSONs und zugehörige UI-Layouts enthält. |

#### 1.1. Was ist eine Node? (Technische Definition)

Eine Node ist die atomare, d.h. nicht weiter zerlegbare, codierte Logikeinheit, die eine spezifische Aufgabe erfüllt. Sie ist der Code-Baustein, der vom **Superadmin** implementiert wird.

- **Code-Implementierung:** Jede Node ist eine eigene, dedizierte **Code-Klasse** (z.B. in TypeScript/C#).
  
- **Abstrakte Basis:** Sie erbt von einer abstrakten Basisklasse (`BaseNode`), die die Schnittstelle (`Execute()` für die Engine bereitstellt.
  
- **Zweck:** Nodes fallen typischerweise in folgende Kategorien:
  
  - **Daten-Nodes:** Speichern oder liefern Werte (`ConstantValueNode`, `VariableGetNode`).
    
  - **Funktions-Nodes:** Führen Operationen aus (`AddNode`, `FilterListNode`, `CalculateDamageNode`).
    
  - **Kontroll-Nodes:** Steuern den Ablauf (`IfConditionNode`, `LoopStartNode`, `EventTriggerNode`).
    
- **Parameter:** Sie kapselt **serielle Parameter** (vom Template Admin editierbar), die festlegen, wie die Logik ausgeführt wird (z.B. ein Schwellenwert, ein Multiplikator).
  

#### 1.2. Entwicklungszyklus: Von der Funktion zum Asset

**A. Zerlegung: Von der Funktionsbeschreibung zur Node-Sammlung (Superadmin)**

| Schritt | Beispiel: Funktionsbeschreibung "Basis-Schadensberechnung" | Ergebnis |
| --- | --- | --- |
| 1. Logik-Analyse | Funktion: Schaden = (Angriff - Verteidigung) * Multiplikator | Definiert die benötigten atomaren Operationen: Get-Variable, Subtract, Multiply. |
| 2. Node-Implementierung | Implementiere die Code-Klassen für `SubtractNode`, `MultiplyNode`, `VariableGetNode`. | Eine Sammlung wiederverwendbarer Node-Klassen (Der Baukasten). |
| 3. Funktions-Graphen-Erstellung | Der Superadmin verbindet die implementierten Nodes im **Graph Editor** zu einem funktionsfähigen DAG, der die Schadensformel abbildet. | Ein **Funktions-Graph-Template** (`damage_calc.json`). |
| 4. Asset-Bündelung | Bündelung des Schadens-Graphen, des Kampf-Event-Graphen und des zugehörigen UI-Designs. | Ein fertiges **Asset-Template** (z.B. "CombatSystem V1.0"), das an TAs verkauft wird. |

**B. Zusammenfügen: Von Nodes zu Funktionen und Assets (Template Admin)**

| Ebene | Aktion des Template Admins | Technische Konsequenz |
| --- | --- | --- |
| Nodes | Bearbeiten der **seriellen Parameter** der `AttributeNode` (die im Graphen enthalten ist). | Aktualisierung der Parameterwerte im **Node-JSON-Objekt**. |
| Funktion | **Entfernung** des `MultiplyNode` und dessen Verbindungen aus dem Schadensgraphen, um den Funktionsumfang zu reduzieren. | Entfernung des Node- und Edge-Eintrags aus der `damage_calc.json`. |
| Anwendung (Mod) | Zusammenführen des **konfigurierten Graphen** mit dem **selbstgestalteten UI-Layout**. | Speicherung der finalen **Anwendungs-Instanz** zur Live-Schaltung. |

#### 1.3. Technische Details zum Datenmodell und zur Serialisierung

- **Node-Klasse (Basis):** Muss eine abstrakte Methode `Execute(Context context)` besitzen.
  
- **Parameter-Speicherung (Datenbankgesteuert):**
  
  - Alle vom Template Admin editierbaren **Werte** (Attribute, Konstanten) werden als **serielle Parameter** direkt im **Node-JSON-Objekt** gespeichert.
    
  - Dieses Node-JSON-Objekt ist Teil des **Asset-Instanz-Dokuments**, das in der **NoSQL-Datenbank** liegt.
    
  - **Beispiel-Speicherung:** `{"NodeID": "A123", "NodeType": "AttributeNode", "Parameter": {"AttributName": "Stärke", "Standardwert": 10}}`.
    
- **JSON-Schema:** Der komplette Funktions-Graph wird als JSON serialisiert, das eine Liste von Nodes und eine Liste von Edges enthält.
  
- **Typ-Sicherheit:** Vor dem Speichern/Laden muss eine **Validierung** stattfinden, um sicherzustellen, dass nur Ports mit kompatiblen `DataType` miteinander verbunden sind.
  

### 2. Die Runtime-Engine (Ausführung)

Die Engine ist der Interpreter, der den gespeicherten Graphen zur Laufzeit abarbeitet.

- **Laden & Rekonstruktion:** Der serialisierte Graph (JSON) wird geladen und als interner DAG-Objektbaum im Speicher rekonstruiert.
  
- **Startpunkt:** Die Engine identifiziert die Start-Node (z.B. ein Event-Node wie `On_Asset_Loaded` oder `On_Button_Click`).
  
- **Kontrollfluss (Execution Flow):** Die Engine folgt den **Control-Edges** strikt nacheinander.
  
  - Beim Eintreffen eines Kontrollsignals führt die Engine die in der Node-Klasse hinterlegte, elementare Logik aus.
    
  - Anschließend sendet die Node ein neues Kontrollsignal über ihre Output-Control-Ports an die nächste Node.
    
- **Datenfluss (Data Flow):** Bevor eine Node ihre Hauptlogik ausführt, **fragt sie die Input-Ports ab**.
  
  - Die Engine stellt sicher, dass die **Output-Werte** der vorherigen, über **Data-Edges** verbundenen Nodes zur Verfügung stehen und an die Input-Ports der aktuellen Node übergeben werden (oft Lazy Evaluation).

#### 2.1. Technische Details zur Runtime-Engine

- **Execution Context:** Die Engine verwendet ein `Context`-Objekt, das für die Dauer einer Funktionsausführung den globalen Zustand (z.B. `UserID`, `CurrentAssetID`) und temporäre Variablen enthält.
  
- **Kontrollfluss-Implementierung:** Die Engine nutzt eine **Stack-basierte Abarbeitung** oder einen **Coroutines/Promises**-Ansatz, um asynchrone oder sequenzielle Ausführungen effizient zu steuern.
  
- **Node-Instanziierung:** Jede Node im Graphen ist eine Instanz einer implementierten Code-Klasse (z.B. `new SubtractNode()`), welche die `Execute()`-Methode des Node-Typs ausführt.
  

## II. Struktur und Verantwortlichkeiten der User-Ebenen

Die drei User-Rollen definieren, wer welche Ebene der Logik bearbeiten darf.

### 1. Superadmin (Plattform- und Entwicklungsleitung)

Die SA-Rolle vereint die höchste administrative Autorität mit der zentralen Entwicklungsverantwortung für das gesamte Plattform-Ökosystem.

- **Aufgabe:** Plattform-Entwicklung, Core-System-Wartung, User Management der Admins und Moderatoren.
  
- **Entwickler-Zuständigkeiten:**
  
  - **Engine & Launcher:** Kontinuierliche Entwicklung, Wartung und Deployment der Kern-Runtime-Engine und der Client-Anwendung (Launcher).
    
  - **Core-Logik:** Erstellung und Freigabe aller neuen **Nodes** und **Kern-Funktionen** (gemäß VII.).
    
  - **Asset-Erstellung:** Entwicklung von **Asset-Templates**, die an Template Admins lizenziert werden (Der **Verkauf der Assets**).
    
- **Administrative Zuständigkeiten:**
  
  - **User Management (Zentral):** Verwaltung aller Template Admins, Super Moderatoren und Template Moderatoren.
    
  - **Finanzverwaltung:** Überwachung der Transaktionen und Gebühren (z.B. die 20% Gebühr im Ingame Store, **inkl. Übernahme aller Rabatte**).
    
  - **Delegation:** Steuerung der Zugriffsrechte der **Super Moderatoren (SM)** über das **User Management Modul** (siehe II.5).
    

### 2. Template Admin (Konfigurations-Ebene)

- **Aufgabe:** Konfiguration der Asset-Instanz (Template "Mod"), UI-Gestaltung und Live-Schaltung der Anwendung.
  
- **Zentrale Beschränkung:** Darf **KEINE neuen Funktionen** erstellen oder die **Kern-Logik** der Nodes verändern.
  
- **Zugriff auf den Graphen:**
  
  - Kann **Werte** (Attribute) direkt im Graphen oder über den Inspector ändern. Diese Werte werden als Parameter direkt in den Node-Datenobjekten gespeichert.
    
  - Kann vordefinierte Funktionen **deaktivieren**, um den Funktionsumfang eines Assets zu reduzieren (Template-Einschränkung).
    
- **UI-Design:** Kann die Präsentation (das Frontend) des Assets getrennt vom Logik-Graphen gestalten.
  
- **Delegation:** Steuerung der Zugriffsrechte der **Template Moderatoren (TM)** über das **User Management Modul** (siehe II.5).
  

### 3. End User (Nutzungs-Ebene)

- **Aufgabe:** Interaktion mit den Anwendungen (Mods) welche über das Launcher-System.
  
- **Technisch:** Führt die vom Template Admin **Live geschalteten** Anwendungen (Mod-Instanzen) in der Laufzeitumgebung (Launcher) aus. Die **Gamification-Logik** (Level, Inventar) des Launchers ist eine gesonderte, übergreifende Funktion, die mit den Modul-Anwendungen interagiert.
  

### 4. Moderator-Rollen (Delegierte Mitarbeiter)

| Rolle | Vorgesetzter | Hauptaufgabe | Beispiel für mögliche Rechte |
| --- | --- | --- | --- |
| Super Moderatoren (SM) | Superadmin | Unterstützung bei der Entwicklung, Validierung und Administration der Plattform. | Testing neuer Nodes, Überwachung der Dev-Marktplatz-Transaktionen, Freischaltung von Usern. |
| Template Moderatoren (TM) | Template Admin | Unterstützung bei der Konfiguration und Gestaltung spezifischer Asset-Instanzen des TA. | Bearbeitung des UI Editors für Layouts, Voreinstellung von Werten in Nodes, Erstellung neuer Layouts (innerhalb der 5er-Grenze). |

### 5. Delegiertes User Management (Zugriffssteuerung)

Die Steuerung der Rechte für SMs und TMs erfolgt über ein spezielles **User Management Modul**, das als zentrales Admin-Tool in die GameForge Studio IDE integriert ist.

| Management-Ebene | Wer verwaltet? | Verwaltungsbereich | Technische Umsetzung |
| --- | --- | --- | --- |
| Zentrales Admin Management | Superadmin | Alle **SMs** und **TAs**. | Verwaltung von User-Rollen und globalen Berechtigungen in der zentralen User-Kollektion der NoSQL-Datenbank. |
| Asset-spezifisches Management | Template Admin | Alle **TMs**, die an **seiner Anwendung** arbeiten. | Der TA vergibt **Anwendungs-spezifische Berechtigungen**, z.B. "TM darf nur den UI Editor dieser Anwendung bearbeiten" oder "TM darf keine Parameter im LogicGraph speichern". |
| Berechtigungs-System | N/A | Steuerung der Zugriffs-Granularität. | Ein rollenbasiertes System, das die Rechte der Moderatoren als **Bitmasken** oder **Rechte-Arrays** in der Datenbank speichert. **Beispiel:** `["can_edit_ui", "can_save_logic"]`. Die GameForge Studio-Tabs prüfen diese Rechte bei jeder Aktion. |

## III. Kernprinzip der Wiederverwendbarkeit

Die Stärke des Konzepts liegt in der Trennung:

| Ebene | Was wird erstellt (SA)? | Was wird konfiguriert (TA)? |
| --- | --- | --- |
| Logik-Baustein (Node Code) | Der **Quellcode** der Node-Klasse (z.B. `SubtractNode`). | **Nichts** (Der Code ist atomar und unveränderlich). |
| Daten-Baustein (Modul-Metadaten) | Die **Variable-Gruppe** (z.B. "Elemente") und die zugehörige **Datenbank-Struktur**. | Der **Inhalt** der Variable-Gruppe (z.B. Hinzufügen des neuen Elements "Eis"). |
| Anwendung (Mod-Instanz) | Das **Funktions-Graph-Template**. | **UI-Layout** und **Verdrahtung** des Graphen. |

## IV. Konkretes Beispiel: Task-/Dropsystem-Datenfluss

Das folgende Beispiel erklärt die Interaktion zwischen der statischen **Anwendungs-Speicherung** und den dynamischen **Datenbank-Abfragen (NoSQL-Datenbank)**, gesteuert durch die **Nodes**.

### 1. Datenhaltung und Speicherung

Es gibt eine strikte Trennung, welche Daten im Anwendungs-Template (Datenbank) und welche in der Datenbank gespeichert werden:

| Datentyp | Beispiel | Speicherort & Zweck |
| --- | --- | --- |
| **Anwendungs-Daten** (Statisch) | Task ID, Node Position, Priorität (Default), Währungswert (Default). | **NoSQL-Datenbank (Anwendungs-Speicher):** Definiert die **Struktur** und die **Initial- bzw. Default-Werte** des Graphen. Wird einmal vom Template Admin konfiguriert und **Live geschaltet**. |
| **Konfigurations-Referenz-Daten** (Mod-spezifisch) | Drop-Ratitäten (Common = 80%), Item-Listen. | **NoSQL-Datenbank (Public Collection):** Muss zur Laufzeit von allen Nutzern abgefragt werden. **Pfad:** `/artifacts/{appId}/asset_instances/{assetInstanceId}/public/config_data/{dataType}` |
| **User-Laufzeitdaten** (Dynamisch/Privat) | Task abgeschlossen (True/False), Priorität (User-Override), Erhaltene Drops. | **NoSQL-Datenbank (Private User Collection):** Speichert den individuellen Fortschritt des End Users. |

### 2. Node-Implementierung als Datenbrücke

Die Node dient als **Programmier-Schnittstelle** zur Datenquelle und enthält den vom Template Admin konfigurierbaren Parameter.

| Node im Task-Graphen | Parameter (Im Asset JSON gespeichert) | Laufzeit-Aktion der Node (`Execute()`-Methode) |
| --- | --- | --- |
| `TaskPropertiesNode` | `TaskTitle`, `TaskDescription`, `TaskDefaultPriority`. | Liefert die gespeicherten Parameter an den Output-Port. Ruft zusätzlich (optional) aus der NoSQL-Datenbank die **individuelle User-Priorität** ab, falls der End User diese überschrieben hat. |
| `CurrencyValueNode` | `Amount` (z.B. 500). | Liefert den im Asset JSON gespeicherten Wert 500 direkt als Output-Zahl. Der Wert ist für alle End User desselben Assets gleich. |
| `RarityChanceNode` (Schnittpunkt-Node) | `SelectedRarityID` (z.B. "R42" für 'Rare'). | **Datenbank-Abfrage:** Die Node verwendet die gespeicherte `SelectedRarityID` (R42) und fragt die **MODUL-EIGENE** NoSQL-Datenbank-Kollektion `/artifacts/{appId}/asset_instances/{assetInstanceId}/public/config_data/item_rarities/` ab, um den aktuellen Wert (z.B. **10%**) abzurufen. |

### 3. Logik der Einstellbarkeit durch den Template Admin

Die Einstellbarkeit wird durch die **Parameter-Serialisierung** der Nodes ermöglicht:

- **Priorität und Währungswert (Direkte Parametrierung):**
  
  - Der Template Admin bearbeitet im Editor den Wert **direkt in der Node** (`TaskPropertiesNode` oder `CurrencyValueNode`).
    
  - Diese Änderung wird als neuer serieller Parameter im **Asset JSON** gespeichert. Wenn die Anwendung gestartet wird, nutzt die Node diesen Wert.
    
- **Ratitäten/Item-Typen (Indirekte Parametrierung/Referenzierung):**
  
  - Der Template Admin **fügt über ein UI-Formular neue Ratitäten/Items** (z.B. "Legendary") zur **MODUL-EIGENEN** NoSQL-Datenbank Konfigurations-Kollektion hinzu.
    
  - Anschließend wählt der Admin in der `RarityChanceNode` im Graphen die neue **SelectedRarityID** ("Legendary") aus einer Dropdown-Liste.
    
  - Im **Asset JSON** wird nur die **Referenz-ID** gespeichert. Die `RarityChanceNode` ist somit eine dynamische Brücke zu den **modularen Konfigurationsdaten** der Anwendung.
    

## V. Erweiterbarkeit: Implementierung des Währungssystems

Die Erweiterung des Systems um das Währungssystem demonstriert das **Plug-and-Play-Prinzip** dank der Abstraktion auf Node-Ebene. Es sind **keine** Änderungen am Kerncode der Runtime-Engine oder am Task-Asset erforderlich.

### 1. Phase: Superadmin-Erweiterung (Neue Kern-Nodes)

Der Superadmin implementiert die atomaren Logik-Bausteine des Währungssystems als neue, wiederverwendbare Node-Klassen:

| Neue Node-Klasse | Zweck (Abstrahierte Logik) | Output-Port-Typ |
| --- | --- | --- |
| `GetCurrencyNode` | Ruft den aktuellen Kontostand des End Users ab (NoSQL-Datenbank-Abfrage). | Zahl (Geldwert) |
| `UpdateCurrencyNode` | Schreibt den neuen Kontostand in die Datenbank. **Input:** Geldwert, Operation (Add/Subtract). | Control Flow (Erfolg/Fehler) |
| `CurrencyTypeNode` | Definiert den Typ der Währung (z.B. Gold, Diamant). **Pfad-Kontext:** Liefert die Anwendungs-spezifische Währungs-ID. | String (Währungs-ID) |

### 2. Phase: Funktions-Erweiterung (Task-System-Anpassung)

Das bestehende Task-Asset soll nun die Währung als Belohnung hinzufügen.

- **Bestehender Graph:** Das Task-Asset enthält bereits die `RewardGenerationNode` und die `CurrencyValueNode`.
  
- **Die Lücke:** Bisher fehlt die Logik, um das im Task-Asset konfigurierte Geld **tatsächlich** dem User-Konto gutzuschreiben.
  
- Der Template Admin muss den **Belohnungs-Graphen** des Task-Assets um die neuen Nodes erweitern:
  

| Aktion des Template Admins | Technische Konsequenz |
| --- | --- |
| Neue Nodes hinzufügen | Die Nodes `CurrencyTypeNode` und `UpdateCurrencyNode` werden in den Graphen gezogen. (Dies ist erlaubt, da es sich um eine **Erweiterung** der **Werte** im Rahmen der **Funktion** handelt). |
| Verbinden | 1. **Datenfluss:** Der Output der **`CurrencyValueNode`** (der konfigurierte Betrag, z.B. 500) wird mit dem Input des **`UpdateCurrencyNode`** verbunden. 2. **Kontrollfluss:** Die `UpdateCurrencyNode` wird nach erfolgreicher Drop-Generierung in den Kontrollfluss eingefügt. |
| Parametrieren | In der `CurrencyTypeNode` wählt der Admin den gewünschten Währungstyp aus. |

### 3. Phase: Laufzeit-Implementierung (Datenbank-Interaktion)

Zur Laufzeit der App wird der erweiterte Graph abgearbeitet:

- Wenn die **`UpdateCurrencyNode`** erreicht wird, führt die Runtime-Engine die Code-Klasse aus.
  
- Die Node nimmt den **Geldwert** vom Daten-Input-Port und die **Währungs-ID** vom `CurrencyTypeNode`.
  
- Sie führt eine **NoSQL-Datenbank-Transaktion** durch, um das User-Dokument im privaten Bereich zu aktualisieren. **WICHTIG:** Der Pfad wird automatisch um die `assetInstanceId` erweitert, um die Autonomie zu gewährleisten.
  
- **Update-Pfad:** `/artifacts/{appId}/users/{userId}/asset_instances/{assetInstanceId}/private_stats/currency_balance`
  
- **Aktion:** `{CurrencyTypeID}: Geldwert + 500`
  

Das Prinzip der Erweiterung funktioniert, weil die **neuen Funktionen (Währung)** als **unabhängige, atomare Code-Blöcke (Nodes)** bereitgestellt werden und der Template Admin sie dann **visuell in das existierende Logik-Framework (Task-Graph)** integriert.

## VI. Visuelle Komponenten von Funktionen (UI/UX-Abstraktion)

Dieser Abschnitt beschreibt, wie eine **Funktion** (eine Zusammenstellung von Nodes) eine eigene, gestaltbare **Visuelle Komponente** (ein Widget/Template) erhalten kann, was dem Template Admin maximale Gestaltungsfreiheit ermöglicht.

### 1. Trennung von Logik und UI

- **Logik-Template:** Der **Funktions-Graph (Nodes)**, gespeichert in der Datenbank, ist rein für die Berechnung und Steuerung des Datenflusses zuständig.
  
- **UI-Template:** Die **Visuelle Komponente** (z.B. HTML/JSX-Struktur und CSS-Styling, inspiriert von Elementor) wird getrennt gespeichert. Sie ist für die Darstellung und die Nutzerinteraktion zuständig.
  

### 2. Daten-Bindings als Schnittstelle

Der Schlüssel zur Verbindung von Logik und UI liegt in **Daten-Bindings**. Die Logik-Nodes des Superadmins liefern **Daten-Outputs**, die im UI-Template als Platzhalter verwendet werden.

| UI-Element (Template Admin Design) | Datenquelle (Funktions-Graph) | Technischer Binding-Mechanismus |
| --- | --- | --- |
| Charakter-Darstellung (Bsp.) | `CharacterModelNode Output`: `ModelReferenceID` oder `ImageURL`. | Die UI-Komponente enthält ein **Binding-Tag** (z.B. `<img src="{CharacterModelNode.Output.ImageURL}">`), das zur Laufzeit durch den Wert der Node ersetzt wird. |
| Angezeigter Attribut-Wert (Bsp.) | `AttributeCalculationNode Output`: `FinalValue`. | Ein Textfeld im UI-Template verwendet ein Binding: Stärke: `{AttributeCalculationNode.Output.StrengthValue}`. Die Logik berechnet den Wert, die UI zeigt ihn an. |
| Ausrüstungsfeld (Bsp. Helm-Slot) | `EquipmentSlotNode Output`: `ItemID` (oder null). | Die UI-Komponente `EquipmentSlot` hat ein Binding auf den `ItemID`. Wenn die ID existiert, wird das Bild des Helms geladen und das Hover-Event aktiviert. |

### 3. Beispiel: Charakter-Anzeige mit Ausrüstungs-Slots (Code-Veranschaulichung)

Dieses Code-Beispiel demonstriert die Struktur des UI-Templates (`character_ui_template.html`) und die Verwendung der **Binding-Platzhalter** (`{...}`).

**A. Die UI-Template Struktur (HTML-Snippet)**

```
<!-- Dies ist das UI-Template, das der Template Admin gestaltet (Elementor-inspiriert) -->
<div id="character-card">
    <!-- 1. Visuelle Charakter-Darstellung (Binding auf Model-Node) -->
    <img id="char-image" src="{CharacterModelNode.Output.ImageURL}" 
          onerror="this.onerror=null; this.src='placeholder.png';" 
          alt="Charakter">

    <!-- 2. Anzeige berechneter Attribute (Binding auf Berechnung-Node) -->
    <div class="stats-box">
        <p>Stärke: <span id="final-strength">{AttributeCalculationNode.Output.StrengthValue}</span></p>
        <p>Verteidigung: <span id="final-defense">{AttributeCalculationNode.Output.DefenseValue}</span></p>
    </div>

    <!-- 3. Ausrüstungs-Slot (Binding auf Slot-Node und Event-Trigger) -->
    <div id="helm-slot" class="equipment-slot" 
          data-item-id="{EquipmentSlotNode.Output.HelmetItemID}"
         onmouseover="showTooltip('{EquipmentSlotNode.Output.HelmetItemID}')"
         onmouseout="hideTooltip()">
        <!-- Das Bild wird zur Laufzeit per JavaScript/Binding dynamisch geladen -->
        <img src="assets/img/helm_placeholder.svg" alt="Helm Slot">
    </div>

    <!-- Tooltip-Bereich für Hover-Funktion -->
    <div id="tooltip" class="item-tooltip" style="display: none;"></div>
</div>
```

**B. Laufzeit-Logik (Vereinfachtes JavaScript-Binding)**

Zur Laufzeit ersetzt eine **Binding-Engine** (Teil der Runtime) die Platzhalter durch die von den Nodes gelieferten aktuellen Werte und initialisiert die Event-Handler.

```
/* Pseudocode der Runtime-Binding-Engine */
function initializeUI(assetTemplate, nodeOutputValues) {
    let html = assetTemplate;

    // 1. Ersetzen der statischen Bindings durch Node-Outputs
    html = html.replace(/{CharacterModelNode.Output.ImageURL}/g, nodeOutputValues.CharacterModelNode.ImageURL);
    html = html.replace(/{AttributeCalculationNode.Output.StrengthValue}/g, nodeOutputValues.AttributeCalculationNode.StrengthValue);

    // 2. Initialisierung des Ausrüstungs-Slots (Event Binding)
    const slotElement = document.getElementById('helm-slot');
    const itemID = nodeOutputValues.EquipmentSlotNode.HelmetItemID;
    slotElement.setAttribute('data-item-id', itemID);

    // Die Event-Funktion muss im Global-Scope des Assets verfügbar sein
    window.showTooltip = function(id) {
        if (id) {
            // Führt einen Kontrollfluss-Trigger in den ItemStatNode-Graphen aus (API-Call)
            // Der Graphen-Output (Item-Werte) wird im Tooltip angezeigt.
            const itemData = RuntimeEngine.executeGraph('ItemStatGraph', { ItemID: id });
            document.getElementById('tooltip').innerText = `Werte des Helms: +${itemData.StrengthBonus} Stärke`;
            document.getElementById('tooltip').style.display = 'block';
        }
    };
}
```

### 4. Generalisierung und Adaption auf andere Funktionen

Die hier gezeigte Struktur ist **vollständig auf andere Funktionen übertragbar**:

| Prinzip | Anwendung im Beispiel | Adaption auf "Fitness-App (Goals-Asset)" |
| --- | --- | --- |
| Daten-Binding | `<p>Stärke: {...}</p>` bindet an `StrengthValue`. | `<p>Ziel-Status: {...}</p>` bindet an den Output der `GoalCompletionNode` (`CompletionPercentage`). |
| Event-Trigger | `onmouseover` startet den `ItemStatGraph`. | `onclick` auf einen "Goal Completed"-Button startet den `GoalUpdateNode` im Graphen. |
| Visuelle Komponente | Der **Charakter-Slot** dient als UI-Widget. | Das **"Ziel-Diagramm"** (z.B. ein Fortschrittsbalken) dient als UI-Widget. |

**Technische Essenz der Adaption:** Jede Funktion, die im Logik-Graphen einen **Daten-Output** erzeugt, kann diesen Output über den **Binding-Platzhalter** `{FunktionsName.Output.Datenfeld}` direkt in die vom Template Admin gestaltete UI-Komponente (HTML-Template) einspeisen. Die UI wird damit zur **visualisierten Fassade der Node-Logik**.

### 5. Erweiterte Visuelle Komponenten: Animation und KI-Grafik-Generierung

**A. Animation mit Pixi.js (Technische Integration)**

- **Animation-Daten:** Die Animationsdaten (z.B. Frames, Koordinaten für Spritesheets) werden als separate Datenobjekte in der Datenbank gespeichert und sind nicht Teil des Logik-Graphen.
  
- **Binding:** Die Logik-Nodes steuern die Animation durch Output-Ports, die **Befehle** statt Werte senden. **Beispiel:** Die `HPUpdateNode` sendet den Kontroll-Output `TriggerAnimation: 'HurtAnimation'` an das UI-Binding.
  
- **Template Admin Steuerung:** Der Template Admin lädt die **Spritesheets** hoch und konfiguriert im UI-Editor (nicht im Node-Graphen) die Abspielparameter.
  

**B. KI-Grafik-Generierung (Template Admin Workflow)**

- **Master Design Prompt (Kontextualisierung):**
  
  - **Erstellung:** Der Template Admin nutzt einen **Wizard** im UI-Editor, um den visuellen Stil festzulegen.
    
  - **Speicherung:** Der finale Master Prompt wird in der Datenbank gespeichert.
    
- **Element-Spezifische Generierung:**
  
  - Das System kombiniert den gespeicherten **Master Design Prompt** mit dem **Element-spezifischen Prompt** (z.B. "Detaillierter, zerbrochener HP-Balken für ein SciFi-Charakter-Interface").
- **"Automatic" Button (Batch-Generierung):**
  
  - Generiert **alle** notwendigen UI-Grafikelemente basierend auf dem Master Prompt und der bekannten UI-Struktur.

## VII. Externe Entwicklung: KI-Generierung und Upload-Protokoll

Dieses Protokoll definiert die Prozesse für die Aufnahme neuer atomarer Logik-Einheiten (Nodes) und komplexer Graphen (Funktionen) in das System.

### 1. KI-Generierung vs. Manuelle Entwicklung (Code-Quellen)

| Quelle | Beschreibung | Rolle des Superadmins |
| --- | --- | --- |
| 1. Manuelle Entwicklung | Der Superadmin schreibt den atomaren Code (z.B. die `Execute()`-Methode einer neuen Node) selbst. | Verantwortlich für Code-Qualität, Tests, Dokumentation und Schnittstellen-Definition (Ports). |
| 2. KI-Generierung (Text-to-Code) | Der Superadmin gibt eine Funktionsbeschreibung in ein KI-Tool ein, das den Node-Code generiert. | Verantwortlich für die **Validierung, Optimierung** und **finalen Verpackung** des KI-Codes in die Node-Klasse. |

### 2. Upload- und Integrationsprotokoll (Die "Schleuse")

Alle neuen oder aktualisierten Logik-Einheiten müssen denselben formalisierten Prozess durchlaufen:

**A. Upload-Spezifikation (Was wird hochgeladen?)**

| Upload-Typ | Inhalt | Anwendungsfall |
| --- | --- | --- |
| **NODE** | Quellcode-Datei (z.B. `AverageNode.ts`) + Metadaten (XML/JSON) zur **Definition der Ports**. | Erweiterung der atomaren Bibliothek (z.B. Hinzufügen einer neuen mathematischen Funktion). |
| **FUNKTION** | JSON-Datei des Graphen (z.B. `AdvancedDamageFormula.json`). | Bereitstellung eines neuen, komplexen, aber wiederverwendbaren Logik-Flows, der als Unterfunktion in Assets verwendet werden kann. |

**B. Duplikats-Prüfung (Hash-Matching)**

- **Funktionale Signatur:** Das System generiert einen Hash (z.B. SHA-256) über die **kombinierten** Elemente: `(Node-Name + Input-Port-Signaturen + Output-Port-Signaturen)`.
  
- **Ergebnis:** Ist die Signatur identisch, wird der Upload abgelehnt, unabhängig vom tatsächlichen Quellcode.
  

**C. Logik-Validierung (Sandboxing)**

- Der hochgeladene Code muss in einer isolierten Umgebung (Sandbox) getestet werden, um Laufzeitfehler zu vermeiden.
  
- **Anforderung:** Durchführung von **Unit-Tests** und Prüfung auf unerlaubte Operationen (z.B. direkter Dateizugriff).
  

**D. Finalisierung und Deployment**

- Nach erfolgreicher Validierung wird die Node-Klasse kompiliert und im **zentralen Node-Repository** gespeichert.
  
- Die Node-ID wird in die öffentliche Datenbank der verfügbaren Node-Typen eingetragen.
  

### 3. KI-Generierung von Funktionen (Graphen)

- Die KI generiert keinen Code, sondern die **JSON-Serialisierung** des Graphen (eine Liste von Nodes und Edges), indem sie die IDs und Ports der bereits **existierenden Nodes** verwendet.
  
- **Vorteil:** Beschleunigt die Erstellung neuer Assets, da die **Logik-Verdrahtung** automatisiert wird.
  

## VIII. Design und Aufbau des Node-Graph-Editors (Inspiriert von Houdini)

Der Node-Graph-Editor ist die zentrale Schnittstelle zur visuellen Programmierung.

### 1. Grundstruktur des Arbeitsfeldes

| Komponente | Beschreibung | Interaktion/Funktion |
| --- | --- | --- |
| Arbeitsbereich (Graph View) | Die zentrale Canvas, auf der Nodes platziert, verschoben und verbunden werden. | **Drag & Drop**, **Navigation** (Zoomen und Verschieben). |
| Node-Palette | Ein Seitenpanel oder ein "Fuzzy Finder" (Suchfenster), um Nodes schnell zu finden und hinzuzufügen. | **Einschränkung:** Für den Template Admin auf das Asset beschränkt. |
| Inspector/Parameter-Panel | Ein dediziertes Seitenfenster, das die seriellen Parameter der **aktiv ausgewählten Node** anzeigt. | **Konfiguration:** Hier bearbeitet der Template Admin die Werte der Node-Parameter. |

### 2. Darstellung und Verbindung von Nodes (Die Knotendarstellung)

| Element | Darstellung | Zweck |
| --- | --- | --- |
| Node-Körper | Rechteckige Box mit Titel und Farbe (signalisiert den Node-Typ). | Visuelle Gruppierung und Identifikation der Logik-Kategorie. |
| Kontroll-Ports (Execution Flow) | Dargestellt als **Pfeile** (oft oben oder unten). | Definiert die **Abarbeitungsreihenfolge**. Nur Control-Ports können verbunden werden. |
| Daten-Ports (Data Flow) | Dargestellt als **farbige Punkte oder Kreise** (links: Input, rechts: Output). Farbe signalisiert den **Datentyp**. | Definiert den **Wert-Fluss**. Nur gleichfarbige Ports (gleicher Datentyp) können verbunden werden (Typ-Sicherheit). |
| Verbindungen (Edges) | **Kontroll-Edges** sind dünn, gestrichelt. **Daten-Edges** sind dick, durchgezogen in der Datentyp-Farbe. | Schnelle visuelle Unterscheidung des Flusstyps. |

### 3. Hierarchische Gruppierung und Kapselung (Funktionen)

| Funktion | Beschreibung | Technische Umsetzung |
| --- | --- | --- |
| Node-Gruppen (Grouping) | Mehrere Nodes werden visuell in einem **Container (einer Box)** zusammengefasst. | Visueller Rahmen; die interne Logik bleibt auf der aktuellen Graphen-Ebene aktiv. |
| Funktion (Sub-Graph / Subnet) | Eine **vollständig gekapselte Node-Gruppe** mit eigenen Ein- und Ausgangs-Ports. | Die Gruppe wird zu einer einzigen Node in der Hauptansicht. Der innere Graph wird in einer separaten JSON-Struktur gespeichert. |

- **Anwendung auf User-Rollen:** Der **Template Admin** sieht komplexe Funktionen nur als **eine einzige, gekapselte Node** und hat **keinen** "Drill-Down"-Zugriff.

## IX. Protokoll: Asset-Launcher-Interaktion und Übergreifende Funktionen

Die Kommunikation zwischen Anwendung und Launcher erfolgt ausschließlich über spezifische **System-Nodes**.

### 1. Interaktion über dedizierte System-Nodes

| Node-Typ (System-Node) | Funktionalität | Datenquelle/Ziel |
| --- | --- | --- |
| `GetLauncherStatNode` | Abruf eines zentralen User-Wertes (z.B. Charakter-Level). | NoSQL-Datenbank (Private User Data) |
| `UpdateLauncherStatNode` | Schreiben eines neuen Wertes (z.B. Erhöhen von XP). | NoSQL-Datenbank (Private User Data) |
| `TriggerLauncherEventNode` | Auslösen eines Launcher-Events (z.B. "Zeige Achievement Popup"). | Interne Launcher-API/Event-Bus |

### 2. Technisches Protokoll für übergreifende Daten

- **Pfad-Konvention:** Alle übergreifenden User-Daten werden in einer zentralen, privaten NoSQL-Datenbank-Kollektion gespeichert: `/artifacts/{appId}/users/{userId}/launcher_stats/{statId}`.
  
- **Anwendungs-Autorisierung:** Die Runtime-Engine erlaubt den Nodes nur den Zugriff auf die `launcher_stats`-Kollektion über die dedizierten `Get/UpdateLauncherStatNode`-Klassen (verhindert bösartigen direkten Datenbankzugriff).
  

## X. Marktplatz und Handels-Systeme (Store & Auktion)

### 1. Dev-Marktplatz (Asset-Lizenzierung und Vertrieb)

- **Handelsgegenstände:** Asset Grafik Pakete, Fertige Asset-Templates (Verkauf der Node-Graphen-Einstellungen).
  
- **Technisch:** Der Käufer erhält eine **Kopie** der `node_graph` und der `ui_layouts`.
  
- **Finanz- und Verteilungslogik:** Transaktion erfolgt direkt zwischen Template Admins (Peer-to-Peer-Lizenzverkauf).
  

### 2. Auktionshaus (User-Handel)

- **Autonomie:** Handelt **ausschließlich** mit Items, die in der Datenbank der **jeweiligen Anwendungs-Instanz** gespeichert sind.
  
- **TA-Einstellbarkeit:** Der Template Admin kann die **Gebührenstruktur** (`AuctionFeeNode`) und die **Benennung** der Gebühren pro Anwendung einstellen.
  
- **Datenbankpfad (Items und Auktion):**
  
  - **Inventare (Privat):** `/artifacts/{appId}/users/{userId}/asset_instances/{assetInstanceId}/private_stats/inventory`
    
  - **Auktionsliste (Öffentlich):** `/artifacts/{appId}/asset_instances/{assetInstanceId}/public/auction_listings/`
    

### 3. Ingame Store (Echtgeld-Store)

- **Zentrale Währungskontrolle:** Kauf von Echtgeld-Währung ist auf die **Launcher-Anwendung** beschränkt.
  
- **Gebühren-Logik (Automatisierte Funktion & Rabatte):**
  
  - **SA-Anteil:** 20% des Transaktionsbetrags.
    
  - **Rabatt-Übernahme:** Vom Launcher gewährte Rabatte werden **vollständig vom 20%-SA-Anteil** abgezogen.
    
  - **Nettoerlös TA:** Erhält 100% des konfigurierten Währungspreises, abzüglich der vom TA eingestellten Gebühren.
    

## XI. Datenmodell-Einschränkung: Lizenzierung und Layout-Speicherung

### 1. Zentrale Speicherung (Datenbank statt JSON)

Alle Anwendungs-Daten werden in der **NoSQL-Datenbank** gespeichert: `/artifacts/{appId}/users/{userId}/asset_instances/{assetInstanceId}`.

### 2. Lizenz- und Veröffentlichungs-Logik

- **Lizenzprüfung:** Die Datenbank hält einen Zähler für die **Live geschalteten** Anwendungs-Instanzen pro Template Admin.
  
- **Live-Schaltung (TA):** Der **Status** eines Assets muss von 'Draft' auf 'Published' gesetzt werden.
  

### 3. Layout-Beschränkung (5 Layouts)

- **Datenstruktur:** Im Anwendungs-Instanz-Dokument wird ein Array (`ui_layouts`) gespeichert.
  
- **Technische Erzwingung:** Die Schemadefinition begrenzt die Größe des `ui_layouts`-Arrays auf maximal **5 Elemente**.
  
- **Fenster/Popups:** Unabhängige Fenster werden nicht als separate Layouts im Haupt-Array gezählt.
  

## XII. Die Bearbeitungsumgebung: GameForge Studio

Das **GameForge Studio** ist die integrierte Entwicklungsumgebung (IDE) in vier Haupt-Tabs:

### 1. UI Editor (Oberflächen-Layout)

- **Design-Prinzip:** Elementor-inspiriert (visueller Drag-and-Drop-Editor).
  
- **Widgets:** Nutzt **Layout Widgets** (Struktur) und **Funktions Widgets** (visuelle Repräsentationen der Logik).
  
- **Layout-Logik:** Funktions Widgets werden über **Binding-Tags** (siehe VI.2) in die HTML-Layout-Struktur integriert.
  

### 2. Windows Editor (Fenster, Popups und Funktions-Widgets)

- **Design-Prinzip:** Für alle nicht-permanenten UI-Elemente (Modals) und isolierten Funktions-Widgets.
  
- **Elemente:** Fenster/Popups ("endlos"-Regel) und Funktions-Widgets (als "Block" im UI Editor eingefügt).
  
- **Library:** Zeigt alle vom Superadmin bereitgestellten **Funktionen** an.
  

### 3. LogicGraph (Node Editor)

Der zentrale Arbeitsbereich für die Konfiguration der Logik (Template Admin) und die Entwicklung (Superadmin).

- **Library/Palette:**
  
  - **Superadmin:** Zeigt **Nodes** (atomarer Code) und **Funktionen** (gekapselte Graphen).
    
  - **Template Admin:** Zeigt **NUR** die im Asset verfügbaren **Funktionen**.
    
- **Template Admin-Funktionen (Konfigurations-Flow):**
  
  - **Inspector-Steuerung:** Beim Klicken auf eine Node werden deren **serielle Parameter** im Inspector angezeigt.
    
  - **Variable-Erstellung:** Erstellung neuer **Datenbank-Einträge** (z.B. neues Element "Eis") in der modul-spezifischen Konfiguration.
    
  - **Speicher-Logik (MANUELL SAVE):** Die Übertragung von Logik-Änderungen erfordert eine **manuelle Bestätigung** ("Save").
    

### 4. Scene (Zukunftsentwicklung)

- **Status:** Wird erst in einem späteren Major Update freigegeben.
  
- **Zweck:** Für komplexere **2.5D isometrische Spielwelten** und 3D-Aufbauspiele.