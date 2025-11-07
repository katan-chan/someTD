// Main Menu Scene

import { Scene } from '../core/SceneManager';

export class MainMenu implements Scene {
  name: 'menu' = 'menu';
  private container: HTMLElement | null = null;

  async init(): Promise<void> {
    console.log('🏠 Main Menu - Initializing...');

    // Clear body
    document.body.innerHTML = '';

    // Create menu container
    this.container = document.createElement('div');
    this.container.id = 'main-menu';
    this.container.innerHTML = `
      <style>
        #main-menu {
          width: 100vw;
          height: 100vh;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: #eee;
        }

        .menu-title {
          font-size: 48px;
          font-weight: bold;
          margin-bottom: 20px;
          color: #4fc3f7;
          text-shadow: 0 0 20px rgba(79, 195, 247, 0.5);
        }

        .menu-subtitle {
          font-size: 18px;
          color: #aaa;
          margin-bottom: 60px;
        }

        .menu-buttons {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-width: 300px;
        }

        .menu-btn {
          background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
          color: white;
          border: none;
          padding: 20px 40px;
          border-radius: 8px;
          font-size: 20px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(33, 150, 243, 0.3);
          position: relative;
          overflow: hidden;
        }

        .menu-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(33, 150, 243, 0.5);
        }

        .menu-btn:active {
          transform: translateY(0);
        }

        .menu-btn.editor {
          background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
          box-shadow: 0 4px 15px rgba(255, 152, 0, 0.3);
        }

        .menu-btn.editor:hover {
          box-shadow: 0 6px 20px rgba(255, 152, 0, 0.5);
        }

        .menu-btn.exit {
          background: linear-gradient(135deg, #666 0%, #444 100%);
          box-shadow: 0 4px 15px rgba(100, 100, 100, 0.3);
        }

        .menu-description {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.7);
          margin-top: 5px;
        }

        .menu-footer {
          position: absolute;
          bottom: 20px;
          font-size: 14px;
          color: #666;
        }

        .feature-list {
          margin-top: 40px;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
          max-width: 600px;
        }

        .feature-item {
          background: rgba(255, 255, 255, 0.05);
          padding: 15px;
          border-radius: 8px;
          font-size: 14px;
          border-left: 3px solid #4fc3f7;
        }

        .feature-icon {
          margin-right: 8px;
        }
      </style>

      <div class="menu-title">🎮 HEX TOWER DEFENSE</div>
      <div class="menu-subtitle">Thủ Thành Lục Giác</div>

      <div class="menu-buttons">
        <button class="menu-btn play" id="btn-play">
          🎯 PLAY GAME
          <div class="menu-description">Chơi map demo với 3 waves</div>
        </button>

        <button class="menu-btn editor" id="btn-editor">
          🛠️ MAP EDITOR
          <div class="menu-description">Tạo và chỉnh sửa map custom</div>
        </button>

        <button class="menu-btn exit" id="btn-about">
          ℹ️ ABOUT
          <div class="menu-description">Thông tin về game</div>
        </button>
      </div>

      <div class="feature-list">
        <div class="feature-item">
          <span class="feature-icon">⬡</span>
          <strong>Hex Grid:</strong> Lưới lục giác chiến thuật
        </div>
        <div class="feature-item">
          <span class="feature-icon">🎯</span>
          <strong>Flow Field:</strong> AI pathfinding thông minh
        </div>
        <div class="feature-item">
          <span class="feature-icon">⚔️</span>
          <strong>ECS:</strong> Entity Component System
        </div>
        <div class="feature-item">
          <span class="feature-icon">📊</span>
          <strong>Data-Driven:</strong> JSON configuration
        </div>
      </div>

      <div class="menu-footer">
        Made with ❤️ following the spec | Press F12 for console
      </div>
    `;

    document.body.appendChild(this.container);

    // Setup button handlers
    this.setupButtons();
  }

  private setupButtons(): void {
    const btnPlay = document.getElementById('btn-play');
    const btnEditor = document.getElementById('btn-editor');
    const btnAbout = document.getElementById('btn-about');

    btnPlay?.addEventListener('click', () => {
      this.onPlayClick();
    });

    btnEditor?.addEventListener('click', () => {
      this.onEditorClick();
    });

    btnAbout?.addEventListener('click', () => {
      this.onAboutClick();
    });
  }

  private onPlayClick(): void {
    console.log('🗺️ Opening Map Selector...');
    // Scene manager will handle this
    const event = new CustomEvent('scene-change', { detail: { scene: 'map-selector' } });
    window.dispatchEvent(event);
  }

  private onEditorClick(): void {
    console.log('🛠️ Starting Editor Scene...');
    const event = new CustomEvent('scene-change', { detail: { scene: 'editor' } });
    window.dispatchEvent(event);
  }

  private onAboutClick(): void {
    alert(`🎮 HEX TOWER DEFENSE
    
Phiên bản: 1.0.0 MVP
    
Tính năng:
✅ Lưới lục giác với pathfinding
✅ Flow Field (không A* per unit)
✅ ECS architecture (6 systems)
✅ Event Bus (deterministic)
✅ Fixed timestep 60 tick/s
✅ Data-driven (JSON)
✅ SuperNode pathfinding

Demo Content:
- Hero: Quân Sư Lục Giác (2 skills)
- Unit: Kỵ Binh Nhẹ
- Mob: Cẩu Vương (runner AI)
- Boss: Tổng Trấn Tam Giác

Controls:
- Pause/Resume
- Speed: 1x → 2x → 4x
- Skills: Q, E (Coming soon)

Xem thêm: README.md`);
  }

  destroy(): void {
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
    this.container = null;
  }
}
