import React, { useState, useEffect } from 'react';
import AssetRegistryService, { AssetRegistry, AssetRegistryEntry } from '../services/AssetRegistryService';

type AssetFilter = 'all' | 'widget' | 'node' | 'function';

const AssetPanel: React.FC = () => {
    const [registry, setRegistry] = useState<AssetRegistry | null>(null);
    const [filter, setFilter] = useState<AssetFilter>('all');
    const [searchTerm, setSearchTerm] = useState('');
    
    // Load registry on mount and listen for updates
    useEffect(() => {
        const loadRegistry = () => {
            const service = AssetRegistryService.getInstance();
            setRegistry(service.getRegistry());
        };
        
        // Initial load
        loadRegistry();
        
        // Listen for asset changes
        const handleAssetChange = () => {
            loadRegistry();
        };
        
        window.addEventListener('asset:registered', handleAssetChange);
        window.addEventListener('asset:updated', handleAssetChange);
        
        return () => {
            window.removeEventListener('asset:registered', handleAssetChange);
            window.removeEventListener('asset:updated', handleAssetChange);
        };
    }, []);
    
    // Filter and search assets
    const getFilteredAssets = (): AssetRegistryEntry[] => {
        if (!registry) return [];
        
        let assets: AssetRegistryEntry[] = [];
        
        if (filter === 'all' || filter === 'widget') {
            assets = [...assets, ...registry.widgets];
        }
        if (filter === 'all' || filter === 'node') {
            assets = [...assets, ...registry.nodes];
        }
        if (filter === 'all' || filter === 'function') {
            assets = [...assets, ...registry.functions];
        }
        
        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            assets = assets.filter(a => 
                a.name.toLowerCase().includes(term) ||
                a.description.toLowerCase().includes(term) ||
                a.category.toLowerCase().includes(term)
            );
        }
        
        return assets;
    };
    
    const filteredAssets = getFilteredAssets();
    const totalCount = registry 
        ? registry.widgets.length + registry.nodes.length + registry.functions.length 
        : 0;

    return (
        <div style={styles.panelContainer}>
            <h5 style={styles.header}>Asset Registry</h5>
            
            {/* Search */}
            <input
                type="text"
                placeholder="Search assets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
            />
            
            {/* Filter Tabs */}
            <div style={styles.filterTabs}>
                {(['all', 'widget', 'node', 'function'] as AssetFilter[]).map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        style={{
                            ...styles.filterTab,
                            ...(filter === f ? styles.filterTabActive : {})
                        }}
                    >
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                        {f === 'all' && registry && ` (${totalCount})`}
                        {f === 'widget' && registry && ` (${registry.widgets.length})`}
                        {f === 'node' && registry && ` (${registry.nodes.length})`}
                        {f === 'function' && registry && ` (${registry.functions.length})`}
                    </button>
                ))}
            </div>
            
            {/* Asset List */}
            <div style={styles.assetList}>
                {filteredAssets.length === 0 ? (
                    <p style={styles.emptyText}>No assets found</p>
                ) : (
                    filteredAssets.map(asset => (
                        <div key={asset.id} style={styles.assetCard}>
                            <div style={styles.assetHeader}>
                                <span style={styles.assetName}>{asset.name}</span>
                                <span style={{
                                    ...styles.assetType,
                                    backgroundColor: asset.type === 'widget' ? '#4a9eff' 
                                        : asset.type === 'node' ? '#ff9f4a' 
                                        : '#9f4aff'
                                }}>
                                    {asset.type}
                                </span>
                            </div>
                            <p style={styles.assetDescription}>{asset.description}</p>
                            <div style={styles.assetMeta}>
                                <span style={styles.assetCategory}>📁 {asset.category}</span>
                                {asset.metadata?.version && (
                                    <span style={styles.assetVersion}>v{asset.metadata.version}</span>
                                )}
                            </div>
                            {asset.metadata?.tags && asset.metadata.tags.length > 0 && (
                                <div style={styles.tagContainer}>
                                    {asset.metadata.tags.slice(0, 3).map(tag => (
                                        <span key={tag} style={styles.tag}>#{tag}</span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
            
            {/* Footer Info */}
            {registry && (
                <div style={styles.footer}>
                    <small>Last updated: {new Date(registry.timestamp).toLocaleTimeString()}</small>
                </div>
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    panelContainer: {
        padding: '0.75rem',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: '#ccc',
        overflow: 'hidden'
    },
    header: {
        margin: '0 0 0.75rem 0',
        color: '#eee',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontSize: '1rem'
    },
    searchInput: {
        width: '100%',
        padding: '0.5rem',
        marginBottom: '0.5rem',
        backgroundColor: '#333',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.85rem',
        boxSizing: 'border-box' as const
    },
    filterTabs: {
        display: 'flex',
        gap: '0.25rem',
        marginBottom: '0.75rem'
    },
    filterTab: {
        flex: 1,
        padding: '0.4rem 0.25rem',
        backgroundColor: '#333',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#aaa',
        fontSize: '0.7rem',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    filterTabActive: {
        backgroundColor: '#4a9eff',
        borderColor: '#4a9eff',
        color: '#fff'
    },
    assetList: {
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
    },
    emptyText: {
        textAlign: 'center',
        color: '#666',
        padding: '2rem 0'
    },
    assetCard: {
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '6px',
        padding: '0.75rem'
    },
    assetHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.5rem'
    },
    assetName: {
        fontWeight: 'bold',
        color: '#fff',
        fontSize: '0.9rem'
    },
    assetType: {
        padding: '0.15rem 0.4rem',
        borderRadius: '3px',
        fontSize: '0.65rem',
        fontWeight: 'bold',
        color: '#fff',
        textTransform: 'uppercase'
    },
    assetDescription: {
        margin: '0 0 0.5rem 0',
        fontSize: '0.8rem',
        color: '#999',
        lineHeight: 1.4
    },
    assetMeta: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '0.75rem',
        color: '#777'
    },
    assetCategory: {
        color: '#888'
    },
    assetVersion: {
        color: '#666'
    },
    tagContainer: {
        display: 'flex',
        gap: '0.25rem',
        marginTop: '0.5rem',
        flexWrap: 'wrap'
    },
    tag: {
        backgroundColor: '#383838',
        padding: '0.15rem 0.35rem',
        borderRadius: '3px',
        fontSize: '0.65rem',
        color: '#888'
    },
    footer: {
        textAlign: 'center',
        color: '#555',
        paddingTop: '0.5rem',
        borderTop: '1px solid #333'
    }
};

export default AssetPanel;
