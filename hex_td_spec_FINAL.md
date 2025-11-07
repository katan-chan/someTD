# GAME THỦ THÀNH LỤC GIÁC — BẢN CHUẨN CUỐI (NO‑CODE, AI‑FRIENDLY)

> Bản này gộp toàn bộ nội dung đã chốt và **đơn giản hóa để triển khai thực tế**:
> - **Một cấp lưới lục giác (ô “atomic”, cạnh a/3^n)**.
> - **Labeling → gom node** cho pathfinding (không dùng gateway/ảo).
> - **ECS nhẹ + Event Bus (1 hàng đợi trì hoãn)**.
> - **Tick cố định 60/s**; **flow field** cho di chuyển (không A* per unit).
> - **JSON đơn giản**: `catalog.json`, `map.json`, `save.json` (không DB, không CI/CD).

---

## PHẦN I — MÔ TẢ BÀI TOÁN, Ý TƯỞNG GAME, BỐI CẢNH

### 1) High‑concept
- **Thể loại:** Thủ thành/lập trận trên **lưới lục giác**.
- **Mục tiêu:** Giữ vững qua N đợt **hoặc** tiêu diệt Boss (thắng sớm).
- **Thất bại:** Thành chính (Keep) bị phá.

### 2) Câu chuyện & tông
- **Bối cảnh:** Chỉ Huy bảo vệ thành lũy trước làn sóng quái; **Hero** là nhạc trưởng nhịp trận.
- **Tông:** Rõ ràng, dễ đọc; hiệu ứng gọn; âm thanh báo đợt, stun, đổi pha boss.

### 3) Trụ cột trải nghiệm
1. **Địa chiến lục giác**: ring, cổ chai, góc bắn, đường vòng nhanh–chậm.
2. **Rủi ro–phần thưởng**: có thể **rush Boss**; Boss có **khiên góc** và viện binh.
3. **Nocode/data‑driven**: nội dung do dữ liệu; Editor kiểm định & mô phỏng.

### 4) Vòng lặp người chơi
Chọn/thiết kế map → đặt quân/kiến trúc → chơi (ra lệnh Hero/kỹ năng) → thắng/thua → xem KPI/điều chỉnh.

### 5) Nội dung demo
- **Hero – Quân Sư Lục Giác**:  
  *Hex Command* (6s, +20% AS, +10% MS, radius 2, CD 12s);  
  *Break Formation* (3s, slow 30% + stun 0.5s, radius 2, CD 25s).
- **Lính – Kỵ Binh Nhẹ**: nhanh, *Charge* tăng sát thương cú đầu (đà ≥ 3 ô).
- **Mob – Cẩu Vương**: runner, rẽ nhánh khi bị slow ≥ 40%.
- **Boss – Tổng Trấn Tam Giác**: khiên góc quay; pha mỗi −20% HP; gọi 2 elite/15s hoặc khi Hero ≤ 3 ô.

---

## PHẦN II — CẤU TRÚC & THUẬT TOÁN (TỪ MÔI TRƯỜNG → ECS → AI)

### 6) Môi trường & Ô lưới
- **Lưới atomic duy nhất**; biên bản đồ là hình lục giác lớn bán kính `radius`.
- **Ô (Tile) — trường dữ liệu chuẩn**  
  `pos{q,r}`, `terrain`, `passable`, `moveCost≥1`, `structureId|null`, `unitRefs[]`, `tileEffects[]`.
- **Labeling footprint**: ô thuộc kiến trúc gán `structureId`; không tạo lưới phụ.

### 7) Đồ thị & Pathfinding (gom node, KHÔNG gateway)
- **Nút:** `TileNode` (ô passable), `SuperNode` (tập ô có cùng `structureId`).  
- **Cạnh:**  
  - **Tile–Tile:** giữa láng giềng 6 hướng passable.  
  - **Super–Tile:** giữa **SuperNode** và **mọi Tile** ở **vành ngoài** footprint có **khoảng cách hex = 1**.
