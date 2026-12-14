/**
 * Life OS - Core Engine & Unified State Store
 * Manages:
 * 1. Yesterday Benchmark ("Bản thân ngày hôm qua")
 * 2. Time as Base Unit (Thời gian là đơn vị đo lường gốc)
 * 3. Character Arc / Seasons (Hình tượng nhân vật theo từng giai đoạn)
 * 4. Decision-Consequence Engine (Mô phỏng Lựa chọn & Hậu quả)
 * 5. Guilt-Free Reward Store (Cửa hàng Phần thưởng)
 * 6. Shared data for Quest Hub, 3D Bio Tracker, and Social Graph
 */

(function (global) {
  const STORAGE_KEY = 'life_os_unified_db_v1';

  const DEFAULT_DATA = {
    version: 1,
    character: {
      name: 'Player One',
      currentSeasonId: 'season-1',
      credits: 180,
      hp: 82,
      maxHp: 100,
      mindPower: 76, // Trí lực %
      socialEnergy: 74, // Mối quan hệ %
      fatigueRisk: 15, // Rủi ro mệt mỏi %
      level: 7,
      xp: 420,
      xpToNext: 600,
    },
    seasons: [
      {
        id: 'season-1',
        name: 'Giai đoạn Sinh viên năm cuối',
        title: 'Chiến binh Tốt nghiệp',
        targets: { health: 85, mind: 90, social: 75 },
        description: 'Hoàn thành đồ án, giữ thể lực ổn định và xây dựng mạng lưới cơ hội nghề nghiệp.'
      },
      {
        id: 'season-2',
        name: 'Giai đoạn Kỹ sư trẻ',
        title: 'Kiến trúc sư Tập sự',
        targets: { health: 80, mind: 95, social: 80 },
        description: 'Tích lũy 10.000 giờ chuyên môn sâu, cân bằng công việc và sức khỏe cột sống.'
      },
      {
        id: 'season-3',
        name: 'Giai đoạn Khởi nghiệp',
        title: 'Nhà sáng lập Bền bỉ',
        targets: { health: 90, mind: 95, social: 90 },
        description: 'Quản trị năng lượng đỉnh cao, mở rộng quan hệ chất lượng và ra quyết định sắc bén.'
      }
    ],
    benchmark: {
      yesterday: {
        focusMinutes: 180, // 3.0 tiếng
        healthMinutes: 45,
        socialMinutes: 30,
        questsCompleted: 3
      },
      today: {
        focusMinutes: 210, // 3.5 tiếng -> Thắng phiên bản cũ!
        healthMinutes: 40,
        socialMinutes: 35,
        questsCompleted: 3
      }
    },
    campaigns: [
      {
        id: 'camp-1',
        title: 'Làm chủ Full-Stack & Hệ thống AI',
        timeframe: '6 tháng - 1 năm',
        branch: 'mind',
        progress: 42,
        description: 'Xây dựng 3 dự án thực chiến và làm chủ kiến trúc hệ thống.'
      },
      {
        id: 'camp-2',
        title: 'Cơ thể Không Đau Mỏi & Thể lực Bền',
        timeframe: '1 năm',
        branch: 'health',
        progress: 58,
        description: 'Duy trì tập luyện 4 buổi/tuần, ngủ trước 23h30 và phục hồi vai gáy.'
      },
      {
        id: 'camp-3',
        title: 'Mạng lưới Quan hệ Chất lượng Cao',
        timeframe: '6 tháng',
        branch: 'social',
        progress: 35,
        description: 'Chăm sóc gia đình, nuôi dưỡng bạn bè tin cậy và giữ ranh giới với năng lượng độc hại.'
      }
    ],
    quests: [
      {
        id: 'q-1',
        title: 'Deep Work: Hoàn thiện module Core Engine',
        type: 'daily',
        durationMinutes: 45,
        goal: 'Viết xong logic tính điểm và lưu trữ JSON cho Life OS',
        purpose: 'Tạo vòng lặp phản hồi tức thì để duy trì động lực mỗi ngày',
        branch: 'mind',
        campaignId: 'camp-1',
        xpContribution: 8,
        creditReward: 40,
        completed: false
      },
      {
        id: 'q-2',
        title: 'Giãn cơ Vai Gáy & Cổ tay',
        type: 'daily',
        durationMinutes: 15,
        goal: 'Thực hiện 3 hiệp bài tập giãn cơ cổ, vai và cổ tay',
        purpose: 'Giảm đau mỏi do ngồi máy tính lâu, bảo vệ HP Sức khỏe',
        branch: 'health',
        campaignId: 'camp-2',
        xpContribution: 5,
        creditReward: 25,
        completed: false
      },
      {
        id: 'q-3',
        title: 'Gọi điện hỏi thăm Bố Mẹ',
        type: 'weekly',
        durationMinutes: 20,
        goal: 'Trò chuyện 20 phút không dùng điện thoại cho việc khác',
        purpose: 'Gia tăng kết nối Xanh với cụm Gia đình',
        branch: 'social',
        campaignId: 'camp-3',
        xpContribution: 6,
        creditReward: 30,
        completed: false
      }
    ],
    decisions: [
      {
        id: 'dec-1',
        scenario: 'Quản lý giấc ngủ tối nay',
        optionA: {
          label: 'Ngủ trước 23h30',
          hpDelta: 15,
          mindDelta: 20,
          fatigueDelta: -10,
          costCredits: 0,
          summary: '+15 HP Sức khỏe, +20% Hiệu suất trí lực ngày mai, Chi phí: 0 xu'
        },
        optionB: {
          label: 'Thức khuya lướt mạng đến 2h sáng',
          hpDelta: -25,
          mindDelta: -30,
          fatigueDelta: 25,
          costCredits: 0,
          summary: '-25 HP Sức khỏe, -30% Tập trung ngày mai, Tích lũy rủi ro mệt mỏi'
        }
      },
      {
        id: 'dec-2',
        scenario: 'Khi thấy mệt mỏi giữa buổi chiều',
        optionA: {
          label: 'Đi bộ 15 phút & uống đủ nước',
          hpDelta: 10,
          mindDelta: 12,
          fatigueDelta: -12,
          costCredits: 0,
          summary: '+10 HP Sức khỏe, +12% Trí lực, Giảm 12% rủi ro mệt mỏi'
        },
        optionB: {
          label: 'Uống trà sữa nhiều đường & ngồi ì',
          hpDelta: -8,
          mindDelta: -10,
          fatigueDelta: 15,
          costCredits: 15,
          summary: '-8 HP Sức khỏe, -10% Tập trung sau 1h, Tốn 15 Credits'
        }
      }
    ],
    rewards: [
      { id: 'rew-1', title: 'Chơi game giải trí (1 tiếng)', cost: 50, category: 'Giải trí', safeRule: true },
      { id: 'rew-2', title: 'Xem 1 tập phim yêu thích', cost: 40, category: 'Giải trí', safeRule: true },
      { id: 'rew-3', title: 'Ăn món ngon tự thưởng', cost: 80, category: 'Ẩm thực', safeRule: true },
      { id: 'rew-4', title: 'Đi chơi / Cafe cuối tuần', cost: 120, category: 'Trải nghiệm', safeRule: true }
    ],
    rewardHistory: [],
    bioTracker: {
      weightKg: 65.5,
      heightCm: 172,
      stressLevel: 32,
      mindNote: 'Tâm trí khá tỉnh táo, hơi căng nhẹ vào cuối giờ chiều.',
      metricsHistory: [
        { date: '08/12', weightKg: 66.2, heightCm: 172, stress: 45 },
        { date: '10/12', weightKg: 65.9, heightCm: 172, stress: 38 },
        { date: '12/12', weightKg: 65.7, heightCm: 172, stress: 35 },
        { date: '14/12', weightKg: 65.5, heightCm: 172, stress: 32 }
      ],
      bodyParts: {
        head: { name: 'Đầu & Não bộ', status: 'normal', note: 'Không đau đầu', recovery: 'Uống đủ 2L nước/ngày' },
        neck: { name: 'Cổ', status: 'warning', note: 'Hơi cứng cổ khi nhìn màn hình lâu', recovery: 'Xoay cổ nhẹ mỗi 45 phút' },
        shoulders: { name: 'Vai gáy', status: 'warning', note: 'Mỏi vai gáy bên phải', recovery: 'Chườm ấm 15 phút & giãn cơ' },
        chest: { name: 'Ngực & Hô hấp', status: 'normal', note: 'Nhịp thở ổn định', recovery: 'Hít thở sâu 5 phút sáng' },
        abdomen: { name: 'Bụng & Tiêu hóa', status: 'normal', note: 'Bình thường', recovery: 'Ăn đúng giờ, hạn chế đồ cay' },
        leftArm: { name: 'Tay trái', status: 'normal', note: 'Bình thường', recovery: '' },
        rightArm: { name: 'Tay phải', status: 'normal', note: 'Bình thường', recovery: '' },
        leftWrist: { name: 'Cổ tay trái', status: 'normal', note: 'Bình thường', recovery: '' },
        rightWrist: { name: 'Cổ tay phải', status: 'critical', note: 'Đau nhẹ cổ tay phải do dùng chuột nhiều', recovery: 'Đeo băng cổ tay, dùng kê tay công thái học' },
        hips: { name: 'Hông & Thắt lưng', status: 'normal', note: 'Ổn định', recovery: 'Đứng dậy đi lại mỗi giờ' },
        leftLeg: { name: 'Chân trái', status: 'normal', note: 'Bình thường', recovery: '' },
        rightLeg: { name: 'Chân phải', status: 'normal', note: 'Căng cơ nhẹ sau khi chạy bộ', recovery: 'Giãn cơ bắp chân 10 phút' }
      }
    },
    socialGraph: {
      nodes: [
        {
          id: 'me',
          name: 'BẠN (Trung tâm)',
          cluster: 'center',
          status: 'center',
          role: 'Nhân vật chính',
          personality: 'Chủ động, hướng mục tiêu, đang rèn luyện Life OS',
          notes: 'Luôn so sánh với bản thân ngày hôm qua.',
          x: 0,
          y: 0,
          interactions: []
        },
        {
          id: 'soc-1',
          name: 'Bố Mẹ',
          cluster: 'family',
          status: 'green',
          role: 'Gia đình',
          personality: 'Quan tâm, lo lắng cho sức khỏe và định hướng của bạn',
          notes: 'Nên gọi điện đều đặn mỗi tuần, chia sẻ ngắn gọn và tích cực.',
          x: -220,
          y: -150,
          interactions: [
            { date: '12/12/2026', note: 'Gọi điện hỏi thăm 20 phút, không khí rất ấm áp.' }
          ]
        },
        {
          id: 'soc-2',
          name: 'Minh Anh',
          cluster: 'partner',
          status: 'green',
          role: 'Người yêu',
          personality: 'Tinh tế, thích lắng nghe và chia sẻ kế hoạch tương lai',
          notes: 'Luôn ưu tiên lắng nghe cảm xúc trước khi đưa ra giải pháp.',
          x: 210,
          y: -140,
          interactions: [
            { date: '13/12/2026', note: 'Đi ăn tối và cùng lên kế hoạch cuối tuần.' }
          ]
        },
        {
          id: 'soc-3',
          name: 'Hoàng Nam',
          cluster: 'friends',
          status: 'green',
          role: 'Bạn thân đại học',
          personality: 'Hài hước, đáng tin cậy, cùng chí hướng công nghệ',
          notes: 'Có thể trao đổi thẳng thắn về kỹ thuật và dự án.',
          x: -230,
          y: 140,
          interactions: [
            { date: '11/12/2026', note: 'Cafe thảo luận ý tưởng hệ thống mới.' }
          ]
        },
        {
          id: 'soc-4',
          name: 'Anh Tuấn (Đồng nghiệp)',
          cluster: 'strangers',
          status: 'yellow',
          role: 'Xã giao / Công việc',
          personality: 'Lịch sự, thực tế, giao tiếp ở mức công việc',
          notes: 'Giữ giao tiếp chuyên nghiệp, rõ ràng deadline.',
          x: 220,
          y: 130,
          interactions: [
            { date: '10/12/2026', note: 'Trao đổi nhanh về tiến độ task.' }
          ]
        },
        {
          id: 'soc-5',
          name: 'Nhóm Bạn Cũ Hay Than Phiền',
          cluster: 'friends',
          status: 'red',
          role: 'Mối quan hệ cần giữ ranh giới',
          personality: 'Thường xuyên tiêu cực, hay rủ rê thức khuya vô bổ',
          notes: 'Hạn chế tiếp xúc sâu, từ chối khéo các buổi tụ tập quá khuya.',
          x: -110,
          y: 240,
          interactions: [
            { date: '05/12/2026', note: 'Từ chối kèo đi nhậu lúc 11h đêm để bảo vệ HP.' }
          ]
        }
      ]
    },
    activityLog: [
      { time: 'Hôm nay', text: 'Đạt 3.5h tập trung sâu — Vượt kỷ lục 3.0h ngày hôm qua!', type: 'win' },
      { time: 'Hôm nay', text: 'Cảnh báo 3D Bio: Cổ tay phải đang ở trạng thái Đỏ (cần phục hồi).', type: 'alert' }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = clone(DEFAULT_DATA);
        saveDB(fresh);
        return fresh;
      }
      return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to load LifeOS DB:', e);
      return clone(DEFAULT_DATA);
    }
  }

  function saveDB(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error('Failed to save LifeOS DB:', e);
    }
  }

  function resetDB() {
    const fresh = clone(DEFAULT_DATA);
    saveDB(fresh);
    return fresh;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function addLog(db, text, type = 'info') {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    db.activityLog.unshift({ time: `${hh}:${mm}`, text, type });
    if (db.activityLog.length > 30) db.activityLog.pop();
  }

  function showToast(message, tone = 'cyan') {
    let toast = document.getElementById('lifeos-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lifeos-toast';
      toast.className = 'lifeos-toast glass-card px-4 py-3 text-sm font-medium shadow-2xl flex items-center gap-2';
      document.body.appendChild(toast);
    }
    const colors = {
      cyan: 'border-cyan-500/50 text-cyan-200',
      emerald: 'border-emerald-500/50 text-emerald-200',
      amber: 'border-amber-500/50 text-amber-200',
      rose: 'border-rose-500/50 text-rose-200'
    };
    toast.className = `lifeos-toast glass-card px-4 py-3 text-sm font-medium shadow-2xl flex items-center gap-2 ${colors[tone] || colors.cyan}`;
    toast.innerHTML = `<span>⚡</span><span>${message}</span>`;
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function renderNavbar(activeRoute, basePath = '.') {
    const db = loadDB();
    const navEl = document.getElementById('lifeos-navbar');
    if (!navEl) return;

    const links = [
      { id: 'dashboard', label: 'Dashboard', href: `${basePath}/index.html`, icon: '🛡️' },
      { id: 'quest-hub', label: '1. Quest Hub', href: `${basePath}/quest-hub/index.html`, icon: '⚔️' },
      { id: 'bio-tracker', label: '2. 3D Bio Tracker', href: `${basePath}/bio-tracker/index.html`, icon: '🧬' },
      { id: 'social-graph', label: '3. Social Graph', href: `${basePath}/social-graph/index.html`, icon: '🕸️' }
    ];

    navEl.innerHTML = `
      <header class="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="${basePath}/index.html" class="flex items-center gap-2.5 group">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/20">
              L
            </div>
            <div>
              <div class="font-bold text-slate-100 tracking-tight leading-none">LIFE OS</div>
              <div class="text-[11px] text-cyan-400 font-medium">Hệ điều hành cuộc đời</div>
            </div>
          </a>

          <nav class="hidden md:flex items-center gap-1.5">
            ${links.map(l => {
              const active = l.id === activeRoute;
              return `<a href="${l.href}" class="px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                active
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }"><span>${l.icon}</span><span>${l.label}</span></a>`;
            }).join('')}
          </nav>

          <div class="flex items-center gap-2">
            <div class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
              <span>🪙</span>
              <span id="nav-credits">${db.character.credits}</span>
              <span class="text-amber-400/80">Credits</span>
            </div>
            <button id="btn-export-json" title="Xuất dữ liệu JSON" class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition">
              ⬇ JSON
            </button>
            <label title="Nhập dữ liệu JSON" class="cursor-pointer px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition">
              ⬆ Nhập
              <input id="input-import-json" type="file" accept="application/json" class="hidden" />
            </label>
          </div>
        </div>
        <!-- Mobile nav -->
        <div class="md:hidden flex items-center gap-1 px-4 pb-2.5 overflow-x-auto">
          ${links.map(l => {
            const active = l.id === activeRoute;
            return `<a href="${l.href}" class="whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium ${
              active
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 bg-slate-900/70'
            }">${l.icon} ${l.label}</a>`;
          }).join('')}
        </div>
      </header>
    `;

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const current = loadDB();
      const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `life-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã xuất file JSON cơ sở dữ liệu Life OS!', 'emerald');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed.character || !parsed.quests || !parsed.bioTracker || !parsed.socialGraph) {
            throw new Error('Cấu trúc JSON không hợp lệ');
          }
          saveDB(parsed);
          showToast('Đã nhập dữ liệu JSON thành công! Đang tải lại...', 'emerald');
          setTimeout(() => location.reload(), 800);
        } catch (err) {
          showToast('Lỗi đọc file JSON: ' + err.message, 'rose');
        }
      };
      reader.readAsText(file);
    });
  }

  function updateNavCredits(credits) {
    const el = document.getElementById('nav-credits');
    if (el) el.textContent = credits;
  }

  global.LifeOS = {
    loadDB,
    saveDB,
    resetDB,
    clamp,
    addLog,
    showToast,
    renderNavbar,
    updateNavCredits
  };
})(window);
