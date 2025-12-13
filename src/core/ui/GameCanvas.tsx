import React, { useEffect, useRef } from 'react';
import { World } from '../ecs/World';
import { Renderer } from '../rendering/Renderer';
import * as PIXI from 'pixi.js';
import { RenderingSystem } from '../library/RenderingSystem';
import { CreateEntityCommand } from '../commands/CreateEntityCommand';
import { CommandManager } from '../commands/CommandManager';

interface GameCanvasProps {
    world: World | null;
    renderingSystem: RenderingSystem | null;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
    world, 
    renderingSystem 
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const animationFrameId = useRef<number>(0);
    const rendererRef = useRef<Renderer>(Renderer.getInstance());
    const resizeObserverRef = useRef<ResizeObserver | null>(null);

    // Initialize Renderer & Handle Resize
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const initRenderer = async () => {
            try {
                // Ensure DOM is ready before initializing PIXI
                await new Promise<void>((resolve) => setTimeout(resolve, 0));

                const renderer = rendererRef.current;
                if (!renderer.isInitialized) {
                    await renderer.init(container, container.clientWidth, container.clientHeight);
                    // Attach the shared renderer view to this container
                    renderer.attachTo(container);
                    // Add test circle to verify rendering
                    const dummyObject = new PIXI.Graphics();
                    dummyObject.beginFill(0xFF0000);
                    dummyObject.drawCircle(0, 0, 50);
                    dummyObject.endFill();
                    dummyObject.x = 0;
                    dummyObject.y = 0;
                    renderer.app.stage.addChild(dummyObject);
                }

                // Setup resize observer
                if (!resizeObserverRef.current) {
                    resizeObserverRef.current = new ResizeObserver(entries => {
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
                    resizeObserverRef.current.observe(container);
                }
            } catch (error) {
                console.error('[GameCanvas] Error initializing renderer:', error);
            }
        };

        initRenderer();

        return () => {
            if (resizeObserverRef.current) {
                resizeObserverRef.current.disconnect();
                resizeObserverRef.current = null;
            }
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
            try { rendererRef.current.detach(); } catch (e) { /* ignore */ }
        };
    }, [renderingSystem]);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    };
    
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (!world) return;
    
        const templateId = e.dataTransfer.getData('text/plain');
        if (!templateId) return;
        
        const renderer = rendererRef.current;
        if (!renderer.isInitialized) return;
        
        const globalPoint = new PIXI.Point(e.clientX, e.clientY);
        const localPoint = renderer.app.stage.toLocal(globalPoint);
        
        const command = new CreateEntityCommand(world, templateId, { x: localPoint.x, y: localPoint.y });
        CommandManager.getInstance().executeCommand(command);
    };
    
    const handleClick = (e: React.MouseEvent) => {
        if (!world) return;
        // If clicking directly on the canvas (not a sprite), deselect
        if (e.target === containerRef.current) {
            world.selectEntity(null);
        }
    };
    
    return (
        <div 
            ref={containerRef}
            style={{
                width: '100%',
                flex: 1,
                overflow: 'hidden',
                position: 'relative'
            }}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* PIXI.js canvas will be appended here by Renderer.init() */}
        </div>
    );
};

export default GameCanvas;
