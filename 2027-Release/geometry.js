    function createEmptyFormation(count) {
      return {
        positions: new Float32Array(count * 3),
        colors: new Float32Array(count * 3)
      };
    }

    function setP(arr, i, x, y, z) {
      const i3 = i * 3;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }



// All parts share a +Z front face and a +Y twelve o'clock orientation.
function buildChronos(count) {
  const formation = createEmptyFormation(count);
  const twoPi = Math.PI * 2;
  const gold = [1, .66, .25];
  const brightGold = [1, .86, .51];
  const bronze = [.51, .28, .12];
  const blue = [.15, .55, 1];
  const steel = [.31, .46, .73];

  let index = 0;
  let seed = 0xC52027;

  function rng() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const spread = magnitude => (rng() - .5) * magnitude;
  function point(x, y, z, color, value = 1) {
    setP(formation.positions, index, x, y, z);
    setP(formation.colors, index++, color[0] * value, color[1] * value, color[2] * value);
  }

  function polar(angle, radius, depth, color, value) {
    point(Math.sin(angle) * radius, Math.cos(angle) * radius, depth, color, value);
  }

  function section(until, populate) {
    const end = Math.floor(count * until);
    for (let n = 0; index < end; n++) populate(n);
  }

  // Rounded gold case with a recessed, knurled ridge along its barrel.
  section(.245, n => {
    const layer = n % 8;
    const angle = rng() * twoPi;
    const specular = .56 + .26 * Math.cos(angle - 5.2) + .12 * rng();
    if (layer < 3) {
      const across = rng();
      const depth = -2.9 + across * 4.35;
      const ribs = .5 + .5 * Math.cos(angle * 144);
      polar(angle, 18.24 + Math.sin(across * Math.PI) * .5 + ribs * .15,
        depth, ribs > .65 ? gold : bronze, specular * (.64 + .28 * ribs));
      return;
    }
    const radii = [18.57, 18.26, 17.83, 17.41, 16.92];
    const heights = [1.73, 2.07, 2.23, 1.65, 1.47];
    const width = layer === 5 || layer === 6 ? .24 : .095;
    polar(angle, radii[layer - 3] + spread(width), heights[layer - 3] + spread(.17),
      layer === 6 ? bronze : brightGold, specular * (.75 + rng() * .24));
  });

  // Minute graduations on a concentric sapphire chapter ring.
  section(.425, n => {
    const minute = n % 60;
    const cardinal = minute % 15 === 0;
    const hour = minute % 5 === 0;
    const theta = minute / 60 * twoPi;
    const mode = Math.floor(n / 60) % 8;
    if (mode < 3) {
      const a = rng() * twoPi;
      const r = mode === 0 ? 16.69 : mode === 1 ? 14.81 : 13.99;
      polar(a, r + spread(.11), .93 + spread(.18),
        mode === 1 ? steel : blue, .32 + .44 * rng());
      return;
    }
    if (mode === 3 && cardinal) {
      const u = rng() * 2 - 1;
      const edge = (1 - Math.abs(u)) * .036;
      polar(theta + spread(edge), 15.66 + u * .45, 1.8 + (1 - Math.abs(u)) * .34 + spread(.13),
        rng() < .24 ? brightGold : blue, .63 + .36 * rng());
      return;
    }
    const run = rng();
    const length = cardinal ? 1.4 : hour ? 1.06 : .48;
    polar(theta + spread(cardinal ? .014 : hour ? .011 : .005),
      16.45 - run * length, 1.3 + spread(.17),
      hour ? brightGold : steel, (hour ? .58 : .37) + .38 * rng());
  });

  // Hand-drawn stroke forms keep Roman numerals upright around the full dial.
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const glyphs = {
    I: [[0, -.69, 0, .69, .125], [-.21, .69, .21, .69, .08], [-.21, -.69, .21, -.69, .08]],
    V: [[-.3, .67, 0, -.68, .15], [0, -.68, .33, .67, .09], [-.43, .69, -.13, .69, .08], [.18, .69, .44, .69, .08]],
    X: [[-.34, .68, .34, -.68, .15], [-.33, -.68, .33, .68, .105], [-.46, .69, -.18, .69, .08], [.18, -.69, .46, -.69, .08], [-.44, -.69, -.19, -.69, .07], [.18, .69, .43, .69, .07]]
  };
  section(.535, n => {
    const hour = n % 12;
    const theta = hour / 12 * twoPi;
    const roman = romans[hour];
    const widths = [...roman].map(letter => letter === 'I' ? .55 : .86);
    const total = widths.reduce((a, b) => a + b, 0);
    const glyph = Math.floor(rng() * roman.length);
    const strokes = glyphs[roman[glyph]];
    const [x0, y0, x1, y1, width] = strokes[Math.floor(rng() * strokes.length)];
    let offset = widths[glyph] / 2 - total / 2;
    for (let k = 0; k < glyph; k++) offset += widths[k];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const t = rng();
    const across = spread(width);
    const x = x0 + (x1 - x0) * t - (y1 - y0) / length * across;
    const y = y0 + (y1 - y0) * t + (x1 - x0) / length * across;
    const size = hour % 3 === 0 ? 1.41 : 1.15;
    const surface = rng() > .31;
    const height = surface ? 1.62 + spread(.09) : 1.24 + spread(.42);
    point(Math.sin(theta) * 12.59 + (x + offset) * size,
      Math.cos(theta) * 12.59 + y * size, height,
      surface ? brightGold : bronze, .59 + .39 * rng());
  });

  // Recessed guilloché filaments and hand-tooled radial accents.
  section(.665, n => {
    const a = rng() * twoPi;
    const groove = n % 23;
    const radius = 3.2 + groove * .43 + .19 * Math.cos(a * 24 + groove * .32) + spread(.085);
    const shade = .24 + .38 * rng() + .15 * Math.cos(a * 2 - .8);
    polar(a, radius, -1.08 + groove * .017 + spread(.16), groove % 5 ? steel : blue, shade);
  });

  // A cutaway lets the teeth, hubs, and spokes sit at slightly different depths.
  const gears = [
    { x: -5.7, y: -3.2, r: 3.26, z: -.38, teeth: 18, color: gold },
    { x: .6, y: -4.5, r: 2.98, z: -.55, teeth: 16, color: steel },
    { x: 5.38, y: -1.7, r: 2.63, z: -.28, teeth: 15, color: gold },
    { x: .1, y: 5.12, r: 2.95, z: -.62, teeth: 16, color: steel }
  ];
  section(.82, n => {
    const gear = gears[n % gears.length];
    const angle = rng() * twoPi;
    const step = (angle / twoPi * gear.teeth) % 1;
    const profile = Math.min(1, step * 6, (1 - step) * 6);
    const trait = rng();
    let a = angle;
    let r = gear.r * (.89 + .12 * profile) + spread(.12);
    if (trait < .15) r = gear.r * .7 + spread(.12);
    else if (trait < .23) r = gear.r * .25 + spread(.15);
    else if (trait < .42) {
      r = gear.r * (.24 + rng() * .47);
      a = Math.round(angle / twoPi * 5) * twoPi / 5 + spread(.045);
    }
    const shade = .38 + .29 * profile + rng() * .24;
    point(gear.x + Math.sin(a) * r, gear.y + Math.cos(a) * r,
      gear.z + spread(.66), gear.color, shade);
  });

  // Layered jewel cap and twelve hour studs.
  section(.86, n => {
    const angle = rng() * twoPi;
    if (n % 3 !== 0) {
      const tilt = Math.acos(rng());
      const radius = .98 + spread(.12);
      point(Math.sin(angle) * Math.sin(tilt) * radius, Math.cos(angle) * Math.sin(tilt) * radius,
        3.12 + Math.cos(tilt) * radius * .55, n % 5 === 0 ? blue : brightGold, .57 + .42 * rng());
      return;
    }
    const theta = Math.floor(n / 3) % 12 * twoPi / 12;
    const radius = 14.34 + Math.sin(angle) * .18;
    polar(theta + Math.cos(angle) * .013, radius, 1.18 + spread(.17), brightGold, .55 + .3 * rng());
  });

  const handDefinitions = [
    { end: .901, length: 8.4, width: .68, z: 2.18, tail: 1.35, color: brightGold, edge: gold },
    { end: .953, length: 12.1, width: .44, z: 2.59, tail: 1.8, color: [.5, .82, 1], edge: blue },
    { end: 1, length: 14.47, width: .17, z: 3.07, tail: 2.84, color: [1, .29, .45], edge: [1, .68, .66] }
  ];
  for (const [handIndex, hand] of handDefinitions.entries()) {


    section(hand.end, n => {
      const t = rng();
      const long = t * (hand.length + hand.tail) - hand.tail;
      const taper = Math.min(1, (1 - t) * 4, t * 9);
      const half = hand.width * (.3 + .7 * taper);
      const flank = spread(2);
      let lateral = flank * half;
      let distance = long;
      let depth = hand.z + .28 * (1 - Math.abs(flank)) + spread(.2);
      if (handIndex === 2 && n % 5 === 0) {
        const a = rng() * twoPi;
        const rad = .49 + spread(.14);
        distance = -2.2 + Math.cos(a) * rad;
        lateral = Math.sin(a) * rad;
        depth = hand.z + spread(.23);
      }


      const highlight = Math.abs(flank) > .67;
      point(lateral, distance, depth, highlight ? hand.edge : hand.color, .57 + .41 * rng());
    });

  }

  return formation;
}
// One immutable clock buffer. Randomized order keeps every component visible at low quality.
function clockBuffer(n){
  const form=buildChronos(n);
  const buffer=new Float32Array(n*7);
  for(let i=0;i<n;i++){
    const j=i*3;
    const dest=((i*7919+17)%n)*7;
    const f=i/n;
    let group=0;
    if(f>=.665&&f<.82)group=4+(i-Math.floor(.665*n))%4;
    if(f>=.86)group=f<.901?1:f<.953?2:3;
    for(let k=0;k<3;k++){
      buffer[dest+k]=form.positions[j+k];
      buffer[dest+3+k]=form.colors[j+k];
    }
    buffer[dest+6]=group;
  }
  return buffer;
}