- **Trọng số (định nghĩa CHẶT):**  
  - `w(Super, Tile) = moveCost(Tile)`  
  - `w(Tile_i, Tile_j) = (moveCost_i + moveCost_j)/2`
- **Không có Super–Super**. Nếu muốn “hành lang”, level designer phải tạo **Tile passable** thật.
- **Cập nhật cục bộ:** đặt/gỡ kiến trúc → cập nhật biên footprint liên quan.

### 8) Di chuyển hiệu quả: **Flow Field** (không A* per unit)
- **Precompute theo thay đổi bản đồ:** chạy **multi‑source Dijkstra** (đảo chiều) từ tất cả goals → bảng **d(Tile)**.
- **Bước di chuyển (mỗi tick, cho mỗi unit):**  
  1) Chọn neighbor \(n^*\) có **d nhỏ nhất**.  
  2) Nếu \(n^*\) chưa đầy (xem mục 9) → move vào.  
  3) Nếu đầy → **fan‑out** sang neighbor có **d ≤ d(n^*) + Δ** (ví dụ Δ=1).  
  4) Không còn hợp lệ → **wait**.  
  *Vị trí render là float trong ô (steering nhẹ), **không** đổi logic.*

### 9) Xếp chồng (Stacking) & Dung lượng (Capacity)
- **Soft‑stacking có dung lượng:** `capacityPerTile = K` (gợi ý 6).  
- Kiểm tra **đặt chỗ** theo tick để tránh race; **KHÔNG đổi trọng số đồ thị** theo congestion.

### 10) ECS nhẹ & Event Bus (1 hàng đợi)
- **Entity:** `id`, `type`, `components{kind→component}` (không trùng kind).
- **Component chuẩn:** Transform, Stats, Faction, Skills, AI, Structure, StatusEffects.
- **System (thứ tự chạy cố định):** 1) Spawn → 2) AI → 3) Movement → 4) Combat → 5) Effects → 6) Cleanup.
- **Event:** **1 queue `Q_defer`**. Cuối tick N, **ghi** sự kiện logic vào `Q_defer`; đầu tick N+1 (trước Spawn) **EventProcessor** áp dụng hết. UI đọc log bản sao, không ảnh hưởng logic.

### 11) Combat, Skills, Effects (luật lõi)
- **Tick:** 60/s.  
- **Sát thương:** `damage − armor` (tối thiểu 1).  
- **Stun:** chặn move/attack theo thời lượng.  
- **Slow:** giảm moveSpeed, **trần 60%**.  
- **Ưu tiên mục tiêu mặc định:** gần **goal** > gần **ta** > HP thấp.  
- **Skill:** `name`, `targetType(self|unit|tile|none)`, `cooldown`, `radius?`, `effects[]`.  
- **Effect:** `effect(damage|heal|buff|debuff|stun|slow|...)`, `amount/percent`, `duration`, `stacks?`, `maxStacks?`.

### 12) AI hành vi (data vs code)
- **Data (JSON)** cung cấp **tham số** & **tên behavior**.  
- **Code (Systems)** cài đặt thuật toán: reroute khi `slow ≥ threshold`, khiên góc boss, v.v.
- Ví dụ JSON:  
  `{"ai":{"behavior":"runner","params":{"slow_threshold":0.4,"reroute_margin":0.15}}}`

### 13) Boss “Tổng Trấn Tam Giác”
- **Pha:** mỗi khi HP qua mốc `[0.8, 0.6, 0.4, 0.2]`.  
- **Khiên góc quay:** chỉ nhận sát thương từ **2 hướng mở**; `rotateSpeed = 60°/s`.  
- **Rally:** gọi 2 elite mỗi 15s **hoặc** khi Hero ≤ 3 ô.

### 14) Validate nhanh khi đặt/gỡ
- **Một lần BFS/Dijkstra từ tất cả goals** trên lưới sau cập nhật.  
- Map hợp lệ nếu **mọi spawn** ∈ ReachableFromGoals.  
- Có thể debounce và chạy trong Web Worker.

