import React, { useEffect, useRef } from 'react';
import DebugIdTooltip from './dev/DebugIdTooltip';
import './styles/ComponentCard.css';

interface ComponentCardProps {
    templateId: string;
    name: string;
    description: string;
    isSelected: boolean;
    onClick: () => void;
    isAdminTemplate?: boolean;
    viewMode?: 'grid' | 'list';
    panelWidth?: number;
    // New metadata fields (optional)
    tileTitle?: string;
    listTitle?: string;
    previewImageUrl?: string;
    showPreviewImage?: boolean;
    detailText?: string;
    showDetailText?: boolean;
    // Windows Editor support
    showOpenButton?: boolean;
    onOpenClick?: () => void;
}

const ComponentCard: React.FC<ComponentCardProps> = ({ 
    templateId, 
    name, 
    description, 
    isSelected, 
    onClick, 
    isAdminTemplate = false, 
    viewMode = 'grid', 
    panelWidth = 0, 
    tileTitle, 
    listTitle, 
    previewImageUrl, 
    showPreviewImage = true, 
    detailText, 
    showDetailText = true,
    showOpenButton = false,
    onOpenClick
}) => {
    
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;
        e.dataTransfer.setData('text/plain', templateId);
        e.dataTransfer.effectAllowed = 'copy';
    };

    const handleOpenButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation(); // Prevent card onClick from firing
        if (onOpenClick) {
            onOpenClick();
        }
    };

    const cardId = `library-card-${templateId.toLowerCase()}`;
    const cardRef = useRef<HTMLDivElement>(null);
    const scaleRaw = panelWidth > 0 ? Math.min(1, panelWidth / 520) : 1;
    const scale = Math.max(0.65, scaleRaw);

    const isCompact = panelWidth > 0 && panelWidth < 420;
    const hideDescription = panelWidth > 0 && panelWidth < 360;

    let cardClasses = 'component-card';
    if (isSelected) cardClasses += ' component-card--selected';
    if (viewMode === 'list') cardClasses += ' component-card--list-mode';

    let contentWrapperClasses = 'component-card__content-wrapper';
    if (viewMode === 'list') contentWrapperClasses += ' component-card__content-wrapper--list-mode';

    const nameClasses = viewMode === 'list' ? 'component-card__name--list-mode' : 'component-card__name';
    const nameContainerClasses = viewMode === 'list' ? 'component-card__name-container--list-mode' : 'component-card__name-container';

    const inlineCardStyle: React.CSSProperties = {};
    if (isCompact) {
        inlineCardStyle.padding = '0.5rem';
        inlineCardStyle.gap = '0.4rem';
    }
    const effectiveName = viewMode === 'list' ? (listTitle || name) : (tileTitle || name);
    const effectiveDescription = showDetailText ? (detailText || description) : '';
    // Ensure minimum font size in list mode for readability (min 0.8rem instead of scaling down to 0.5525rem)
    const nameStyle: React.CSSProperties = { 
        fontSize: viewMode === 'list' 
            ? `${Math.max(0.8, 0.85 * scale)}rem`  // Minimum 0.8rem in list mode
            : `${Math.max(0.8, 0.9 * scale)}rem`   // Minimum 0.8rem in grid mode
    };
    const descriptionStyle: React.CSSProperties = { fontSize: `${0.70 * scale}rem`, display: (hideDescription || viewMode !== 'grid') ? 'none' : '-webkit-box' };
    const iconSize = Math.round(32 * scale);
    const iconStyle: React.CSSProperties = { width: iconSize, height: iconSize };
    return (
        <div
            id={cardId}
            ref={cardRef}
            className={cardClasses}
            style={inlineCardStyle}
            draggable="true"
            onDragStart={handleDragStart}
            onClick={onClick}
        >
            <DebugIdTooltip debugId={cardId}>
                <div id={`${cardId}-content-wrapper`} className={contentWrapperClasses}>
                    {viewMode === 'grid' && (
                        showPreviewImage && previewImageUrl ? (
                            <img id={`${cardId}-preview-image`} src={previewImageUrl} alt={effectiveName} style={{ ...iconStyle, objectFit: 'contain', borderRadius: 4 }} />
                        ) : (
                            <div id={`${cardId}-icon`} className="component-card__icon-placeholder" style={iconStyle}></div>
                        )
                    )}
                    <div id={`${cardId}-name-container`} className={nameContainerClasses}>
                        <h5 id={`${cardId}-name`} className={nameClasses} style={nameStyle}>{effectiveName}</h5>
                        {isAdminTemplate && <span id={`${cardId}-admin-badge`} className="component-card__admin-badge">ADMIN</span>}
                    </div>
                    <p id={`${cardId}-description`} className="component-card__description" style={descriptionStyle}>{effectiveDescription}</p>
                    {showOpenButton && (
                        <button 
                            onClick={handleOpenButtonClick}
                            className={
                                viewMode === 'list'
                                    ? 'component-card__open-button component-card__open-button--list-mode'
                                    : 'component-card__open-button'
                            }
                            title="Open in Windows Editor"
                        >
                            Open
                        </button>
                    )}
                </div>
            </DebugIdTooltip>
        </div>
    );
};

export default ComponentCard;
