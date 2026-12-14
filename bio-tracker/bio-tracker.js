document.addEventListener('DOMContentLoaded', () => {
  LifeOS.renderNavbar('bio-tracker', '..');

  let selectedPartKey = 'rightWrist';
  const partMeshes = {}; // { partKey: [THREE.Mesh, ...] }

  // 1. Initialize Three.js Scene
  const container = document.getElementById('bio-3d-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a13);

  const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(0, 1.35, 3.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, 0);
  controls.enableDamping = true;
  controls.minDistance = 2.0;
  controls.maxDistance = 6.5;
  controls.update();

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
  dirLight.position.set(3, 5, 4);
  scene.add(dirLight);
  const backLight = new THREE.DirectionalLight(0x8b5cf6, 0.45);
  backLight.position.set(-3, 2, -4);
  scene.add(backLight);

  // Subtle floor grid
  const grid = new THREE.GridHelper(4, 16, 0x1e293b, 0x0f172a);
  scene.add(grid);

  // Build Articulated 3D Human Figure
  const bodyGroup = new THREE.Group();
  scene.add(bodyGroup);

  function addPart(partKey, geometry, pos, rot = [0, 0, 0]) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.35,
      metalness: 0.25,
      emissive: 0x000000
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.userData.partKey = partKey;
    bodyGroup.add(mesh);
    if (!partMeshes[partKey]) partMeshes[partKey] = [];
    partMeshes[partKey].push(mesh);
    return mesh;
  }

  // Head & Neck
  addPart('head', new THREE.SphereGeometry(0.17, 24, 24), [0, 1.92, 0]);
  addPart('neck', new THREE.CylinderGeometry(0.065, 0.075, 0.14, 16), [0, 1.71, 0]);

  // Shoulders (Vai gáy)
  addPart('shoulders', new THREE.BoxGeometry(0.56, 0.11, 0.22), [0, 1.59, 0]);

  // Chest & Abdomen
  addPart('chest', new THREE.CylinderGeometry(0.21, 0.18, 0.32, 20), [0, 1.40, 0]);
  addPart('abdomen', new THREE.CylinderGeometry(0.175, 0.16, 0.24, 20), [0, 1.13, 0]);

  // Hips
  addPart('hips', new THREE.CylinderGeometry(0.17, 0.18, 0.16, 20), [0, 0.94, 0]);

  // Left Arm & Wrist (User's Left = +X in front view, or -X; let's use anatomical viewer's right = +X as leftArm)
  addPart('leftArm', new THREE.CylinderGeometry(0.06, 0.05, 0.48, 16), [0.34, 1.32, 0], [0, 0, -0.12]);
  addPart('leftWrist', new THREE.SphereGeometry(0.058, 16, 16), [0.38, 1.03, 0]);

  // Right Arm & Wrist
  addPart('rightArm', new THREE.CylinderGeometry(0.06, 0.05, 0.48, 16), [-0.34, 1.32, 0], [0, 0, 0.12]);
  addPart('rightWrist', new THREE.SphereGeometry(0.058, 16, 16), [-0.38, 1.03, 0]);

  // Left Leg (Thigh + Calf + Foot)
  addPart('leftLeg', new THREE.CylinderGeometry(0.085, 0.065, 0.44, 16), [0.11, 0.65, 0]);
  addPart('leftLeg', new THREE.CylinderGeometry(0.062, 0.048, 0.42, 16), [0.11, 0.23, 0]);
  addPart('leftLeg', new THREE.BoxGeometry(0.11, 0.06, 0.20), [0.11, 0.03, 0.04]);

  // Right Leg (Thigh + Calf + Foot)
  addPart('rightLeg', new THREE.CylinderGeometry(0.085, 0.065, 0.44, 16), [-0.11, 0.65, 0]);
  addPart('rightLeg', new THREE.CylinderGeometry(0.062, 0.048, 0.42, 16), [-0.11, 0.23, 0]);
  addPart('rightLeg', new THREE.BoxGeometry(0.11, 0.06, 0.20), [-0.11, 0.03, 0.04]);

  function updateModelColors() {
    const db = LifeOS.loadDB();
    const parts = db.bioTracker.bodyParts;
    Object.keys(partMeshes).forEach(key => {
      const info = parts[key];
      const status = info ? info.status : 'normal';
      const isSelected = key === selectedPartKey;
      partMeshes[key].forEach(mesh => {
        if (status === 'critical') {
          mesh.material.color.setHex(0xf43f5e); // Red
          mesh.material.emissive.setHex(isSelected ? 0x9f1239 : 0x6b0f2a);
        } else if (status === 'warning') {
          mesh.material.color.setHex(0xf59e0b); // Orange
          mesh.material.emissive.setHex(isSelected ? 0x92400e : 0x451a03);
        } else {
          mesh.material.color.setHex(isSelected ? 0x38bdf8 : 0x0ea5e9);
          mesh.material.emissive.setHex(isSelected ? 0x0369a1 : 0x000000);
        }
      });
    });
  }

  // Raycasting for Hover & Click
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hoverLabel = document.getElementById('hover-label');

  function getHitPart(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(bodyGroup.children);
    return intersects.length > 0 ? intersects[0].object.userData.partKey : null;
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    const key = getHitPart(e);
    if (key) {
      const db = LifeOS.loadDB();
      const info = db.bioTracker.bodyParts[key];
      hoverLabel.textContent = info ? `${info.name} (${info.status === 'critical' ? 'Đỏ' : info.status === 'warning' ? 'Cam' : 'Bình thường'})` : key;
      hoverLabel.classList.remove('hidden');
      renderer.domElement.style.cursor = 'pointer';
    } else {
      hoverLabel.classList.add('hidden');
      renderer.domElement.style.cursor = 'grab';
    }
  });

  renderer.domElement.addEventListener('click', (e) => {
    const key = getHitPart(e);
    if (key) {
      selectedPartKey = key;
      loadPartToForm();
      updateModelColors();
    }
  });

  document.getElementById('btn-reset-cam').addEventListener('click', () => {
    camera.position.set(0, 1.35, 3.8);
    controls.target.set(0, 1.0, 0);
    controls.update();
  });

  window.addEventListener('resize', () => {
    if (!container.clientWidth) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // 2. Form & Metrics Logic
  function loadPartToForm() {
    const db = LifeOS.loadDB();
    const parts = db.bioTracker.bodyParts;
    const select = document.getElementById('part-select');
    select.innerHTML = Object.entries(parts).map(([k, v]) => {
      const icon = v.status === 'critical' ? '🔴' : v.status === 'warning' ? '🟠' : '🔵';
      return `<option value="${k}" ${k === selectedPartKey ? 'selected' : ''}>${icon} ${v.name}</option>`;
    }).join('');

    const current = parts[selectedPartKey];
    if (!current) return;
    const radio = document.querySelector(`input[name="part-status"][value="${current.status}"]`);
    if (radio) radio.checked = true;
    document.getElementById('part-note').value = current.note || '';
    document.getElementById('part-recovery').value = current.recovery || '';

    // Active alerts strip
    const alerts = Object.entries(parts).filter(([, v]) => v.status !== 'normal');
    document.getElementById('active-alerts-strip').innerHTML = alerts.length
      ? alerts.map(([k, v]) => `
          <button data-jump-part="${k}" class="text-xs px-2.5 py-1 rounded-full border transition ${
            v.status === 'critical'
              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 animate-soft-pulse'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
          }">${v.status === 'critical' ? '🔴' : '🟠'} ${v.name}</button>
        `).join('')
      : `<span class="text-xs text-emerald-400">✓ Tất cả vùng cơ thể đều đang ở trạng thái bình thường!</span>`;
  }

  document.getElementById('active-alerts-strip').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-jump-part]');
    if (!btn) return;
    selectedPartKey = btn.dataset.jumpPart;
    loadPartToForm();
    updateModelColors();
  });

  document.getElementById('part-select').addEventListener('change', (e) => {
    selectedPartKey = e.target.value;
    loadPartToForm();
    updateModelColors();
  });

  document.getElementById('form-body-part').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = LifeOS.loadDB();
    const status = document.querySelector('input[name="part-status"]:checked').value;
    const note = document.getElementById('part-note').value.trim();
    const recovery = document.getElementById('part-recovery').value.trim();

    db.bioTracker.bodyParts[selectedPartKey].status = status;
    db.bioTracker.bodyParts[selectedPartKey].note = note;
    db.bioTracker.bodyParts[selectedPartKey].recovery = recovery;

    // Recalculate HP impact based on alerts
    const allParts = Object.values(db.bioTracker.bodyParts);
    const critCount = allParts.filter(p => p.status === 'critical').length;
    const warnCount = allParts.filter(p => p.status === 'warning').length;
    db.character.hp = LifeOS.clamp(100 - critCount * 12 - warnCount * 5, 20, 100);

    const partName = db.bioTracker.bodyParts[selectedPartKey].name;
    LifeOS.addLog(db, `Cập nhật 3D Bio [${partName}]: ${status === 'critical' ? 'Đỏ' : status === 'warning' ? 'Cam' : 'Bình thường'}`, status === 'normal' ? 'win' : 'alert');
    LifeOS.saveDB(db);
    LifeOS.showToast(`Đã cập nhật vùng ${partName}!`, status === 'normal' ? 'emerald' : 'amber');
    loadPartToForm();
    updateModelColors();
  });

  function renderMetricsAndMind() {
    const db = LifeOS.loadDB();
    const bio = db.bioTracker;
    document.getElementById('input-weight').value = bio.weightKg;
    document.getElementById('input-height').value = bio.heightCm;
    const hM = bio.heightCm / 100;
    const bmi = hM > 0 ? (bio.weightKg / (hM * hM)).toFixed(1) : '0';
    document.getElementById('bmi-badge').textContent = `BMI: ${bmi}`;

    // Render SVG Weight Chart
    const hist = bio.metricsHistory;
    const chartEl = document.getElementById('weight-chart');
    if (hist.length >= 2) {
      const weights = hist.map(h => h.weightKg);
      const minW = Math.min(...weights) - 1;
      const maxW = Math.max(...weights) + 1;
      const w = 400, h = 110, pad = 20;
      const pts = hist.map((pt, i) => {
        const x = pad + (i / (hist.length - 1)) * (w - pad * 2);
        const y = h - pad - ((pt.weightKg - minW) / (maxW - minW || 1)) * (h - pad * 2);
        return { x, y, label: pt.date, val: pt.weightKg };
      });
      const poly = pts.map(p => `${p.x},${p.y}`).join(' ');
      chartEl.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" class="w-full h-full overflow-visible">
          <polyline fill="none" stroke="#06b6d4" stroke-width="2.5" points="${poly}" />
          ${pts.map(p => `
            <circle cx="${p.x}" cy="${p.y}" r="4" fill="#38bdf8" />
            <text x="${p.x}" y="${p.y - 8}" text-anchor="middle" fill="#cbd5e1" font-size="10">${p.val}kg</text>
            <text x="${p.x}" y="${h - 3}" text-anchor="middle" fill="#64748b" font-size="9">${p.label}</text>
          `).join('')}
        </svg>
      `;
    }

    // Stress & Mind
    document.getElementById('input-stress').value = bio.stressLevel;
    document.getElementById('stress-value-badge').textContent = `${bio.stressLevel}%`;
    document.getElementById('input-mind-note').value = bio.mindNote || '';
  }

  document.getElementById('form-metrics').addEventListener('submit', (e) => {
    e.preventDefault();
    const db = LifeOS.loadDB();
    const w = parseFloat(document.getElementById('input-weight').value);
    const h = parseFloat(document.getElementById('input-height').value);
    if (!w || !h) return;
    db.bioTracker.weightKg = w;
    db.bioTracker.heightCm = h;
    const todayLabel = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    db.bioTracker.metricsHistory.push({ date: todayLabel, weightKg: w, heightCm: h, stress: db.bioTracker.stressLevel });
    if (db.bioTracker.metricsHistory.length > 10) db.bioTracker.metricsHistory.shift();
    LifeOS.addLog(db, `Cập nhật chỉ số cơ thể: ${w}kg, ${h}cm`, 'info');
    LifeOS.saveDB(db);
    LifeOS.showToast('Đã lưu cân nặng & chiều cao!', 'emerald');
    renderMetricsAndMind();
  });

  document.getElementById('input-stress').addEventListener('input', (e) => {
    document.getElementById('stress-value-badge').textContent = `${e.target.value}%`;
  });

  document.getElementById('btn-save-mind').addEventListener('click', () => {
    const db = LifeOS.loadDB();
    const stress = parseInt(document.getElementById('input-stress').value, 10);
    db.bioTracker.stressLevel = stress;
    db.bioTracker.mindNote = document.getElementById('input-mind-note').value.trim();
    db.character.mindPower = LifeOS.clamp(100 - Math.round(stress * 0.6), 20, 100);
    LifeOS.addLog(db, `Cập nhật mức độ căng thẳng tâm trí: ${stress}%`, stress > 70 ? 'alert' : 'info');
    LifeOS.saveDB(db);
    LifeOS.showToast('Đã đồng bộ trạng thái tâm trí!', 'cyan');
    renderMetricsAndMind();
  });

  loadPartToForm();
  updateModelColors();
  renderMetricsAndMind();
});
