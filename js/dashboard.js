document.addEventListener('DOMContentLoaded', () => {
  LifeOS.renderNavbar('dashboard', '.');

  function formatHours(mins) {
    return (mins / 60).toFixed(1).replace('.0', '') + 'h';
  }

  function render() {
    const db = LifeOS.loadDB();
    const season = db.seasons.find(s => s.id === db.character.currentSeasonId) || db.seasons[0];

    // Season selector
    const select = document.getElementById('season-select');
    select.innerHTML = db.seasons.map(s =>
      `<option value="${s.id}" ${s.id === season.id ? 'selected' : ''}>${s.name}</option>`
    ).join('');

    document.getElementById('char-title').textContent = season.title;
    document.getElementById('season-desc').textContent = season.description;
    document.getElementById('char-level').textContent = db.character.level;
    document.getElementById('char-xp').textContent = `${db.character.xp}/${db.character.xpToNext}`;

    // Core 3 stats
    document.getElementById('stat-hp').textContent = db.character.hp;
    document.getElementById('bar-hp').style.width = `${db.character.hp}%`;
    document.getElementById('target-health').textContent = `Mục tiêu: ${season.targets.health}%`;

    document.getElementById('stat-mind').textContent = db.character.mindPower;
    document.getElementById('bar-mind').style.width = `${db.character.mindPower}%`;
    document.getElementById('target-mind').textContent = `Mục tiêu: ${season.targets.mind}%`;

    document.getElementById('stat-social').textContent = db.character.socialEnergy;
    document.getElementById('bar-social').style.width = `${db.character.socialEnergy}%`;
    document.getElementById('target-social').textContent = `Mục tiêu: ${season.targets.social}%`;

    document.getElementById('stat-fatigue').textContent = `${db.character.fatigueRisk}%`;
    document.getElementById('stat-credits').textContent = `${db.character.credits} xu`;
    LifeOS.updateNavCredits(db.character.credits);

    // Yesterday Benchmark
    const b = db.benchmark;
    const rows = [
      { label: 'Tập trung sâu (Trí lực)', today: b.today.focusMinutes, yest: b.yesterday.focusMinutes, unit: 'time' },
      { label: 'Rèn luyện Sức khỏe', today: b.today.healthMinutes, yest: b.yesterday.healthMinutes, unit: 'time' },
      { label: 'Kết nối Mối quan hệ', today: b.today.socialMinutes, yest: b.yesterday.socialMinutes, unit: 'time' },
      { label: 'Nhiệm vụ hoàn thành', today: b.today.questsCompleted, yest: b.yesterday.questsCompleted, unit: 'count' }
    ];

    document.getElementById('benchmark-list').innerHTML = rows.map(r => {
      const won = r.today >= r.yest;
      const tVal = r.unit === 'time' ? formatHours(r.today) : r.today;
      const yVal = r.unit === 'time' ? formatHours(r.yest) : r.yest;
      return `
        <div class="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2.5">
          <div>
            <div class="text-xs font-medium text-slate-200">${r.label}</div>
            <div class="text-[11px] text-slate-400">Hôm qua: ${yVal} → Hôm nay: <strong class="text-white">${tVal}</strong></div>
          </div>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            won ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
          }">
            ${won ? '🏆 Thắng bản cũ' : '⏳ Cần bứt phá'}
          </span>
        </div>
      `;
    }).join('');

    const totalMins = b.today.focusMinutes + b.today.healthMinutes + b.today.socialMinutes;
    document.getElementById('total-time-today').textContent = `${(totalMins / 60).toFixed(1)} giờ (${totalMins} phút)`;

    // Route Previews
    const pendingQuests = db.quests.filter(q => !q.completed).length;
    document.getElementById('preview-quest').innerHTML =
      `Đang có <strong class="text-amber-300">${pendingQuests} nhiệm vụ</strong> ngắn hạn & <strong class="text-amber-300">${db.campaigns.length} chiến dịch</strong> dài hạn.`;

    const alerts = Object.values(db.bioTracker.bodyParts).filter(p => p.status !== 'normal');
    document.getElementById('preview-bio').innerHTML =
      `Cảnh báo cơ thể: <strong class="text-rose-400">${alerts.length} vùng</strong> • Stress: <strong class="text-cyan-300">${db.bioTracker.stressLevel}%</strong> • ${db.bioTracker.weightKg}kg`;

    const nodes = db.socialGraph.nodes.filter(n => n.id !== 'me');
    const greens = nodes.filter(n => n.status === 'green').length;
    const reds = nodes.filter(n => n.status === 'red').length;
    document.getElementById('preview-social').innerHTML =
      `Tổng <strong class="text-violet-300">${nodes.length} kết nối</strong> (<span class="text-emerald-400">${greens} Xanh</span>, <span class="text-rose-400">${reds} Đỏ</span>)`;

    // Activity log
    document.getElementById('activity-log').innerHTML = db.activityLog.map(item => {
      const badge = item.type === 'win' ? 'text-emerald-400' : item.type === 'alert' ? 'text-rose-400' : 'text-cyan-400';
      return `
        <div class="flex items-start gap-2.5 text-xs bg-slate-900/60 border border-slate-800/80 rounded-lg p-2.5">
          <span class="font-mono text-slate-500 shrink-0">[${item.time}]</span>
          <span class="${badge}">${item.text}</span>
        </div>
      `;
    }).join('');

    // Quick Decision
    const dec = db.decisions[0];
    if (dec) {
      document.getElementById('quick-decision').innerHTML = `
        <div class="text-sm font-semibold text-slate-200 mb-3">${dec.scenario}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button data-choice="A" class="btn-quick-dec text-left p-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition">
            <div class="text-xs font-bold text-emerald-300 mb-1">Lựa chọn A: ${dec.optionA.label}</div>
            <div class="text-[11px] text-slate-300">${dec.optionA.summary}</div>
          </button>
          <button data-choice="B" class="btn-quick-dec text-left p-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition">
            <div class="text-xs font-bold text-rose-300 mb-1">Lựa chọn B: ${dec.optionB.label}</div>
            <div class="text-[11px] text-slate-300">${dec.optionB.summary}</div>
          </button>
        </div>
      `;

      document.querySelectorAll('.btn-quick-dec').forEach(btn => {
        btn.addEventListener('click', () => {
          const opt = btn.dataset.choice === 'A' ? dec.optionA : dec.optionB;
          const current = LifeOS.loadDB();
          current.character.hp = LifeOS.clamp(current.character.hp + opt.hpDelta, 0, 100);
          current.character.mindPower = LifeOS.clamp(current.character.mindPower + opt.mindDelta, 0, 100);
          current.character.fatigueRisk = LifeOS.clamp(current.character.fatigueRisk + opt.fatigueDelta, 0, 100);
          current.character.credits = Math.max(0, current.character.credits - opt.costCredits);
          LifeOS.addLog(current, `Quyết định "${opt.label}": ${opt.summary}`, btn.dataset.choice === 'A' ? 'win' : 'alert');
          LifeOS.saveDB(current);
          LifeOS.showToast(`Đã áp dụng: ${opt.label}`, btn.dataset.choice === 'A' ? 'emerald' : 'rose');
          render();
        });
      });
    }
  }

  document.getElementById('season-select').addEventListener('change', (e) => {
    const db = LifeOS.loadDB();
    db.character.currentSeasonId = e.target.value;
    const s = db.seasons.find(x => x.id === e.target.value);
    LifeOS.addLog(db, `Chuyển sang Season: ${s.name} (${s.title})`, 'info');
    LifeOS.saveDB(db);
    LifeOS.showToast(`Đã chuyển giai đoạn: ${s.title}`, 'cyan');
    render();
  });

  document.getElementById('btn-reset-demo').addEventListener('click', () => {
    if (confirm('Bạn có chắc muốn khôi phục toàn bộ dữ liệu mẫu Life OS?')) {
      LifeOS.resetDB();
      LifeOS.showToast('Đã khôi phục dữ liệu mẫu!', 'cyan');
      render();
    }
  });

  render();
});
