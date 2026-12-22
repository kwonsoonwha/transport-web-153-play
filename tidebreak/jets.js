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
  hero:[0xa8b4bf,0x8996a3,0x936447,0x838b91,0x151e26,0xff9941],
  dart:[0x737982,0x4b545c,0xa94333,0x772f2c,0x251d29,0xff7631],
  heavy:[0x5b616c,0x373e45,0x944b35,0x833223,0x191f29,0xff7631],
  ace:[0x8a837b,0x635d58,0xcf9e52,0x915527,0x292027,0xff8538],
  fort:[0x646b74,0x495158,0x844b35,0x713933,0x22272e,0xff7531]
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
    const point=(i,w,z)=>[x+sin(i*TAU/9)*r*w*size,y+cos(i*TAU/9)*r*w*size,r*reach*z*.51];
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
  const u=l/2.4,r=.078*u;
  b.loft(x,[[z-1.2*u,0,0,y],[z-.83*u,r,r,y,G],[z-.69*u,r,r,y,c],[z+.73*u,r,r,y,S],[z+.79*u,r,r,y,Y],[z+u,r,r,y,G],[z+u,0,0,y,D]],6);
  for(const sign of [-1,1]){
    const a=x+sign*r*2.1;
    b.tri([x,y,z+.4*u],[x,y,z+u],[a,y,z+.91*u],M);
    b.tri([x,y,z+.45*u],[x,y,z+u],[x,y+sign*r*2.1,z+.9*u],M);
  }
}

