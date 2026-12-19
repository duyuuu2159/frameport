/* Last Train West — a six-shot animated railway print. Original Canvas artwork.
   The same clock and random seeds drive playback and exported stills. */
(function (scope) {
  'use strict';

  const width = 1600, height = 900, duration = 30000;
  const shots = [
    [2100, 'First light', '破晓的山谷'],
    [7050, 'Platform seven', '七号站台'],
    [12400, 'Over the viaduct', '穿越高架桥'],
    [17400, 'Window seats', '靠窗座位'],
    [22350, 'The last ridge', '最后的山脊'],
    [27600, 'Blue hour', '蓝调时刻']
  ];
  const palettes = [
    ['#49819e','#f5bd99','#ffdf9b','#a2828d','#716882','#33566a','#183c51','#102b39','#feeabc'],
    ['#386d89','#8cc9c8','#ffda98','#6c9696','#427678','#325152','#192f37','#101f29','#ffefc5'],
    ['#d56548','#ff9554','#ffda87','#ca795e','#915451','#315860','#193c46','#0a2630','#fff1ac'],
    ['#285864','#7ab5ab','#ffd99e','#668d8c','#37666a','#203c48','#17323b','#102833','#fff0c2'],
    ['#544a81','#dc6b7a','#ffaf76','#b55368','#743f63','#3b3558','#202545','#141d35','#ffcd9d'],
    ['#0e2644','#275175','#61a5af','#395770','#284059','#122c42','#0a1c31','#071623','#ffefbf']
  ];
  function rng(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  }

  let grain;
  function paper() {
    if (grain) return grain;
    grain = document.createElement('canvas');
    grain.width = grain.height = 256;
    const ctx = grain.getContext('2d'), pixels = ctx.createImageData(256, 256), r = rng(79);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = r() > 0.5 ? 255 : 0;
      pixels.data[i+3] = r() * 16;
    }
    ctx.putImageData(pixels, 0, 0);
    return grain;
  }

  function draw(canvas, milliseconds) {
    const ms = Math.min(duration - 1, Math.max(0, milliseconds));
    const n = Math.floor(ms / 5000), t = (ms % 5000) / 5000, p = palettes[n];
    const c = canvas.getContext('2d', { alpha: false });
    c.save();
    c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const dark = p[7], ivory = '#ffdf9c', metal = '#182934';
    function rect(x, y, w, h, fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
    function oval(x, y, rx, ry, fill) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
    }
    function poly(fill, ...a) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i+1]);
      c.closePath();
      c.fill();
    }
    function line(color, w, ...a) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i+1]);
      c.stroke();
    }
    function gradient(start, end, ...colors) {
      const g = c.createLinearGradient(0, start, 0, end);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length-1), color));
      return g;
    }
    function glow(x, y, radius, color) {
      const g = c.createRadialGradient(x, y, 1, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0,7) + '00');
      rect(x-radius, y-radius, radius*2, radius*2, g);
    }
    function sky(sx, sy, size) {
      const r = rng(8+n);
      rect(0, 0, width, height, gradient(0, 570, ...p.slice(0, 3)));
      if (n === 5 || n === 4) {
        for (let i = 0; i < (n === 5 ? 280 : 65); i++) {
          const x = r()*width, y = r()*380, a = r()*1.7 + 0.3;
          oval(x, y, a, a, '#ffeebaca');
          if (i%23 === 1) {
            line('#fff6dbaf', 1.2, x-6,y,x+6,y);
            line('#fff6dbaf', 1.2, x,y-6,x,y+6);
          }
        }
      }
      glow(sx, sy, size * 2.4, p[8]+'6a');
      oval(sx, sy, size, size, p[8]);
      for (let i = 0; i < 29; i++) {
        const x = r()*2090 - 420 + (t-0.5)*(n===3?600:72);
        const y = 36 + r()*390, w = 60+r()*450, h = 3+r()*24;
        const hue = n===5 ? '#5785a441' : p[8]+(i%2 ? '85':'45');
        poly(hue, x-w*0.18,y+h*0.9, x+w*0.19,y, x+w*0.4,y+h*0.2, x+w*0.8,y-h*0.7,
          x+w*0.66,y+h*0.13, x+w*1.6,y+h*0.17, x+w*0.62,y+h*0.68);
        if (i%4===0) rect(x,y+h*1.45,w*0.85,2.5,hue);
      }
    }

    function hills(knots, base, jag, color, seed) {
      // Midpoint displacement gives each ridge a stable, ragged silhouette.
      const r = rng(seed), a = [];
      function ridge(x,y,x1,y1,spread) {
        if (x1-x < 9) return a.push(x,y);
        const u=(x+x1)/2, v=(y+y1)/2 + spread*(r()-0.5);
        ridge(x,y,u,v,spread*0.62);
        ridge(u,v,x1,y1,spread*0.62);
      }
      for (let i=2; i<knots.length; i+=2) {
        ridge(knots[i-2],knots[i-1],knots[i],knots[i+1],jag);
      }
      poly(color, ...a, ...knots.slice(-2), knots[knots.length-2],base, knots[0],base);
    }
    function peak(x,y,s,snow,face,shade) {
      c.save(); c.translate(x,y); c.scale(s,s);
      poly(face, -535,431, -280,234, -223,168, -204,165, -124,84, -89,76,
        -31,18, 0,0, 48,58, 86,73, 194,170, 260,185, 533,440);
      poly(shade, 0,0, 48,58, 86,73, 194,170, 260,185, 533,440, 90,408, -20,105, 20,84);
      poly(shade, -124,84, -89,76, -70,109, -37,122, -92,117, -103,145, -158,167, -90,89);
      poly(snow, -272,229, -223,168, -204,165, -124,84, -89,76, -31,18, 0,0, 48,58,
        86,73, 154,141, 70,92, 56,101, 7,42, 32,94, -7,71, -62,144, -30,72,
        -90,115, -43,51, -82,82, -97,105, -121,100, -114,123, -139,133,
        -197,221, -179,165, -206,179);
      poly(snow, -360,296,-248,193,-228,195,-305,239);
      poly(shade, -240,215,-139,156,-200,216,-274,259);
      poly(snow, 143,146,194,170,260,185,312,235,235,196,206,211);
      c.restore();
    }
    function pine(x, y, h, color, tilt = 0) {
      const w = h * 0.195;
      rect(x-w*0.064, y-h*0.48, w*0.13,h*0.5,color);
      const a=[x+tilt,y-h], b=[];
      for (let i=1; i<=8; i++) {
        const v=i*0.1, dx=w*(0.18+v), u=x+tilt*(1-v), z=y-h*(1-v);
        a.push(u-dx,z, u-dx*0.49,z-0.018*h);
        b.unshift(u+dx*0.42,z-0.022*h, u+dx,z+0.012*h);
      }
      poly(color, ...a, ...b);
    }
    function forest(y, slope, height, color, seed) {
      const r=rng(seed);
      let x=-50;
      while(x<1660) {
        const z=y+x*slope+Math.sin(x/130+seed)*18, h=height*(0.4+r()*0.8);
        rect(x,z-0.32*h,h*0.27,480,color);
        if (height>70) pine(x,z,h,color);
        else poly(color, x-h*0.2,z, x,z-h, x+h*0.24,z);
        x+=h*(r()*0.09+0.09);
      }
    }
    function birds(x,y,amount,size) {
      const r=rng(20);
      for (let i=0;i<amount;i++) {
        const u=x+r()*300+t*238, v=y+r()*125-54*t;
        const s=(0.6+r()*0.7)*size, w=s*(0.65+0.35*Math.cos(19*t+i));
        poly(p[6],u-s,v-w*0.68,u-s*0.38,v-w*0.65,u,v,u+s*0.47,v-w*0.78,
          u+s,v-w*0.86,u+s*0.45,v-w*0.54,u,v+s*0.28,u-s*0.46,v-w*0.4);
      }
    }
    function lake(y, sx) {
      const r=rng(30);
      rect(0,y,width,930-y,gradient(y,895,n===4?'#be6072':'#72aeaa',p[5]));
      for(let i=0;i<560;i++){
        const v=r()*(900-y), x=width*r(), w=3+r()*83;
        const glint=Math.abs(x-sx)<r()*(v*0.25+116);
        rect(x+Math.sin(t*9+i)*6,y+v,w,r()*3+0.6,glint?p[8]+'d6': i%4?p[6]+'38':'#ffefb465');
      }
    }
    function bridge(y,span,hue) {
      rect(0,y,width,16,hue);
      rect(0,y+18,width,9,hue);
      rect(0,y+4,width,2,p[4]);
      for(let x=-span*0.36; x<width; x+=span) {
        poly(hue, x-13,y+12, x+13,y+12, x+34,930,x-34,930);
        rect(x-27,y+23,54,20,hue);
        c.beginPath();
        c.moveTo(x,y+25);
        c.lineTo(x+span,y+25);
        c.lineTo(x+span,y+span*0.72);
        c.bezierCurveTo(x+span,y-span*0.06,x,y-span*0.06,x,y+span*0.72);
        c.fillStyle=hue;
        c.fill();
        line(hue,5,x,y+span*0.72,x+span*0.25,y+24,x,y+span*0.38);
        line(hue,5,x,y+span*0.72,x-span*0.25,y+24,x,y+span*0.38);
      }
      for(let x=0;x<width;x+=27)rect(x,y-11,2,13,hue);
      rect(0,y-11,width,2,hue);
    }
    function express(x,y,s,night=false) {
      const body = night ? '#a8383e' : '#e94226', base=night?'#702537':'#ac271c';
      const trim = night?'#f59d55':'#ffdfad', glass=night?'#ffdb8a':'#234855';
      c.save(); c.translate(x,y); c.scale(s,s);
      for(let i=0; i<7; i++){
        c.save(); c.translate(-410*i,0);
        for(const q of [-321,-96]){
          for(const dx of [-19,19]){
            oval(q+dx,-14,14,14,metal);
            oval(q+dx,-14,7,7,'#48616b');
            oval(q+dx,-14,3,3,metal);
          }
          rect(q-36,-19,72,7,metal);
        }
        rect(-423,-64,42,32,metal);
        rect(-385,-34,327,14,metal);
        poly('#253a44',-400,-106,-390,-117,-90,-117,-57,-111,-40,-95,-400,-95);
        rect(-368,-122,62,7,metal);
        rect(-225,-121,79,7,metal);
        if(!i){
          poly(body,-400,-109,-94,-109,-63,-106,-43,-91,-25,-64,-8,-54,0,-29,-400,-29);
          poly(trim,-398,-96,-58,-96,-29,-60,-61,-47,-398,-47);
          poly(glass,-64,-89,-45,-89,-28,-65,-54,-65);
          poly(glass,-98,-89,-75,-89,-65,-65,-98,-65);
          poly('#e7e5bc',-61,-86,-49,-86,-45,-80,-57,-80);
          poly(body,-152,-101,-111,-101,-111,-48,-152,-48);
          rect(-145,-88,27,30,glass);
          for(let a=0;a<4;a++){
            rect(-367+a*51,-90,41,29,metal);
            for(let q=0;q<5;q++)rect(-365+a*51,-87+q*5,37,1.8,'#637074');
          }
          rect(-400,-52,329,4,body);
          poly(base,-400,-38,-68,-38,-11,-49,0,-29,-400,-29);
          poly(metal,-57,-29,-6,-29,2,-10,-41,-10);
          rect(-22,-53,13,9,'#fff9cd');
          glow(-13,-48,night?66:31,'#fff9cbe0');
          if(night)poly('#fff5b14f',-11,-52,300,-35,277,12,-11,-46);
          for(let k=0;k<4;k++)rect(-105,-42+k*7,25,2,trim);
          line(metal,2,-339,-117,-278,-154,-192,-117);
          line(metal,3,-318,-155,-246,-155);
          line(metal,2,-198,-117,-298,-145);
          line('#ffcb8c',2,-399,-107,-88,-107,-62,-104);
        } else {
          rect(-400,-107,395,76,body);
          rect(-400,-97,395,45,trim);
          rect(-400,-38,395,7,base);
          rect(-394,-108,378,3,'#ffbf84');
          rect(-396,-51,390,2,trim);
          rect(-36,-96,25,61,base);
          rect(-32,-89,17,25,glass);
          for(let j=0;j<8;j++){
            const a=-390+j*44;
            rect(a,-90,36,29,metal);
            rect(a+2,-88,32,25,glass);
            poly(night?'#d87a3c':'#5c8c90',a+2,-88,a+29,-88,a+15,-73,a+2,-67);
            rect(a+21,-88,1,25,metal);
            rect(a+1,-82,33,1,metal);
            if (j%3===i%3) {
              oval(a+12,-71,4,5,metal);
              rect(a+7,-67,11,6,metal);
            }
          }
        }
        c.restore();
      }
      c.restore();
    }
    function cabin(x,y,s) {
      c.save(); c.translate(x,y); c.scale(s,s);
      rect(-120,-95,271,96,'#96392d');
      rect(38,-94,113,97,'#61262b');
      poly('#5a2a2b',38,-94,93,-151,151,-94);
      rect(0,-161,18,70,dark);
      poly('#283943',-152,-91,-84,-154,93,-154,41,-91);
      line('#ed7647',8,-151,-92,42,-92,94,-152,164,-88);
      for(let i=0;i<5;i++) {
        const dx=-99+i*48;
        rect(dx,-69,28,41,'#ffb753');
        rect(dx+12,-69,4,41,'#603334');
        rect(dx,-52,28,4,'#603334');
        glow(dx+14,-45,41,'#ffa8467f');
      }
      rect(-128,-13,283,15,'#243c41');
      c.restore();
    }
    function mast(x,y,h) {
      rect(x,y-h,10,h,dark);
      rect(x-47,y-h+9,126,7,dark);
      for(let i=0;i<4;i++)rect(x-36+i*32,y-h-1,8,15,dark);
      line(dark,4,x,y-h+68,x+63,y-h+14);
    }

    if(n===0) {
      sky(538,368-49*t,121);
      hills([-5,350,300,284,430,330,900,440,1610,221],700,92,p[3],40);
      peak(1110-t*41,123,1.07,'#ffe4b4',p[4],p[5]);
      peak(1408-t*41,210,0.9,'#f1b99e',p[4],p[5]);
      hills([-10,334,520,509,850,515,1190,449,1610,385],730,77,p[5],8);
      lake(544,515);
      c.save(); c.beginPath();
      c.moveTo(0,300); c.lineTo(700,590); c.lineTo(566,611); c.lineTo(613,620); c.lineTo(277,663); c.lineTo(447,681); c.lineTo(0,772); c.clip();
      forest(497,0.19,89,p[6],21);
      c.restore();
      c.save(); c.beginPath();
      c.moveTo(1600,282); c.lineTo(766,586); c.lineTo(1113,614); c.lineTo(901,637); c.lineTo(1262,712); c.lineTo(1159,735); c.lineTo(1600,879); c.clip();
      forest(767,-0.19,92,p[6],20);
      c.restore();
      for(let i=0;i<9;i++)pine(62+i*42-98*t,958,545-i*36,dark);
      birds(230,102,9,21);
    } else if(n===1 || n===5) {
      const night=n===5;
      sky(night?1090:1220,night?184:224,night?71:86);
      peak(447,132,1.45,night?'#6498ac':'#fff3cf',p[3],p[4]);
      peak(124,220,1.1,night?'#6897a8':'#ffe6b8',p[3],p[4]);
      hills([-10,430,333,480,688,404,1020,515,1610,298],801,72,p[4],31);
      forest(515,-0.01,62,p[5],8);
      forest(650,-0.05,158,p[6],27);
      cabin(night?440:892,611,night?1.32:1.54);
      if (!night) {
        mast(1318,625,360);
        line(dark,3,-10,166,555,246,1323,267,1610,210);
        rect(292,344,12,288,dark);
        rect(235,355,129,108,ivory);
        rect(242,362,115,94,p[6]);
        poly(ivory,276,378,323,378,323,391,302,440,286,440,309,391,276,391);
        birds(669,89,5,12);
      }
      rect(0,611,1600,300,p[5]);
      for(let i=0;i<7;i++)rect(0,615+i*i*6,1600,2+i*1.8,i%2?p[6]:dark);
      express(night?2210*t:2050*t-1430,703,night?1.05:1.28,night);
      forest(1002,-0.03,174,dark,16);
      pine(66-50*t,922,night?696:493,dark);
      pine(1486,930,night?720:497,dark);
      pine(1568,912,468,p[6]);
    } else if(n===2 || n===4) {
      const eve=n===4, x=eve?533:1088;
      sky(x,eve?334:291,eve?126:175);
      hills([-10,263,190,345,428,306,600,410,868,380,1070,440,1300,347,1610,272],720,70,p[3],35);
      peak(eve?1247:422,eve?175:148,0.94,eve?'#f58271':'#ffcd87',p[3],p[4]);
      peak(eve?1505:108,211,0.93,eve?'#e16b6e':'#f6aa6a',p[3],p[4]);
      hills([-20,342,475,395,818,529,1098,471,1232,501,1620,326],750,104,p[4],85);
      hills([-10,353,310,483,820,550,1130,527,1450,430,1610,417],720,67,p[5],22);
      lake(578,x);
      c.save(); c.beginPath();
      c.moveTo(0,261); c.lineTo(676,590); c.lineTo(0,831); c.clip();
      forest(511,0.17,68,p[6],8);
      c.restore();
      c.save(); c.beginPath();
      c.moveTo(1600,288); c.lineTo(1156,607); c.lineTo(1335,621); c.lineTo(1240,637); c.lineTo(1600,735); c.clip();
      forest(898,-0.25,75,p[6],5);
      c.restore();
      const y=eve?586:646;
      bridge(y,eve?227:325,dark);
      express(eve?2030*t:270+1540*t,y,eve?0.56:1.19,eve);
      if(eve){
        mast(1184,903,599);
        line(dark,4,-5,184,589,330,1187,305,1610,125);
        forest(917,-0.11,172,dark,12);
        pine(1540,962,722,dark);
      } else {
        pine(-42+65*t,932,565,dark);
        pine(73+65*t,940,407,dark);
        pine(188+65*t,965,285,dark);
        pine(1530+33*t,916,453,dark);
        pine(1380+33*t,988,357,dark);
        forest(955,0.01,100,dark,1);
      }
      birds(eve?170:525,eve?133:117,7,14);
    } else {
      sky(1200,199,91);
      hills([-10,176,310,305,639,193,1004,305,1605,173],701,109,p[3],1);
      forest(464,-0.08,123,p[4],19);
      rect(0,711,1600,191,dark);
      express(3060+1750*t,782,5.15);
      for(let i=0;i<3;i++)mast(-1800+i*1430+2200*t,910,990);
      line(dark,6,-10,77,1019,155,1610,59);
      forest(960,0.02,186,p[6],49);
    }
    rect(0,0,1600,900,c.createPattern(paper(),'repeat'));
    c.restore();
  }

  scope.FramePortFilm = { draw, shots, width, height, duration };
})(globalThis);
