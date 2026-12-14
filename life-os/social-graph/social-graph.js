document.addEventListener('DOMContentLoaded', () => {
  LifeOS.renderNavbar('social-graph', '..');

  const canvas = document.getElementById('social-canvas');
  const ctx = canvas.getContext('2d');

  let activeFilter = 'all';
  let selectedNodeId = 'soc-1';
  let draggingNode = null;
  let panX = 0, panY = 0;
  let isPanning = false;
  let lastMouse = { x: 0, y: 0 };

  const CLUSTER_LABELS = {
    family: { label: 'GIA ĐÌNH', x: -210, y: -195, color: 'rgba(56, 189, 248, 0.12)' },
    partner: { label: 'NGƯỜI YÊU', x: 210, y: -195, color: 'rgba(244, 63, 94, 0.10)' },
    friends: { label: 'BẠN BÈ', x: -210, y: 195, color: 'rgba(16, 185, 129, 0.10)' },
    strangers: { label: 'NGƯỜI LẠ / XÃ GIAO', x: 210, y: 195, color: 'rgba(139, 92, 246, 0.10)' }
  };

  const STATUS_COLORS = {
    center: '#06b6d4',
    green: '#10b981',
    yellow: '#f59e0b',
    red: '#f43f5e'
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function worldToScreen(wx, wy) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.width / 2 + panX + wx,
      y: rect.height / 2 + panY + wy
    };
  }

  function screenToWorld(sx, sy) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: sx - rect.width / 2 - panX,
      y: sy - rect.height / 2 - panY
    };
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    const db = LifeOS.loadDB();
    const nodes = db.socialGraph.nodes;
    const centerNode = nodes.find(n => n.id === 'me');

    // Draw 4 cluster quadrant zones
    Object.values(CLUSTER_LABELS).forEach(c => {
      const pos = worldToScreen(c.x, c.y);
      ctx.save();
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect(pos.x - 135, pos.y - 80, 270, 160, 18);
      ctx.fill();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, pos.x, pos.y - 56);
      ctx.restore();
    });

    const visibleNodes = nodes.filter(n => n.id === 'me' || activeFilter === 'all' || n.status === activeFilter);

    // Draw edges from Center ("BẠN") to each visible node
    if (centerNode) {
      const cPos = worldToScreen(centerNode.x, centerNode.y);
      visibleNodes.forEach(n => {
        if (n.id === 'me') return;
        const nPos = worldToScreen(n.x, n.y);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cPos.x, cPos.y);
        ctx.lineTo(nPos.x, nPos.y);
        ctx.strokeStyle = STATUS_COLORS[n.status] || '#64748b';
        ctx.lineWidth = n.id === selectedNodeId ? 3.5 : 2;
        if (n.status === 'red') ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Draw nodes
    visibleNodes.forEach(n => {
      const pos = worldToScreen(n.x, n.y);
      const isMe = n.id === 'me';
      const isSelected = n.id === selectedNodeId;
      const r = isMe ? 28 : 20;
      const color = STATUS_COLORS[n.status] || '#64748b';

      ctx.save();
      if (isSelected || isMe) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isMe ? '#083344' : '#0f172a';
      ctx.fill();
      ctx.lineWidth = isSelected ? 3.5 : 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();

      // Label
      ctx.fillStyle = '#f8fafc';
      ctx.font = isMe ? 'bold 12px Inter, sans-serif' : '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.name, pos.x, pos.y + r + 15);
    });
  }

  function findNodeAt(sx, sy) {
    const db = LifeOS.loadDB();
    const w = screenToWorld(sx, sy);
    return db.socialGraph.nodes.find(n => {
      if (n.id !== 'me' && activeFilter !== 'all' && n.status !== activeFilter) return false;
      const r = n.id === 'me' ? 28 : 22;
      const dx = n.x - w.x;
      const dy = n.y - w.y;
      return dx * dx + dy * dy <= r * r;
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const hit = findNodeAt(sx, sy);
    if (hit) {
      draggingNode = hit.id;
      selectedNodeId = hit.id;
      renderProfile();
      draw();
    } else {
      isPanning = true;
    }
    lastMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('pointermove', (e) => {
    if (!draggingNode && !isPanning) return;
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    lastMouse = { x: e.clientX, y: e.clientY };

    if (draggingNode) {
      const db = LifeOS.loadDB();
      const node = db.socialGraph.nodes.find(n => n.id === draggingNode);
      if (node && node.id !== 'me') {
        node.x += dx;
        node.y += dy;
        LifeOS.saveDB(db);
      }
    } else if (isPanning) {
      panX += dx;
      panY += dy;
    }
    draw();
  });

  window.addEventListener('pointerup', () => {
    draggingNode = null;
    isPanning = false;
  });

  function renderProfile() {
    const db = LifeOS.loadDB();
    const node = db.socialGraph.nodes.find(n => n.id === selectedNodeId);
    const panel = document.getElementById('profile-panel');
    if (!node) return;

    const clusterMap = {
      center: 'Trung tâm',
      family: 'Gia đình',
      friends: 'Bạn bè',
      partner: 'Người yêu',
      strangers: 'Người lạ / Xã giao'
    };

    const statusBadge = node.status === 'green'
      ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">🟢 Xanh • Tin cậy</span>'
      : node.status === 'yellow'
        ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">🟡 Vàng • Xã giao</span>'
        : node.status === 'red'
          ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">🔴 Đỏ • Cần giữ ranh giới</span>'
          : '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">🛡️ Nhân vật chính</span>';

    panel.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="text-xs text-slate-400">${clusterMap[node.cluster] || ''} • ${node.role || ''}</div>
            <h2 class="text-xl font-bold text-white mt-0.5">${node.name}</h2>
          </div>
          ${statusBadge}
        </div>

        <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
          <div><strong class="text-slate-300">Tính cách:</strong> <span class="text-slate-400">${node.personality || 'Chưa ghi chú'}</span></div>
          <div><strong class="text-amber-300">Lưu ý khi giao tiếp:</strong> <span class="text-slate-300">${node.notes || 'Chưa có lưu ý'}</span></div>
        </div>

        ${node.id !== 'me' ? `
          <div>
            <label class="block text-xs text-slate-400 mb-1.5">Đổi trạng thái đường kết nối:</label>
            <div class="grid grid-cols-3 gap-2">
              <button data-set-status="green" class="py-1.5 rounded-lg text-xs font-semibold border ${node.status === 'green' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'}">🟢 Xanh</button>
              <button data-set-status="yellow" class="py-1.5 rounded-lg text-xs font-semibold border ${node.status === 'yellow' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-700 text-slate-400'}">🟡 Vàng</button>
              <button data-set-status="red" class="py-1.5 rounded-lg text-xs font-semibold border ${node.status === 'red' ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-slate-900 border-slate-700 text-slate-400'}">🔴 Đỏ</button>
            </div>
          </div>

          <div>
            <div class="text-xs font-bold text-slate-300 mb-2">🕒 Lịch sử tương tác gần nhất:</div>
            <div class="space-y-1.5 max-h-36 overflow-y-auto mb-3">
              ${(node.interactions && node.interactions.length)
                ? node.interactions.map(it => `<div class="text-xs bg-slate-900/60 border border-slate-800 rounded-lg p-2"><span class="text-slate-500 font-mono">[${it.date}]</span> <span class="text-slate-300">${it.note}</span></div>`).join('')
                : '<div class="text-xs text-slate-500">Chưa có lịch sử tương tác.</div>'
              }
            </div>
            <form id="form-interaction" class="flex gap-2">
              <input id="input-interaction" type="text" required placeholder="Ghi lại lần tương tác mới..." class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500" />
              <button type="submit" class="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-slate-950 font-bold text-xs">Lưu</button>
            </form>
          </div>

          <div class="pt-2 border-t border-slate-800 flex justify-end">
            <button id="btn-delete-node" class="text-xs text-slate-500 hover:text-rose-400">✕ Xóa kết nối này</button>
          </div>
        ` : `<div class="text-xs text-cyan-400">Đây là node trung tâm đại diện cho bạn trong hệ sinh thái Life OS.</div>`}
      </div>
    `;

    // Attach handlers
    panel.querySelectorAll('button[data-set-status]').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = LifeOS.loadDB();
        const target = current.socialGraph.nodes.find(x => x.id === selectedNodeId);
        if (!target) return;
        target.status = btn.dataset.setStatus;
        LifeOS.addLog(current, `Đổi trạng thái quan hệ "${target.name}" sang ${target.status}`, 'info');
        LifeOS.saveDB(current);
        renderProfile();
        draw();
      });
    });

    const formInt = document.getElementById('form-interaction');
    if (formInt) {
      formInt.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('input-interaction').value.trim();
        if (!text) return;
        const current = LifeOS.loadDB();
        const target = current.socialGraph.nodes.find(x => x.id === selectedNodeId);
        const dateStr = new Date().toLocaleDateString('vi-VN');
        target.interactions.unshift({ date: dateStr, note: text });
        if (target.status === 'green') {
          current.character.socialEnergy = LifeOS.clamp(current.character.socialEnergy + 3, 0, 100);
        } else if (target.status === 'red') {
          current.character.socialEnergy = LifeOS.clamp(current.character.socialEnergy - 4, 0, 100);
        }
        LifeOS.addLog(current, `Tương tác với "${target.name}": ${text}`, target.status === 'red' ? 'alert' : 'win');
        LifeOS.saveDB(current);
        LifeOS.showToast('Đã ghi nhận tương tác mới!', 'emerald');
        renderProfile();
      });
    }

    const delBtn = document.getElementById('btn-delete-node');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!confirm(`Xóa "${node.name}" khỏi sơ đồ?`)) return;
        const current = LifeOS.loadDB();
        current.socialGraph.nodes = current.socialGraph.nodes.filter(x => x.id !== selectedNodeId);
        LifeOS.saveDB(current);
        selectedNodeId = 'me';
        renderProfile();
        draw();
      });
    }
  }

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('bg-violet-500/20', 'text-violet-200', 'border', 'border-violet-500/40');
        b.classList.add('bg-slate-800', 'text-slate-300');
      });
      btn.classList.remove('bg-slate-800', 'text-slate-300');
      btn.classList.add('bg-violet-500/20', 'text-violet-200', 'border', 'border-violet-500/40');
      draw();
    });
  });

  // Add person toggle
  const addPanel = document.getElementById('add-person-panel');
  document.getElementById('btn-toggle-add').addEventListener('click', () => addPanel.classList.toggle('hidden'));
  document.getElementById('btn-cancel-add').addEventListener('click', () => addPanel.classList.add('hidden'));

  document.getElementById('form-add-person').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = LifeOS.loadDB();
    const cluster = document.getElementById('p-cluster').value;
    const base = CLUSTER_LABELS[cluster] || { x: 180, y: 150 };
    const jitterX = (Math.random() - 0.5) * 120;
    const jitterY = (Math.random() - 0.5) * 80;

    const newNode = {
      id: 'soc-' + Date.now(),
      name: document.getElementById('p-name').value.trim(),
      cluster,
      status: document.getElementById('p-status').value,
      role: document.getElementById('p-role').value.trim() || 'Kết nối mới',
      personality: document.getElementById('p-personality').value.trim(),
      notes: document.getElementById('p-notes').value.trim(),
      x: base.x + jitterX,
      y: base.y + jitterY,
      interactions: []
    };
    db.socialGraph.nodes.push(newNode);
    LifeOS.addLog(db, `Thêm mối quan hệ mới: "${newNode.name}"`, 'info');
    LifeOS.saveDB(db);
    selectedNodeId = newNode.id;
    e.target.reset();
    addPanel.classList.add('hidden');
    LifeOS.showToast(`Đã thêm "${newNode.name}" vào sơ đồ!`, 'emerald');
    renderProfile();
    draw();
  });

  document.getElementById('btn-recenter').addEventListener('click', () => {
    panX = 0;
    panY = 0;
    draw();
  });

  window.addEventListener('resize', () => {
    resizeCanvas();
    draw();
  });

  resizeCanvas();
  renderProfile();
  draw();
});
