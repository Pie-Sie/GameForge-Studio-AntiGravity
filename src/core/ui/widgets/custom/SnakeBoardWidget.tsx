import React, { useEffect, useRef, useState } from 'react';
import { EventBus } from '../../../ecs/EventBus';
import { WidgetManifest } from '../../../types/SelfManifest';
import { WidgetRegistry } from '../../../services/WidgetRegistry';

// --- GRAVITY DEBUG HEADER ---
declare global {
    interface Window {
        __DEBUG_SNAKE_BOARD__?: boolean;   // Steuert Verbose Logs
        __TRIGGER_SNAKE_BOARD__?: boolean; // Steuert Snapshot Trigger
    }
}
const DEBUG = () => window.__DEBUG_SNAKE_BOARD__ ?? false;
const TRIGGER = () => window.__TRIGGER_SNAKE_BOARD__ ?? false;

interface SnakeBoardProps {
    gridSize?: number;
    cellSize?: number;
    backgroundColor?: string;
    snakeColor?: string;
    foodColor?: string;
}

export const SnakeBoardWidget: React.FC<SnakeBoardProps> = ({
    gridSize = 20,
    cellSize = 20,
    backgroundColor = '#222',
    snakeColor = '#4CAF50',
    foodColor = '#FF5722'
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<{ snake: { x: number, y: number }[], food: { x: number, y: number } | null }>({
        snake: [{ x: 10, y: 10 }],
        food: { x: 15, y: 10 }
    });

    const SERVICE_ID = 'snake-board-widget';

    useEffect(() => {
        // --- GRAVITY COMPLIANCE: Debug Hooks ---
        if (DEBUG()) console.log(`[${SERVICE_ID}] Mounted`);

        const handleGameUpdate = (payload: any) => {
            if (DEBUG()) console.log(`[${SERVICE_ID}] Update received:`, payload);

            // Support direct array payload (Logic Graph limitation workaround)
            if (Array.isArray(payload)) {
                setGameState(prev => ({ ...prev, snake: payload }));
                return;
            }

            setGameState({
                snake: payload.snake || [],
                food: payload.food || null
            });
        };

        EventBus.getInstance().subscribe('snake-game:update', handleGameUpdate);

        return () => {
            EventBus.getInstance().unsubscribe('snake-game:update', handleGameUpdate);
        };
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Draw Background
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Snake
        ctx.fillStyle = snakeColor;
        gameState.snake.forEach(segment => {
            ctx.fillRect(segment.x * cellSize, segment.y * cellSize, cellSize - 1, cellSize - 1);
        });

        // Draw Food
        if (gameState.food) {
            ctx.fillStyle = foodColor;
            ctx.fillRect(gameState.food.x * cellSize, gameState.food.y * cellSize, cellSize - 1, cellSize - 1);
        }

        if (TRIGGER()) {
            console.log(`[${SERVICE_ID}] 🎯 TRIGGERED - Render State:`, gameState);
        }

    }, [gameState, gridSize, cellSize, backgroundColor, snakeColor, foodColor]);

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', height: '100%' }}>
            <canvas
                ref={canvasRef}
                width={gridSize * cellSize}
                height={gridSize * cellSize}
                style={{ border: '2px solid #555' }}
            />
        </div>
    );
};

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'snake-board',
    name: 'Snake Board',
    description: 'Renders the Snake game grid and handles game state visualization.',
    category: 'Game Components',
    properties: [
        { name: 'gridSize', type: 'number', label: 'Grid Size', defaultValue: 20, description: 'Number of cells in width and height.' },
        { name: 'cellSize', type: 'number', label: 'Cell Size (px)', defaultValue: 20, description: 'Size of each cell in pixels.' },
        { name: 'snakeColor', type: 'color', label: 'Snake Color', defaultValue: '#4CAF50', description: 'Color of the snake.' },
        { name: 'foodColor', type: 'color', label: 'Food Color', defaultValue: '#FF5722', description: 'Color of the food.' },
        { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#222222', description: 'Background color of the board.' }
    ],
    styles: {},
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, SnakeBoardWidget);

export default SnakeBoardWidget;
