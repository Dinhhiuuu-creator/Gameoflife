document.addEventListener('DOMContentLoaded', () => {
  LifeOS.renderNavbar('quest-hub', '..');

  // Track active countdown timers in memory { questId: { remainingSec, running, intervalId } }
  const timers = {};

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderAll() {
    const db = LifeOS.loadDB();
    document.getElementById('qh-credits').textContent = `${db.character.credits} xu`;
    LifeOS.updateNavCredits(db.character.credits);

    // Populate campaign dropdown
    const campSelect = document.getElementById('q-campaign');
    campSelect.innerHTML = db.campaigns.map(c => `<option value="${c.id}">${c.title}</option>`).join('');

    // Render Quests
    const questsEl = document.getElementById('quests-list');
    if (db.quests.length === 0) {
      questsEl.innerHTML = `<div class="text-sm text-slate-500 text-center py-8">Chưa có nhiệm vụ nào. Hãy tạo một nhiệm vụ mới!</div>`;
    } else {
      questsEl.innerHTML = db.quests.map(q => {
        if (!timers[q.id]) {
          timers[q.id] = { remainingSec: q.durationMinutes * 60, running: false, intervalId: null };
        }
        const t = timers[q.id];
        const camp = db.campaigns.find(c => c.id === q.campaignId);
        const branchBadge = q.branch === 'health'
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : q.branch === 'social'
            ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';

        return `
          <div class="rounded-xl border p-4 transition ${q.completed ? 'bg-slate-900/40 border-slate-800/60 opacity-70' : 'bg-slate-900/80 border-slate-800'}">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div class="space-y-1.5 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[11px] uppercase font-bold px-2 py-0.5 rounded border ${branchBadge}">${q.branch}</span>
                  <span class="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">${q.type === 'daily' ? 'Daily' : 'Weekly'}</span>
                  <span class="text-[11px] text-amber-300 font-semibold">+${q.creditReward} xu • +${q.xpContribution}% Campaign</span>
                </div>
                <h3 class="text-base font-bold text-white ${q.completed ? 'line-through text-slate-400' : ''}">${q.title}</h3>
                <div class="text-xs text-slate-300">🎯 <strong>Mục tiêu:</strong> ${q.goal}</div>
                <div class="text-xs text-slate-400">💡 <strong>Mục đích:</strong> ${q.purpose}</div>
                ${camp ? `<div class="text-[11px] text-cyan-400">🏔️ Chiến dịch: ${camp.title}</div>` : ''}
              </div>

              <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div id="timer-display-${q.id}" class="font-mono text-xl font-bold ${t.running ? 'text-amber-400' : 'text-slate-200'}">
                  ${formatMMSS(t.remainingSec)}
                </div>
                ${!q.completed ? `
                  <div class="flex items-center gap-1.5">
                    <button data-action="toggle-timer" data-id="${q.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold ${t.running ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}">
                      ${t.running ? '⏸ Tạm dừng' : '▶ Bắt đầu'}
                    </button>
                    <button data-action="complete" data-id="${q.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950">
                      ✓ Hoàn thành
                    </button>
                    <button data-action="delete" data-id="${q.id}" title="Xóa" class="px-2 py-1.5 rounded-lg text-xs text-slate-500 hover:text-rose-400">✕</button>
                  </div>
                ` : `<span class="text-xs font-bold text-emerald-400">✓ Đã hoàn thành</span>`}
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Render Campaigns
    document.getElementById('campaigns-list').innerHTML = db.campaigns.map(c => {
      const barColor = c.branch === 'health' ? 'from-emerald-500 to-teal-400' : c.branch === 'social' ? 'from-violet-500 to-fuchsia-400' : 'from-cyan-500 to-blue-400';
      return `
        <div class="bg-slate-900/75 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div class="flex justify-between items-center text-[11px] text-slate-400 mb-1">
              <span class="uppercase font-semibold">${c.timeframe}</span>
              <span class="text-white font-bold">${c.progress}%</span>
            </div>
            <h3 class="text-sm font-bold text-white mb-1">${c.title}</h3>
            <p class="text-xs text-slate-400 mb-3">${c.description}</p>
          </div>
          <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r ${barColor} transition-all duration-500" style="width: ${c.progress}%"></div>
          </div>
        </div>
      `;
    }).join('');

    // Render Decisions
    document.getElementById('decisions-list').innerHTML = db.decisions.map(dec => `
      <div class="bg-slate-900/75 border border-slate-800 rounded-xl p-4">
        <div class="text-sm font-bold text-white mb-3">${dec.scenario}</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button data-dec-id="${dec.id}" data-choice="A" class="btn-decision text-left p-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition">
            <div class="text-xs font-bold text-emerald-300 mb-1">A: ${dec.optionA.label}</div>
            <div class="text-[11px] text-slate-300">${dec.optionA.summary}</div>
          </button>
          <button data-dec-id="${dec.id}" data-choice="B" class="btn-decision text-left p-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition">
            <div class="text-xs font-bold text-rose-300 mb-1">B: ${dec.optionB.label}</div>
            <div class="text-[11px] text-slate-300">${dec.optionB.summary}</div>
          </button>
        </div>
      </div>
    `).join('');

    // Render Rewards
    document.getElementById('rewards-list').innerHTML = db.rewards.map(r => `
      <button data-reward-id="${r.id}" class="btn-buy-reward text-left p-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 transition flex items-center justify-between gap-2">
        <div>
          <div class="text-xs font-bold text-white">${r.title}</div>
          <div class="text-[11px] text-slate-400">${r.category}</div>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold shrink-0">${r.cost} xu</span>
      </button>
    `).join('');

    const histEl = document.getElementById('reward-history');
    histEl.innerHTML = db.rewardHistory.length
      ? db.rewardHistory.map(h => `<div>• [${h.time}] Đã đổi: <strong class="text-slate-200">${h.title}</strong> (-${h.cost} xu)</div>`).join('')
      : `<div class="text-slate-500">Chưa có phần thưởng nào được đổi.</div>`;
  }

  // Event delegation for quests
  document.getElementById('quests-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'toggle-timer') {
      const t = timers[id];
      if (!t) return;
      if (t.running) {
        clearInterval(t.intervalId);
        t.running = false;
      } else {
        t.running = true;
        t.intervalId = setInterval(() => {
          if (t.remainingSec > 0) {
            t.remainingSec -= 1;
            const disp = document.getElementById(`timer-display-${id}`);
            if (disp) disp.textContent = formatMMSS(t.remainingSec);
          } else {
            clearInterval(t.intervalId);
            t.running = false;
            LifeOS.showToast('Hết giờ đếm ngược! Hãy xác nhận hoàn thành nhiệm vụ.', 'amber');
            renderAll();
          }
        }, 1000);
      }
      renderAll();
    } else if (action === 'complete') {
      const db = LifeOS.loadDB();
      const q = db.quests.find(x => x.id === id);
      if (!q || q.completed) return;
      if (timers[id] && timers[id].intervalId) clearInterval(timers[id].intervalId);
      q.completed = true;

      // Update credits, XP, branch stat, benchmark time, and campaign progress
      db.character.credits += q.creditReward;
      db.character.xp += q.xpContribution * 10;
      if (db.character.xp >= db.character.xpToNext) {
        db.character.level += 1;
        db.character.xp -= db.character.xpToNext;
      }
      db.benchmark.today.questsCompleted += 1;
      if (q.branch === 'mind') {
        db.benchmark.today.focusMinutes += q.durationMinutes;
        db.character.mindPower = LifeOS.clamp(db.character.mindPower + 3, 0, 100);
      } else if (q.branch === 'health') {
        db.benchmark.today.healthMinutes += q.durationMinutes;
        db.character.hp = LifeOS.clamp(db.character.hp + 4, 0, 100);
      } else if (q.branch === 'social') {
        db.benchmark.today.socialMinutes += q.durationMinutes;
        db.character.socialEnergy = LifeOS.clamp(db.character.socialEnergy + 4, 0, 100);
      }

      const camp = db.campaigns.find(c => c.id === q.campaignId);
      if (camp) camp.progress = LifeOS.clamp(camp.progress + q.xpContribution, 0, 100);

      LifeOS.addLog(db, `Hoàn thành "${q.title}" (+${q.creditReward} xu, +${q.durationMinutes} phút)`, 'win');
      LifeOS.saveDB(db);
      LifeOS.showToast(`Tuyệt vời! +${q.creditReward} xu & +${q.xpContribution}% chiến dịch`, 'emerald');
      renderAll();
    } else if (action === 'delete') {
      const db = LifeOS.loadDB();
      db.quests = db.quests.filter(x => x.id !== id);
      LifeOS.saveDB(db);
      renderAll();
    }
  });

  // New Quest form
  document.getElementById('form-new-quest').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = LifeOS.loadDB();
    const duration = parseInt(document.getElementById('q-duration').value, 10) || 30;
    const newQuest = {
      id: 'q-' + Date.now(),
      title: document.getElementById('q-title').value.trim(),
      type: document.getElementById('q-type').value,
      durationMinutes: duration,
      goal: document.getElementById('q-goal').value.trim(),
      purpose: document.getElementById('q-purpose').value.trim(),
      branch: document.getElementById('q-branch').value,
      campaignId: document.getElementById('q-campaign').value,
      xpContribution: Math.max(3, Math.round(duration / 6)),
      creditReward: Math.max(15, Math.round(duration * 0.9)),
      completed: false
    };
    db.quests.unshift(newQuest);
    LifeOS.addLog(db, `Tạo nhiệm vụ mới: "${newQuest.title}" (${duration} phút)`, 'info');
    LifeOS.saveDB(db);
    e.target.reset();
    document.getElementById('q-duration').value = 30;
    LifeOS.showToast('Đã thêm nhiệm vụ mới!', 'cyan');
    renderAll();
  });

  // Decision-Consequence clicks
  document.getElementById('decisions-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-decision');
    if (!btn) return;
    const db = LifeOS.loadDB();
    const dec = db.decisions.find(d => d.id === btn.dataset.decId);
    if (!dec) return;
    const opt = btn.dataset.choice === 'A' ? dec.optionA : dec.optionB;
    if (db.character.credits < opt.costCredits) {
      LifeOS.showToast('Không đủ Credits cho lựa chọn này!', 'rose');
      return;
    }
    db.character.hp = LifeOS.clamp(db.character.hp + opt.hpDelta, 0, 100);
    db.character.mindPower = LifeOS.clamp(db.character.mindPower + opt.mindDelta, 0, 100);
    db.character.fatigueRisk = LifeOS.clamp(db.character.fatigueRisk + opt.fatigueDelta, 0, 100);
    db.character.credits -= opt.costCredits;
    LifeOS.addLog(db, `Lựa chọn "${opt.label}": ${opt.summary}`, btn.dataset.choice === 'A' ? 'win' : 'alert');
    LifeOS.saveDB(db);
    LifeOS.showToast(`Đã xác nhận: ${opt.label}`, btn.dataset.choice === 'A' ? 'emerald' : 'amber');
    renderAll();
  });

  // Reward Store clicks
  document.getElementById('rewards-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-buy-reward');
    if (!btn) return;
    const safeChecked = document.getElementById('safe-rule-check').checked;
    if (!safeChecked) {
      LifeOS.showToast('Bạn phải xác nhận luật: Không gây hại cho bản thân và người khác!', 'rose');
      return;
    }
    const db = LifeOS.loadDB();
    const rew = db.rewards.find(r => r.id === btn.dataset.rewardId);
    if (!rew) return;
    if (db.character.credits < rew.cost) {
      LifeOS.showToast(`Thiếu ${rew.cost - db.character.credits} xu! Hãy hoàn thành thêm Quest.`, 'rose');
      return;
    }
    db.character.credits -= rew.cost;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    db.rewardHistory.unshift({ title: rew.title, cost: rew.cost, time: timeStr });
    LifeOS.addLog(db, `Đổi thưởng Guilt-Free: "${rew.title}" (-${rew.cost} xu)`, 'info');
    LifeOS.saveDB(db);
    LifeOS.showToast(`Tận hưởng phần thưởng: ${rew.title}!`, 'emerald');
    renderAll();
  });

  renderAll();
});
