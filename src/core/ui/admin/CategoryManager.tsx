/**
 * CategoryManager
 * DATAFLOW DEBUG: ui-category-manager
 * 
 * SuperAdmin Component zum Verwalten von Asset-Kategorien
 * Features:
 * - Kategorien erstellen (Name + Icon)
 * - Kategorien bearbeiten (Name ändern)
 * - Kategorien sortieren (Drag & Drop)
 * - Kategorien löschen
 */
declare global {
    interface Window {
        __DEBUG_UI_CATEGORY_MANAGER__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_CATEGORY_MANAGER__ ?? false;

import React, { useState, useEffect } from 'react';
import { DataflowServiceRegistry } from './dataflow-debugging/DataflowServiceRegistry';

export interface AssetCategory {
    id: string;
    name: string;
    icon: string;
    order: number;
    isBuiltIn: boolean; // Built-in Kategorien können nur umbenannt werden
}

interface CategoryManagerProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (categories: AssetCategory[]) => void;
    initialCategories: AssetCategory[];
}

const DEFAULT_CATEGORIES: AssetCategory[] = [
    { id: 'productivity', name: 'Productivity', icon: '📋', order: 0, isBuiltIn: true },
    { id: 'game', name: 'Game', icon: '🎮', order: 1, isBuiltIn: true },
    { id: 'utility', name: 'Utility', icon: '🛠️', order: 2, isBuiltIn: true },
    { id: 'custom', name: 'Custom', icon: '⚙️', order: 3, isBuiltIn: true },
];

export const CategoryManager: React.FC<CategoryManagerProps> = ({ 
    isOpen, 
    onClose, 
    onSave,
    initialCategories 
}) => {
    // ============================================
    // STATE MANAGEMENT
    // ============================================
    const [categories, setCategories] = useState<AssetCategory[]>(initialCategories);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState<string>('');
    const [newCategoryName, setNewCategoryName] = useState<string>('');
    const [newCategoryIcon, setNewCategoryIcon] = useState<string>('📦');
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [errorMessage, setErrorMessage] = useState<string>('');

    // ============================================
    // DATAFLOW DEBUG REGISTRATION
    // ============================================
    useEffect(() => {
        DataflowServiceRegistry.registerTriggerCallback('ui-category-manager', () => {
            console.log('[CategoryManager] 🎯 TRIGGERED - State:', {
                isOpen,
                categoriesCount: categories.length,
                editingId,
                newCategoryName,
                errorMessage
            });
        });
    }, [isOpen, categories, editingId, newCategoryName, errorMessage]);

    // ============================================
    // SYNC INITIAL CATEGORIES
    // ============================================
    useEffect(() => {
        if (isOpen) {
            setCategories(initialCategories);
        }
    }, [isOpen, initialCategories]);

    // ============================================
    // CATEGORY OPERATIONS
    // ============================================

    const handleAddCategory = () => {
        if (!newCategoryName.trim()) {
            setErrorMessage('Category name cannot be empty');
            return;
        }

        if (categories.some(cat => cat.name.toLowerCase() === newCategoryName.toLowerCase())) {
            setErrorMessage('Category name already exists');
            return;
        }

        const newCategory: AssetCategory = {
            id: `custom-${Date.now()}`,
            name: newCategoryName.trim(),
            icon: newCategoryIcon,
            order: categories.length,
            isBuiltIn: false
        };

        setCategories([...categories, newCategory]);
        setNewCategoryName('');
        setNewCategoryIcon('📦');
        setErrorMessage('');

        if (DEBUG()) {
            console.log('[CategoryManager] ✅ Category added:', newCategory);
        }
    };

    const handleEditCategory = (id: string) => {
        const category = categories.find(cat => cat.id === id);
        if (category) {
            setEditingId(id);
            setEditName(category.name);
        }
    };

    const handleSaveEdit = () => {
        if (!editName.trim()) {
            setErrorMessage('Category name cannot be empty');
            return;
        }

        if (categories.some(cat => cat.id !== editingId && cat.name.toLowerCase() === editName.toLowerCase())) {
            setErrorMessage('Category name already exists');
            return;
        }

        setCategories(categories.map(cat => 
            cat.id === editingId ? { ...cat, name: editName.trim() } : cat
        ));
        setEditingId(null);
        setEditName('');
        setErrorMessage('');

        if (DEBUG()) {
            console.log('[CategoryManager] ✅ Category renamed:', editingId, editName);
        }
    };

    const handleDeleteCategory = (id: string) => {
        const category = categories.find(cat => cat.id === id);
        if (category?.isBuiltIn) {
            setErrorMessage('Built-in categories cannot be deleted');
            return;
        }

        if (confirm(`Delete category "${category?.name}"?`)) {
            setCategories(categories.filter(cat => cat.id !== id));
            if (DEBUG()) {
                console.log('[CategoryManager] 🗑️ Category deleted:', id);
            }
        }
    };

    // ============================================
    // DRAG & DROP HANDLERS
    // ============================================

    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === index) return;

        const newCategories = [...categories];
        const draggedItem = newCategories[draggedIndex];
        newCategories.splice(draggedIndex, 1);
        newCategories.splice(index, 0, draggedItem);

        // Update order
        newCategories.forEach((cat, idx) => {
            cat.order = idx;
        });

        setCategories(newCategories);
        setDraggedIndex(index);
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    // ============================================
    // SAVE & CLOSE
    // ============================================

    const handleSave = () => {
        onSave(categories);
        onClose();
    };

    if (!isOpen) {
        return null;
    }

    // ============================================
    // RENDER
    // ============================================
    return (
        <div className="dialog-overlay" onClick={onClose}>
            <div className="category-manager-dialog" onClick={(e) => e.stopPropagation()}>
                {/* HEADER */}
                <div className="dialog-header">
                    <h2>⚙️ Category Manager</h2>
                    <button className="close-button" onClick={onClose}>✕</button>
                </div>

                {/* CONTENT */}
                <div className="dialog-content">
                    {errorMessage && (
                        <div className="error-banner">
                            ❌ {errorMessage}
                            <button onClick={() => setErrorMessage('')}>✕</button>
                        </div>
                    )}

                    {/* ADD NEW CATEGORY */}
                    <div className="add-category-section">
                        <h3>Add New Category</h3>
                        <div className="add-category-form">
                            <input
                                type="text"
                                placeholder="Category Name"
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                className="category-input"
                            />
                            <input
                                type="text"
                                placeholder="Icon (emoji)"
                                value={newCategoryIcon}
                                onChange={(e) => setNewCategoryIcon(e.target.value)}
                                className="icon-input"
                                maxLength={2}
                            />
                            <button className="add-button" onClick={handleAddCategory}>
                                ➕ Add
                            </button>
                        </div>
                    </div>

                    {/* CATEGORY LIST (DRAG & DROP) */}
                    <div className="category-list-section">
                        <h3>Existing Categories (Drag to reorder)</h3>
                        <div className="category-list">
                            {categories.map((category, index) => (
                                <div
                                    key={category.id}
                                    className={`category-item ${draggedIndex === index ? 'dragging' : ''}`}
                                    draggable
                                    onDragStart={() => handleDragStart(index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragEnd={handleDragEnd}
                                >
                                    <span className="drag-handle">⠿</span>
                                    <span className="category-icon-display">{category.icon}</span>
                                    
                                    {editingId === category.id ? (
                                        <>
                                            <input
                                                type="text"
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                className="category-edit-input"
                                                autoFocus
                                            />
                                            <button className="save-edit-button" onClick={handleSaveEdit}>
                                                ✓
                                            </button>
                                            <button className="cancel-edit-button" onClick={() => setEditingId(null)}>
                                                ✕
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <span className="category-name">{category.name}</span>
                                            {category.isBuiltIn && <span className="built-in-badge">Built-in</span>}
                                            <button 
                                                className="edit-button" 
                                                onClick={() => handleEditCategory(category.id)}
                                            >
                                                ✏️
                                            </button>
                                            {!category.isBuiltIn && (
                                                <button 
                                                    className="delete-button" 
                                                    onClick={() => handleDeleteCategory(category.id)}
                                                >
                                                    🗑️
                                                </button>
                                            )}
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* FOOTER */}
                <div className="dialog-footer">
                    <button className="button secondary" onClick={onClose}>
                        Cancel
                    </button>
                    <button className="button primary" onClick={handleSave}>
                        💾 Save Changes
                    </button>
                </div>
            </div>

            <style>{`
                /* ===== MODAL OVERLAY ===== */
                .dialog-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.8);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 9999;
                    backdrop-filter: blur(4px);
                    animation: fadeIn 0.2s ease-out;
                }

                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                .category-manager-dialog {
                    background: #1e1e1e;
                    border-radius: 12px;
                    width: 700px;
                    max-height: 85vh;
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
                    color: #e0e0e0;
                    animation: slideUp 0.3s ease-out;
                }

                @keyframes slideUp {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }

                /* ===== HEADER ===== */
                .dialog-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px;
                    border-bottom: 1px solid #333;
                }

                .dialog-header h2 {
                    margin: 0;
                    font-size: 20px;
                    font-weight: 600;
                }

                .close-button {
                    background: transparent;
                    border: none;
                    color: #aaa;
                    font-size: 24px;
                    cursor: pointer;
                    padding: 0;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 4px;
                    transition: background 0.2s;
                }

                .close-button:hover {
                    background: #333;
                }

                /* ===== CONTENT ===== */
                .dialog-content {
                    padding: 24px;
                    overflow-y: auto;
                    flex: 1;
                }

                .error-banner {
                    background: #5f2d2d;
                    color: #ffb3b3;
                    padding: 12px 16px;
                    border-radius: 6px;
                    margin-bottom: 20px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 14px;
                }

                .error-banner button {
                    background: transparent;
                    border: none;
                    color: #ffb3b3;
                    cursor: pointer;
                    font-size: 18px;
                }

                /* ===== ADD CATEGORY SECTION ===== */
                .add-category-section {
                    margin-bottom: 32px;
                    padding-bottom: 24px;
                    border-bottom: 1px solid #333;
                }

                .add-category-section h3 {
                    font-size: 16px;
                    font-weight: 600;
                    margin-bottom: 16px;
                    color: #aaa;
                }

                .add-category-form {
                    display: flex;
                    gap: 12px;
                }

                .category-input {
                    flex: 1;
                    padding: 10px 12px;
                    background: #2a2a2a;
                    border: 1px solid #444;
                    border-radius: 6px;
                    color: #e0e0e0;
                    font-size: 14px;
                }

                .icon-input {
                    width: 80px;
                    padding: 10px 12px;
                    background: #2a2a2a;
                    border: 1px solid #444;
                    border-radius: 6px;
                    color: #e0e0e0;
                    font-size: 20px;
                    text-align: center;
                }

                .category-input:focus,
                .icon-input:focus {
                    outline: none;
                    border-color: #007acc;
                }

                .add-button {
                    padding: 10px 20px;
                    background: #007acc;
                    border: none;
                    border-radius: 6px;
                    color: white;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .add-button:hover {
                    background: #005a9e;
                }

                /* ===== CATEGORY LIST ===== */
                .category-list-section h3 {
                    font-size: 16px;
                    font-weight: 600;
                    margin-bottom: 16px;
                    color: #aaa;
                }

                .category-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .category-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    background: #2a2a2a;
                    border: 1px solid #444;
                    border-radius: 6px;
                    cursor: move;
                    transition: all 0.2s;
                }

                .category-item:hover {
                    background: #333;
                    border-color: #555;
                }

                .category-item.dragging {
                    opacity: 0.5;
                    transform: scale(0.98);
                }

                .drag-handle {
                    font-size: 20px;
                    color: #666;
                    cursor: grab;
                }

                .drag-handle:active {
                    cursor: grabbing;
                }

                .category-icon-display {
                    font-size: 24px;
                }

                .category-name {
                    flex: 1;
                    font-size: 16px;
                    font-weight: 500;
                }

                .built-in-badge {
                    padding: 4px 8px;
                    background: #444;
                    border-radius: 4px;
                    font-size: 11px;
                    color: #aaa;
                    text-transform: uppercase;
                }

                .category-edit-input {
                    flex: 1;
                    padding: 6px 10px;
                    background: #1e1e1e;
                    border: 1px solid #007acc;
                    border-radius: 4px;
                    color: #e0e0e0;
                    font-size: 14px;
                }

                .edit-button,
                .delete-button,
                .save-edit-button,
                .cancel-edit-button {
                    background: transparent;
                    border: none;
                    font-size: 18px;
                    cursor: pointer;
                    padding: 4px 8px;
                    border-radius: 4px;
                    transition: background 0.2s;
                }

                .edit-button:hover {
                    background: #444;
                }

                .delete-button:hover {
                    background: #5f2d2d;
                }

                .save-edit-button {
                    color: #90ee90;
                }

                .save-edit-button:hover {
                    background: #2d5f2d;
                }

                .cancel-edit-button {
                    color: #ffb3b3;
                }

                .cancel-edit-button:hover {
                    background: #5f2d2d;
                }

                /* ===== FOOTER ===== */
                .dialog-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px;
                    border-top: 1px solid #333;
                }

                .button {
                    padding: 10px 20px;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .button.primary {
                    background: #007acc;
                    color: white;
                }

                .button.primary:hover {
                    background: #005a9e;
                }

                .button.secondary {
                    background: #444;
                    color: #e0e0e0;
                }

                .button.secondary:hover {
                    background: #555;
                }

                /* ===== SCROLLBAR ===== */
                .dialog-content::-webkit-scrollbar {
                    width: 8px;
                }

                .dialog-content::-webkit-scrollbar-track {
                    background: #1e1e1e;
                }

                .dialog-content::-webkit-scrollbar-thumb {
                    background: #444;
                    border-radius: 4px;
                }
            `}</style>
        </div>
    );
};

export { DEFAULT_CATEGORIES };