// Twelve rows of point targets. The GPU samples each glyph directly from the atlas.
function typeAtlas(){
  const cv=document.createElement('canvas');
  cv.width=1200;cv.height=300;
  const g=cv.getContext('2d',{willReadFrequently:true});
  const data=new Float32Array(4096*48*4);
  for(let row=0;row<12;row++){
    const text=row===0?'2027':row===11?'H A P P Y   N E W   Y E A R':String(row);
    g.clearRect(0,0,1200,300);
    g.font=row===11?'bold 66px Arial':'bold 255px "Times New Roman",serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,600,150);
    const pixels=g.getImageData(0,0,1200,300).data;
    const pts=[];
    let x0=1200,x1=0,y0=300,y1=0;
    for(let y=0;y<300;y++)for(let x=0;x<1200;x++){
      const i=(y*1200+x)*4+3;
      if(pixels[i]<80)continue;
      pts.push(x,y,Math.min(pixels[i-12],pixels[i+12],pixels[i-3600],pixels[i+3600])<50?1:0);
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    }
    const scale=row===0||row===11?39/(x1-x0):23/(y1-y0);
    for(let i=0;i<16384;i++){
      const j=3*Math.floor(Math.random()*pts.length/3);
      data.set([(pts[j]-(x0+x1)/2)*scale,((y0+y1)/2-pts[j+1])*scale,pts[j+2],1],(16384*row+i)*4);
    }
  }
  return data;
}

