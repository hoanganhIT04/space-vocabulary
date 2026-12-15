import { faShieldHalved, faGaugeHigh, faSatelliteDish, faBomb, faBolt } from '@fortawesome/free-solid-svg-icons';

// Local vector textures use the same gentle outlines and colors as the platform.
export class AsteroidTheme {
  static generate(scene) {
    if (scene.textures.exists('orbit_ship')) return;
    const make = (key, width, height, draw) => {
      const texture = scene.textures.createCanvas(key, width, height);
      const ctx = texture.getContext();
      draw(ctx, width, height);
      texture.refresh();
    };
    make('orbit_ship', 84, 96, ctx => {
      ctx.lineWidth = 3; ctx.strokeStyle = '#659e90'; ctx.lineJoin = 'round';
      ctx.fillStyle = '#a4d5b9'; ctx.beginPath(); ctx.moveTo(29,43); ctx.lineTo(10,76); ctx.lineTo(31,70); ctx.lineTo(55,70); ctx.lineTo(74,76); ctx.lineTo(55,43); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7d18a'; ctx.beginPath(); ctx.moveTo(30,73); ctx.quadraticCurveTo(33,91,42,94); ctx.quadraticCurveTo(51,91,54,73); ctx.fill();
      ctx.fillStyle = '#fff6de'; ctx.beginPath(); ctx.ellipse(42,80,6,9,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fffefa'; ctx.beginPath(); ctx.moveTo(42,5); ctx.bezierCurveTo(17,24,21,58,29,75); ctx.quadraticCurveTo(42,83,55,75); ctx.bezierCurveTo(63,58,67,24,42,5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e6a77f'; ctx.beginPath(); ctx.moveTo(42,5); ctx.quadraticCurveTo(31,15,28,29); ctx.quadraticCurveTo(42,33,56,29); ctx.quadraticCurveTo(53,15,42,5); ctx.fill();
      ctx.fillStyle = '#76b8ac'; ctx.beginPath(); ctx.arc(42,44,11,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dcf4e8'; ctx.beginPath(); ctx.ellipse(39,41,4,3,-.4,0,Math.PI*2); ctx.fill();
    });
    for (const [type, fill, edge, crater] of [
      ['normal','#c0d8c3','#8eaf9a','#a6c5ad'], ['armored','#c7b8df','#9e87bc','#ac9cc6'],
      ['golden','#f4d38e','#d1ac63','#dfbc75'], ['fast','#edb5a2','#cf9582','#dba18e'],
      ['boss','#dfb89d','#b98c72','#c69c81']
    ]) {
      make(`orbit_asteroid_${type}`, 110, 110, ctx => {
        const outline = offset => {
          ctx.beginPath();
          for (let i=0; i<11; i++) { const a=i/11*Math.PI*2, r=40+(i%3)*3; const x=55+Math.cos(a)*r,y=52+offset+Math.sin(a)*r; if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y); }
          ctx.closePath();
        };
        ctx.fillStyle=edge; outline(5); ctx.fill();
        ctx.fillStyle=fill; ctx.lineWidth=2.5; ctx.strokeStyle=edge; outline(0); ctx.fill(); ctx.stroke();
        ctx.fillStyle=crater;
        for (const [x,y,r] of [[34,36,10],[72,37,6],[64,69,12],[31,70,5]]) { ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
        ctx.strokeStyle='#fffefa66'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(50,50,29,3.7,4.7); ctx.stroke();
        if(type==='armored') { ctx.strokeStyle='#f7f1ff'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(20,53);ctx.lineTo(87,53);ctx.stroke(); }
        if(type==='boss') { ctx.fillStyle='#866c58'; for(const x of [42,68]) {ctx.beginPath();ctx.arc(x,50,4,0,Math.PI*2);ctx.fill();} ctx.strokeStyle='#866c58';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(43,69);ctx.quadraticCurveTo(55,61,67,69);ctx.stroke(); }
      });
    }
    make('orbit_reticle',130,130,ctx=> {
      ctx.strokeStyle='#55aa91';ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(65,65,58,0,Math.PI*2);ctx.stroke();
    });
    make('orbit_missile',18,42,ctx=> {
      ctx.fillStyle='#6cae9b';ctx.beginPath();ctx.roundRect(4,2,10,29,5);ctx.fill();ctx.fillStyle='#f1c778';ctx.beginPath();ctx.moveTo(4,29);ctx.lineTo(9,41);ctx.lineTo(14,29);ctx.fill();
    });
    for (const [key,glyph,color] of [['shield',faShieldHalved,'#72aeb0'],['slow',faGaugeHigh,'#a08ac0'],['hint',faSatelliteDish,'#7aaa89'],['bomb',faBomb,'#d59d72'],['double',faBolt,'#d4ad57']]) {
      make(`orbit_powerup_${key}`,48,48,ctx=> {
        ctx.fillStyle='#fffefa';ctx.strokeStyle='#dce6cf';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(3,3,42,42,13);ctx.fill();ctx.stroke();
        const [w,h,,,path]=glyph.icon;const scale=22/Math.max(w,h);ctx.translate((48-w*scale)/2,(48-h*scale)/2);ctx.scale(scale,scale);ctx.fillStyle=color;ctx.fill(new Path2D(path));
      });
    }
  }
}