---

## PHẦN III — DỮ LIỆU (JSON), SCENE, UI/UX

### 15) JSON tối giản
- **catalog.json** (định nghĩa):  
  - **Units:** `id`, `displayName`, `tags`, `base{hp,armor?,moveSpeed,attackDamage,attackSpeed,attackRange}`, `ai?{behavior,params}`, `skills?[]`  
  - **Structures:** `id`, `displayName`, `category`, `blocks?` *(footprint nằm trong map)*  
  - **Skills:** `id`, `name`, `targetType`, `cooldown`, `radius?`, `effects[]`
- **map.json** (thể hiện & kịch bản):  
  - `grid.radius`  
  - `tiles[]` (như mục 6)  
  - `structures[]`: `{id, ref, cells[]}` *(cells là danh sách ô footprint)*  
  - `spawnPoints[]`, `goalPoints[]`  
  - `playerUnits[]`: `{ref, pos, count?}`  
  - `waves[]`: `{time, groups:[{ref,count,interval,spawn}], boss?}`
- **save.json** (trạng thái): `rngSeed`, `time`, `entities[]` (hp, pos, effects, cooldowns, …), `wavesState`.

### 16) Scene
- **Editor**: vẽ/đặt terrain/structure/unit/spawn/goal; **Validate** (1 BFS); **Simulate** nhiều lần (x2/x4) → KPI; **Import/Export** JSON.
- **Runtime**: nạp Catalog+Map (hoặc Save); HUD (đợt, còn lại, HP boss, CD kỹ năng, log); điều khiển pause/speed/cast; **Save** JSON.

### 17) UI/UX
- **Overlay:** lưới, đường đi (từ flow field), heatmap moveCost, footprint kiến trúc.  
- **HUD:** đợt hiện tại/tiếp theo, số địch còn lại, HP boss, CD kỹ năng, log sự kiện.  
- **Truy cập:** high‑contrast preset; phím tắt (pause, speed, skills).

### 18) Telemetry & cân bằng
- KPI: **TTD** mỗi wave, **Leak rate**, **Total DPS vào boss**, **ms/tick**, % unit “wait”.  
- Quy trình: đặt mục tiêu wave → Simulate 20 lần → chỉnh chỉ vài tham số (HP quái/interval/buff) — **không đụng luật lõi**.

---

## 19) Tiêu chí chấp nhận (tối thiểu để “chạy mượt”)
- **Flow field** chạy đúng (goals → d(Tile)), movement mỗi tick chỉ xem ≤6 neighbors + capacity, **không A*** per unit.  
- **Validate**: mỗi đặt/gỡ → 1 BFS/Dijkstra multi‑source; UI vẫn mượt (Worker + debounce).  
- **Event**: **1 queue defer**; on‑death spawn xuất hiện **đầu tick kế**.  
- **Combat/Effects**: deterministic cùng seed; **slow cap 60%**; hết hạn đúng tick.  
- **Hiệu năng mục tiêu**: 60 tick/s với ~150 đơn vị; tua x2/x4 **không đổi logic**.

---

## 20) Checklist triển khai nhanh
- [ ] `buildGraph` (Tile–Tile và Super–Tile theo mục 7; không Super–Super).  
- [ ] `computeFlowField(goals)` → d(Tile).  
- [ ] Movement tick: pick neighbor → capacity/fan‑out → wait (không đổi cost).  
- [ ] Place/remove structure → update tiles → **1 BFS** validate spawns.  
- [ ] Event: 1 `Q_defer`, process at tick start.  
- [ ] Telemetry: TTD, Leak, DPS boss, ms/tick, %wait.

---

### Phụ lục thuật ngữ
Ô atomic — ô nhỏ nhất; Labeling/structureId — nhãn footprint kiến trúc trên ô; SuperNode — nhóm ô cùng structureId; Flow field — bảng d(Tile) từ goals; Tick — 1/60 s; TTD/Leak — KPI cân bằng.
