/**
 * EXECUTION FLOW (Data Component - Rendering):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new SpriteComponent(tex,w,h)│ → Constructor: texture='player.png', width=64, height=64
 *   └──────────┬──────────────────┘   DEBUG: "[SpriteComponent] Created: texture=player.png"
 *          │
 *          ▼
 *   [Asset Loading Phase]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ AssetRegistry.loadTexture() │ → Loads texture from asset path
 *   └──────────┬──────────────────┘   Caches in memory
 *          │                        DEBUG: "[SpriteComponent] Texture loaded"
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ RenderingSystem.update()    │ → Queries entities with Sprite + Position
 *   └──────────┬──────────────────┘   Gets PositionComponent (x, y)
 *          │                        Gets SpriteComponent (texture, width, height)
 *          ▼                        DEBUG: "[SpriteComponent] Rendering at (x,y)"
 *   ┌─────────────────────────────┐
 *   │ Draw Sprite on Canvas       │ → ctx.drawImage(texture, x, y, width, height)
 *   └──────────┬──────────────────┘   Applies camera transform
 *          │                        Z-index sorting for depth
 *          ▼
 *   [Sprite Animation (Optional)]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ AnimationSystem.update()    │ → Changes texture based on animation frame
 *   └──────────┬──────────────────┘   sprite.texture = 'player_walk_1.png'
 *          │                        DEBUG: "[SpriteComponent] Frame: 1"
 *          ▼
 *   [Collision Debug Visualization]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ DebugRenderingSystem.update│ → Overlays collision box on sprite
 *   └─────────────────────────────┘   Uses sprite.width, sprite.height
 *                                    DEBUG: "[SpriteComponent] Debug overlay"
 * 
 * Key Features:
 * - Read by: RenderingSystem, AnimationSystem, DebugRenderingSystem
 * - Modified by: AnimationSystem (texture change)
 * - Works with: PositionComponent (for placement), ColliderComponent (for bounds)
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_SPRITE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_SPRITE__ ?? false;

/**
 * @class SpriteComponent
 * @description Represents the visual sprite of an entity.
 * It holds information about the texture (image) to be rendered,
 * as well as its dimensions.
 * Inherits from ComponentBase, providing the default `isActive` property.
 */
export class SpriteComponent extends ComponentBase {
    /**
     * The identifier or path for the texture/image asset to be rendered.
     * @public
     * @type {string}
     */
    public texture: string;

    /**
     * The width of the sprite.
     * @public
     * @type {number}
     */
    public width: number;

    /**
     * The height of the sprite.
     * @public
     * @type {number}
     */
    public height: number;

    /**
     * Initializes a new instance of the SpriteComponent.
     * @param {string} [texture=''] - The texture identifier. Defaults to an empty string.
     * @param {number} [width=0] - The width of the sprite. Defaults to 0.
     * @param {number} [height=0] - The height of the sprite. Defaults to 0.
     */
    constructor(texture: string = '', width: number = 0, height: number = 0) {
        super();
        this.texture = texture;
        this.width = width;
        this.height = height;
    }
}