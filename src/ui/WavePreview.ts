// Wave Preview - Show upcoming wave information

export interface WaveInfo {
  waveNumber: number;
  enemies: Array<{
    unitRef: string;
    count: number;
    name: string;
    health: number;
    damage: number;
    speed: number;
    icon: string;
  }>;
  delay: number;
  interval: number;
  totalEnemies: number;
}

export class WavePreview {
  private container: HTMLElement | null = null;
  private onStart?: () => void;

  show(waveInfo: WaveInfo, onStart: () => void): void {
    this.onStart = onStart;

    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'wave-preview-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0,0,0,0.85);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 9999;
      font-family: Arial;
    `;

    overlay.innerHTML = `
      <div style="
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 3px solid #f44336;
        border-radius: 12px;
        padding: 30px;
        max-width: 600px;
        width: 90%;
        box-shadow: 0 0 30px rgba(244,67,54,0.5);
      ">
        <!-- Wave Header -->
        <div style="text-align: center; margin-bottom: 25px;">
          <div style="font-size: 48px; color: #f44336; font-weight: bold; text-shadow: 0 0 20px rgba(244,67,54,0.8);">
            ⚔️ WAVE ${waveInfo.waveNumber}
          </div>
          <div style="font-size: 18px; color: #aaa; margin-top: 10px;">
            Chuẩn bị đối đầu với ${waveInfo.totalEnemies} kẻ địch!
          </div>
        </div>

        <!-- Enemy List -->
        <div style="
          background: rgba(0,0,0,0.4);
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 20px;
          max-height: 400px;
          overflow-y: auto;
        ">
          <h3 style="color: #4fc3f7; margin: 0 0 15px 0; font-size: 18px;">
            👾 Danh sách quái vật:
          </h3>
          
          ${waveInfo.enemies.map(enemy => `
            <div style="
              background: rgba(244,67,54,0.2);
              border: 2px solid #f44336;
              border-radius: 8px;
              padding: 15px;
              margin-bottom: 12px;
            ">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span style="font-size: 32px;">${enemy.icon}</span>
                  <div>
                    <div style="color: white; font-size: 16px; font-weight: bold;">${enemy.name}</div>
                    <div style="color: #aaa; font-size: 12px;">${enemy.unitRef}</div>
                  </div>
                </div>
                <div style="
                  background: #f44336;
                  color: white;
                  padding: 8px 16px;
                  border-radius: 20px;
                  font-size: 18px;
                  font-weight: bold;
                ">
                  x${enemy.count}
                </div>
              </div>
              
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; font-size: 13px;">
                <div style="background: rgba(0,0,0,0.3); padding: 8px; border-radius: 4px; text-align: center;">
                  <div style="color: #4fc3f7; margin-bottom: 3px;">❤️ HP</div>
                  <div style="color: white; font-weight: bold;">${enemy.health}</div>
                </div>
                <div style="background: rgba(0,0,0,0.3); padding: 8px; border-radius: 4px; text-align: center;">
                  <div style="color: #f44336; margin-bottom: 3px;">⚔️ DMG</div>
                  <div style="color: white; font-weight: bold;">${enemy.damage}</div>
                </div>
                <div style="background: rgba(0,0,0,0.3); padding: 8px; border-radius: 4px; text-align: center;">
                  <div style="color: #4caf50; margin-bottom: 3px;">⚡ SPD</div>
                  <div style="color: white; font-weight: bold;">${enemy.speed.toFixed(1)}</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Wave Timing -->
        <div style="
          background: rgba(79,195,247,0.2);
          border: 1px solid #4fc3f7;
          border-radius: 6px;
          padding: 12px;
          margin-bottom: 20px;
          font-size: 13px;
          color: white;
        ">
          <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
            <span>⏱️ Delay trước khi bắt đầu:</span>
            <strong>${waveInfo.delay}s</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>🔄 Khoảng cách giữa các lần spawn:</span>
            <strong>${waveInfo.interval}s</strong>
          </div>
        </div>

        <!-- Start Button -->
        <button id="btn-start-wave" style="
          width: 100%;
          padding: 15px;
          background: linear-gradient(135deg, #4caf50 0%, #45a049 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 20px;
          font-weight: bold;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(76,175,80,0.4);
          transition: all 0.3s;
        " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
          ▶ BẮT ĐẦU WAVE!
        </button>
        
        <div style="text-align: center; margin-top: 15px; font-size: 12px; color: #666;">
          Nhấn ESC hoặc nút để bắt đầu
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    this.container = overlay;

    // Start button handler
    document.getElementById('btn-start-wave')?.addEventListener('click', () => {
      this.hide();
    });

    // ESC key handler
    const escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.hide();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  hide(): void {
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
      this.container = null;
    }
    
    if (this.onStart) {
      this.onStart();
      this.onStart = undefined;
    }
  }
}
