// Scene Manager - Switch between scenes

export type SceneType = 'menu' | 'runtime' | 'editor' | 'map-selector';

export interface Scene {
  name: SceneType;
  init(): Promise<void>;
  destroy(): void;
  update?(deltaTime: number): void;
}

export class SceneManager {
  private currentScene: Scene | null = null;
  private scenes: Map<SceneType, () => Scene> = new Map();

  /**
   * Register a scene factory
   */
  registerScene(type: SceneType, factory: () => Scene): void {
    this.scenes.set(type, factory);
  }

  /**
   * Switch to a scene
   */
  async switchTo(type: SceneType): Promise<void> {
    // Destroy current scene
    if (this.currentScene) {
      this.currentScene.destroy();
      this.currentScene = null;
    }

    // Create and init new scene
    const factory = this.scenes.get(type);
    if (!factory) {
      throw new Error(`Scene ${type} not registered`);
    }

    this.currentScene = factory();
    await this.currentScene.init();
  }

  /**
   * Update current scene
   */
  update(deltaTime: number): void {
    if (this.currentScene && this.currentScene.update) {
      this.currentScene.update(deltaTime);
    }
  }

  /**
   * Get current scene
   */
  getCurrentScene(): Scene | null {
    return this.currentScene;
  }
}

// Singleton
export const sceneManager = new SceneManager();