// Neutral maintenance paint. The same sheet is sampled by all fixed upper skins,
// so the camouflage, latches and paint joints follow the geometry in a roll.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
function camouflage(hero){
  if(typeof document==='undefined')return alloy;
  let can=document.createElement('canvas'),unit=hero?128:64;
  if(!can.getContext)return alloy;
  can.width=unit*12;can.height=unit*16;
  const c=can.getContext('2d'); if(!c)return alloy;
  let seed=15121;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.scale(unit,unit);c.translate(6,9);c.fillStyle='#f6f6f6';c.fillRect(-6,-9,12,16);
  const stroke=(path,color,w,fill=false)=>{
    c.beginPath();for(const [x,z] of path)c.lineTo(x,z);
    if(fill){c.fillStyle=color;c.fill()}else{c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  };
  const dirty='rgba(12,19,27,.45)';
  function seam(path,w=.011,bolts=false){
    stroke(path.map(([x,z])=>[x,z+.012]),'#ffffff',w*1.7);
    stroke(path,dirty,w);
    if(!bolts)return;
    for(let i=1;i<path.length;i++){
      let [x,y]=path[i-1],[a,b]=path[i],n=Math.ceil(Math.hypot(x-a,y-b)*12);
      c.fillStyle='rgba(8,16,25,.45)';
      for(let j=0;j<n;j++)c.fillRect(mix(x,a,j/n)-.007,mix(y,b,j/n)+.025,.014,.014);
    }
  }
  function hatch(x,z,w,l){
    c.fillStyle='rgba(10,11,14,.075)';c.fillRect(x,z,w,l);
    const d=.04;
    seam([[x+d,z],[x+w-d,z],[x+w,z+d],[x+w,z+l-d],[x+w-d,z+l],[x+d,z+l],[x,z+l-d],[x,z+d],[x+d,z]],.012,true);
  }
  for(let i=0;i<55;i++){
    let x=rand()*11-5.5,z=rand()*16-9;
    stroke([[x,z],[x+rand()*2,z+1],[x+.4+rand(),z+2],[x-.8,z+1.5],[x-.3,z+.5]],
      'rgba(57,68,76,'+rand()*(hero?.094:.28)+')',1,true);
  }
  for(let s of [-1,1]){
    c.save();c.scale(s,1);
    // Walkway markings, access doors and leading edge slats.
    seam([[.34,-6.45],[.52,-5.06],[.58,-3.6],[.62,-1.1],[.46,.56],[.45,4],[.24,5.17]],.014,true);
    for(const z of [-6.72,-5.42,-4.29,-2.34,-1.73,-1.24,-.69,-.13,.83,1.58,2.55,3.88,4.32])
      seam([[0,z],[.49,z],[1.15,z+.23],[1.46,z+.27]],.01,true);
    seam([[.66,-2.55],[1.45,-1.85],[4.97,1.89]],.019,true);
    seam([[1.33,-1.61],[1.33,2.2],[1.55,2.65],[1.45,4.45]],.016,true);
    seam([[1.49,-1.09],[1.49,1.81],[2.13,2.33],[4.97,2.76]],.017,true);
    seam([[1.47,1.74],[2.7,1.83],[4.98,2.51]],.023,true);
    seam([[1.62,1.81],[2.12,.96],[3.61,1.14],[4.08,2.26]],.014,true);
    seam([[2.57,.65],[2.88,.18],[3.56,.94],[3.24,1.38],[2.57,.65]],.012,true);
    for(const x of [1.68,2.14,2.36,3.16,4.21,4.34,4.83])seam([[x,1.38+(x-1.5)*.24],[x,3.2]],.014);
    for(const x of [1.6,2.36,3.27,4.44])seam([[x,-1.78+(x-1.48)*1.063],[x-.16,-.72+(x-1.48)*1.063]],.012,true);
    c.fillStyle='rgba(15,21,24,.16)';c.fillRect(4.49,1,1.09,2.2);
    stroke([[4.68,.87],[4.68,2.81]],hero?'#88909a':'#d86f4b',.15);
    stroke([[4.8,1.1],[4.8,2.81]],'#6c7177',.033);
    c.fillStyle='rgba(13,25,31,.32)';c.fillRect(.702,-.26,.15,2.66);
    stroke([[.71,-.21],[.71,2.59],[1.25,2.59]],'#707b82',.012);
    c.save();c.translate(.995,-.24);c.rotate(Math.PI/2);
    c.fillStyle='#54565b';c.font='bold .09px sans-serif';c.fillText('07  /  219',0,0);c.restore();
    for(let z of [-1.31,-.89,.87,1.88,3.14])hatch(.89,z,.35,.37);
    hatch(1.68,.02,.27,.46);hatch(2.23,1.19,.46,.36);hatch(3.13,1.49,.27,.25);
    seam([[1.43,3.96],[2.98,5.55],[2.98,5.81],[1.41,5.84]],.018,true);
    seam([[1.41,5.46],[2.85,5.65],[2.85,5.86]],.013,true);
    seam([[1.68,4.21],[1.65,5.44],[2.16,5.57],[2.18,4.67]],.012,true);
    hatch(1.778,4.89,.215,.296);
    stroke([[2.79,5.22],[2.79,6.01]],'rgba(65,72,77,.51)',.062);
    c.fillStyle='rgba(14,23,29,.44)';
    for(let a=0;a<4;a++)c.fillRect(2.26,5.37+a*.032,.21-a*.026,.013);
    for(let [x,z,r] of [[.585,-1,.135],[1.24,1.56,.098],[2.24,.44,.11],[3.85,1.78,.095]]){
      c.strokeStyle='#7b8992';c.lineWidth=.015;c.beginPath();c.arc(x,z,r,0,TAU);c.stroke();
      c.fillStyle='#8e959a';c.fillRect(x-r*.6,z-.017,r*1.2,.034);
      for(let i=0;i<6;i++)c.fillRect(x+cos(i*PI/3)*r*.8,z+sin(i*PI/3)*r*.8,.016,.016);
    }
    for(let [x,z] of [[1.12,-.55],[.54,2.75],[2.4,1.03],[3.6,1.93],[1.03,3.7]]){
      c.fillStyle='rgba(20,31,37,.65)';
      for(let i=0;i<4;i++)c.fillRect(x,z+i*.026,.065+rand()*.131,.012);
      stroke([[x-.07,z],[x-.03,z+.06],[x-.11,z+.06],[x-.07,z]],'#ae773e',.016);
    }
    for(let i=0;i<900;i++){
      c.fillStyle='rgba(45,51,57,'+(.02+rand()*.1)+')';
      c.fillRect(rand()*5,rand()*12-6.8,.008+rand()*.016,.021+rand()*.44);
    }
    c.restore();
  }
  hatch(-.28,-1.27,.56,.62);hatch(-.17,1.65,.34,.57);
  c.setTransform(1,0,0,1,0,0);
  let bytes=c.getImageData(0,0,can.width,can.height);
  for(let i=0;i<bytes.data.length;i+=4){
    const d=(rand()-.5)*17;
    for(let j=0;j<3;j++)bytes.data[i+j]+=d;
  }
  c.putImageData(bytes,0,0);
  const sheet=new T.CanvasTexture(can);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=8;
  return new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,map:sheet,specular:0x4c5665,shininess:32});
}
let paintHuman,paintAI;
const lens=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec3 nn;varying vec3 eye;
    void main(){vec4 p=modelMatrix*vec4(position,1.);
      nn=normalize(mat3(modelMatrix)*normal);eye=cameraPosition-p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 nn;varying vec3 eye;
    void main(){vec3 n=normalize(nn),v=normalize(eye);vec3 r=reflect(-v,n);
      float fres=pow(1.-abs(dot(n,v)),3.);
      float sky=smoothstep(-.05,.06,r.y);
      vec3 col=mix(vec3(.017,.047,.071),mix(vec3(.55,.72,.89),vec3(.042,.135,.275),pow(abs(r.y),.35)),sky);
      col+=.45*pow(1.-abs(r.y),15.)*vec3(1.,.77,.54);
      col+=vec3(1.,.81,.52)*pow(max(0.,dot(r,normalize(vec3(.5,.65,-.46)))),64.);
      col=mix(vec3(.041,.047,.057),col,.47+.53*fres);
      gl_FragColor=vec4(col,.54+.42*fres);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
class Shell {
  constructor(){this.p=[];this.n=[];this.c=[];this.uv=[]}
  // Sample a parametric surface. Differentiate before expanding triangles to
  // give all seam vertices the same normal and preserve machined hard edges.
  patch(fn,nu,nv,c,wrap=false){
    const rows=[];
    for(let j=0;j<=nv;j++){
      let row=[];
      for(let i=0;i<=nu;i++){
        const p=fn(i/nu,j/nv);
        row.push({p,n:null});
      }
      rows.push(row);
    }
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const a=rows[j][i===0?(wrap?nu-1:0):i-1].p,
            b=rows[j][i===nu?(wrap?1:nu):i+1].p,
            d=rows[Math.max(0,j-1)][i].p,e=rows[Math.min(nv,j+1)][i].p;
      const n=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      rows[j][i].n=n.cross(new T.Vector3(e[0]-d[0],e[1]-d[1],e[2]-d[2])).normalize().toArray();
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=rows[j][i],b=rows[j][i+1],d=rows[j+1][i],e=rows[j+1][i+1];
      const col=color(typeof c==='function'?c((i+.5)/nu,(j+.5)/nv):c);
      for(const {p,n} of [a,b,d,d,b,e]){
        this.p.push(...p);this.n.push(...n);this.c.push(col.r,col.g,col.b);
        this.uv.push((p[0]+6)/12,1-(p[2]+9)/16);
      }
    }
  }
  mesh(mat=alloy){
    const g=new T.BufferGeometry();
    for(const [key,arr,stride] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,stride));
    g.computeBoundingSphere();return new T.Mesh(g,mat);
  }
}
function interp(rows,u){
  let k=u*(rows.length-1),i=Math.min(rows.length-2,Math.floor(k)),f=k-i;
  return rows[i].map((a,n)=>{
    const b=rows[i+1][n],c=rows[Math.max(0,i-1)][n],d=rows[Math.min(rows.length-1,i+2)][n];
    return a+.5*f*((b-c)+f*((2*c-5*a+4*b-d)+f*(3*a-3*b+d-c)));
  });
}
function pod(batch,x,rows,c,sides=32,samples=24){
  batch.patch((u,v)=>{
    const [z,r,h,y]=interp(rows,v),a=TAU*u;
    return [x+r*sin(a),y+h*cos(a),z];
  },sides,samples,c,true);
}
function swept(b,rows,col,n,m,side){
  for(let s of [1,-1]){
    b.patch((u,v)=>{
      const [x,z1,z2,y,t]=interp(rows,v),z=mix(z1,z2,u);
      const foil=(.298*Math.sqrt(u)-.126*u-.352*u*u+.284*u**3-.102*u**4)*10;
      return [x*side,y+t*s*foil,z];
    },n,m,col);
  }
}