// Coordinates are relative to the spindle. The fourth channel packs material
// and growth time so each twig opens after its parent, even on a late frame.
function treeAtlas(){
 const data=new Float32Array(512*512*4), limbs=[], buds=[];
 let seed=127;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2;
 const trunk=h=>[.65*Math.sin(h*.52),h,.35*Math.sin(h*.43)];
 let weight=0;
 function fork(base,az,up,len,level,birth){
   const width=.018+.009*level*level;
   const tip=[base[0]+Math.cos(az)*Math.cos(up)*len,base[1]+Math.sin(up)*len,base[2]+Math.sin(az)*Math.cos(up)*len];
   weight+=len*Math.sqrt(width);
   limbs.push({base,tip,width,birth,weight,bend:(rand()-.5)*len*.33});
   if(!level){buds.push(tip);return;}
   for(const sign of [-1,1]){
     const lift=up*.73+.22+sign*(.29+rand()*.36);
     fork(tip,az+sign*(.28+rand()*.83),lift,len*(.63+rand()*.16),level-1,birth+.48);
   }
 }
 for(let k=0;k<16;k++){
   const h=7.6+k*.64;
   fork(trunk(h),k*2.39996,.34+k*.054+rand()*.19,6.6-k*.102,6,1.08+k*.097);
 }
 for(let i=0;i<512*512;i++){
   const f=rand(),u=rand(),a=tau*rand();
   let x,y,z,tag;
   if(f<.105){
     const n=i%23,side=i%3-1;
     const dir=n*tau/23+.16*Math.sin(u*6+n)+side*.32*Math.max(0,u-.45);
     const r=(10+3*Math.sin(n*17))*u;
     x=r*Math.cos(dir);z=r*Math.sin(dir);
     y=2.1*Math.exp(-u*6)+.35*rand()+.17*Math.sin(10*u+n);
     tag=.06+u*.88;
   }else if(f<.177){
     const h=u*17.3,t=trunk(h),angle=(i%19)*tau/19+h*.23+rand()*.15;
     const radius=(.24+1.6*Math.exp(-h*.33)+.45*(1-u))*(.7+rand()*.3);
     x=t[0]+Math.cos(angle)*radius;y=h;z=t[2]+Math.sin(angle)*radius;
     tag=.16+u*2.3;
   }else if(f<.49){
     let lo=0,hi=limbs.length-1;
     const q=rand()*weight;
     while(lo<hi){const m=(lo+hi)>>1;if(limbs[m].weight<q)lo=m+1;else hi=m;}
     const {base,tip,width,birth,bend}=limbs[lo],w=width*(1-.45*u)*Math.sqrt(rand());
     x=base[0]+(tip[0]-base[0])*u+w*Math.cos(a)+bend*Math.sin(u*Math.PI);
     y=base[1]+(tip[1]-base[1])*u+w*Math.sin(a)-.11*Math.sin(tau*u);
     z=base[2]+(tip[2]-base[2])*u+w*Math.sin(a);
     tag=birth+u*.48;
   }else{
     const k=Math.floor(rand()*buds.length),b=buds[k];
     const radius=Math.sqrt(u)*(.68+.55*Math.abs(Math.cos(a*2.5+k)));
     x=b[0]+Math.cos(a)*radius;y=b[1]+Math.sin(a)*radius*.83;z=b[2]+rand()*1.42-.71;
     tag=10+4.4+rand()*2.2;
     if(f>.91){
       const end=buds[(k%113)*17%buds.length];
       x=end[0]+.26*Math.sin(u*7+k%113)+.1*Math.cos(a);
       y=end[1]-u*(2.3+4*Math.abs(Math.sin(k%113)));
       z=end[2]+.12*Math.sin(a);
       tag=30+5.3+u*1.6;
     }else if(f>.87)tag+=10;
   }
   data.set([x,y,z,tag],i*4);
 }
 return data;
}
    function lerpColorRGB(c1, c2, t) {
      return [
        c1[0] + (c2[0] - c1[0]) * t,
        c1[1] + (c2[1] - c1[1]) * t,
        c1[2] + (c2[2] - c1[2]) * t
      ];
    }

    // -------------------------------------------------------------------------
    function buildFireworkHarbor(count) {
      const f = createEmptyFormation(count);
      const bursts = [
        { cx: 0,    cy: 7.5,  cz: 0,    r: 12.5, type: 'willow',  c1: [1.0, 0.96, 0.8],  c2: [1.0, 0.68, 0.18] },
        { cx: -17,  cy: 9.5,  cz: -4,   r: 8.8,  type: 'peony',   c1: [1.0, 0.35, 0.65], c2: [0.15, 0.95, 1.0] },
        { cx: 17.5, cy: 10.0, cz: -3,   r: 9.2,  type: 'saturn',  c1: [0.2, 0.95, 1.0],  c2: [0.75, 0.3, 1.0] },
        { cx: -9.5, cy: 15.5, cz: -7,   r: 6.5,  type: 'peony',   c1: [1.0, 0.88, 0.4],  c2: [1.0, 0.28, 0.45] },
        { cx: 10.5, cy: 16.0, cz: -6,   r: 6.8,  type: 'willow',  c1: [0.95, 1.0, 0.85], c2: [0.25, 1.0, 0.72] },
        { cx: -24,  cy: 2.5,  cz: -9,   r: 5.4,  type: 'peony',   c1: [0.6, 0.45, 1.0],  c2: [1.0, 0.45, 0.8] },
        { cx: 24.5, cy: 3.0,  cz: -9,   r: 5.6,  type: 'peony',   c1: [1.0, 0.6, 0.2],   c2: [1.0, 0.95, 0.5] }
      ];

      const skyQuota = Math.floor(count * 0.80);
      for (let i = 0; i < count; i++) {
        if (i < skyQuota) {
          // Pick a burst weighted toward the central giant willow
          const pick = Math.random();
          const b = pick < 0.30 ? bursts[0] : bursts[1 + (i % (bursts.length - 1))];
          const rays = b.type === 'willow' ? 84 : 68;
          const rayId = i % rays;
          // Fibonacci sphere distribution for ultra-realistic firework shell symmetry
          const golden = Math.PI * (3 - Math.sqrt(5));
          const fy = 1 - (rayId / (rays - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - fy * fy));
          const theta = golden * rayId + (b.cx * 0.13);
          const dx = Math.cos(theta) * rad;
          const dy = fy;
          const dz = Math.sin(theta) * rad;

          const t = Math.pow(Math.random(), 0.55); // denser near brilliant tips
          let x, y, z;
          if (b.type === 'saturn' && (i % 3 === 0)) {
            // Saturn equatorial ring
            const a = Math.random() * Math.PI * 2;
            const rr = b.r * (0.95 + (Math.random() - 0.5) * 0.14);
            x = b.cx + Math.cos(a) * rr;
            y = b.cy + Math.sin(a) * rr * 0.28;
            z = b.cz + Math.sin(a) * rr * 0.95;
          } else {
            const dist = t * b.r;
            const droop = b.type === 'willow' ? (t * t * b.r * 0.48) : (t * t * b.r * 0.12);
            const jitter = 0.22 * t;
            x = b.cx + dx * dist + (Math.random() - 0.5) * jitter;
            y = b.cy + dy * dist - droop + (Math.random() - 0.5) * jitter;
            z = b.cz + dz * dist + (Math.random() - 0.5) * jitter;
          }
          setP(f.positions, i, x, y, z);
          const col = lerpColorRGB(b.c1, b.c2, t);
          setP(f.colors, i, col[0], col[1], col[2]);
        } else {
          // Shimmering midnight harbor water reflection below y = -11
          const b = bursts[i % bursts.length];
          const spreadX = (Math.random() - 0.5) * b.r * 1.9;
          const depthZ = (Math.random() - 0.5) * 24.0;
          const ripple = Math.sin(spreadX * 1.6 + depthZ * 0.8) * 0.35;
          setP(f.positions, i, b.cx + spreadX, -11.5 - Math.random() * 5.0 + ripple, b.cz + depthZ);
          const col = lerpColorRGB(b.c1, b.c2, Math.random());
          setP(f.colors, i, col[0] * 0.72, col[1] * 0.72, col[2] * 0.85);
        }
      }
      return f;
    }

    // -------------------------------------------------------------------------
    // FORMATION 3: CHAMPAGNE TOAST & EFFERVESCENT SPLASH
    // -------------------------------------------------------------------------
    function buildChampagneToast(count) {
      const f = createEmptyFormation(count);
      const glassQuota = Math.floor(count * 0.52);
      const bubbleQuota = Math.floor(count * 0.28);

      for (let i = 0; i < count; i++) {
        if (i < glassQuota) {
          // Twin tilted crystal flutes clinking together
          const side = (i % 2 === 0) ? -1 : 1;
          const tilt = side * -0.34;
          const pivotX = side * 6.8;
          const pivotY = -6.5;

          const part = Math.random();
          let lx = 0, ly = 0, lz = 0, r = 0;
          const ang = Math.random() * Math.PI * 2;
          if (part < 0.66) {
            // Elongated slender flute bowl
            const h = Math.random(); // 0 bottom of bowl -> 1 top rim
            ly = 2.0 + h * 15.5;
            r = 0.7 + Math.sin(Math.pow(h, 0.55) * Math.PI * 0.68) * 3.1;
            const isLiquid = h < 0.78 && Math.random() < 0.36;
            const rr = isLiquid ? r * Math.sqrt(Math.random()) : r + (Math.random() - 0.5) * 0.14;
            lx = Math.cos(ang) * rr;
            lz = Math.sin(ang) * rr;
            if (isLiquid) setP(f.colors, i, 1.0, 0.82, 0.36);
            else if (h > 0.94) setP(f.colors, i, 1.0, 0.98, 1.0); // sparkling rim
            else setP(f.colors, i, 0.76, 0.95, 1.0); // crystal glass
          } else if (part < 0.84) {
            // Delicate stem
            ly = -7.5 + Math.random() * 9.6;
            r = 0.36 + (Math.random() - 0.5) * 0.08;
            lx = Math.cos(ang) * r;
            lz = Math.sin(ang) * r;
            setP(f.colors, i, 0.82, 0.94, 1.0);
          } else {
            // Circular crystal base
            const br = Math.sqrt(Math.random()) * 4.2;
            lx = Math.cos(ang) * br;
            lz = Math.sin(ang) * br;
            ly = -7.6 + (1.0 - br / 4.2) * 0.5;
            setP(f.colors, i, 0.72, 0.88, 1.0);
          }

          // Apply celebratory clink tilt
          const rx = lx * Math.cos(tilt) - ly * Math.sin(tilt) + pivotX;
          const ry = lx * Math.sin(tilt) + ly * Math.cos(tilt) + pivotY;
          setP(f.positions, i, rx, ry, lz);
        } else if (i < glassQuota + bubbleQuota) {
          // 3D hollow iridescent champagne bubbles rising from the clink
          const bId = i % 55;
          const seedA = bId * 2.39996;
          const bR = 0.45 + (bId % 7) * 0.34;
          const bx = Math.sin(seedA * 1.7) * (3.5 + (bId / 55) * 16.0);
          const by = 4.0 + (bId / 55) * 18.0;
          const bz = Math.cos(seedA * 2.1) * (3.0 + (bId / 55) * 9.0);
          // Point on hollow sphere surface
          const u = Math.random() * 2 - 1;
          const th = Math.random() * Math.PI * 2;
          const sr = Math.sqrt(Math.max(0, 1 - u * u));
          setP(f.positions, i, bx + Math.cos(th) * sr * bR, by + u * bR, bz + Math.sin(th) * sr * bR);
          const irid = (bId % 3 === 0) ? [1.0, 0.88, 0.48] : (bId % 3 === 1 ? [1.0, 0.65, 0.82] : [0.55, 0.96, 1.0]);
          setP(f.colors, i, irid[0], irid[1], irid[2]);
        } else {
          // Explosive golden champagne splash & foam fountain from the clink point (0, 8.5, 0)
          const stream = i % 16;
          const baseAng = (stream / 16) * Math.PI * 2;
          const t = Math.random();
          const spread = 2.0 + t * 18.5;
          const archY = 8.5 + t * 14.0 - t * t * 14.5;
          const jitter = 0.6 + t * 1.4;
          const x = Math.cos(baseAng) * spread + (Math.random() - 0.5) * jitter;
          const z = Math.sin(baseAng) * spread * 0.65 + (Math.random() - 0.5) * jitter;
          const y = archY + (Math.random() - 0.5) * jitter;
          setP(f.positions, i, x, y, z);
          const c = lerpColorRGB([1.0, 0.98, 0.88], [1.0, 0.72, 0.25], t);
          setP(f.colors, i, c[0], c[1], c[2]);
        }
      }
      return f;
    }

    // -------------------------------------------------------------------------
    // FORMATION 4: FLOATING SKY LANTERNS & NORTHERN LIGHTS AURORA
    // -------------------------------------------------------------------------
    function buildSkyLanterns(count) {
      const f = createEmptyFormation(count);
      const lanternCount = 42;
      const lanterns = [];
      for (let k = 0; k < lanternCount; k++) {
        // Golden-ratio spiral distribution ascending into the night sky
        const frac = k / lanternCount;
        const ang = k * 2.39996;
        const rad = 3.5 + Math.sqrt(frac) * 26.0;
        const scale = 0.75 + (1.0 - frac * 0.45) * 1.15;
        lanterns.push({
          x: Math.cos(ang) * rad * 1.15,
          y: -12.0 + frac * 28.0 + Math.sin(k * 1.9) * 3.0,
          z: Math.sin(ang) * rad * 0.65 - 2.0,
          s: scale
        });
      }

      const lanternQuota = Math.floor(count * 0.64);
      for (let i = 0; i < count; i++) {
        if (i < lanternQuota) {
          const L = lanterns[i % lanternCount];
          const part = Math.random();
          if (part < 0.76) {
            // Curved glowing paper lantern envelope (tapered cylinder)
            const h = Math.random(); // 0 bottom -> 1 dome top
            const ang = Math.random() * Math.PI * 2;
            const profile = 0.68 + Math.sin(h * Math.PI * 0.82) * 0.62;
            const r = profile * 1.35 * L.s;
            const x = L.x + Math.cos(ang) * r;
            const z = L.z + Math.sin(ang) * r;
            const y = L.y + (h - 0.5) * 3.4 * L.s;
            setP(f.positions, i, x, y, z);
            // Warm glowing amber at bottom fading to rich crimson-gold near top
            const col = lerpColorRGB([1.0, 0.92, 0.52], [1.0, 0.34, 0.08], Math.pow(h, 0.85));
            setP(f.colors, i, col[0], col[1], col[2]);
          } else {
            // Incandescent inner flame core
            const r = Math.random() * 0.45 * L.s;
            const a = Math.random() * Math.PI * 2;
            setP(f.positions, i, L.x + Math.cos(a) * r, L.y - 0.95 * L.s + Math.random() * 0.7 * L.s, L.z + Math.sin(a) * r);
            setP(f.colors, i, 1.0, 0.98, 0.85);
          }
        } else {
          // Sweeping 3D Aurora Borealis curtains behind the lanterns
          const ribbon = i % 2;
          const u = Math.random(); // 0..1 across sky
          const x = (u - 0.5) * 66.0;
          const wave = Math.sin(u * Math.PI * 3.2 + ribbon * 1.8) * 7.5 + Math.cos(u * Math.PI * 6.0) * 2.2;
          const curtainH = Math.pow(Math.random(), 0.75) * 14.0;
          const y = 4.0 + Math.sin(u * Math.PI * 2.0 + ribbon) * 3.2 + curtainH;
          const z = -12.0 + wave + (Math.random() - 0.5) * 1.8;
          setP(f.positions, i, x, y, z);
          const heightFrac = curtainH / 14.0;
          const col = ribbon === 0
            ? lerpColorRGB([0.05, 0.96, 0.72], [0.58, 0.25, 1.0], heightFrac)
            : lerpColorRGB([0.08, 0.86, 1.0], [1.0, 0.32, 0.76], heightFrac);
          setP(f.colors, i, col[0], col[1], col[2]);
        }
      }
      return f;
    }

    // -------------------------------------------------------------------------
    // FORMATION 5: 2027 QUANTUM PORTAL (Surreal Toroidal Galaxy & Energy Filaments)
    // -------------------------------------------------------------------------
    function buildQuantumPortal(count) {
      const f = createEmptyFormation(count);
      for (let i = 0; i < count; i++) {
        const u = i / count;
        if (u < 0.58) {
          // Twisted 3D Toroidal Plasma Wormhole
          const majorR = 14.5;
          const minorR = 6.2;
          const t = Math.random() * Math.PI * 2;
          const p = Math.random() * Math.PI * 2;
          const twist = 4.0 * t + p;
          const filament = Math.sin(twist * 3.0) * 0.75;
          const mr = minorR + filament + (Math.random() - 0.5) * 0.9;
          const x = (majorR + mr * Math.cos(p)) * Math.cos(t);
          const y = (majorR + mr * Math.cos(p)) * Math.sin(t) * 0.88;
          const z = mr * Math.sin(p) * 1.65;
          setP(f.positions, i, x, y, z);
          const c = lerpColorRGB([0.0, 0.95, 1.0], [0.72, 0.22, 1.0], 0.5 + 0.5 * Math.sin(t * 2.0 + p));
          setP(f.colors, i, c[0], c[1], c[2]);
        } else if (u < 0.84) {
          // Golden Fibonacci Spiral Arms radiating from portal core
          const arm = i % 5;
          const r = Math.pow(Math.random(), 0.7) * 28.0;
          const ang = (arm / 5) * Math.PI * 2 + r * 0.22 + (Math.random() - 0.5) * 0.25;
          const z = Math.sin(r * 0.35) * 4.5 + (Math.random() - 0.5) * 2.0;
          setP(f.positions, i, Math.cos(ang) * r, Math.sin(ang) * r * 0.78, z);
          const col = lerpColorRGB([1.0, 0.95, 0.72], [1.0, 0.22, 0.58], r / 28.0);
          setP(f.colors, i, col[0], col[1], col[2]);
        } else {
          // Blazing Singularity Core at center
          const th = Math.random() * Math.PI * 2;
          const ph = Math.acos(2 * Math.random() - 1);
          const r = Math.pow(Math.random(), 1.8) * 5.8;
          setP(f.positions, i, r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph));
          setP(f.colors, i, 1.0, 0.94, 0.82);
        }
      }
      return f;
    }


