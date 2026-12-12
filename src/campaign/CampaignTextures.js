/**
 * Procedural 2D Cartoon + Pixel-Art sprites for the 6-Level Language-Learning Campaign.
 */
export class CampaignTextures {
  static generateAll(scene) {
    if (scene.textures.exists('astronaut_explorer')) return;

    this._createAstronaut(scene);
    this._createAlienNpc(scene);
    this._createPlanetTiles(scene);
    this._createSatelliteDish(scene);
    this._createLexiconBoss(scene);
    this._createPlanetEarth(scene);
  }

  static _makeCanvas(scene, key, w, h, drawFn) {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    tex.refresh();
  }

  static _createAstronaut(scene) {
    this._makeCanvas(scene, 'astronaut_explorer', 56, 64, (ctx) => {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(28, 58, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Backpack
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.fillRect(10, 26, 36, 20);
      ctx.strokeRect(10, 26, 36, 20);

      // Suit Body
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(16, 28, 24, 22, 6);
      ctx.fill();
      ctx.stroke();

      // Boots
      ctx.fillStyle = '#475569';
      ctx.fillRect(18, 48, 8, 8);
      ctx.fillRect(30, 48, 8, 8);

      // Helmet
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(28, 19, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cyan Visor
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.roundRect(19, 13, 18, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(21, 15, 6, 3);
    });
  }

  static _createAlienNpc(scene) {
    this._makeCanvas(scene, 'alien_npc', 60, 68, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(30, 61, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Antennae
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, 16);
      ctx.lineTo(16, 6);
      ctx.moveTo(38, 16);
      ctx.lineTo(44, 6);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(16, 6, 4, 0, Math.PI * 2);
      ctx.arc(44, 6, 4, 0, Math.PI * 2);
      ctx.fill();

      // Robe
      ctx.fillStyle = '#7c3aed';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(18, 34);
      ctx.lineTo(42, 34);
      ctx.lineTo(46, 58);
      ctx.lineTo(14, 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Alien Head
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.ellipse(30, 24, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big expressive eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(24, 24, 4, 5.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(36, 24, 4, 5.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(22, 21, 2, 2);
      ctx.fillRect(34, 21, 2, 2);
    });
  }

  static _createPlanetTiles(scene) {
    this._makeCanvas(scene, 'alien_crystal_bonus', 40, 48, (ctx) => {
      const g = ctx.createRadialGradient(20, 24, 3, 20, 24, 20);
      g.addColorStop(0, 'rgba(250, 204, 21, 0.9)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 40, 48);

      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(20, 6);
      ctx.lineTo(32, 22);
      ctx.lineTo(20, 42);
      ctx.lineTo(8, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  static _createSatelliteDish(scene) {
    this._makeCanvas(scene, 'space_satellite', 128, 128, (ctx) => {
      // Solar wings
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.fillRect(8, 52, 34, 24);
      ctx.strokeRect(8, 52, 34, 24);
      ctx.fillRect(86, 52, 34, 24);
      ctx.strokeRect(86, 52, 34, 24);

      // Core cylinder
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.fillRect(46, 44, 36, 40);
      ctx.strokeRect(46, 44, 36, 40);

      // Dish arc
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(64, 34, 26, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();

      // Receiver beacon
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(64, 26, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  static _createLexiconBoss(scene) {
    this._makeCanvas(scene, 'lexicon_overlord', 196, 168, (ctx) => {
      const aura = ctx.createRadialGradient(98, 84, 20, 98, 84, 88);
      aura.addColorStop(0, 'rgba(244, 63, 94, 0.72)');
      aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.42)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, 196, 168);

      // Outer cosmic rings
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(98, 84, 78, 38, 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c084fc';
      ctx.beginPath();
      ctx.ellipse(98, 84, 78, 38, -0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Armored head/core
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(98, 24);
      ctx.lineTo(146, 56);
      ctx.lineTo(138, 122);
      ctx.lineTo(98, 144);
      ctx.lineTo(58, 122);
      ctx.lineTo(50, 56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing eyes & core
      ctx.fillStyle = '#facc15';
      ctx.fillRect(68, 66, 20, 12);
      ctx.fillRect(108, 66, 20, 12);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(98, 102, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(94, 96, 8, 8);
    });
  }

  static _createPlanetEarth(scene) {
    this._makeCanvas(scene, 'campaign_earth', 180, 180, (ctx) => {
      const atmo = ctx.createRadialGradient(90, 90, 56, 90, 90, 88);
      atmo.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
      atmo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = atmo;
      ctx.fillRect(0, 0, 180, 180);

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(90, 90, 62, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(90, 90, 62, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(66, 72, 24, 18, 0.4, 0, Math.PI * 2);
      ctx.ellipse(116, 86, 22, 26, -0.3, 0, Math.PI * 2);
      ctx.ellipse(78, 122, 18, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(42, 54, 42, 8);
      ctx.fillRect(92, 112, 48, 8);
      ctx.restore();

      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(90, 90, 62, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
}