// Tungsten nozzle sleeves, variable petals, ceramic liner and burning gas.
function burn(b,e,f,x,y,z,r,hero){
  const n=hero?28:14;
  const ring=(u,v,rr)=>[x+sin(u)*r*rr,y+cos(u)*r*rr,z+v*r];
  for(let i=0;i<n;i++){
    const a=i*TAU/n,d=(i+1)*TAU/n;
    const quad=(a,d,z1,z2,r1,r2,c,k=1)=>b.q(ring(a,z1,r1),ring(d,z1,r1),ring(d,z2,r2),ring(a,z2,r2),c,k);
    quad(a,d,-2.84,-2.48,1.13,1.16,0x626265);
    quad(a,d,-2.48,-2.42,1.17,1.17,0xc2b6a5);
    quad(a,d,-2.42,-1.6,1.16,1.15,0x4e5258,i%2?.85:1.08);
    quad(a,d,-1.60,-1.54,1.16,1.16,0xa3998c);
    quad(a,d,-1.54,-1.32,1.15,1.11,0x232631);
    quad(a,d,-1.32,-.07,1.11,1,0x2e3034);
    quad(a+.007,d-.012,-1.36,i%2?-.075:0,1.143,1.022,i%2?0x665c56:0x49484a);
    if(hero){
      quad(a+.022,d-.024,-1.34,-1.2,1.154,1.142,0x8a7d6b);
      quad(a+.008,a+.038,-1.31,-.09,1.156,1.034,0x878386);
      quad(a+.04,d-.04,-.26,-.13,1.045,1.037,0x5c5550);
    }
    quad(a,d,-.081,-.015,1.04,.91,0xa9957c,i%2?.92:.71);
    quad(a,d,-.015,-.84,.91,.89,0x685441,i%2?.5:.78);
    const band=(z1,z2,r1,r2,c)=>e.q(ring(a,z1,r1),ring(d,z1,r1),ring(d,z2,r2),ring(a,z2,r2),c);
    band(-.22,-.48,.89,.88,i%2?0x481e11:0x74301a);
    band(-.48,-.65,.88,.86,i%2?0xc54011:0xb73c0e);
    band(-.65,-.77,.86,.84,0xfb7826);
    const gas=(t,s,bias)=>[x+r*sin(t)*s,y+r*cos(t)*s,r*bias];
    for(const [radial,reach,intensity] of [[.89,1.4,.2],[.62,2.13,.24],[.34,2.42,.19]]){
      let old,prev;
      for(const [len,spread,k] of [[0,1,.77],[.18,.93,.34],[.52,.88,.057],[.83,.81,.009],[1,.7,0]]){
        const cur=[gas(a,spread*radial,reach*len),gas(d,spread*radial,reach*len)];
        if(old)for(let [p,v] of [[old[0],prev],[old[1],prev],[cur[0],k],[cur[0],k],[old[1],prev],[cur[1],k]])f.v(p,0xff742f,v*intensity);
        old=cur;prev=k;
      }
    }
  }
  e.disk(x,y,z-r*.779,.84*r,0xf66b20,n);e.disk(x,y,z-r*.76,.76*r,0xff9d41,n);
  e.disk(x,y,z-r*.74,.57*r,0xffcc78,n);e.disk(x,y,z-r*.73,.3*r,0xffe7ac,n);
}
function stabilizer(b,s,x,h,tail,base,tip,hi){
  const uv=(u,v,sign)=>{
    let chord=mix(2.86,1.04,v),front=tail+1.68*v;
    const width=(.028+.075*(1-v))*(sin(u*PI)*.65+.25);
    return [s*(x+v*.61+width*sign),.24+v*h,front+u*chord];
  };
  for(let sign of [-1,1]){
    for(let [u,d,v,w,c] of [[0,.038,0,.92,0x758089],[.038,.72,0,.92,base],[.72,.73,0,.92,0x414b56],[.73,1,0,.92,base],[0,1,.92,.957,tip],[0,1,.957,1,0x454f58]]){
      const a=uv(u,v,sign),r=uv(d,v,sign),k=uv(d,w,sign),l=uv(u,w,sign);
      b.q(a,r,k,l,c);
    }
    // Hinge pins, electrostatic dischargers and narrow service stencils.
    function label(u,v,r,t,c){
      const a=[uv(u,v,sign),uv(u+r,v,sign),uv(u+r,v+t,sign),uv(u,v+t,sign)];
      for(const p of a)p[0]+=s*sign*.016;
      b.q(...a,c);
    }
    label(.076,.2,.62,.008,0x546271);
    label(.1,.79,.13,.033,0x5d6670);
    for(let j=0;j<3;j++)label(.737,.28+j*.25,.069,.026,0x737f8a);
    if(hi){
      for(let k=0;k<3;k++)label(.23,.39+k*.027,.15-k*.03,.012,0x65707a);
      const digit=(n,x)=>{
        for(const k of n){
          let i=+k,hor=i<3;
          const u=x+(i>=5?.068:0),w=hor?.082:.017;
          label(s*sign>0?.766-u-w:u,.55+(hor?i*.059:i%2===1?0:.059),w,hor?.012:.059,0x414d59);
        }
      };
      digit('023456',.22);digit('256',.34);digit('01236',.46);
      label(.22,.724,.31,.014,0x414d59);
    }
  }
  for(const v of [0,1])b.q(uv(v,0,-1),uv(v,0,1),uv(v,1,1),uv(v,1,-1),0x4f5863);
  b.q(uv(0,1,-1),uv(0,1,1),uv(1,1,1),uv(1,1,-1),G);
}
function fighter(key){
  const hero=key==='hero',ace=key==='ace',dart=key==='dart',heavy=key==='heavy';
  const shell=new Shell(),details=new Batch(),e=new Batch(),g=new T.Group(),flame=new Batch(),gun=new Batch();
  const [base,mid,accent,edge,ink]=paints[key],cx=.88,nozzle=5.75;
  if(hero)paintHuman=paintHuman||camouflage(true);else paintAI=paintAI||camouflage(false);
  const skin=hero?paintHuman:paintAI;
  // Slender central fuselage with a separate radome and dorsal turtledeck.
  pod(shell,0,[[-8.45,.012,.012,-.21],[-8.17,.113,.092,-.17],[-7.59,.236,.197,-.123],[-6.85,.358,.289,-.061],
    [-6.22,.456,.373,-.017],[-5.44,.51,.474,.006],[-4.61,.576,.5,0],[-3.59,.648,.54,0],[-2.51,.754,.601,.008],
    [-1.16,.899,.616,.015],[-.48,.999,.604,.021],[.49,1.104,.569,.015],[1.54,1.08,.51,.013],[2.63,1.04,.468,.018],
    [3.55,.744,.373,.028],[4.31,.53,.29,.053],[4.97,.311,.208,.065],[5.23,.171,.11,.057],[5.47,.025,.019,.057]],
    (u,v)=>v<.21?mid:v>.9?0x616774:base,hero?52:20,hero?58:22);
  if(hero)pod(shell,0,[[-8.77,.004,.004,-.211],[-8.46,.019,.019,-.21],[-8.36,.025,.024,-.20]],M,10,4);
  pod(shell,0,[[-3.23,.224,.145,.423],[-2.29,.401,.331,.466],[-1.41,.38,.29,.487],
    [0,.346,.242,.466],[1.62,.304,.218,.406],[2.94,.25,.151,.369],[3.67,.05,.031,.341]],base,hero?28:10,hero?28:10);
  const canShape=(u,v,delta=0)=>{
    const z=mix(-5.93,-2.13,v),a=(u-.5)*PI,w=.468*Math.pow(Math.max(0,sin(v*PI)),.63);
    const height=Math.pow(Math.max(0,sin(PI*Math.pow(v,1.08))),.89);
    return [(w+delta)*sin(a),.351+.294*v+(.607*height+delta)*cos(a),z];
  };
  const glass=new Shell();
  glass.patch((u,v)=>canShape(u,v),hero?36:16,hero?44:18,0xffffff);
  for(let v of [.314,.803])shell.patch((u,t)=>canShape(u,v+t*.017,.012),hero?36:14,2,0x343e47);
  if(hero){
    details.box(0,.77,-3.55,.411,.441,.179,0x24313d);
    details.box(0,.938,-3.61,.309,.181,.18,0x1c2027);
    pod(shell,0,[[-4.216,.01,.01,.849],[-4.123,.125,.115,.882],[-4.019,.151,.158,.884],
       [-3.906,.12,.144,.869],[-3.854,.01,.01,.85]],(u,v)=>v<.25?0x121920:0x8e958f,20,10);
    details.box(0,.719,-4.574,.43,.31,.219,0x1a2530);
    for(let i=0;i<8;i++)details.box(0,.723,-1.46+i*.072,.248,.119,.027,0x46535e);
  }
  for(const s of [-1,1]){
    const x=s*cx;
    pod(shell,x,[[-3.6,.26,.193,-.16],[-3.39,.441,.331,-.174],[-3.19,.487,.384,-.172],
      [-2.76,.507,.445,-.165],[-1.68,.524,.524,-.119],[-.72,.54,.571,-.075],[.419,.563,.611,-.038],
      [1.39,.605,.638,-.028],[2.64,.623,.65,-.064],[3.35,.613,.638,-.082],[4.01,.591,.592,-.093],
      [4.53,.537,.53,-.104]],(u,v)=>v<.063?ink:v<.12?mid:v>.9?0x565b62:base,hero?38:14,hero?36:15);
    burn(details,e,flame,x,-.1,nozzle,.494,hero);
    const span=heavy?6.34:5,tip=ace?2.34:dart?1.99:heavy?.43:1.69;
    const root=heavy?-3.35:-2.43;
    const rows=[[.39,-5.37,4.93,.01,.372],[.64,-4.43,4.942,.046,.33],[1,-3.56,4.81,.062,.245],
      [1.4,root-.19,4.95,.081,.213],[1.625,root+.29,3.32,.056,.175],[1.91,root+.67,2.74,.044,.146],
      [2.42,root+1.26,2.71,.04,.127],[3.17,mix(root,tip,.497),2.713,.018,.111],
      [4.16,mix(root,tip,.772),2.738,.001,.088],[span,tip,2.75,-.044,.042]];
    swept(shell,rows,(u,v)=>u<.054?mid:v>.942?edge:base,hero?25:10,hero?48:16,s);
    // Wing fences and beveled, deflecting control surfaces.
    const elev=new Shell();
    swept(elev,[[1.33,-1.33,.987,.018,.134],[1.83,-.923,1.01,.011,.098],[2.76,.14,.97,-.033,.052],
      [3.05,.451,.951,-.046,.025]],(u,v)=>u<.096?mid:v>.93?edge:base,hero?22:7,hero?12:5,s);
    for(let i=1;i<elev.uv.length;i+=2)elev.uv[i]-=4.95/16;
    part(g,elev,s<0?'port':'starboard',0,-.025,4.95,skin);
    const flap=new Shell();
    swept(flap,[[1.89,-.033,.486,0,.037],[2.61,-.044,.43,-.01,.038],[4.09,-.034,.295,-.046,.031],[4.67,-.021,.162,-.068,.02]],
      (u,v)=>u<.13?0x505c68:mid,hero?8:5,hero?10:5,s);
    for(let i=1;i<flap.uv.length;i+=2)flap.uv[i]-=2.692/16;
    part(g,flap,s<0?'aileronL':'aileronR',0,.027,2.692,skin);
    stabilizer(details,s,1.065,ace?2.38:dart?1.85:2.32,1.93,mid,accent,hero);
    details.box(s*(span-.04),-.027,2.16,.106,.093,1.46,0x5d656f);
    e.box(s*span,.014,2.545,.059,.04,.123,s>0?0xa6ecbf:0xff3d28);
    rocket(details,s*span,-.077,1.82,2.58,0x776453);
    if(hero||heavy)for(let [j,l] of [[2.315,2.94],[3.49,2.35]]){
      details.box(s*j,-.196,.971,.112,.309,1.048,mid);
      if(hero){
        const round=new Batch(),rack=(j===2.315?0:2)+(s>0?1:0);
        rocket(round,0,0,0,l,0x7d654c);
        part(g,round,'rail'+rack,s*j,-.427,j===2.315?.69:1.014);
      }else rocket(details,s*j,-.427,j===2.315?.69:1.014,l,0x7d654c);
    }
    if(hero){
      details.box(s*1.374,.214,-1.064,.083,.069,.66,0x465462);
      for(let i=0;i<9;i++)details.box(s*.926,.578,2.13+.057*i,.242,.036,.021,0x37434d);
      for(let i=0;i<6;i++)details.box(s*.873,.536,.822+.068*i,.237,.051,.026,0x455261);
      details.box(s*.388,.397,3.26,.029,.092,.247,0x505764);
      details.box(s*1.46,.092,3.165,.058,.18,1.2,mid);
    }
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      gun.tri([s*1.479,.096,-1.43],[s*1.48+.137*sin(a),.09+.137*cos(a),-1.74],[s*1.48,.09,-2.41],i%2?Y:W);
    }
  }
  part(g,shell,'skin',0,0,0,skin);part(g,details,'hull');part(g,glass,'canopy',0,0,0,lens);
  part(g,e,'lights',0,0,0,lamps);part(g,flame,'plume',0,0,nozzle,fire);part(g,gun,'flash',0,0,0,fire);
  if(heavy)g.scale.set(1.34,1.3,1.17);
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
        m.scale.z=(.36+1.11*b+flicker)*(1-.23*d+.13*d*sin(19*t));break;
      case 'flash':m.visible=!!gun&&cos(time*92+phase)>-.35;break;
      case 'aileronL':m.rotation.x=roll*.293+lift*.18;break;
      case 'aileronR':m.rotation.x=-roll*.293+lift*.18;break;
      case 'port':m.rotation.x=lift*.78+roll*.22;break;
      case 'starboard':m.rotation.x=lift*.78-roll*.22;break;
      case 'turret':m.rotation.y=gun?0:.36*sin(t*1.55+m.position.x*.14);m.rotation.x=gun?0:.13*cos(t*1.8);break;
      case 'radar':m.rotation.y=t*2.71;break;
    }
  }
}
window.Fleet={make,animate};
})();
