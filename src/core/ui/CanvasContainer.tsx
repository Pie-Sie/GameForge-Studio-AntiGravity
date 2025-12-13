import React, { useEffect, useRef } from 'react';
import { World } from '../ecs/World';
import { Renderer, FrameConfig } from '../rendering/Renderer';
import * as PIXI from 'pixi.js';
import { RenderingSystem } from '../library/RenderingSystem';
import { CreateEntityCommand } from '../commands/CreateEntityCommand';
import { CommandManager } from '../commands/CommandManager';
import { debugLog } from '../debug/DebugManager';
import ViewportControls from './ViewportControls';


interface CanvasContainerProps {
    world: World | null;
    renderingSystem: RenderingSystem | null;
}

const CanvasContainer: React.FC<CanvasContainerProps> = ({ 
    world, 
    renderingSystem, 
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const animationFrameId = useRef<number>(0);

    // Initialize Renderer & Handle Resize
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let cleanup: (() => void) | undefined;

        const renderer = Renderer.getInstance();
        const initAndObserve = async () => {
            try {
                if (!renderer.isInitialized) {
                    // Ensure we have a canvas container before initializing
                    await new Promise<void>((resolve) => setTimeout(resolve, 0));
                    
                    // Get dimensions with fallback for zero-height containers
                    let width = container.clientWidth || 800;
                    let height = container.clientHeight || 600;
                    
                    // If height is still too small, wait for layout to complete
                    if (height < 400) {
                        await new Promise<void>((resolve) => setTimeout(resolve, 100));
                        width = container.clientWidth || 800;
                        height = container.clientHeight || 600;
                    }
                    
                    debugLog('canvasContainer', '[CanvasContainer] Initializing with size:', width, 'x', height);
                    
                    await renderer.init(container, width, height);
                }
                
                // Wait until renderer is fully initialized (in case another container is initializing)
                let waitAttempts = 0;
                while (!renderer.isInitialized && waitAttempts < 100) {
                    await new Promise<void>((resolve) => setTimeout(resolve, 50));
                    waitAttempts++;
                }
                
                if (!renderer.isInitialized) {
                    console.error('[CanvasContainer] Renderer failed to initialize after waiting');
                    return;
                }
                
                // Attach the shared renderer view to this container (after init is complete)
                renderer.attachTo(container);
                
                // Provide a cleanup that detaches the view when this component unmounts
                cleanup = () => {
                    try { renderer.detach(); } catch (e) { /* ignore */ }
                };
            
                // Canvas is now ready for rendering
            } catch (error) {
                console.error('Failed to initialize renderer:', error);
            }

            const resizeObserver = new ResizeObserver(entries => {
                if (animationFrameId.current) {
                    cancelAnimationFrame(animationFrameId.current);
                }
                animationFrameId.current = requestAnimationFrame(() => {
                    for (let entry of entries) {
                        const { width, height } = entry.contentRect;
                        renderer.resize(width, height);
                        if (renderingSystem) {
                            renderingSystem.onResize(width, height);
                        }
                    }
                });
            });

            resizeObserver.observe(container);

            return () => {
                resizeObserver.disconnect();
                if (animationFrameId.current) {
                    cancelAnimationFrame(animationFrameId.current);
                }
            };
        };

        const cleanupPromise = initAndObserve();

        return () => {
            cleanupPromise.then(cleanup => cleanup && cleanup());
        };
    }, [renderingSystem]);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); // Allow drop
        e.dataTransfer.dropEffect = 'copy';
    };
    
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (!world) return;
    
        const templateId = e.dataTransfer.getData('text/plain');
        
        const renderer = Renderer.getInstance();
        if (!renderer.isInitialized || !templateId) return;
        
        // Create a temporary point to find the global position
        const globalPoint = new PIXI.Point(e.clientX, e.clientY);
        // Transform the global point to the stage's local coordinate space
        const localPoint = renderer.app.stage.toLocal(globalPoint);
    
        const command = new CreateEntityCommand(world, templateId, { x: localPoint.x, y: localPoint.y });
        CommandManager.getInstance().executeCommand(command);

        const newEntityId = command.entityId;
        if (newEntityId !== null) {
            world.selectEntity(newEntityId);
        }
    };
    

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!world || e.button !== 0) return; // Ignore non-left clicks
        
        // Placeholder for raycasting. For now, selects the most recent entity.
        const activeEntities = Array.from(world.entityManager.getActiveEntities());
        if (activeEntities.length > 0) {
            const lastEntity = activeEntities[activeEntities.length - 1];
            if (world.selectedEntity === lastEntity) {
                world.selectEntity(null); // Deselect if clicking the same one
            } else {
                world.selectEntity(lastEntity);
            }
        } else {
            world.selectEntity(null); // Deselect if clicking on empty space
        }
    };
    
    return (
        <div 
            ref={containerRef}
            id="canvas-container"
            style={styles.canvasWrapper}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* Pixi.js canvas will be appended here by Renderer.init() */}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    canvasWrapper: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
    }
};

export default CanvasContainer;
