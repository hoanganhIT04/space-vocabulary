/**
 * Generates crisp 2D Cartoon + Pixel Art arcade sprites procedurally on canvas textures.
 * Guarantees cohesive visuals with zero missing external assets.
 */
export class TextureGenerator {
  static generateAll(scene) {
    if (scene.textures.exists('spaceship')) return;

    this._createSpaceship(scene);
    this._createThrusterParticle(scene);
    this._createMissile(scene);
    this._createAsteroids(scene);
    this._createPowerUps(scene);
    this._createStarTextures(scene);
    this._createExplosionSpark(scene);
    this._createTargetReticle(scene);
  }

  static _makeCanvas(scene, key, width, height, drawFn) {
    const tex = scene.textures.createCanvas(key, width, height);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, width, height);
    tex.refresh();
  }

  static _createSpaceship(scene) {
    this._makeCanvas(scene, 'spaceship', 84, 84, (ctx) => {
      // Subtle glow under ship
      const glow = ctx.createRadialGradient(42, 46, 6, 42, 46, 36);
      glow.addColorStop(0, 'rgba(0, 240, 255, 0.25)');
      glow.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 84, 84);

      // Left & Right Wings (cartoon-pixel bevel)
      ctx.fillStyle = '#3b2d7a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(42, 16);
      ctx.lineTo(74, 56);
      ctx.lineTo(72, 66);
      ctx.lineTo(54, 60);
      ctx.lineTo(52, 68);
      ctx.lineTo(32, 68);
      ctx.lineTo(30, 60);
      ctx.lineTo(12, 66);
      ctx.lineTo(10, 56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Neon Wing Accents
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(16, 54, 12, 4);
      ctx.fillRect(56, 54, 12, 4);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(22, 44, 8, 5);
      ctx.fillRect(54, 44, 8, 5);

      // Main Fuselage
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(42, 8);
      ctx.lineTo(56, 36);
      ctx.lineTo(54, 64);
      ctx.lineTo(30, 64);
      ctx.lineTo(28, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fuselage side shading
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(42, 8);
      ctx.lineTo(56, 36);
      ctx.lineTo(54, 64);
      ctx.lineTo(42, 64);
      ctx.closePath();
      ctx.fill();

      // Cockpit Canopy (cyan neon glass)
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.ellipse(42, 34, 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Cockpit shine
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(37, 26, 4, 8);

      // Wingtip laser pods
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(10, 48, 5, 10);
      ctx.fillRect(69, 48, 5, 10);

      // Twin engine nozzles
      ctx.fillStyle = '#334155';
      ctx.fillRect(31, 64, 8, 8);
      ctx.fillRect(45, 64, 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(33, 68, 4, 4);
      ctx.fillRect(47, 68, 4, 4);
    });
  }

  static _createThrusterParticle(scene) {
    this._makeCanvas(scene, 'particle_flame', 14, 14, (ctx) => {
      const grad = ctx.createRadialGradient(7, 7, 1, 7, 7, 7);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 14, 14);
    });
  }

  static _createMissile(scene) {
    this._makeCanvas(scene, 'missile', 24, 40, (ctx) => {
      // Glow halo
      const glow = ctx.createRadialGradient(12, 16, 2, 12, 16, 12);
      glow.addColorStop(0, 'rgba(0, 240, 255, 0.85)');
      glow.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 24, 34);

      // Fins
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(6, 26);
      ctx.lineTo(12, 20);
      ctx.lineTo(18, 26);
      ctx.lineTo(18, 32);
      ctx.lineTo(6, 32);
      ctx.closePath();
      ctx.fill();

      // Core body
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(17, 14);
      ctx.lineTo(16, 28);
      ctx.lineTo(8, 28);
      ctx.lineTo(7, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cyan plasma tip
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(10, 9, 4, 12);

      // Exhaust flame
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, 29, 6, 8);
    });
  }

  static _drawRockyPolygon(ctx, cx, cy, radius, points, seed) {
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const wobble = 0.84 + Math.sin(i * 3.7 + seed) * 0.14 + Math.cos(i * 2.1 + seed) * 0.08;
      const r = radius * wobble;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  static _createAsteroids(scene) {
    // 1. NORMAL ASTEROID
    this._makeCanvas(scene, 'asteroid_normal', 96, 96, (ctx) => {
      this._drawRockyPolygon(ctx, 48, 48, 38, 10, 1.2);
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Highlight & shadow facets
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(10, 8, 44, 42);
      ctx.fillStyle = '#334155';
      ctx.fillRect(46, 48, 46, 46);
      ctx.restore();

      // Craters
      const craters = [
        [34, 34, 8],
        [59, 44, 10],
        [40, 62, 6]
      ];
      craters.forEach(([x, y, r]) => {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - r + 2, y - r + 2, 4, 3);
      });

      // Subtle cyan rim highlight
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(44, 42, 30, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();
    });

    // 2. ARMORED ASTEROID (Metallic violet plates & rivets)
    this._makeCanvas(scene, 'asteroid_armored', 104, 104, (ctx) => {
      this._drawRockyPolygon(ctx, 52, 52, 42, 8, 2.5);
      ctx.fillStyle = '#312e81';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Armor band
      ctx.fillStyle = '#6366f1';
      ctx.fillRect(18, 40, 68, 22);
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 40, 68, 22);

      // Neon violet core & rivets
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(24, 47, 8, 8);
      ctx.fillRect(72, 47, 8, 8);
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(52, 51, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // 3. GOLDEN ASTEROID (Radiant crystal rock)
    this._makeCanvas(scene, 'asteroid_golden', 96, 96, (ctx) => {
      const glow = ctx.createRadialGradient(48, 48, 12, 48, 48, 46);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 96, 96);

      this._drawRockyPolygon(ctx, 48, 48, 36, 9, 4.1);
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#451a03';
      ctx.stroke();

      // Bright gold facets
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(48, 18);
      ctx.lineTo(66, 38);
      ctx.lineTo(48, 56);
      ctx.lineTo(28, 36);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(38, 26, 9, 9);
      ctx.fillRect(54, 48, 6, 6);
    });

    // 4. FAST ASTEROID (Sleek crimson comet-shard)
    this._makeCanvas(scene, 'asteroid_fast', 92, 92, (ctx) => {
      // Comet tail glow upward
      const tail = ctx.createLinearGradient(46, 4, 46, 56);
      tail.addColorStop(0, 'rgba(251, 113, 133, 0)');
      tail.addColorStop(1, 'rgba(251, 113, 133, 0.7)');
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(22, 48);
      ctx.lineTo(46, 6);
      ctx.lineTo(70, 48);
      ctx.closePath();
      ctx.fill();

      // Pointed downward meteor body
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(46, 82);
      ctx.lineTo(74, 48);
      ctx.lineTo(62, 24);
      ctx.lineTo(30, 24);
      ctx.lineTo(18, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hot orange core
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(46, 70);
      ctx.lineTo(60, 48);
      ctx.lineTo(46, 34);
      ctx.lineTo(32, 48);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.fillRect(42, 44, 8, 12);
    });

    // 5. BOSS ASTEROID (Massive fortified dreadnought rock)
    this._makeCanvas(scene, 'asteroid_boss', 156, 140, (ctx) => {
      const aura = ctx.createRadialGradient(78, 70, 24, 78, 70, 72);
      aura.addColorStop(0, 'rgba(249, 115, 22, 0.5)');
      aura.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, 156, 140);

      this._drawRockyPolygon(ctx, 78, 70, 58, 12, 7.3);
      ctx.fillStyle = '#3b0764';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Molten veins
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(40, 46);
      ctx.lineTo(78, 70);
      ctx.lineTo(116, 48);
      ctx.moveTo(78, 70);
      ctx.lineTo(62, 108);
      ctx.moveTo(78, 70);
      ctx.lineTo(100, 106);
      ctx.stroke();

      // Boss glowing core eye
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(78, 70, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.fillRect(72, 62, 12, 16);

      // Crown spikes
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      [
        [36, 30],
        [78, 14],
        [120, 30]
      ].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 10);
        ctx.lineTo(sx + 10, sy + 12);
        ctx.lineTo(sx - 10, sy + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    });
  }

  static _createPowerUps(scene) {
    const specs = [
      { key: 'powerup_shield', color: '#22d3ee', bg: '#083344', glyph: 'S' },
      { key: 'powerup_slow', color: '#818cf8', bg: '#1e1b4b', glyph: 'T' },
      { key: 'powerup_hint', color: '#34d399', bg: '#064e3b', glyph: '?' },
      { key: 'powerup_bomb', color: '#fb923c', bg: '#431407', glyph: 'B' },
      { key: 'powerup_double', color: '#facc15', bg: '#422006', glyph: '2X' }
    ];

    specs.forEach(({ key, color, bg, glyph }) => {
      this._makeCanvas(scene, key, 48, 48, (ctx) => {
        const glow = ctx.createRadialGradient(24, 24, 6, 24, 24, 24);
        glow.addColorStop(0, color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 48, 48);

        // Octagon arcade badge
        ctx.fillStyle = bg;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(24, 24, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, 24, 25);
      });
    });
  }

  static _createStarTextures(scene) {
    this._makeCanvas(scene, 'star_dot', 8, 8, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 1, 2, 6);
      ctx.fillRect(1, 3, 6, 2);
    });
  }

  static _createExplosionSpark(scene) {
    this._makeCanvas(scene, 'spark_pixel', 10, 10, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 6, 6);
    });
  }

  static _createTargetReticle(scene) {
    this._makeCanvas(scene, 'target_reticle', 120, 120, (ctx) => {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;
      const m = 12;
      const len = 22;
      // 4 corner brackets
      // Top-left
      ctx.beginPath();
      ctx.moveTo(m, m + len);
      ctx.lineTo(m, m);
      ctx.lineTo(m + len, m);
      // Top-right
      ctx.moveTo(120 - m - len, m);
      ctx.lineTo(120 - m, m);
      ctx.lineTo(120 - m, m + len);
      // Bottom-right
      ctx.moveTo(120 - m, 120 - m - len);
      ctx.lineTo(120 - m, 120 - m);
      ctx.lineTo(120 - m - len, 120 - m);
      // Bottom-left
      ctx.moveTo(m + len, 120 - m);
      ctx.lineTo(m, 120 - m);
      ctx.lineTo(m, 120 - m - len);
      ctx.stroke();
    });
  }
}
