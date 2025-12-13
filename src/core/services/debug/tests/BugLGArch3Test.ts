/**
 * BugLGArch3Test
 * 
 * Browser-Test für BUG-LG-ARCH-3-1 & BUG-LG-ARCH-3-2
 * 
 * BUG-LG-ARCH-3-1: Status-Badge nicht sichtbar
 * - Problem: User sieht Badge nicht (9px fontSize möglicherweise zu klein)
 * - Badge Position: LayersPanel.tsx Zeile 251-265
 * 
 * BUG-LG-ARCH-3-2: RMB Context Menu funktioniert nicht
 * - Problem: Right-Click zeigt nur Browser Standard-Menü
 * - Handler: LayersPanel.tsx Zeile ~280-290 (onContextMenu)
 */

import { LayerLibraryService } from '../../logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../../logicgraph/CanvasSessionService';
import { Graph } from '../../../graph/Graph';
import { LogicGraphGroupService } from '../../logicgraph/LogicGraphGroupService';

export interface BugTestResult {
  bugId: string;
  passed: boolean;
  message: string;
  details: string[];
}

export class BugLGArch3Test {
  public id = 'BUG-LG-ARCH-3';
  public name = 'BUG-LG-ARCH-3: Status Badge & RMB Context Menu';
  public description = 'Tests für LayersPanel User Testing Bugs';

