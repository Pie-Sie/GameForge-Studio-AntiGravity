import React, { useEffect, useState, useMemo } from 'react';
import WindowDefinitionService from '../../services/WindowDefinitionService';
import { EventBus } from '../../ecs/EventBus';
import { WindowDesign } from '../../project/IProject';

interface AdminDesignsPanelProps {
  projectId?: string;
}

interface DesignRow extends WindowDesign {
  isExpanded?: boolean;
}

const modeLabels: Record<WindowDesign['displayMode'], string> = {
  function: 'Function',
  window: 'Window',
  popup: 'Popup',
  hover: 'Hover'
};

const AdminDesignsPanel: React.FC<AdminDesignsPanelProps> = ({ projectId = 'default-project' }) => {
  const [designs, setDesigns] = useState<DesignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupMode, setGroupMode] = useState<'displayMode' | 'flat'>('displayMode');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const defs = await WindowDefinitionService.getInstance().listFull(projectId);
        setDesigns(defs.map(d => ({ ...d, isExpanded: false })));
      } catch (e) {
        console.error('[AdminDesignsPanel] Failed to load designs:', e);
        setDesigns([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId]);

  const filtered = useMemo(() => {
    if (!search.trim()) return designs;
    const tokens = search.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    return designs.filter(d => {
      const haystack = [d.id, d.name, d.displayMode, d.metadata?.orientation, d.metadata?.targetDevices?.join(' ')].filter(Boolean).join(' ').toLowerCase();
      return tokens.every(tok => haystack.includes(tok));
    });
  }, [search, designs]);

  const toggleExpand = (id: string) => {
    setDesigns(prev => prev.map(d => d.id === id ? { ...d, isExpanded: !d.isExpanded } : d));
  };

  const handleClone = (design: WindowDesign) => {
    EventBus.getInstance().publish('window:clone-design', { design });
    console.log('[AdminDesignsPanel] Clone requested for design:', design.id);
  };

  const grouped = useMemo(() => {
    if (groupMode === 'flat') return [{ key: 'All Designs', items: filtered }];
    const groups: Record<string, DesignRow[]> = {};
    filtered.forEach(d => {
      const key = `${modeLabels[d.displayMode]}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    });
    return Object.entries(groups).map(([key, items]) => ({ key, items }));
  }, [filtered, groupMode]);

  if (loading) {
    return <div style={styles.loading}>Lade Designs...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <h2 style={styles.title}>Designs</h2>
        <div style={styles.controls}>
          <input
            style={styles.searchInput}
            placeholder="Filter (kommagetrennt) z.B. window,portrait"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            style={styles.select}
            value={groupMode}
            onChange={(e) => setGroupMode(e.target.value as any)}
          >
            <option value="displayMode">Gruppiert nach DisplayMode</option>
            <option value="flat">Flache Liste</option>
          </select>
        </div>
      </div>

      {grouped.map(group => (
        <div key={group.key} style={styles.groupSection}>
          <h3 style={styles.groupTitle}>{group.key} <span style={styles.countBadge}>{group.items.length}</span></h3>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Mode</th>
                <th style={styles.th}>Devices</th>
                <th style={styles.th}>Orientation</th>
                <th style={styles.th}>Preview</th>
                <th style={styles.th}>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {group.items.map(d => (
                <React.Fragment key={d.id}>
                  <tr style={styles.row}>
                    <td style={styles.td}><code style={styles.code}>{d.id}</code></td>
                    <td style={styles.td}>{d.name}</td>
                    <td style={styles.td}>{d.displayMode}</td>
                    <td style={styles.td}>{d.metadata?.targetDevices?.join(', ') || 'all'}</td>
                    <td style={styles.td}>{d.metadata?.orientation || 'all'}</td>
                    <td style={styles.td}>{d.previewImageUrl ? <img src={d.previewImageUrl} style={styles.thumb} /> : <span style={styles.na}>—</span>}</td>
                    <td style={styles.td}>
                      <div style={styles.actionRow}>
                        <button style={styles.cloneBtn} onClick={() => handleClone(d)} title="Clone into Window Editor">🧬 Clone</button>
                        <button style={styles.expandBtn} onClick={() => toggleExpand(d.id)} title="Details anzeigen">{d.isExpanded ? '▲' : '▼'}</button>
                      </div>
                    </td>
                  </tr>
                  {d.isExpanded && (
                    <tr style={styles.detailRow}>
                      <td style={styles.detailCell} colSpan={7}>
                        {renderLayoutDetails(d)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};

function renderLayoutDetails(design: WindowDesign) {
  const layout = design.layout || [];
  if (!layout.length) return <div style={detailStyles.empty}>Keine Layout Elemente – Design ist leer.</div>;
  return (
    <div style={detailStyles.wrapper}>
      <p style={detailStyles.meta}>Abschnitte: {layout.length}</p>
      <ul style={detailStyles.sectionList}>
        {layout.map(section => (
          <li key={section.id} style={detailStyles.sectionItem}>
            <div style={detailStyles.sectionHeader}>
              <strong>Section</strong> <code>{section.id}</code> – Columns: {section.columns.length} {renderSectionStyleHint(section)}
            </div>
            <ul style={detailStyles.columnList}>
              {section.columns.map(col => (
                <li key={col.id} style={detailStyles.columnItem}>
                  <span>Column <code>{col.id}</code> – Widgets: {col.widgets.length}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Helper to derive simple style hint for a SectionData
function renderSectionStyleHint(section: any) {
  const styleKeys = ['backgroundColor','padding','margin','height','minHeight','maxHeight','alignItems'];
  const count = styleKeys.reduce((acc, k) => (section && section[k]) ? acc + 1 : acc, 0);
  if (!count) return null;
  return <span style={detailStyles.styleHint}>Styles: {count}</span>;
}

const styles: { [k: string]: React.CSSProperties } = {
  container: { padding: '1.25rem', color: '#ddd', height: '100%', overflow: 'auto', background: '#1e1e1e' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' },
  title: { margin: 0, fontSize: '1.4rem', color: '#eee' },
  controls: { display: 'flex', gap: '0.5rem', alignItems: 'center' },
  searchInput: { padding: '0.5rem 0.75rem', background: '#2a2a2a', border: '1px solid #555', borderRadius: '4px', color: '#eee', fontSize: '0.85rem', minWidth: '260px' },
  select: { padding: '0.45rem 0.75rem', background: '#2a2a2a', border: '1px solid #555', borderRadius: '4px', color: '#eee', fontSize: '0.8rem' },
  groupSection: { marginBottom: '1.75rem' },
  groupTitle: { margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: '#ccc', display: 'flex', alignItems: 'center', gap: '0.5rem' },
  countBadge: { background: '#333', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', color: '#aaa' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' },
  th: { textAlign: 'left', padding: '0.5rem', background: '#252525', color: '#eee', borderBottom: '1px solid #333', position: 'sticky', top: 0 },
  row: { borderBottom: '1px solid #333' },
  td: { padding: '0.5rem', verticalAlign: 'middle' },
  code: { fontFamily: 'monospace', fontSize: '0.7rem', background: '#2a2a2a', padding: '0.15rem 0.3rem', borderRadius: '3px' },
  thumb: { maxWidth: '50px', maxHeight: '30px', objectFit: 'contain', border: '1px solid #444', borderRadius: '3px' },
  na: { color: '#666', fontStyle: 'italic' },
  actionRow: { display: 'flex', gap: '0.4rem' },
  cloneBtn: { background: '#007acc', border: 'none', color: '#fff', padding: '0.3rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.7rem' },
  expandBtn: { background: '#444', border: '1px solid #555', color: '#eee', padding: '0.3rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.7rem' },
  detailRow: { background: '#202020' },
  detailCell: { padding: '0.75rem 0.9rem' },
  loading: { padding: '2rem', textAlign: 'center', color: '#aaa' }
};

const detailStyles: { [k: string]: React.CSSProperties } = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  meta: { margin: 0, fontSize: '0.75rem', color: '#bbb' },
  empty: { fontSize: '0.75rem', color: '#777', fontStyle: 'italic' },
  sectionList: { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  sectionItem: { background: '#252525', border: '1px solid #333', borderRadius: '4px', padding: '0.5rem' },
  sectionHeader: { fontSize: '0.7rem', color: '#ddd', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' },
  styleHint: { background: '#333', color: '#aaa', fontSize: '0.6rem', padding: '0.15rem 0.35rem', borderRadius: '3px' },
  columnList: { listStyle: 'none', paddingLeft: '0.75rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.3rem' },
  columnItem: { fontSize: '0.65rem', color: '#999' }
};

export default AdminDesignsPanel;
