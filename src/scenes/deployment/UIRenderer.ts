// Render deployment UI panel

import { DefenderType } from './DeploymentTypes';

export class UIRenderer {
  /**
   * Render the deployment UI panel
   */
  static render(
    defenderTypes: DefenderType[],
    selectedType: DefenderType | null,
    onSelectType: (id: string) => void,
    onStart: () => void,
    onAutoPlace: () => void,
    onClear: () => void,
    onBack: () => void
  ): void {
    console.log('🎨 UIRenderer.render() CALLED');
    const uiContainer = document.getElementById('deployment-ui');
    if (!uiContainer) {
      console.error('❌ #deployment-ui NOT FOUND in DOM!');
      return;
    }
    console.log('✅ #deployment-ui found, rendering...');

    const totalPlaced = defenderTypes.reduce((sum, t) => sum + t.placed, 0);
    const totalNeeded = defenderTypes.reduce((sum, t) => sum + t.total, 0);
    const allPlaced = totalPlaced === totalNeeded;

    // Build rules text from Pattern Registry
    const rulesHTML = `
      🏹 <strong>Archer:</strong> Trong thành + 1 ô quanh<br/>
      🐴 <strong>Cavalry:</strong> Xa thành 1-2 ô (ngoài thành)<br/>
      ⚔️ <strong>Knight:</strong> Chỉ 1 ô quanh thành<br/>
      👑 <strong>Hero:</strong> Mọi nơi
    `;

    uiContainer.innerHTML = `
      <div style="padding: 15px; background: rgba(0,0,0,0.9); color: white; font-family: Arial;">
        <h3 style="color: #4fc3f7; margin: 0 0 10px 0;">🛡️ Đặt Quân</h3>
        
        ${!selectedType ? `
          <div style="padding: 10px; background: rgba(255,152,0,0.2); border: 2px solid #ff9800; border-radius: 4px; margin-bottom: 12px; font-size: 13px; text-align: center;">
            <strong>👆 Chọn loại lính để bắt đầu đặt quân</strong>
          </div>
        ` : `
          <div style="padding: 8px; background: rgba(255,235,59,0.2); border-left: 3px solid #ffeb3b; border-radius: 4px; margin-bottom: 12px; font-size: 12px;">
            <strong>Đang đặt:</strong> ${selectedType.icon} ${selectedType.name} (${selectedType.placed}/${selectedType.total})
          </div>
        `}
        
        <div style="padding: 8px; background: rgba(139,195,74,0.2); border-left: 3px solid #8bc34a; border-radius: 4px; margin-bottom: 12px; font-size: 12px;">
          <strong>Quy tắc đặt quân:</strong><br/>
          ${rulesHTML}
        </div>
        
        <div id="defender-list" style="max-height: 300px; overflow-y: auto; margin-bottom: 15px;">
          ${defenderTypes.map(type => `
            <div 
              data-type-id="${type.id}" 
              class="defender-item"
              style="
                padding: 10px;
                margin-bottom: 8px;
                background: ${selectedType?.id === type.id ? 'rgba(255,235,59,0.3)' : (type.placed === type.total ? 'rgba(76,175,80,0.3)' : 'rgba(255,255,255,0.1)')};
                border: 2px solid ${selectedType?.id === type.id ? '#ffeb3b' : (type.placed === type.total ? '#4caf50' : '#666')};
                border-radius: 4px;
                cursor: pointer;
                transition: all 0.2s;
              "
            >
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <strong>${type.icon} ${type.name}</strong>
                </div>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <span style="color: ${type.placed === type.total ? '#4caf50' : '#ff9800'}; font-weight: bold;">
                    ${type.placed} / ${type.total}
                  </span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
        
        <div style="padding: 8px; background: rgba(79,195,247,0.2); border-radius: 4px; margin-bottom: 10px; text-align: center;">
          <strong>Tổng: ${totalPlaced} / ${totalNeeded}</strong>
        </div>
        
        <button id="btn-start" ${!allPlaced ? 'disabled' : ''} style="width: 100%; padding: 12px; background: ${!allPlaced ? '#666' : '#4caf50'}; color: white; border: none; border-radius: 4px; cursor: ${!allPlaced ? 'not-allowed' : 'pointer'}; font-size: 16px; font-weight: bold; margin-bottom: 8px;">
          ${!allPlaced ? '⚠️ Đặt hết lính trước' : '▶ Bắt đầu!'}
        </button>
        
        <button id="btn-auto" style="width: 100%; padding: 8px; background: #ff9800; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; margin-bottom: 8px;">
          ⚡ Tự động đặt
        </button>
        
        <button id="btn-clear" style="width: 100%; padding: 8px; background: #f44336; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; margin-bottom: 8px;">
          🗑️ Xóa tất cả
        </button>
        
        <button id="btn-deployment-back" style="width: 100%; padding: 8px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">
          ← Quay lại
        </button>
      </div>
    `;

    // Attach event handlers
    document.querySelectorAll('.defender-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = (item as HTMLElement).dataset.typeId!;
        onSelectType(id);
      });
    });

    document.getElementById('btn-start')?.addEventListener('click', () => {
      if (allPlaced) onStart();
    });

    document.getElementById('btn-auto')?.addEventListener('click', onAutoPlace);
    document.getElementById('btn-clear')?.addEventListener('click', onClear);
    
    const backBtn = document.getElementById('btn-deployment-back');
    if (backBtn) {
      console.log('✅ Found btn-deployment-back element, attaching listener...');
      console.log('   Element:', backBtn);
      console.log('   Style:', backBtn.style.cssText);
      
      backBtn.addEventListener('click', (e) => {
        console.log('🔘 btn-deployment-back clicked in UIRenderer!');
        console.log('   Event:', e);
        e.stopPropagation();
        onBack();
      });
      
      // Test if element is clickable
      backBtn.addEventListener('mouseenter', () => {
        console.log('👆 Mouse entered btn-deployment-back');
      });
    } else {
      console.error('❌ btn-deployment-back element not found!');
    }
  }
}