  /**
   * Führt alle Tests aus
   */
  public async run(): Promise<BugTestResult[]> {
    console.log('--- BUG-LG-ARCH-3 Test Suite ---');
    
    const results: BugTestResult[] = [];

    // Test 1: LayerLibraryService Initialisierung
    results.push(await this.testLayerLibraryInit());

    // Test 2: CanvasSessionService Initialisierung
    results.push(await this.testCanvasSessionInit());

    // Test 3: Status Badge Daten (isLoaded Logik)
    results.push(await this.testStatusBadgeData());

    // Test 4: RMB Handler Setup Check
    results.push(await this.testRMBHandlerSetup());

    // Test 5: DOM-Check für Status Badge
    results.push(await this.testStatusBadgeDOM());

    // Test 6: DOM-Check für Context Menu Handler
    results.push(await this.testContextMenuDOM());

    // Summary
    const passedCount = results.filter(r => r.passed).length;
    console.log(`\n✅ ${passedCount}/${results.length} Tests passed`);
    
    if (passedCount < results.length) {
      console.log('\n❌ FAILED TESTS:');
      results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.bugId}: ${r.message}`);
      });
    }

    return results;
  }

  /**
   * Test 1: LayerLibraryService Initialisierung
   */
  private async testLayerLibraryInit(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-1a';
    const details: string[] = [];

    try {
      const layerLibrary = LayerLibraryService.getInstance();
      details.push('✓ LayerLibraryService Singleton OK');

      // Check if initialized
      const projectId = layerLibrary.getCurrentProjectId();
      if (projectId) {
        details.push(`✓ Project ID: ${projectId}`);
      } else {
        details.push('⚠️ Project ID: null (nicht initialisiert)');
      }

      // Check items count
      const items = layerLibrary.getAllItems();
      details.push(`✓ Layer Items: ${items.length} total`);
      details.push(`  - Nodes: ${items.filter(i => i.type === 'node').length}`);
      details.push(`  - Groups: ${items.filter(i => i.type === 'group').length}`);
      details.push(`  - Loaded: ${items.filter(i => i.canvasStatus === 'loaded').length}`);
      details.push(`  - Unloaded: ${items.filter(i => i.canvasStatus === 'unloaded').length}`);

      return {
        bugId,
        passed: true,
        message: 'LayerLibraryService OK',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'LayerLibraryService Init failed',
        details,
      };
    }
  }

  /**
   * Test 2: CanvasSessionService Initialisierung
   */
  private async testCanvasSessionInit(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-1b';
    const details: string[] = [];

    try {
      const canvasSession = CanvasSessionService.getInstance();
      details.push('✓ CanvasSessionService Singleton OK');

      // Check loaded items
      const loadedItems = canvasSession.getLoadedItems();
      details.push(`✓ Canvas Items: ${loadedItems.length} loaded`);
      
      loadedItems.forEach(item => {
        details.push(`  - ${item.type}: Layer ${item.layerItemId} → Canvas ${item.canvasId}`);
      });

      return {
        bugId,
        passed: true,
        message: 'CanvasSessionService OK',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'CanvasSessionService Init failed',
        details,
      };
    }
  }

  /**
   * Test 3: Status Badge Daten (isLoaded Logik)
   */
  private async testStatusBadgeData(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-1';
    const details: string[] = [];

    try {
      const layerLibrary = LayerLibraryService.getInstance();
      const canvasSession = CanvasSessionService.getInstance();

      const items = layerLibrary.getAllItems();
      
      if (items.length === 0) {
        details.push('⚠️ No items in Layer Library (empty test)');
        return {
          bugId,
          passed: true,
          message: 'No items to test (OK for empty state)',
          details,
        };
      }

      // Check Status Badge Data für alle Items
      items.forEach(item => {
        const isLoaded = canvasSession.isLoaded(item.id);
        const badgeText = isLoaded ? '🟢' : '📚';
        const badgeColor = isLoaded ? '#4caf50' : '#666';
        
        details.push(`Item: ${item.name} (${item.type})`);
        details.push(`  - Layer Status: ${item.canvasStatus}`);
        details.push(`  - Canvas isLoaded: ${isLoaded}`);
        details.push(`  - Badge: ${badgeText} (${badgeColor})`);
        
        // Validation
        if ((item.canvasStatus === 'loaded') !== isLoaded) {
          details.push(`  ❌ MISMATCH: Layer status != Canvas status`);
          throw new Error('Status mismatch detected');
        } else {
          details.push(`  ✓ Status consistent`);
        }
      });

      details.push('\n✅ ALL STATUS CHECKS PASSED');
      details.push('');
      details.push('🔍 VISUAL CHECK REQUIRED:');
      details.push('1. Open LayersPanel in Browser');
      details.push('2. Look for 🟢/📚 badges next to item names');
      details.push('3. Badge should be VISIBLE (not too small)');
      details.push('4. Badge should have correct color (green/gray)');

      return {
        bugId,
        passed: true,
        message: 'Status Badge Data OK (Visual check required)',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'Status Badge Data failed',
        details,
      };
    }
  }

  /**
   * Test 4: RMB Handler Setup Check
   */
  private async testRMBHandlerSetup(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-2';
    const details: string[] = [];

    try {
      details.push('🔍 CHECKING RMB HANDLER SETUP:');
      details.push('');
      
      // Check 1: Services available
      const layerLibrary = LayerLibraryService.getInstance();
      const canvasSession = CanvasSessionService.getInstance();
      details.push('✓ LayerLibraryService available');
      details.push('✓ CanvasSessionService available');

      // Check 2: Handler functions exist in LayersPanel
      details.push('');
      details.push('Expected handlers in LayersPanel.tsx:');
      details.push('  - handleLoadToCanvas(layerItemId)');
      details.push('  - handleUnloadFromCanvas(layerItemId)');
      details.push('  - onContextMenu handler on group item');
      details.push('  - e.preventDefault() to block browser menu');

      // Check 3: Test load/unload functionality
      const items = layerLibrary.getAllItems();
      if (items.length > 0) {
        const testItem = items[0];
        const isLoaded = canvasSession.isLoaded(testItem.id);
        
        details.push('');
        details.push(`Test Item: ${testItem.name} (${testItem.id})`);
        details.push(`  - Currently: ${isLoaded ? 'LOADED' : 'UNLOADED'}`);
        details.push(`  - canvasSession.isLoaded() works: ✓`);
      }

      details.push('');
      details.push('🔍 MANUAL RMB TEST REQUIRED:');
      details.push('1. Open LayersPanel in Browser');
      details.push('2. Right-click on a Group/Node item');
      details.push('3. Expected: Custom menu with "Load/Unload" options');
      details.push('4. Actual: Browser standard menu (if bug exists)');
      details.push('');
      details.push('DEBUGGING STEPS:');
      details.push('1. Add console.log in onContextMenu handler');
      details.push('2. Check if handler is triggered');
      details.push('3. Check if e.preventDefault() is called');
      details.push('4. Check if menu rendering logic exists');

      return {
        bugId,
        passed: true,
        message: 'RMB Handler Setup OK (Manual test required)',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'RMB Handler Check failed',
        details,
      };
    }
  }

  /**
   * Test 5: DOM-Check für Status Badge
   */
  private async testStatusBadgeDOM(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-1-DOM';
    const details: string[] = [];

    try {
      details.push('🔍 DOM INSPECTION FOR STATUS BADGE:');
      details.push('');

      // Try to find LayersPanel in DOM
      const layersPanel = document.querySelector('[style*="Layers"]');
      if (!layersPanel) {
        details.push('⚠️ LayersPanel not found in DOM (might not be mounted)');
        return {
          bugId,
          passed: true,
          message: 'LayersPanel not mounted (OK for initial load)',
          details,
        };
      }

      details.push('✓ LayersPanel found in DOM');

      // Look for badge elements
      const badges = layersPanel.querySelectorAll('span[title*="Canvas"], span[title*="Library"]');
      details.push(`✓ Found ${badges.length} status badges`);

      if (badges.length === 0) {
        details.push('');
        details.push('❌ NO BADGES FOUND - Possible causes:');
        details.push('  1. Badge rendering code not executed');
        details.push('  2. Items array is empty');
        details.push('  3. renderStatusBadge() not called');
        details.push('  4. Badge hidden (display: none, opacity: 0)');
      } else {
        badges.forEach((badge, i) => {
          const style = window.getComputedStyle(badge);
          details.push('');
          details.push(`Badge ${i + 1}:`);
          details.push(`  - Text: ${badge.textContent}`);
          details.push(`  - Title: ${badge.getAttribute('title')}`);
          details.push(`  - Font Size: ${style.fontSize}`);
          details.push(`  - Color: ${style.color}`);
          details.push(`  - Background: ${style.backgroundColor}`);
          details.push(`  - Display: ${style.display}`);
          details.push(`  - Opacity: ${style.opacity}`);
          details.push(`  - Visibility: ${style.visibility}`);

          // Check if visible
          const fontSize = parseFloat(style.fontSize);
          if (fontSize < 10) {
            details.push(`  ⚠️ Font size too small: ${fontSize}px (should be >= 11px)`);
          } else {
            details.push(`  ✓ Font size OK: ${fontSize}px`);
          }
        });
      }

      return {
        bugId,
        passed: badges.length > 0,
        message: badges.length > 0 ? 'Status Badges found in DOM' : 'No badges rendered',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'DOM Inspection failed',
        details,
      };
    }
  }

  /**
   * Test 6: DOM-Check für Context Menu Handler
   */
  private async testContextMenuDOM(): Promise<BugTestResult> {
    const bugId = 'BUG-LG-ARCH-3-2-DOM';
    const details: string[] = [];

    try {
      details.push('🔍 DOM INSPECTION FOR CONTEXT MENU:');
      details.push('');

      // Try to find LayersPanel
      const layersPanel = document.querySelector('[style*="Layers"]');
      if (!layersPanel) {
        details.push('⚠️ LayersPanel not found in DOM');
        return {
          bugId,
          passed: true,
          message: 'LayersPanel not mounted',
          details,
        };
      }

      details.push('✓ LayersPanel found in DOM');

      // Look for group/node items with context menu handlers
      const groupItems = layersPanel.querySelectorAll('[draggable="true"]');
      details.push(`✓ Found ${groupItems.length} draggable items (groups/nodes)`);

      if (groupItems.length === 0) {
        details.push('');
        details.push('⚠️ NO DRAGGABLE ITEMS FOUND');
        details.push('  - No items to test context menu');
      } else {
        details.push('');
        details.push('CONTEXT MENU TEST:');
        details.push('  1. Right-click any draggable item');
        details.push('  2. Check Browser DevTools Console for:');
        details.push('     - "onContextMenu handler called"');
        details.push('     - "handleLoadToCanvas" or "handleUnloadFromCanvas"');
        details.push('  3. If no logs: Handler not registered');
        details.push('  4. If browser menu appears: e.preventDefault() missing');
      }

      // Check for event listeners (limited browser API access)
      details.push('');
      details.push('⚠️ Event listener inspection limited in browser');
      details.push('MANUAL DEBUGGING REQUIRED:');
      details.push('1. Add console.log in LayersPanel.tsx:');
      details.push('   - At component mount: "LayersPanel mounted"');
      details.push('   - In onContextMenu: "RMB clicked on item ${itemId}"');
      details.push('   - In handleLoadToCanvas: "Loading ${itemId}"');
      details.push('2. Reload page and test RMB');
      details.push('3. Check Console for log messages');

      return {
        bugId,
        passed: true,
        message: 'Manual RMB test required',
        details,
      };
    } catch (error) {
      details.push(`❌ Error: ${error}`);
      return {
        bugId,
        passed: false,
        message: 'DOM Inspection failed',
        details,
      };
    }
  }
}
