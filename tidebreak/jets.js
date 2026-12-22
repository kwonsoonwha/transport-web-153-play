// Original aircraft built in local flight coordinates. One shared airframe per type.
(() => {
'use strict';
const T = window.THREE, PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos;
const alloy = new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x596875,shininess:42});
const lamps = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const fire = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
  blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true});
const D=0x0c1928, G=0x283847, M=0x62788e, S=0xb6c8d3, W=0xf5ffff, R=0xe63719, Y=0xffbb36;
const paints = {
  hero:[0xe8f0f4,0xb3c6d6,0xff5014,0xb91d0c,0x10253e,0x46efff],
  dart:[0xde3321,0x9e1926,0xffc94b,0xf36412,0x30182a,0xff5a28],
  heavy:[0x535472,0x37374b,0xff3829,0xc01422,0x231c2e,0xff5630],
  ace:[0xffbd3b,0xab5522,0xf1351e,0x9c0026,0x261828,0xffb32b],
  fort:[0x555771,0x393d50,0xec2927,0x981a32,0x17192a,0xff4d17]
};
const rgb=new Map();
function color(c){ if(!rgb.has(c))rgb.set(c,new T.Color(c)); return rgb.get(c); }
class Batch {
  constructor(){this.p=[];this.c=[]}
  v(p,c,k=1){this.p.push(...p);let t=color(c);this.c.push(t.r*k,t.g*k,t.b*k)}
  tri(a,b,c,col,k){this.v(a,col,k);this.v(b,col,k);this.v(c,col,k)}
  q(a,b,c,d,col,k){this.tri(a,b,c,col,k);this.tri(a,c,d,col,k)}
  box(x,y,z,w,h,l,col){
    const a=x-w/2,b=x+w/2,f=z-l/2,r=z+l/2;
    this.plate([[a,f],[b,f],[b,r],[a,r]],y+h/2,h,col);
  }
  // Convex plates use actual top and bottom skins, useful while rolling.
  plate(path,y,h,c){
    const hi=path.map(([x,z])=>[x,y,z]),lo=hi.map(([x,_,z])=>[x,y-h,z]);
    for(let i=2;i<hi.length;i++){
      this.tri(hi[0],hi[i-1],hi[i],c);
      if(h)this.tri(lo[0],lo[i],lo[i-1],c,.65);
    }
    if(h)for(let i=0;i<hi.length;i++){
      const j=(i+1)%hi.length;this.q(hi[i],hi[j],lo[j],lo[i],c,.76);
    }
  }
  // Cross sections [longitudinal z, beam radius, vertical radius, height, material].
  loft(x,sections,n=12){
    let old;
    for(const [z,w,h,y,paint] of sections){
      const ring=[];
      for(let i=0;i<n;i++){
        let a=TAU*i/n;
        ring.push([x+w*sin(a),y+h*cos(a),z]);
      }
      if(old)for(let i=0;i<n;i++){
        const j=(i+1)%n, v=cos((i+.5)*TAU/n);
        const c=typeof paint==='function'?paint(i,v):paint;
        this.q(old[i],old[j],ring[j],ring[i],c,.83+.17*v);
      }
      old=ring;
    }
  }
  disk(x,y,z,r,c,n=16){
    for(let i=0;i<n;i++){
      let a=i*TAU/n,b=(i+1)*TAU/n;
      this.tri([x,y,z],[x+sin(a)*r,y+cos(a)*r,z],[x+sin(b)*r,y+cos(b)*r,z],c);
    }
  }
  mesh(mat=alloy){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    if(mat===alloy)g.computeVertexNormals();
    g.computeBoundingSphere();
    return new T.Mesh(g,mat);
  }
}
function part(g,b,tag,x=0,y=0,z=0,mat=alloy){
  if(!b.p.length)return;
  const m=b.mesh(mat);m.name=tag;m.position.set(x,y,z);g.add(m);return m;
}
// Turbine shroud, individual petals and luminous reheat rings.
function turbine(b,e,x,y,z,r,glow,fine){
  const n=fine?24:12;
  b.loft(x,[[-1.65,1.05,1.04],[-1.3,1.12,1.1,M],[-1.22,1.12,1.1,G],
    [-1.1,1.12,1.1,S],[-.93,1.12,1.1,D],[-.2,.99,.99,i=>i%2?G:M],
    [0,.95,.95,(i)=>i%2?M:S],[.018,.83,.83,G],[-.13,.76,.76,D]]
    .map(([a,w,h,c])=>[z+a*r,w*r,h*r,y,c]),n);
  e.disk(x,y,z-.11*r,.77*r,glow,n);
  e.disk(x,y,z-.10*r,.65*r,0x782416,n);
  e.disk(x,y,z-.09*r,.57*r,0xff9f51,n);
  e.disk(x,y,z-.08*r,.47*r,0xfffacb,n);
  e.disk(x,y,z-.07*r,.30*r,W,n);
}
function plume(b,x,y,r,c){
  // Fade by using linear light at each ring. There is no billboard texture.
  for(const [size,col,reach] of [[.79,c,1],[.44,0xffbe65,.7],[.22,W,.42]]){
    const point=(i,w,z)=>[x+sin(i*TAU/9)*r*w*size,y+cos(i*TAU/9)*r*w*size,r*reach*z];
    for(let i=0;i<9;i++){
      let a=point(i,1,0),d=point(i+1,1,0),b1=point(i,.81,.74),b2=point(i+1,.81,.74);
      for(const [p,k] of [[a,.48],[d,.48],[b1,.2],[d,.48],[b2,.2],[b1,.2],[b1,.2],[b2,.2],[point(i,0,3.4),0]])
        b.v(p,col,k);
    }
  }
}
function fin(b,s,x,y,z,h,l,p,slant){
  const [base,mid,hot,low,ink]=p;
  function at(t,v,depth=0){
    return [s*(x+slant*t+depth),y+h*t,z+l*(t*.58+(1-t*.66)*v)];
  }
  for(const face of [-.066,.066]){
    for(const [a,d,c] of [[0,.21,mid],[.21,.64,base],[.64,.69,ink],[.69,.88,hot],[.88,.94,low],[.94,1,ink]]){
      b.q(at(a,0,face),at(d,0,face),at(d,1,face),at(a,1,face),c);
      b.q(at(a,.77,face*1.03),at(d,.77,face*1.03),at(d,.8,face*1.03),at(a,.8,face*1.03),ink);
    }
    const d=face*1.12;
    b.tri(at(.31,.15,d),at(.57,.39,d),at(.31,.63,d),ink);
    b.tri(at(.31,.26,d*1.03),at(.48,.39,d*1.03),at(.31,.52,d*1.03),hot);
  }
  for(const v of [0,1])b.q(at(0,v,-.066),at(0,v,.066),at(1,v,.066),at(1,v,-.066),v?ink:mid);
  b.q(at(1,0,-.066),at(1,0,.066),at(1,1,.066),at(1,1,-.066),hot);
}
function rocket(b,x,y,z,l,c){
  const u=l/2.4,r=.105*u;
  b.loft(x,[[z-1.2*u,0,0,y],[z-.83*u,r,r,y,G],[z-.69*u,r,r,y,c],[z+.73*u,r,r,y,S],[z+.79*u,r,r,y,Y],[z+u,r,r,y,G],[z+u,0,0,y,D]],6);
  for(const sign of [-1,1]){
    const a=x+sign*r*2.1;
    b.tri([x,y,z+.4*u],[x,y,z+u],[a,y,z+.91*u],M);
    b.tri([x,y,z+.45*u],[x,y,z+u],[x,y+sign*r*2.1,z+.9*u],M);
  }
}
function fighter(key){
  const g=new T.Group(), b=new Batch(), e=new Batch(), f=new Batch(), muzzle=new Batch();
  const p=paints[key],[base,mid,hot,low,ink,glow]=p,hero=key==='hero',ace=key==='ace',heavy=key==='heavy',dart=key==='dart';
  const exit=heavy?5.22:5.04, dx=dart?0:.88;
  const rad=dart?.73:.56;
  b.loft(0,[[-6.6,0,0,-.2],[-6.22,.13,.13,-.16,ink],[-5.2,.34,.30,-.08,mid],
    [-4.99,.38,.33,-.07,hot],[-4.1,.5,.42,0,base],[-2.5,.74,.64,0,base],
    [-1.15,.87,.76,.04,base],[.5,.91,.69,.06,mid],[2.2,.79,.52,.02,base],
    [3.7,.45,.35,0,base],[4.4,.33,.27,-.035,ink],[4.74,0,0,-.12,mid]],hero?16:10);
  // Glass has a luminous sky edge and a dark horizon, with a visible pressure frame.
  const glaze=(i,v)=>v>.91?0xffe4a0:v>.67?0xf6a534:v>.18?0xac4215:0x351e23;
  b.loft(0,[[-4.28,.06,.09,.33],[-3.57,.41,.34,.44,ink],[-2.86,.51,.52,.52,glaze],
    [-2.68,.54,.57,.53,ink],[-2.05,.56,.59,.55,glaze],[-1.31,.50,.52,.59,glaze],
    [-1.18,.49,.5,.59,ink],[-.86,.44,.41,.58,glaze],[-.67,.42,.39,.55,ink],[.41,.33,.25,.54,base],[1.81,0,0,.52,mid]],12);
  b.loft(0,[[.16,.22,.12,.69],[.82,.18,.08,.7,hot],[2.4,.16,.08,.48,hot],[3.8,.12,.06,.305,hot],[4,.06,.03,.255,ink]],8);
  const enginePositions=dart?[0]:[-dx,dx];
  for(const x of enginePositions){
    turbine(b,e,x,-.1,exit,rad,glow,hero);
    plume(f,x,-.1,rad,glow);
  }
  for(const s of [-1,1]){
    const finX=dart?.64:.98;
    const wingX=heavy?6.34:5, start=heavy?-3.25:-2.46;
    const tip=ace?3.7:dart?2.4:heavy?.1:1.64,edge=heavy?2.7:ace?4.1:3.01;
    const point=(t,v)=>{
      const x=.58+(wingX-.58)*t;
      const front=start+(tip-start)*t;
      const back=3.22+(edge-3.22)*t;
      return [x*s,.057-.16*t,front+(back-front)*v];
    };
    const band=(a,d,v,w,c)=>b.q(point(a,v),point(d,v),point(d,w),point(a,w),c);
    for(const [a,d,c] of [[0,.3,base],[.3,.42,mid],[.42,.45,ink],[.45,.7,base],[.7,.74,ink],[.74,.86,hot],[.86,.89,low],[.89,.97,base],[.97,1,ink]]){
      band(a,d,0,.075,ink);band(a,d,.075,.13,c===base?S:c);
      band(a,d,.13,.74,c);band(a,d,.74,.755,ink);
      band(a,d,.755,1,c===base?mid:c);
    }
    const rim=[point(0,0),point(1,0),point(1,1),point(0,1)];
    const lower=rim.map(([x,y,z])=>[x,y-.16,z]);
    b.q(...lower,mid,.7);
    for(let i=0;i<4;i++){const j=(i+1)%4;b.q(rim[i],rim[j],lower[j],lower[i],i===1?hot:ink);}
    const paintAt=(t,v)=>{
      let a=point(t,v);a[1]+=.014;return a;
    };
    b.tri(paintAt(.51,.64),paintAt(.65,.37),paintAt(.51,.23),ink);
    b.tri(paintAt(.52,.64),paintAt(.58,.65),paintAt(.65,.42),hot);
    if(hero)for(let k=0;k<4;k++){
      const a=.145+.035*k;
      b.q(paintAt(.27,a),paintAt(.4,a),paintAt(.4,a+.012),paintAt(.27,a+.012),ink);
    }
    const rail=s*(wingX-.10);
    b.box(rail,-.11,(tip+edge)/2,.13,.17,edge-tip+.49,ink);
    e.box(rail,-.05,edge+.11,.115,.085,.18,s<0?0xff171f:0x15ffd5);
    rocket(b,rail,-.26,(tip+edge)/2-.16,2.15,hot);
    if(hero||heavy){
      for(const t of [.43,.62]){
        const [x,y,z]=point(t,.42);
        b.box(x,y-.25,z,.19,.34,1.21,G);rocket(b,x,y-.45,z,2.42,hot);
      }
    }
    // Upper intakes feed two titanium-vectoring nozzles.
    const cx=.94*s;
    b.loft(cx,[[-2.66,.18,.21,-.16],[-2.18,.39,.42,-.14,ink],[-2.07,.44,.48,-.12,hot],
      [-.62,.54,.54,-.09,base],[.1,.59,.61,-.07,base],[1.36,.64,.65,-.05,mid],
      [2.87,.63,.64,-.07,base],[3.14,.63,.62,-.09,hot],[3.52,.6,.62,-.09,mid],
      [4.22,.58,.58,-.1,ink],[4.36,.43,.44,-.1,G],[4.36,0,0,-.1,G]],hero?12:8);
    b.box(cx,.55,1.52,.42,.085,1.64,ink);
    for(let i=0;i<(hero?8:4);i++)b.box(cx,.604,.85+i*(hero?.17:.34),.39,.04,.074,i<2?hot:M);
    b.box(cx,.44,-.61,.23,.075,.92,hot);
    if(hero){
      for(let i=0;i<3;i++)b.box(.4*s,.48,2.03+.15*i,.17,.035,.087,ink);
      b.box(1.48*s,.11,.45,.17,.26,1.88,ink);
      e.box(1.48*s,.2,1.16,.11,.065,.21,glow);
    }
    if(!ace)fin(b,s,finX,.22,1.52,dart?1.5:heavy?1.48:1.93,2.94,p,dart?.92:.67);
    else fin(b,s,.9,.17,1.34,1.64,3.24,p,1.54);
    // All-moving stabilators articulate from a physical pivot.
    const ctl=new Batch(), tw=heavy?3.6:dart?2.32:2.83;
    ctl.plate([[s*1.05,-.91],[s*tw,.08],[s*tw,.71],[s*1.05,1.11]],.04,.13,base);
    ctl.plate([[s*1.12,-.81],[s*tw,.12],[s*tw,.37],[s*1.12,-.3]],.055,0,ink);
    ctl.plate([[s*1.19,.59],[s*tw,.49],[s*tw,.69],[s*1.19,1.05]],.06,0,hot);
    part(g,ctl,s<0?'port':'starboard',0,-.1,4.09);
    for(let i=0;i<5;i++){
      const a=TAU*i/5;
      muzzle.tri([s*1.51,.09,-1],[s*1.51+.39*sin(a),.09+.39*cos(a),-1.53],[s*1.51,.09,-3.39],i%2?Y:W);
    }
    b.box(s*1.47,-.04,-.59,.18,.19,1.37,G);
  }
  part(g,b,'hull');part(g,e,'lights',0,0,0,lamps);part(g,f,'plume',0,0,exit,fire);part(g,muzzle,'flash',0,0,0,fire);
  if(heavy)g.scale.set(1.34,1.3,1.34);
  return g;
}
function fortress(){
  const g=new T.Group(),b=new Batch(),e=new Batch(),f=new Batch(),flash=new Batch();
  const p=paints.fort,[base,mid,hot,low,ink,glow]=p;
  b.loft(0,[[-17,.28,.36,-1],[-14,2.24,1.62,-.61,ink],[-10,3.25,2.46,-.34,low],
    [-5,3.66,2.89,-.14,mid],[4,4.23,3.15,0,base],[8,4.05,3.14,0,low],
    [11,3.7,2.9,-.25,mid],[14,2.59,2.35,-.29,ink],[15,2,1.9,-.3,M],[15,0,0,-.3,G]],12);
  b.box(0,2.85,-.28,5,.56,11.85,ink);
  b.box(0,3.34,-.45,4.5,.64,10.3,mid);
  b.box(0,3.86,-1.7,4.12,.48,6.72,base);
  b.box(0,4.25,-2.18,4.24,.32,5,ink);
  b.box(0,4.62,-2.18,4.4,.46,5.24,low);
  for(let i=-3;i<=3;i++)e.box(i*.54,4.25,.344,.38,.16,.08,Y);
  b.box(0,5.01,-2,1,.85,.92,G);
  const radar=new Batch();
  radar.box(0,.14,0,.45,1.38,.49,S);radar.box(0,.62,0,4.25,.95,.22,D);
  radar.box(0,.64,.06,4.1,.77,.22,hot);
  for(let i=-3;i<=3;i++)radar.box(i*.58,.69,.22,.074,.82,.14,G);
  part(g,radar,'radar',0,5.41,-2);
  for(const s of [-1,1]){
    const panel=(path,y,d,c)=>b.plate(path.map(([x,z])=>[s*x,z]),y,d,c);
    panel([[2,-11],[24,2.8],[24,9.2],[8,12.8],[2,10]],.35,1.31,mid);
    panel([[3,-9.4],[23.5,3.13],[23.5,7.8],[4,10.4]],.57,.3,base);
    panel([[14.5,-2.91],[19,.08],[19,9.8],[14.5,10.78]],.62,.18,hot);
    panel([[15,-2.48],[16.1,-1.77],[16.1,10.39],[15,10.58]],.72,.11,ink);
    panel([[20,1.26],[23.63,3.7],[23.63,8.6],[20,9.39]],.65,.12,ink);
    panel([[3.1,8],[13,12],[13,14],[4,14.23]],0,.6,low);
    for(let i=0;i<5;i++){
      b.box(s*(20.6+i*.59),.72,6-i*.14,.33,.15,2,Y);
      e.box(s*(14.3+i*1.67),-.22,11.44-i*.37,.65,.2,.32,glow);
    }
    for(let i=0;i<4;i++){
      b.box(s*22,.82,3.8+i,2.33,.22,.64,M);
      b.box(s*22,.98,3.8+i,2.01,.1,.37,ink);
    }
    fin(b,s,21.2,.56,2.18,3.22,6,p,1.34);
    fin(b,s,7.9,1.81,4.5,4.7,8.77,p,2.4);
    for(const x of [5.61,10.12,16.55]){
      const r=x>15?1.34:1.86,z=15.82-(x>15?4.81:0);
      b.loft(x*s,[[z-18,0,0,.14],[z-16,r*.94,r*.99,.06,ink],[z-14,r*1.1,r*1.12,.06,hot],
        [z-8,r*1.12,r*1.16,.06,base],[z-6,r*1.14,r*1.21,.06,mid],
        [z-4,r*1.09,r*1.09,.06,low],[z-2.5,r,r,.06,G]],10);
      b.box(x*s,r*1.11+.15,z-9.14,r*.98,.29,5.6,ink);
      for(let i=0;i<7;i++)b.box(x*s,r*1.11+.34,z-11.67+i*.78,r*.9,.2,.35,i%3?M:hot);
      turbine(b,e,x*s,.06,z,r,glow,false);
      if(x>15){
        const smaller=new Batch();plume(smaller,x*s,.06,r,glow);part(g,smaller,'plume',0,0,z,fire);
      }else plume(f,x*s,.06,r,glow);
    }
    const turret=new Batch();
    turret.box(0,.4,0,2.45,.81,2.28,ink);turret.box(0,1,0,2,.67,1.74,hot);
    turret.box(0,1.39,0,1.43,.28,1.45,mid);
    for(const side of [-1,1]){
      turret.box(.57*side,.87,1.9,.39,.38,3.8,M);
      turret.box(.57*side,.87,3.47,.52,.5,.76,ink);
      turret.box(.57*side,.87,3.86,.32,.3,.04,R);
    }
    part(g,turret,'turret',s*13.31,.61,7.35);
    for(let i=0;i<7;i++){
      const a=i*TAU/7,x=s*13.31;
      flash.tri([x,1.46,10.8],[x+.96*sin(a),1.46+.96*cos(a),11.52],[x,1.46,15.2],i%2?Y:W);
    }
  }
  for(const [radius,z,c] of [[2.05,15.11,hot],[1.72,15.14,Y],[1.26,15.17,0xff7541],[.97,15.2,W]])
    e.disk(0,-.25,z,radius,c,28);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    b.box(2.32*sin(a),2.32*cos(a)-.25,14.76,.61,.49,1.44,i%3?M:Y);
  }
  part(g,b,'hull');part(g,e,'lights',0,0,0,lamps);part(g,f,'plume',0,0,15.82,fire);part(g,flash,'flash',0,0,0,fire);
  return g;
}
const cache=Object.create(null);
function make(kind='hero'){
  if(!Object.hasOwn(paints,kind))kind='hero';
  if(!cache[kind])cache[kind]=kind==='fort'?fortress():fighter(kind);
  const g=cache[kind].clone();g.name=kind;
  g.userData.phase=Math.random()*TAU;
  animate(g,0,0,0,0,false,0);
  return g;
}
function animate(g,time,bank=0,pitch=0,boost=0,gun=false,damage=0){
  const phase=g.userData.phase||0, t=time+phase;
  const flicker=sin(t*35.17)*.069+sin(t*52.11)*.045;
  const b=Math.min(1,Math.max(0,boost)),d=Math.max(0,Math.min(1,damage));
  const roll=Math.max(-1,Math.min(1,bank)),lift=Math.max(-.35,Math.min(.35,pitch));
  for(const m of g.children){
    switch(m.name){
      case 'plume':
        m.scale.z=(.58+1.52*b+flicker)*(1-.23*d+.13*d*sin(19*t));break;
      case 'flash':m.visible=!!gun&&cos(time*92+phase)>-.35;break;
      case 'port':m.rotation.x=lift*.78+roll*.22;break;
      case 'starboard':m.rotation.x=lift*.78-roll*.22;break;
      case 'turret':m.rotation.y=gun?0:.36*sin(t*1.55+m.position.x*.14);m.rotation.x=gun?0:.13*cos(t*1.8);break;
      case 'radar':m.rotation.y=t*2.71;break;
    }
  }
}
window.Fleet={make,animate};
})();
