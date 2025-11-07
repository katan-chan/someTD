// Entry point for the Hex Tower Defense game
import { sceneManager } from './core/SceneManager';
import { MainMenu } from './ui/MainMenu';
import { Runtime } from './runtime';
import { Editor } from './editor/Editor';
import { MapSelector } from './scenes/MapSelector';
import { PatternTester } from './scenes/deployment/patterns/PatternTester';

console.log('🎮 Hex Tower Defense - Starting...');

// Load PatternTester to window for console debugging
(window as any).PatternTester = PatternTester;
console.log('🧪 PatternTester available! Type: PatternTester.runAll()');

// Register scenes
sceneManager.registerScene('menu', () => new MainMenu());
sceneManager.registerScene('map-selector', () => new MapSelector());
sceneManager.registerScene('runtime', () => new Runtime());
sceneManager.registerScene('editor', () => new Editor());

// Listen for scene change events
window.addEventListener('scene-change', (event: Event) => {
  const customEvent = event as CustomEvent;
  const sceneName = customEvent.detail.scene;
  console.log(`🔄 Switching to scene: ${sceneName}`);
  sceneManager.switchTo(sceneName).catch((error: Error) => {
    console.error('Failed to switch scene:', error);
    alert(`Lỗi: ${error.message}`);
  });
});

// Start with main menu
sceneManager.switchTo('menu').catch((error: Error) => {
  console.error('Failed to initialize game:', error);
  document.body.innerHTML = `
    <div style="padding: 40px; color: #f44336; font-family: monospace;">
      <h2>❌ Failed to load game</h2>
      <pre>${error.message}</pre>
    </div>
  `;
});
