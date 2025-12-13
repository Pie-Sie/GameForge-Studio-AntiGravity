import { World } from '../ecs/World';

/**
 * RuntimeContext - Singleton-Zugriff auf zentrale Laufzeitobjekte (z.B. World)
 *
 * Zweck: Nodes und Services ohne zirkuläre Abhängigkeiten mit der ECS-World verbinden.
 */
class RuntimeContextClass {
    private world: World | null = null;

    setWorld(world: World) {
        this.world = world;
    }

    getWorld(): World | null {
        return this.world;
    }
}

export const RuntimeContext = new RuntimeContextClass();
