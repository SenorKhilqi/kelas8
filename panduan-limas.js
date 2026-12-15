/**
 * Panduan & Simulasi Menggambar Limas Segiempat T.ABCD
 * Matematika Kelas VIII SMP
 */

'use strict';

const LimasGuide = {
  progress: 0,
  isPlaying: false,
  playbackSpeed: 1,
  animFrameId: null,
  lastTimestamp: 0,
  duration: 16000,

  canvas2D: null,
  ctx2D: null,
  container3D: null,
  renderer3D: null,
  scene3D: null,
  camera3D: null,
  modelGroup3D: null,
  isPointerDown: false,
  pointerPrev: { x: 0, y: 0 },
  rot3D: { x: 0.25, y: -0.45 },
  autoRotateSpeed: 0.007,

  stages: [
    { id: 1, min: 0.00, max: 0.25, name: '1. Menggambar Alas Jajar Genjang', icon: '📐' },
    { id: 2, min: 0.25, max: 0.50, name: '2. Menentukan Pusat O & Tinggi OT', icon: '📏' },
    { id: 3, min: 0.50, max: 0.72, name: '3. Menghubungkan Puncak T ke Alas', icon: '✏️' },
    { id: 4, min: 0.72, max: 0.88, name: '4. Garis Nyata vs Putus-Putus', icon: '🔍' },
    { id: 5, min: 0.88, max: 1.00, name: '5. Notasi Sudut T.ABCD & Ukuran', icon: '✨' }
  ],

  init() {
    this.canvas2D = document.getElementById('anim-canvas-2d');
    if (!this.canvas2D) return;
    this.ctx2D = this.canvas2D.getContext('2d');
    this.container3D = document.getElementById('anim-canvas-3d-wrap');

    this.init3D();
    this.initControls();
    this.initChecklist();
    this.initCalculator();
    this.initTheme();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    this.setProgress(0.04);
    setTimeout(() => this.handleResize(), 60);
    setTimeout(() => this.handleResize(), 300);
  },

  handleResize() {
    if (!this.canvas2D) return;
    const rect = this.canvas2D.parentElement.getBoundingClientRect();
    const w = rect.width || 640;
    const h = rect.height || 440;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas2D.width = Math.floor(w * dpr);
    this.canvas2D.height = Math.floor(h * dpr);
    this.canvas2D.style.width = w + 'px';
    this.canvas2D.style.height = h + 'px';
    this.ctx2D.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.renderer3D && this.camera3D) {
      this.renderer3D.setSize(w, h);
      this.camera3D.aspect = w / h;
      this.camera3D.updateProjectionMatrix();
    }
    this.render();
  },

  setProgress(p) {
    this.progress = Math.max(0, Math.min(1, p));
    this.updateUI();
    this.render();
  },

  setStage(stageNum) {
    const s = this.stages.find(st => st.id === stageNum);
    if (s) this.setProgress(s.min + 0.005);
  },

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    const playBtn = document.getElementById('anim-btn-play');
    if (playBtn) {
      playBtn.innerHTML = this.isPlaying ? '<span>⏸️ Jeda</span>' : '<span>▶️ Putar Animasi</span>';
      playBtn.classList.toggle('active', this.isPlaying);
    }
    if (this.isPlaying) {
      this.lastTimestamp = performance.now();
      this.loop(performance.now());
    } else if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
  },

  loop(now) {
    if (!this.isPlaying) return;
    const dt = now - this.lastTimestamp;
    this.lastTimestamp = now;

    let nextP = this.progress + (dt / this.duration) * this.playbackSpeed;
    if (nextP > 1) nextP = 0;
    this.progress = nextP;
    this.updateUI();
    this.render();

    this.animFrameId = requestAnimationFrame(t => this.loop(t));
  },

  init3D() {
    if (!window.THREE || !this.container3D) return;
    const T = window.THREE;

    this.scene3D = new T.Scene();
    const rect = this.container3D.getBoundingClientRect();
    this.camera3D = new T.PerspectiveCamera(45, (rect.width || 600) / (rect.height || 420), 0.1, 100);
    this.camera3D.position.set(0, 1.8, 4.2);
    this.camera3D.lookAt(0, 0, 0);

    this.renderer3D = new T.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer3D.setSize(rect.width || 600, rect.height || 420);
    this.container3D.appendChild(this.renderer3D.domElement);

    const ambLight = new T.AmbientLight(0xffffff, 0.85);
    this.scene3D.add(ambLight);

    const dir1 = new T.DirectionalLight(0x4ECDC4, 0.9);
    dir1.position.set(4, 7, 4);
    this.scene3D.add(dir1);

    const dir2 = new T.DirectionalLight(0xFF6B6B, 0.7);
    dir2.position.set(-4, -5, -3);
    this.scene3D.add(dir2);

    this.modelGroup3D = new T.Group();
    this.scene3D.add(this.modelGroup3D);

    // Build 3D Limas Model
    const a = 1.5;
    const H = 1.8;

    const geom = new T.ConeGeometry(a * 0.707, H, 4, 1);
    geom.rotateY(Math.PI / 4);

    const isDarkInit = this.getTheme() === 'dark';
    this.matFace = new T.MeshPhongMaterial({
      color: isDarkInit ? 0xFF6B6B : 0xE11D48,
      side: T.DoubleSide,
      transparent: true,
      opacity: isDarkInit ? 0.35 : 0.22,
      shininess: 90
    });
    this.modelGroup3D.add(new T.Mesh(geom, this.matFace));

    this.matEdge = new T.LineBasicMaterial({ color: isDarkInit ? 0x00FFEE : 0x1D4ED8, linewidth: 2.5 });
    this.modelGroup3D.add(new T.LineSegments(new T.EdgesGeometry(geom), this.matEdge));

    // Garis tinggi limas di tengah
    const lineGeom = new T.BufferGeometry().setFromPoints([
      new T.Vector3(0, -H / 2, 0),
      new T.Vector3(0, H / 2, 0)
    ]);
    this.heightLineMat = new T.LineDashedMaterial({ color: isDarkInit ? 0xFFD93D : 0xD97706, dashSize: 0.1, gapSize: 0.05 });
    const heightLine = new T.Line(lineGeom, this.heightLineMat);
    heightLine.computeLineDistances();
    this.modelGroup3D.add(heightLine);

    // Orbital drag
    this.container3D.addEventListener('pointerdown', (e) => {
      this.isPointerDown = true;
      this.pointerPrev = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown) return;
      const dx = e.clientX - this.pointerPrev.x;
      const dy = e.clientY - this.pointerPrev.y;
      this.rot3D.y += dx * 0.008;
      this.rot3D.x = Math.max(-1.1, Math.min(1.1, this.rot3D.x + dy * 0.008));
      this.pointerPrev = { x: e.clientX, y: e.clientY };
      if (!this.isPlaying) this.render();
    });
    window.addEventListener('pointerup', () => { this.isPointerDown = false; });
  },

  render() {
    const p = this.progress;
    const is3DActive = (p >= 0.88);

    if (this.canvas2D && this.container3D) {
      this.canvas2D.style.display = is3DActive ? 'none' : 'block';
      this.container3D.style.display = is3DActive ? 'block' : 'none';
    }

    const hintBadge = document.getElementById('anim-hint-badge');
    if (hintBadge) hintBadge.style.opacity = is3DActive ? '1' : '0.4';

    if (!is3DActive) {
      this.render2DDrafting(p);
    } else {
      if (p >= 0.88) this.rot3D.y += this.autoRotateSpeed;
      this.modelGroup3D.rotation.x = this.rot3D.x;
      this.modelGroup3D.rotation.y = this.rot3D.y;
      this.renderer3D.render(this.scene3D, this.camera3D);
    }
  },

  render2DDrafting(p) {
    if (!this.ctx2D || !this.canvas2D) return;
    const ctx = this.ctx2D;
    const rect = this.canvas2D.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    const pal = isDark ? {
      bg: '#0f1026',
      gridMinor: 'rgba(108, 99, 255, 0.1)',
      gridMajor: 'rgba(78, 205, 196, 0.16)',
      solid: '#00FFEE',
      dashedTeal: '#4ECDC4',
      dashedDiag: 'rgba(255,255,255,0.4)',
      dashedGold: '#FFD93D',
      dashedCoral: '#FF6B6B',
      dimWhite: '#FFFFFF',
      shade1: (a) => `rgba(255, 107, 107, ${0.2 * a})`,
      shade2: (a) => `rgba(255, 107, 107, ${0.12 * a})`
    } : {
      bg: '#F8FAFF',
      gridMinor: 'rgba(99, 102, 241, 0.10)',
      gridMajor: 'rgba(14, 165, 233, 0.20)',
      solid: '#0284C7',
      dashedTeal: '#0D9488',
      dashedDiag: 'rgba(71, 85, 105, 0.45)',
      dashedGold: '#D97706',
      dashedCoral: '#E11D48',
      dimWhite: '#0F172A',
      shade1: (a) => `rgba(244, 63, 94, ${0.18 * a})`,
      shade2: (a) => `rgba(244, 63, 94, ${0.10 * a})`
    };

    ctx.clearRect(0, 0, w, h);

    // Grid notebook
    ctx.save();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = pal.gridMinor;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = pal.gridMajor;
    ctx.lineWidth = 1.2;
    for (let x = 0; x < w; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 100) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();

    // Pusat & koordinat presisi sesuai gambar acuan limas-ref.png:
    const cx = w / 2;
    const cy = h / 2;

    const availH = h - 80;
    const availW = w - 60;

    // Dimensi responsif besar di mobile maupun desktop
    const H      = Math.max(175, Math.min(availH * 0.65, 250));
    const aFront = Math.max(145, Math.min(availW * 0.65, 230));
    const dX     = Math.round(aFront * 0.38);
    const dY     = Math.round(aFront * 0.30);

    const botY = cy + H / 2 - 10;

    const pts = {
      A: { x: cx - aFront / 2 - 10,     y: botY,              name: 'A' },
      B: { x: cx + aFront / 2 - dX / 2, y: botY,              name: 'B' },
      C: { x: cx + aFront / 2 + dX / 2, y: botY - dY,         name: 'C' },
      D: { x: cx - aFront / 2 + dX / 2, y: botY - dY,         name: 'D' },
      O: { x: cx,                       y: botY - dY / 2,     name: 'O' },
      T: { x: cx,                       y: botY - dY / 2 - H, name: 'T' }
    };

    const segments = [
      { p1: pts.A, p2: pts.B, color: pal.solid, width: 3.5, desc: 'Langkah 1: Gambar rusuk alas depan A → B (8 cm, Garis Nyata)' },
      { p1: pts.B, p2: pts.C, color: pal.solid, width: 3.5, desc: 'Langkah 2: Gambar rusuk samping kanan B → C (8 cm, Nyata)' },
      { p1: pts.C, p2: pts.D, color: pal.dashedTeal, width: 2.5, dash: [7, 5], desc: 'Langkah 3: Gambar rusuk alas belakang C → D (Putus-Putus)' },
      { p1: pts.D, p2: pts.A, color: pal.dashedTeal, width: 2.5, dash: [7, 5], desc: 'Langkah 4: Gambar rusuk samping kiri D → A (Putus-Putus)' },

      { p1: pts.A, p2: pts.C, color: pal.dashedDiag, width: 1.5, dash: [4, 4], desc: 'Langkah 5: Tarik diagonal bantu A → C (putus-putus tipis)' },
      { p1: pts.B, p2: pts.D, color: pal.dashedDiag, width: 1.5, dash: [4, 4], desc: 'Langkah 6: Tarik diagonal B → D (bertemu di Pusat O)' },

      { p1: pts.O, p2: pts.T, color: pal.dashedGold, width: 2.5, dash: [6, 4], desc: 'Langkah 7: Dari pusat O, tarik garis tinggi ke Puncak T (10 cm)' },

      { p1: pts.T, p2: pts.A, color: pal.solid, width: 3.5, desc: 'Langkah 8: Hubungkan Puncak T → Sudut A (Nyata)' },
      { p1: pts.T, p2: pts.B, color: pal.solid, width: 3.5, desc: 'Langkah 9: Hubungkan Puncak T → Sudut B (Nyata)' },
      { p1: pts.T, p2: pts.C, color: pal.solid, width: 3.5, desc: 'Langkah 10: Hubungkan Puncak T → Sudut C (Nyata)' },
      { p1: pts.T, p2: pts.D, color: pal.dashedCoral, width: 2.5, dash: [7, 5], desc: 'Langkah 11: Hubungkan Puncak T → Sudut D (Putus-Putus)' }
    ];

    ctx.save();

    // Shading sisi tampak depan saat p >= 0.70
    if (p >= 0.70) {
      const alpha = Math.min(1, (p - 0.70) / 0.15);

      ctx.fillStyle = pal.shade1(alpha);
      ctx.beginPath();
      ctx.moveTo(pts.T.x, pts.T.y);
      ctx.lineTo(pts.A.x, pts.A.y);
      ctx.lineTo(pts.B.x, pts.B.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.shade2(alpha);
      ctx.beginPath();
      ctx.moveTo(pts.T.x, pts.T.y);
      ctx.lineTo(pts.B.x, pts.B.y);
      ctx.lineTo(pts.C.x, pts.C.y);
      ctx.closePath();
      ctx.fill();
    }

    const drawP = Math.min(1, p / 0.72);
    this.drawPointToPoint(ctx, segments, drawP);

    // Label dimensi bersih profesional
    if (drawP >= 0.15) {
      ctx.save();
      ctx.fillStyle = pal.dimWhite;
      ctx.font = 'bold 14px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('a = 8 cm', (pts.A.x + pts.B.x) / 2, botY + 14);
      ctx.restore();
    }

    if (drawP >= 0.55) {
      ctx.save();
      ctx.fillStyle = pal.dashedGold;
      ctx.font = 'bold 13px Outfit, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('t = 10 cm', pts.O.x + 10, (pts.O.y + pts.T.y) / 2);
      ctx.restore();
    }

    ctx.restore();
  },

  drawPointToPoint(ctx, segments, t) {
    if (!segments || segments.length === 0) return;

    const totalSegs = segments.length;
    const curP = Math.max(0, Math.min(1, t));
    const globalPos = curP * totalSegs;
    const activeIdx = Math.min(Math.floor(globalPos), totalSegs - 1);
    const segFrac = globalPos - activeIdx;

    const visited = new Map();
    let tip = null;
    let desc = '';

    for (let i = 0; i <= activeIdx; i++) {
      const seg = segments[i];
      const p1 = seg.p1;
      const p2 = seg.p2;
      visited.set(p1.name, p1);

      ctx.save();
      ctx.strokeStyle = seg.color || '#00FFEE';
      ctx.lineWidth = seg.width || 3;
      if (seg.dash) ctx.setLineDash(seg.dash);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);

      if (i < activeIdx || curP >= 1) {
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        visited.set(p2.name, p2);

        if (seg.label && curP > 0.3) {
          this.drawLabel(ctx, p1, p2, seg.label);
        }
      } else {
        const curX = p1.x + (p2.x - p1.x) * segFrac;
        const curY = p1.y + (p2.y - p1.y) * segFrac;
        ctx.lineTo(curX, curY);
        ctx.stroke();

        tip = { x: curX, y: curY };
        desc = seg.desc;
        this.drawRuler(ctx, p1, p2);
      }
      ctx.restore();
    }

    visited.forEach(pt => this.drawVertex(ctx, pt.x, pt.y, pt.name));

    if (tip && curP < 1) {
      this.drawPencil(ctx, tip.x, tip.y, desc);
    }
  },

  drawVertex(ctx, x, y, name) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const accent = isDark ? '#00FFEE' : '#0284C7';
    const labelClr = isDark ? '#FFD93D' : '#0F172A';

    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = isDark ? 10 : 4;

    ctx.fillStyle = isDark ? '#0d0d1a' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = isDark ? '#ffffff' : accent;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.font = 'bold 14px Outfit, sans-serif';
    ctx.fillStyle = labelClr;

    if (name === 'T') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(name, x, y - 10);
    } else if (name === 'A') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(name, x - 8, y + 6);
    } else if (name === 'B') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(name, x + 8, y + 6);
    } else if (name === 'C') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x + 10, y);
    } else if (name === 'D') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x - 10, y);
    } else if (name === 'O') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(name, x + 8, y - 4);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(name, x, y - 10);
    }
    ctx.restore();
  },

  drawRuler(ctx, p1, p2) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.save();
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 10) { ctx.restore(); return; }

    ctx.translate(p1.x, p1.y);
    ctx.rotate(Math.atan2(dy, dx));

    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(14, 165, 233, 0.12)';
    ctx.strokeStyle = isDark ? 'rgba(78, 205, 196, 0.45)' : 'rgba(2, 132, 199, 0.55)';
    ctx.lineWidth = 1;
    ctx.fillRect(0, 5, len, 22);
    ctx.strokeRect(0, 5, len, 22);

    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(15, 23, 42, 0.35)';
    for (let d = 0; d <= len; d += 8) {
      ctx.beginPath();
      ctx.moveTo(d, 5);
      ctx.lineTo(d, 5 + (d % 24 === 0 ? 10 : 5));
      ctx.stroke();
    }
    ctx.restore();
  },

  drawPencil(ctx, x, y, desc) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const accent = isDark ? '#00FFEE' : '#0284C7';
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.font = '22px Outfit, sans-serif';
    ctx.fillText('✏️', x + 2, y - 4);

    if (desc) {
      const rect = this.canvas2D.getBoundingClientRect();
      const canvasW = rect.width || 340;
      ctx.font = 'bold 10px Outfit, sans-serif';
      const maxBoxW = Math.max(140, canvasW - 20);
      let labelText = desc;
      while (labelText.length > 16 && ctx.measureText(labelText).width + 16 > maxBoxW) {
        labelText = labelText.slice(0, -4) + '...';
      }
      const boxW = Math.min(maxBoxW, Math.max(150, ctx.measureText(labelText).width + 16));
      const boxH = 26;
      const boxX = Math.max(10, Math.min(x + 22, canvasW - boxW - 10));
      const boxY = Math.max(10, y - 30);

      ctx.fillStyle = isDark ? 'rgba(13, 13, 26, 0.94)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = isDark ? 'rgba(255, 217, 61, 0.75)' : '#6366F1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(boxX, boxY, boxW, boxH, 6);
      else ctx.rect(boxX, boxY, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDark ? '#FFD93D' : '#1E293B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, boxX + 8, boxY + boxH / 2);
    }
    ctx.restore();
  },

  drawLabel(ctx, p1, p2, text) {
    ctx.save();
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    ctx.translate(mx, my);
    const normAngle = (angle > Math.PI / 2 || angle < -Math.PI / 2) ? angle + Math.PI : angle;
    ctx.rotate(normAngle);

    ctx.fillStyle = 'rgba(13, 13, 26, 0.75)';
    ctx.fillRect(-24, -18, 48, 14);

    ctx.fillStyle = '#FFD93D';
    ctx.font = 'bold 9px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -11);
    ctx.restore();
  },

  updateUI() {
    const p = this.progress;
    const curStage = this.stages.find(s => p >= s.min && p < s.max) || this.stages[this.stages.length - 1];

    const slider = document.getElementById('anim-scrubber');
    if (slider) {
      slider.value = Math.round(p * 100);
      slider.style.setProperty('--fill', Math.round(p * 100) + '%');
    }

    const pctLabel = document.getElementById('anim-pct-label');
    if (pctLabel) pctLabel.textContent = Math.round(p * 100) + '%';

    this.stages.forEach(s => {
      const btn = document.getElementById(`anim-stage-btn-${s.id}`);
      if (btn) btn.classList.toggle('active', s.id === curStage.id);
    });

    const titleEl = document.getElementById('anim-story-title');
    const descEl = document.getElementById('anim-story-desc');
    const badgeEl = document.getElementById('anim-story-badge');

    if (badgeEl) badgeEl.textContent = `Tahap ${curStage.id} dari 5`;

    if (titleEl && descEl) {
      titleEl.innerHTML = `${curStage.icon} ${curStage.name}`;

      if (curStage.id === 1) {
        descEl.textContent = 'Menggambar bidang alas sebagai jajar genjang ABCD: menarik rusuk depan AB dan samping kanan BC dengan garis tebal nyata, lalu menarik rusuk belakang AD dan CD menggunakan GARIS PUTUS-PUTUS.';
      } else if (curStage.id === 2) {
        descEl.textContent = 'Menentukan titik puncak T: menarik garis diagonal alas AC dan BD yang berpotongan di titik pusat O, lalu dari titik O menarik garis tinggi vertikal tegak lurus (t = 10 cm) menuju titik puncak T.';
      } else if (curStage.id === 3) {
        descEl.textContent = 'Menghubungkan puncak T ke seluruh sudut alas: rusuk miring tampak depan TA, TB, dan TC digambar dengan garis tebal nyata, sedangkan rusuk miring belakang TD digambar dengan GARIS PUTUS-PUTUS.';
      } else if (curStage.id === 4) {
        descEl.textContent = 'Penegasan kaidah stereometri 3D: mempertegas perbedaan rusuk tampak (garis tebal utuh / solid) dan rusuk terhalang (garis putus-putus / dashed) serta memberikan arsiran lembut pada bidang sisi depan TAB dan TBC.';
      } else if (curStage.id === 5) {
        descEl.textContent = 'Memberikan notasi nama titik puncak T, titik alas A, B, C, D (Limas T.ABCD), serta label tinggi t dan rusuk a. Model 3D kini aktif di layar — seret/drag untuk memutar 360° dan memverifikasi ketepatan gambarmu!';
      }
    }
  },

  initControls() {
    const playBtn = document.getElementById('anim-btn-play');
    if (playBtn) playBtn.addEventListener('click', () => this.togglePlay());

    const scrubber = document.getElementById('anim-scrubber');
    if (scrubber) {
      scrubber.addEventListener('input', (e) => {
        if (this.isPlaying) this.togglePlay();
        this.setProgress(parseFloat(e.target.value) / 100);
      });
    }

    this.stages.forEach(s => {
      const btn = document.getElementById(`anim-stage-btn-${s.id}`);
      if (btn) {
        btn.addEventListener('click', () => {
          if (this.isPlaying) this.togglePlay();
          this.setStage(s.id);
        });
      }
    });

    document.querySelectorAll('.anim-speed-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.anim-speed-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.playbackSpeed = parseFloat(e.currentTarget.getAttribute('data-speed')) || 1;
      });
    });

    const resetBtn = document.getElementById('anim-btn-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (this.isPlaying) this.togglePlay();
        this.setProgress(0);
      });
    }
  },

  // ── Checklist Tracker ──
  initChecklist() {
    const saved = JSON.parse(localStorage.getItem('lkpd_step_limas') || '{}');
    document.querySelectorAll('.step-card').forEach(card => {
      const stepId = card.getAttribute('data-step-id');
      const checkBtn = card.querySelector('.step-check-btn');

      if (saved[stepId]) {
        card.classList.add('completed');
        if (checkBtn) checkBtn.innerHTML = '<span>✓ Selesai</span>';
      }

      if (checkBtn) {
        checkBtn.addEventListener('click', () => {
          const isDone = card.classList.toggle('completed');
          saved[stepId] = isDone;
          localStorage.setItem('lkpd_step_limas', JSON.stringify(saved));
          checkBtn.innerHTML = isDone ? '<span>✓ Selesai</span>' : '<span>Tandai Selesai</span>';
          this.updateProgress();
        });
      }
    });
    this.updateProgress();
  },

  updateProgress() {
    const cards = document.querySelectorAll('.step-card');
    const total = cards.length;
    let completed = 0;
    cards.forEach(card => { if (card.classList.contains('completed')) completed++; });

    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    const progressText = document.getElementById('progress-text-limas');
    const progressBar = document.getElementById('progress-bar-limas');

    if (progressText) progressText.textContent = `${completed} dari ${total} Langkah Selesai (${pct}%)`;
    if (progressBar) progressBar.style.width = `${pct}%`;
  },

  resetChecklist() {
    if (!confirm('Apakah kamu ingin mengulang centang semua langkah menggambar limas?')) return;
    localStorage.removeItem('lkpd_step_limas');
    document.querySelectorAll('.step-card').forEach(card => {
      card.classList.remove('completed');
      const checkBtn = card.querySelector('.step-check-btn');
      if (checkBtn) checkBtn.innerHTML = '<span>Tandai Selesai</span>';
    });
    this.updateProgress();
  },

  // ── Kalkulator Mandiri Limas ──
  initCalculator() {
    const lAlas = document.getElementById('calc-l-alas');
    const lTinggi = document.getElementById('calc-l-tinggi');

    if (lAlas && lTinggi) {
      const calcLimas = () => {
        const a = parseFloat(lAlas.value) || 0;
        const H = parseFloat(lTinggi.value) || 0;

        const ts = Math.sqrt(H * H + Math.pow(a / 2, 2));
        const L_alas = a * a;
        const L_tegak = 2 * a * ts;
        const Lp = L_alas + L_tegak;
        const V = (1 / 3) * L_alas * H;
        const r_tegak = Math.sqrt(ts * ts + Math.pow(a / 2, 2));
        const totalRusuk = (4 * a) + (4 * r_tegak);
        const bookW = Math.ceil(a + 2);
        const bookH = Math.ceil(H + 4);

        document.getElementById('res-l-lp').textContent = Lp.toFixed(1);
        document.getElementById('res-l-vol').textContent = V.toFixed(1);
        document.getElementById('res-l-rusuk').textContent = totalRusuk.toFixed(1);
        document.getElementById('res-l-karton').textContent = `${bookW} × ${bookH}`;
      };

      lAlas.addEventListener('input', calcLimas);
      lTinggi.addEventListener('input', calcLimas);
      calcLimas();
    }
  },

  printGuide() {
    window.print();
  },

  getTheme() {
    try {
      return localStorage.getItem('lkpd-theme') === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  },

  applyTheme(theme) {
    const isDark = (theme === 'dark');
    const resolved = isDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      localStorage.setItem('lkpd-theme', resolved);
    } catch (e) {}

    document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
      const icon  = btn.querySelector('.theme-icon');
      const label = btn.querySelector('.theme-label');
      if (icon)  icon.textContent  = isDark ? '☀️' : '🌙';
      if (label) label.textContent = isDark ? 'Cerah' : 'Gelap';
      btn.setAttribute('aria-label', isDark ? 'Ubah ke tema cerah' : 'Ubah ke tema gelap');
      btn.setAttribute('title', isDark ? 'Ganti ke Tema Cerah (Light)' : 'Ganti ke Tema Gelap (Dark)');
    });

    if (this.matFace) {
      this.matFace.color.setHex(isDark ? 0xFF6B6B : 0xE11D48);
      this.matFace.opacity = isDark ? 0.35 : 0.22;
    }
    if (this.matEdge) {
      this.matEdge.color.setHex(isDark ? 0x00FFEE : 0x1D4ED8);
    }
    if (this.heightLineMat) {
      this.heightLineMat.color.setHex(isDark ? 0xFFD93D : 0xD97706);
    }
    if (this.canvas2D) this.render();
  },

  toggleTheme() {
    this.applyTheme(this.getTheme() === 'dark' ? 'light' : 'dark');
  },

  initTheme() {
    this.applyTheme(this.getTheme());
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const checkThree = setInterval(() => {
    if (window.THREE) {
      clearInterval(checkThree);
      LimasGuide.init();
    }
  }, 50);
});
