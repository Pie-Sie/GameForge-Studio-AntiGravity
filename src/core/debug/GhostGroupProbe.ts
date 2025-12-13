// DEBUG_PROBE: BUG-004 Ghost Group Investigation (ADP-v2.1)
// Import this in LayersPanel.tsx and call from useEffect

export const ghostGroupProbe = {
    runCount: 0,
    autoSwitchDone: false,
    
    logGroups: function(items: any[], canvasSession: any) {
        this.runCount++;
        const groupItems = items.filter((item: any) => item.type === 'group');
        console.log(JSON.stringify({
            type: 'DEBUG_PROBE',
            id: 'GHOST_GROUP_PROBE',
            run: this.runCount,
            data: {
                totalLayerItems: items.length,
                groupCount: groupItems.length,
                groups: groupItems.map((g: any) => ({
                    id: g.id,
                    name: g.name,
                    hasMapping: !!canvasSession.getCanvasIdForLayerItem(g.id)
                }))
            }
        }));
    },
    
    startAutoSwitch: function() {
        if (this.autoSwitchDone) return;
        this.autoSwitchDone = true;
        console.log('[DEBUG_PROBE] Auto-switch starting...');
        setTimeout(() => { window.dispatchEvent(new CustomEvent('app:navigate', { detail: { editor: 'ui-editor' } })); }, 5000);
        setTimeout(() => { window.dispatchEvent(new CustomEvent('app:navigate', { detail: { editor: 'logic-graph' } })); }, 8000);
        setTimeout(() => { window.dispatchEvent(new CustomEvent('app:navigate', { detail: { editor: 'ui-editor' } })); }, 11000);
        setTimeout(() => { window.dispatchEvent(new CustomEvent('app:navigate', { detail: { editor: 'logic-graph' } })); }, 14000);
    }
};

// Setup for index.tsx - call from useEffect
export function setupNavigationListener(setMainView: (view: string) => void, getCurrentView: () => string): () => void {
    const handler = (event: Event) => {
        const e = event as CustomEvent<{ editor: string }>;
        const target = e.detail?.editor;
        if (target && ['scene','ui-editor','logic-graph','layers','windows'].includes(target)) {
            console.log(JSON.stringify({ type:'DEBUG_PROBE', id:'APP_NAVIGATE', data:{ from: getCurrentView(), to: target }}));
            setMainView(target);
        }
    };
    window.addEventListener('app:navigate', handler);
    return () => window.removeEventListener('app:navigate', handler);
}