// Upload reference swipe targets once. Rows contain position and color pairs.
function gestureAtlas(){
  const data=new Float32Array(256*512*4);
  const generators=[buildFireworkHarbor,buildChampagneToast,buildSkyLanterns,buildQuantumPortal];
  generators.forEach((build,row)=>{
    const shape=build(16384);
    for(let i=0;i<16384;i++){
      const target=row*32768+i;
      for(let k=0;k<3;k++){
        data[target*4+k]=shape.positions[i*3+k];
        data[(target+16384)*4+k]=shape.colors[i*3+k];
      }
    }
  });
  return data;
}

// Surface samples in sheep space: +X toward the hand, +Y up, +Z inward.
function sheepAtlas(){
 const count=65536, out=new Float32Array(count*8),parts=[];
 let total=0;
 const white=[1,.98,.95],face=[.77,.48,.34],hoof=[.18,.1,.16],black=[.045,.025,.05];
 function puff(x,y,z,w,h,d,color,joint=0,tilt=0,weight=1){
   total+=weight*(w*h+h*d+w*d);
   parts.push({x,y,z,w,h,d,color,joint,c:Math.cos(tilt),s:Math.sin(tilt),total});
 }
 puff(-2,1.76,0,1.31,.91,.93,white);
 // Interlocking curls over a rounded fleece.
 for(let i=0;i<55;i++){
   const a=i*2.39996,u=(i+.5)/27.5-1,v=Math.sqrt(1-u*u),r=.32+.074*Math.sin(i*53);
   puff(-2+1.16*u,1.8+.79*v*Math.cos(a),.78*v*Math.sin(a),r,r,r,white);
 }
 puff(-3.55,1.98,0,.38,.38,.36,white,5);
 for(const side of [-1,1]){
   for(const front of [-1,1]){
     const x=-2+front*.79,z=side*.51,k=1+(front>0?2:0)+(side>0?1:0);
     puff(x,.85,z,.205,.48,.204,white,k);
     puff(x,.46,z,.128,.39,.135,face,k);
     puff(x,.134,z,.183,.134,.16,hoof,k);
   }
   puff(-1.11,2.1,side*.68,.48,.205,.21,[.86,.48,.39],0,.44,2);
 }
 puff(-.81,1.94,0,.61,.695,.69,face);
 puff(-.43,1.57,0,.39,.34,.51,[1,.72,.52],0,0,2);
 puff(-.11,1.615,0,.119,.099,.23,black,0,0,3);
 for(const side of [-1,1]){
   puff(-.48,1.975,side*.557,.121,.155,.095,black,0,0,5);
   puff(-.425,2.036,side*.633,.035,.041,.035,white,0,0,8);
 }
 for(let i=-2;i<=2;i++)puff(-.84,2.53-i*i*.054,i*.257,.37,.277,.267,white);
 for(let i=0;i<count;i++){
   const t=Math.random()*total;
   const {x,y,z,w,h,d,color,joint,c,s}=parts.find(p=>p.total>=t);
   const a=Math.random()*2*Math.PI,b=Math.random()*2-1,r=Math.sqrt(1-b*b);
   const u=r*Math.cos(a),v=r*Math.sin(a);
   const light=.56+.47*Math.max(0,.35*u+.83*v+.4*b)+Math.random()*.13;
   out.set([x+w*u*c-h*v*s,y+w*u*s+h*v*c,z+d*b,joint],i*4);
   out.set([color[0]*light,color[1]*light,color[2]*(light+.15*(1-v)),1],(count+i)*4);
 }
 return out;
}
