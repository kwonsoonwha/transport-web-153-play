'use strict';
const jerseyNos=[7,34,21,55,12,9,47,16,3];
function View(canvas,hud){
 const W=480,H=270,ink='#121327',night='#222346',dark='#453858',white='#fff7e3',sun='#ffcf54',mint='#60f8e4';
 const {clamp,bases}=Physics,round=Math.round,pi=Math.PI;
 const sheet=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
 const stage=sheet(),ctx=stage.getContext('2d'),out=canvas.getContext('2d'),ui=hud.getContext('2d');
 let c=ctx,seed=31;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const skin=['#712f36','#b84b36','#e67c47','#ffb567','#ffe4a3'],blue=['#132039','#28417a','#3058ae','#478cea','#95ddff'],red=['#501b35','#a32247','#dd3043','#ff5744','#ff9771'],ice=['#414772','#7186af','#b0cce1','#e3f2ef','#fffde7'],hide=['#4f2430','#873537','#b4572c','#ea8c3e','#ffcc66'];
 const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),Math.max(1,round(w)),Math.max(1,round(h)))}
 function oval(x,y,rx,ry,col){
  x=round(x);y=round(y);ry=Math.max(1,round(ry));c.fillStyle=col;
  for(let i=-ry;i<=ry;i++){let w=round(rx*Math.sqrt(1-i*i/((ry+.22)**2)));c.fillRect(x-w,y+i,2*w+1,1)}
 }
 function line(a,b,r,col){
  let [x,y]=a,[u,v]=b,n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  r=Math.max(0,round(r));c.fillStyle=col;
  for(let i=0;i<=n;i++)c.fillRect(round(x+(u-x)*i/n)-r,round(y+(v-y)*i/n)-r,2*r+1,2*r+1)
 }
 function poly(col,...p){
  const ys=p.filter((_,i)=>i%2);
  c.fillStyle=col;
  for(let y=Math.floor(Math.min(...ys));y<=Math.ceil(Math.max(...ys));y++){
   const xs=[];
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>y)!==(p[j+1]>y))xs.push(round(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])))
   }
   xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)c.fillRect(xs[i],y,xs[i+1]-xs[i]+1,1)
  }
 }
 function local(x,y,s,f,fn){c.save();c.translate(round(x),round(y));c.scale(s*f,s);fn();c.restore()}
 function tube(a,b,r,p){
  const x=b[0]-a[0],y=b[1]-a[1],d=Math.max(.1,Math.hypot(x,y)),u=-y/d,v=x/d;
  for(const [i,w,z] of [[-1,r+1.4,0],[0,r,0],[2,r*.82,-r*.14],[3,r*.54,-r*.33],[4,r*.14,-r*.69]]){
   const col=i<0?ink:p[i],A=[a[0]+u*z,a[1]+v*z],B=[b[0]+u*z,b[1]+v*z];
   poly(col,A[0]+u*w,A[1]+v*w,A[0]-u*w,A[1]-v*w,B[0]-u*w,B[1]-v*w,B[0]+u*w,B[1]+v*w);
   oval(...A,w,w,col);oval(...B,w,w,col)
  }
 }
 function ball(x,y,r,turn=0){
  r=Math.max(2,round(r));oval(x,y,r+1,r+1,ink);oval(x,y,r,r,'#88abcb');oval(x,y-r*.14,r*.94,r*.83,white);
  for(const side of [-1,1])for(let i=-4;i<=4;i++){
   let u=side*r*(.32+i*i*.023),v=i*r*.17;
   rect(x+u*Math.cos(turn)-v*Math.sin(turn),y+v*Math.cos(turn)+u*Math.sin(turn),r*.14,r*.124,'#d53244')
  }
  rect(x-r*.42,y-r*.61,r*.58,r*.24,'#fff')
 }
 // The pocket is drawn behind the ball. Laces and thumb close in front of it.
 function glove(x,y,s,dir,close,held){
  local(x,y,s,dir,()=>{
   oval(-1,2,17,17,ink);oval(-1,2,15,15,hide[1]);
   for(let j=0;j<4;j++){
    let a=[-10+j*6,5],b=[-14+j*6+close*7,-12-Math.sin(j*.83)*6+close*7];
    tube(a,b,3.7,hide);rect(b[0]-3,b[1]+2,7,2,ink);rect(b[0]-1,b[1]+1,2,3,hide[4])
   }
   oval(0,0,11,10,hide[0]);oval(1,0,8,7,'#381f30');
   if(held)ball(0,-1,7,.38);
   tube([2,13],[14-close*11,-7+close*5],4.5,hide);
   if(close>.12)tube([-12,6],[-13+close*13,-9],3.2,hide);
   for(let j=0;j<5;j++)rect(-10+j*4,11+Math.sin(j*.8)*2,2,3,hide[4]);
   rect(-10,14,18,5,ink);rect(-8,15,14,3,red[2]);rect(-5,16,7,1,sun)
  })
 }
 function fingers(x,y,s,dir,open,held){
  local(x,y,s,dir,()=>{
   tube([-23,9],[-6,3],7,skin);
   tube([-22,9],[-19,8],8,blue);
   oval(-5,1,12,11,ink);oval(-5,1,11,10,skin[2]);
   for(let i=0;i<2;i++)tube([-6,5+i*3],[6+open*6,3+i*4+open*(i+1)*2],2.1,skin);
   if(held)ball(3,-3,10,-.42);
   for(let i=0;i<2;i++){
    const mid=[-1+i*5,-11+i*2-open*(5-i*2)];
    tube([-11,-3+i*3],mid,2.4,skin);
    tube(mid,[5+i*4+open*6,-7+i*3-open*(10-i*3)],2,skin)
   }
   tube([-7,9],[5,6+open*6],2.6,skin);
   if(held){oval(4,0,6,4,white);rect(7,-2,1,4,red[2]);rect(2,-2,1,2,red[2])}
  })
 }
 function stadium(){
  const layer=sheet();c=layer.getContext('2d');seed=317;
  const colors=['#323677','#614887','#a3548c','#db6787','#fd8d6d','#ffb769','#ffdb83'];
  for(let j=0;j<colors.length;j++)rect(0,j*8,480,9,colors[j]);
  oval(302,37,17,17,'#fff7b2');for(let y=39;y<56;y+=4)rect(280,y,48,1,'#ffba63');
  for(let i=0;i<49;i++){
   let x=random()*480,y=random()*40;rect(x,y,random()*39,1,'#ffbd9199');rect(x+6,y-2,random()*14,2,'#cc758d88')
  }
  for(let i=0;i<63;i++){
   let x=i*8,h=9+random()*26;
   rect(x,61-h,7+random()*7,h,'#494473');rect(x+2,59-h,4,4,'#494473');
   for(let j=1;j<h/4;j++)if(random()>.38)rect(x+1,60-h+j*4,4,1,'#ffb465')
  }
  for(let x of [48,146,333,435]){
   rect(x-2,26,4,46,ink);rect(x-14,17,29,13,ink);
   for(let i=0;i<7;i++)for(let j=0;j<3;j++){rect(x-13+i*4,18+j*4,3,3,'#ffdf7a');rect(x-13+i*4,18+j*4,2,2,'#fff')}
  }
  for(let x=0;x<480;x++){
   let h=round(51-Math.pow((x-240)/53,2));rect(x,h,1,82-h,night);rect(x,h,1,1,sun);rect(x,h+12,1,2,'#3288b6');
   }
  for(let x=0;x<480;x+=3){let h=round(51-Math.pow((x-240)/53,2));
   for(let j=h+3+round(random()*2);j<78;j+=4){
    if(j-h>10&&j-h<16)continue;
    let col=[ice[2],red[3],mint,blue[2],sun,dark,skin[3]][Math.floor(random()*7)];
    rect(x,j,2,2,col);rect(x,j-1,1,1,skin[3])
   }
  }
  rect(0,77,480,12,'#163a57');rect(0,76,480,1,sun);
  for(let x=0;x<480;x+=12)rect(x,78,1,10,'#132e4b');
  for(let x=15;x<480;x+=78){rect(x,80,53,6,'#25587c');for(let i=0;i<9;i++)poly(i%2?mint:blue[3],x+5*i+3,85,x+5*i+6,81,x+5*i+8,81,x+5*i+5,85)}
  for(let x of [100,380])rect(x,34,2,55,sun);
  c=ctx;return layer
 }
 const skyline=stadium();
 function dirt(x,y,w,h,n){
  oval(x,y,w,h,'#884339');oval(x,y,w-1,h-1,'#c76a3c');oval(x,y-1,w*.94,h*.87,'#dc8547');
  for(let i=0;i<n;i++){
   const t=random()*pi*2,r=Math.sqrt(random());
   rect(x+Math.cos(t)*w*r,y+Math.sin(t)*h*r,random()*3,1,i%2?'#ffb85c':'#ad593c')
  }
 }
 function grass(){
  for(let i=-14;i<=14;i++){
   const x=240+i*22,w=22;
   poly(i%2?'#137557':'#1b885b',x,0,x+w,0,240+(i+1)*91,270,240+i*91,270);
  }
  for(let i=0;i<8000;i++){
   let x=random()*480,y=random()*270;
   rect(x,y,random()*y*.011,1,i%2?'#83d96637':'#08393938')
  }
 }
 function battleground(){
  const layer=sheet();c=layer.getContext('2d');seed=56;grass();
  c.drawImage(skyline,0,0,480,89,0,-22,480,61);
  dirt(240,58,209,16,660);
  oval(240,85,167,27,'#156949');oval(240,86,157,26,'#1b8458');
  for(let i=-5;i<5;i++)poly(i%2?'#137557':'#1b885b',240+i*19,61,240+(i+1)*19,61,240+(i+1)*55,154,240+i*55,154);
  for(let i=0;i<2800;i++)rect(random()*480,62+random()*86,random()*2,1,i%2?'#89c96230':'#04375245');
  dirt(240,108,46,10,184);rect(230,105,20,3,'#984337');rect(230,104,20,2,white);
  for(let side of [-1,1]){
   poly('#bf6441',240,213,240+side*259,78,240+side*259,100,240,235);
   poly('#d18953',240,213,240+side*259,82,240+side*259,94,240,233);
   line([240,224],[240+side*252,86],1,white);
   poly(ice[1],240+side*202,111,240+side*214,106,240+side*223,110,240+side*211,116);
   poly(white,240+side*202,109,240+side*214,104,240+side*223,108,240+side*211,114)
  }
  dirt(240,244,213,88,3700);
  for(let side of [-1,1]){
   const x=240+side*36;
   for(let i=0;i<260;i++){
    let q=random()*6.28,r=random();rect(240+side*87+Math.cos(q)*55*r,220+Math.sin(q)*25*r,random()*8,1,i%2?'#923b345e':'#862e2944')
   }
   for(let i=0;i<2;i++)line([x+side*65*i,182],[x+side*(11+99*i),259],1,white);
   line([x,182],[x+side*65,182],1,white);line([x+side*11,259],[x+side*110,259],1,white);
   for(let i=0;i<56;i++)rect(x+side*random()*65,181+random()*3,1,1,'#cc875c')
  }
  poly('#873e37',220,213,260,213,260,223,240,232,220,223);
  poly(white,220,210,260,210,260,220,240,229,220,220);
  c=ctx;return layer
 }
 const plate=battleground();
 const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
 function number(n,x,y,col){
  const a=String(n);for(let i=0;i<a.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)if(digits[a[i]][j]&(4>>k))rect(x+8*i+k*2,y+j*2,2,2,col)
 }
 function head(x,y,team,n,helmet){
  const p=team?red:blue,t=team?sun:mint;
  local(x,y,1,1,()=>{
   poly(ink,-19,-10,15,-13,17,0,22,4,17,7,15,16,9,19,-3,18,-14,12,-19,3);
   poly(skin[1],-12,-6,15,-5,15,1,19,4,15,6,13,15,8,17,-4,15,-12,10);
   poly(skin[3],-9,-2,15,-3,15,2,19,4,14,5,13,12,8,15,-2,12,-7,6);
   poly(skin[2],-5,-1,14,-4,15,0,7,2,1,7,-5,6);
   poly(white,1,1,14,-1,12,4,6,5);
   rect(9,0,4,5,ink);rect(10,0,2,2,white);line([1,-1],[13,-3],1,ink);
   rect(5,6,6,1,skin[1]);rect(9,10,6,1,ink);rect(12,9,2,1,ink);
   if(n%3===1)poly('#512431',1,9,7,7,14,8,16,11,8,9,4,11);
   if(n%3===2)poly('#4b2333',-5,10,7,15,14,12,13,17,9,18,1,17);
   poly(ink,-19,-6,-2,-6,-5,6,-9,3,-13,12,-17,9,-16,13,-21,6);
   oval(-9,4,5,6,skin[1]);oval(-9,4,4,5,skin[3]);rect(-10,3,3,3,skin[2]);
   oval(-2,-15,21,12,ink);oval(-2,-15,19,10,p[1]);oval(-5,-15,15,9,p[2]);
   poly(skin[3],-2,-5,15,-5,15,2,18,4,11,6,0,6);
   poly(white,0,-1,14,-3,13,3,6,5,2,3);
   rect(8,-1,5,6,ink);rect(9,0,2,2,'#fff');line([0,-3],[13,-1],1,ink);
   line([3,5],[10,6],0,skin[1]);rect(13,5,3,1,skin[4]);rect(1,6,4,1,skin[2]);
   poly(p[3],-19,-14,-15,-20,-6,-23,6,-21,13,-14,5,-14,-5,-17,-15,-13);
   line([-14,-19],[-8,-22],0,p[4]);rect(-6,-26,7,2,ink);
   rect(5,-21,2,10,p[1]);rect(9,-18,4,7,t);rect(7,-16,8,2,t);
   poly(ink,-18,-9,14,-12,29,-9,30,-6,17,-4,-17,-3);
   poly(p[2],-15,-8,13,-11,28,-8,16,-7,-8,-6);line([2,-6],[27,-7],0,t);
   if(helmet){oval(-11,0,8,10,ink);oval(-11,0,6,8,p[1]);oval(-11,-1,5,6,p[2]);oval(-11,1,2,3,ink);rect(-15,-5,5,1,p[4])}
  })
 }
 // A tapered, separately lit piece of fabric. The seam follows each joint.
 function section(a,b,w,z,p,seam=false){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  const pt=(k,l)=>[mix(a[0],b[0],k)+dy*l/len,mix(a[1],b[1],k)-dx*l/len];
  const strip=(u,v,col)=>poly(col,...pt(0,w*u),...pt(.38,(w+1)*u),...pt(1,z*u),...pt(1,z*v),...pt(.38,(w+1)*v),...pt(0,w*v));
  oval(...a,w+1,w+1,ink);oval(...b,z+1,z+1,ink);
  strip(-1.15,1.15,ink);oval(...a,w,w,p[1]);oval(...b,z,z,p[1]);
  strip(-1,1,p[0]);strip(-.86,.96,p[1]);strip(-.51,.89,p[2]);strip(-.24,.78,p[3]);
  poly(p[4],...pt(.08,.56*w),...pt(.28,.76*w),...pt(.84,.61*z),...pt(.54,.34*z));
  if(seam)line(pt(0,-w*.61),pt(.96,-z*.65),0,seam);
  if(len>17){line(pt(.78,-z*.77),pt(.92,.14*z),0,p[1]);line(pt(.7,-z*.74),pt(.76,-z*.17),0,p[2])}
 }
 function boot(foot,p,t,tilt){
  local(...foot,1,1,()=>{
   c.rotate(tilt);
   poly(ink,-9,-9,3,-11,10,-6,18,-4,20,1,18,4,-10,4);
   poly(p[1],-8,-7,2,-9,14,-3,18,1,-8,1);
   poly(p[2],-7,-6,1,-8,12,-2,5,-2,-1,-4,-7,-2);
   line([-8,1],[17,1],0,ice[3]);line([-4,-2],[5,-5],0,t);
   for(let i=0;i<3;i++){rect(3+i*2,-8+i,1,3,ice[2]);rect(-7+i*10,4,3,2,ink)}
  })
 }
 function backCap(x,y,p,t){
  oval(x,y-7,21,19,ink);oval(x,y-7,19,17,p[1]);oval(x-2,y-10,16,14,p[2]);
  poly(p[3],x-17,y-12,x-12,y-20,x+1,y-23,x+10,y-19,x-4,y-17,x-11,y-10);
  line([x-12,y-18],[x-6,y-21],0,p[4]);rect(x-3,y-26,5,2,p[4]);
  rect(x-17,y-3,34,5,p[0]);rect(x-17,y-2,34,1,t);rect(x-7,y-4,14,6,ink);
  rect(x-5,y-3,10,3,p[2]);rect(x-3,y-2,6,1,white);
  for(let i of [-1,1]){oval(x+i*17,y+2,4,7,ink);rect(x+i*17-2,y-3,5,8,p[1]);rect(x+i*17-2,y-2,3,2,p[3])}
 }
 function player(x,y,s,team,face,pose={}){
  const {run=0,bend=0,pitch=0,kick=0,load=0,swing=0,n=7,helmet=false,spread=0,finish=0,drive=0,dive=0}=pose;
  const p=team?red:blue,j=team?red:ice,t=team?sun:mint,bat=!!pose.bat;
  const stride=Math.abs(run),running=pose.running||stride>0;
  const h=-61+23*bend+5*load+10*spread+stride*4+5*drive+12*dive;
  const hx=-10*load+9*swing+11*pitch+14*spread;
  const lean=hx+19*bend+pitch*8+12*drive+7*spread+(running?12:0)-5*finish;
  const sy=h-38+21*bend+5*drive+14*dive+4*load+stride*3;
  const rot=bat?1-1.8*swing+.57*finish:1-1.52*pitch;
  const shoulder=side=>[lean+side*rot*15,sy+side*(load*-6+swing*5-finish*10+pitch*7)+3];
  oval(x+5,y+4,43*s,6*s,'#30193267');oval(x,y+2,29*s,4*s,'#24142c59');
  local(x,y,s,face,()=>{
   for(const side of [1,-1]){
    const front=side===1,k=front?kick:0;
    let foot=[side*(20+pitch*12+run*22)+(front?spread*33+6*swing-12*load:5*swing),-3-39*k-16*Math.max(0,-side*run)-(front?load*9:pitch*9+drive*26+swing*5)];
    if(pose.baseStep!==undefined&&front){
     const lock=smooth(1-Math.abs(pose.baseStep)/.51);
     foot=lerp(foot,[23+Math.min(0,pose.baseStep)*50,-4],lock);
     if(pose.baseStep>0)foot[0]=Math.min(foot[0],20+20*pose.baseStep);
    }else if(pose.plant&&!front)foot=[0,-7];
    if(dive)foot=lerp(foot,[-48+(front?0:14),front?-6:-20],dive);
    const knee=[(hx+foot[0])*.5+side*6+8+9*bend+15*k+5*load+(!front?10*swing:0)+side*run*10,-33-31*k-9*Math.max(0,side*run)+13*bend+7*spread+6*dive];
    const hip=[hx+side*8,h-1];
    section(knee,[foot[0],foot[1]-6],7,5,p);
    section(knee,lerp(knee,foot,.37),8,7,ice);
    for(let v of [.43,.51])line([mix(knee[0],foot[0],v)-5,mix(knee[1],foot[1],v)],[mix(knee[0],foot[0],v)+5,mix(knee[1],foot[1],v)],0,v===.43?t:white);
    section(hip,knee,11,9,ice,p[1]);boot(foot,p,t,!front?.38*swing+drive*.6:0)
   }
   function arm(side,target,bare){
    const A=shoulder(side),B=target||[side*12+16-run*side*30,h-18-run*side*18];
    let E=lerp(A,B,.49),flex=Math.sqrt(Math.max(0,625-((A[0]-B[0])**2+(A[1]-B[1])**2)*.25));
    E[0]+=side*(bat?flex*.85:6)-5;E[1]+=flex*(bat&&side<0?-.25:.7);
    if(pose.elbow&&side<0)E=pose.elbow;
    section(E,B,6,4.8,helmet?p:skin);
    section(lerp(E,B,.68),lerp(E,B,.87),5.6,5,p);
    section(A,E,9,7,j);
    section(lerp(A,E,.66),lerp(A,E,.78),8,8,p);
    line([E[0]-4,E[1]-3],[E[0]+2,E[1]-4],0,t);
    if(bare&&!bat)fist(B,helmet?ice:skin)
   }
   function fist(B,q){
    const [a,b]=B;
    oval(a,b,6,6,ink);oval(a,b,5,5,q[1]);oval(a-1,b-2,4,3,q[3]);
    for(let i=-1;i<=1;i++)rect(a+i*3-1,b-3,2,4,q[4]);
    line([a-4,b+2],[a+2,b+1],0,q[0]);rect(a-4,b+2,6,2,q[2])
   }
   arm(1,pose.far,!pose.glove);
   const w=15+5*Math.abs(rot),dx=lean-hx;
   const xy=(a,b)=>[lean-dx*b+a,sy+(h-sy)*b+a*.14*(swing-pitch)];
   const cloth=(col,...points)=>poly(col,...points.flatMap(q=>xy(...q)));
   cloth(ink,[-w-2,.08],[-10,-.16],[10,-.16],[w+1,.07],[w,.41],[16,.83],[18,.97],[14,1.08],[-16,1.06],[-19,.87],[-w,.41]);
   cloth(j[1],[-w,.08],[-10,-.1],[10,-.1],[w,.08],[w-2,.41],[14,.83],[16,.94],[-16,.95],[-w+2,.4]);
   cloth(j[2],[-w+3,.17],[-9,-.06],[9,-.06],[w-1,.13],[13,.86],[-12,.93],[-8,.78],[-w+3,.56]);
   cloth(j[3],[-11,.02],[9,-.06],[w-2,.15],[12,.67],[7,.71],[12,.77],[13,.87],[-6,.84],[-10,.65],[-8,.3]);
   cloth(j[4],[8,.02],[w-3,.14],[14,.4],[12,.15]);
   for(let i=-2;i<=2;i++)line(xy(i*5,.05),xy(i*5,.83),0,team?red[2]:ice[2]);
   for(let i=0;i<3;i++)line(xy(-15,.62+i*.1),xy(-7+i*2,.74+i*.069),0,j[1]);
   line([hx-15,h],[hx+15,h],3,ink);rect(hx-11,h-2,2,5,ice[2]);rect(hx+8,h-2,2,5,ice[2]);rect(hx+4*rot,h-2,5,3,sun);
   const [nx,ny]=xy(-rot*3,.27);
   local(nx,ny,1,face,()=>{const u=n<10?-3:-7;number(n,u+1,1,j[0]);number(n,u,0,team?white:blue[1])});
   const cx=lean+5+8*bend+5*drive,cy=sy-20+4*bend+5*drive;
   section([lean,sy],[cx,cy+7],8,7,skin);
   line([lean-9,sy-3],[lean+3,sy+2],2,p[0]);line([lean-9,sy-5],[lean+3,sy],0,t);
   if(pose.mound){
    local(cx-4,cy,.94,1,()=>{
     oval(0,2,17,17,ink);oval(0,2,15,15,skin[1]);oval(0,3,13,12,skin[3]);
     for(let d of [-1,1]){rect(6*d-5,-1,10,5,white);rect(5*d-2,-1,4,6,ink);line([2*d,-1],[12*d,-4],1,ink)}
     rect(-5,10,11,2,skin[0]);rect(-2,6,4,2,skin[2]);
     oval(0,-14,20,12,ink);oval(0,-14,18,10,p[2]);oval(-7,-17,8,4,p[3]);rect(-2,-20,4,10,t);
     oval(0,-7,20,4,ink);oval(0,-8,18,2,p[1]);rect(-12,-7,23,1,t)
    })
   }else if(finish>.66)backCap(cx,cy,p,t);
   else local(cx,cy,.94,1,()=>{c.rotate(.1*load+.17*bend+.12*swing);head(0,0,team,n,helmet)});
   arm(-1,pose.near,!pose.hand);
   if(bat){
    const a=pose.near,b=pose.bat;
    section(lerp(a,b,-.13),lerp(a,b,.61),1.4,3,hide);
    section(lerp(a,b,.48),b,3,4.4,hide);line(lerp(a,b,.54),lerp(a,b,.94),0,'#ffe9a0');
    section(lerp(a,b,-.1),lerp(a,b,.18),2,2,p);
    fist(pose.far,ice);fist(a,ice)
   }
   if(pose.glove)glove(...pose.far,.63,1,pose.close||0,pose.held);
   if(pose.hand)fingers(...pose.near,.5,1,pose.open||0,pose.grip)
  })
 }
 function mini(x,y,team,run=0,dir=1,stretch=0){
  if(x<-23||x>503||y<-5||y>300)return;
  const p=team?red:blue,q=team?red:ice;
  oval(x,y,9,2,'#11203985');
  local(x,y,1,dir,()=>{
   const rise=round(2*Math.abs(run)),h=-11+rise;
   for(let i of [-1,1]){
    const a=[i*2,h+3],k=[i*(4+run*4)+1,-5],b=[i*(4+run*5)-1,-2-Math.max(0,-run*i*5)];
    line(a,k,2,ink);line(k,b,1,ink);line(a,k,1,ice[2]);line(k,b,0,p[3]);rect(b[0]-1,b[1],5,2,ink);
    let u=i*(7-run*5);line([0,h],[u,h+2-run*i*4],1,ink);rect(u-1,h+1-run*i*4,3,3,skin[3])
   }
   poly(ink,-7,h-2,-1,h-5,6,h-3,5,h+5,-4,h+6);
   poly(q[1],-6,h-1,0,h-4,5,h-2,4,h+4,-3,h+4);
   poly(q[3],-3,h-2,4,h-2,3,h+3,-1,h+3);
   rect(0,h,1,3,p[0]);rect(2,h+1,1,2,p[0]);rect(-6,h-2,3,3,q[3]);
   oval(1,h-7,6,5,ink);rect(-3,h-8,9,5,skin[2]);rect(0,h-7,6,3,skin[3]);rect(1,h-7,5,2,white);rect(3,h-7,2,2,ink);rect(4,h-4,2,1,skin[1]);
   oval(0,h-11,6,4,ink);oval(0,h-11,5,3,p[2]);rect(-3,h-13,4,1,p[4]);rect(1,h-12,2,3,white);
   rect(-5,h-9,14,2,p[0]);rect(2,h-9,7,1,p[3]);
   if(stretch<0){rect(-5,h-7,3,4,p[2]);rect(-4,h-6,1,1,white);return}
   const gx=7+stretch*5,gy=h+1-stretch*6;
   oval(gx,gy,4,4,ink);oval(gx,gy,3,3,hide[2]);rect(gx-2,gy-2,4,1,hide[4]);rect(gx,gy,3,2,hide[0])
  })
 }
 function zone(x,y,h){
  const d=clamp(y/16.78,0,1),k=1/(1+2.15*d);
  return [240+84*x*k,219-111*d**.82-h*68*k]
 }
 function batter(g){
  const f=g.hand,y=230,x=240-88*f,scale=.97;
  const bunt=g.swing===3,duration=g.swing===2?.134:.108,hit=g.state==='impact';
  const played=hit||g.state==='receive'||g.state==='result';
  const age=played?(g.plateTime-g.swingT)/g.scale+g.t+(g.state==='result'?.245:0):(g.t-g.swingT)/g.scale;
  const normalized=g.side||!g.swing?duration:clamp((g.p.t-g.swingT)/g.scale,duration*.66,duration*1.52);
  const phase=g.swing>0?(hit?1+Math.max(0,g.t-.018)*8.2:age/normalized):0;
  const strike=smooth(phase),end=bunt?0:smooth((phase-1)/.92);
  const prep=g.state==='wind'?smooth(g.t/.78):g.state==='pitch'||played?1:0;
  const load=prep*(1-strike);
  const tick=Math.sin(g.time*4);
  const [ux,uy]=zone(hit?g.p.x:g.swing>0?g.ax:g.x,0,hit?g.p.h:g.swing>0?g.ah:g.h);
  const target=[(ux-x)*f/scale,(uy-y)/scale];
  const arm=clamp(target[0]-54,22,63),grab=[arm,clamp(target[1]*.73-22,-107,-55)];
  const dist=Math.hypot(grab[0]-target[0],grab[1]-target[1]);
  const angle=Math.atan2(target[1]-grab[1],target[0]-grab[0]);
  const rest=[-9-9*load,-88+tick*2-6*load];
  let near=lerp(lerp(rest,grab,strike),[-7,-96],end);
  const a=mix(-2.06-.17*load+.05*tick,angle,bunt?strike:Math.pow(strike,1.38))+end*3.42;
  const len=mix(75,clamp(dist+14,64,86),strike)*(1-.63*Math.sin(pi*end));
  const bat=[near[0]+len*Math.cos(a),near[1]+len*Math.sin(a)-51*Math.sin(pi*end)];
  if(!bunt&&phase>.4&&phase<1.16&&prefs.particles){
   local(x,y,scale,f,()=>{
    c.save();c.globalAlpha=.41*prefs.particles/100;
    for(let i=0;i<7;i++){
     const d=(-1)*i*.11,u=a+d,v=a+d*.8+.02;
     poly(i%2?sun:white,...[u,v].flatMap(q=>[near[0]+len*Math.cos(q),near[1]+len*Math.sin(q)]),near[0]+len*.66*Math.cos(v),near[1]+len*.66*Math.sin(v))
    }
    c.restore()
   })
  }
  player(x,y,scale,g.side,f,{helmet:true,n:jerseyNos[g.line[g.side]],load,swing:strike,finish:end,near,far:lerp(near,bat,.126),bat});
 }
 function pitcher(g){
  const wind=g.state==='wind',live=g.state==='pitch',ready=g.state==='ready'||g.state==='charge';
  const t=wind?g.t/.78:ready?0:1,step=smooth((t-.51)/.49),kick=Math.sin(pi*smooth(t/.85));
  const after=live?smooth(g.t/.145):!wind&&!ready?1:0;
  const recover=live?smooth((g.t-.15)/.28):after;
  const up=Math.sin(pi*smooth(t/.57));
  let hand=lerp([0,-84-up*65],[-52,-103],smooth((t-.43)/.26));
  hand=lerp(hand,[-36,-140],smooth((t-.69)/.15));
  hand=lerp(hand,[18.4,-80],smooth((t-.84)/.16));
  hand=lerp(hand,[39,-45],after);
  let mitt=lerp([7,-83-up*65],[55,-99],smooth((t-.48)/.23));
  mitt=lerp(mitt,[-15,-71],smooth((t-.71)/.29));
  hand=lerp(hand,[28,-64],recover);mitt=lerp(mitt,[-23,-78],recover);
  player(240,108,.5,1-g.side,1,{mound:true,pitch:step*(1-recover*.71),drive:after*(1-recover),kick,n:18,far:mitt,near:hand,glove:true,hand:true,grip:wind||ready,open:smooth((t-.96)*16)+after*.45});
 }
 function catcher(g){
  const team=1-g.side,p=team?red:blue,t=team?sun:mint;
  const passed=g.state==='receive'||g.state==='result'&&g.received;
  const aim=passed?.38+.62*smooth(g.t/.08):g.state==='pitch'?.38*smooth((g.t/g.p.t-.61)/.39):0;
  const close=g.received?g.state==='result'?1:smooth((g.t-g.mittTime)/.108):0;
  const dest=g.p?zone(g.p.x,0,g.p.h):[240,183];
  const push=passed?smooth(g.t/.106):0;
  const goal=lerp([240-21*g.hand,192+2*Math.sin(g.time*3)],dest,aim);
  const gx=goal[0]+close*4,gy=goal[1]+close*13+push*4;
  const cx=240+(gx-240)*.77+12*g.hand,cy=243-aim*clamp((207-dest[1])*.57,9,58)+close*6;
  for(let d of [-1,1]){
   section([cx+14*d,cy+32],[cx+36*d,cy+14],10,9,ice);
   section([cx+36*d,cy+14],[cx+41*d,cy+29],8,7,p)
  }
  section([cx,cy+14],[cx,cy+36],21,19,p);
  for(let d of [-1,1]){
   line([cx+14*d,cy+11],[cx-9*d,cy+35],2,ink);
   line([cx+14*d,cy+11],[cx-9*d,cy+35],0,ice[1])
  }
  const arm=[cx-18*g.hand,cy+11],e=[cx-31*g.hand,(cy+gy)*.5+10];
  section(arm,e,8,6,p);section(e,[gx,gy+6],6,4,skin);
  backCap(cx,cy-3,p,t);
  glove(gx,gy,.78,-g.hand,close,g.received)
 }
 function windowShot(g){
  if(!prefs.detail)return;
  const s=g.pass,field=g.field,clock=g.fieldTime;
  const pitch=!field&&(g.state==='wind'||g.state==='pitch'&&g.t<.155);
  const receiver=!field&&(g.state==='receive'||g.state==='result'&&g.received&&g.t<.23);
  const bag=g.cameraCut==='bag',getting=g.cameraCut==='grab'||g.cameraCut==='approach';
  if(!pitch&&!receiver&&!bag&&!getting)return;
  const x=bag?10:field||g.hand>0?359:13,y=bag?144:field?94:88;
  const t=pitch?(g.state==='wind'?g.t-.78:g.t):receiver?(g.state==='receive'?g.t-(g.received?g.mittTime:Math.max(.01,g.t+(.59+g.ball.y)/Math.abs(g.ball.vy)/.14)):g.t+.143):bag?clock-s.at-s.duration:g.pick?clock-g.take:-Math.hypot(g.ball.x-g.active.x,g.ball.y-g.active.y)/23;
  const after=g.state==='result'?g.t:0;
  if(after>.48)return;
  const throwT=s?clock-s.at:-1;
  const bare=pitch||getting&&s&&throwT>-.25;
  const time=pitch?t:throwT;
  const handoff=getting&&s&&throwT>-.39&&throwT<-.115;
  c.save();rect(x-2,y-2,112,68,ink);rect(x-1,y-1,110,66,bare?sun:mint);rect(x,y,108,64,night);
  c.beginPath();c.rect(x,y,108,64);c.clip();
  for(let j=0;j<14;j++)rect(x+random()*14,y+5*j,80,1,'#333663');
  if(handoff){
   const reach=smooth((throwT+.39)/.14),lift=smooth((throwT+.25)/.135);
   const center=x+49,cy=y+34;
   glove(center+lift*53,cy+lift*26,1.41,1,1-reach,false);
   fingers(center-3-(1-reach)*63,cy+3,1.52,1,1-reach,throwT>=-.25);
   if(throwT<-.25)ball(center,cy,11,.38)
  }else if(bare){
   const opening=smooth((time+.063)/.097),pull=smooth(Math.max(0,time)/.138);
   const xx=x+46+8*Math.sin(pi*smooth((time+.24)/.25))-pull*10;
   fingers(xx,y+33,1.52,1,opening,time<=0);
   if(time>0)ball(xx+3+time*488,y+30-time*61,13,time*18-.42)
  }else{
   const k=t+after,close=smooth(k/.105),pull=smooth(k/.145);
   const gx=x+47-pull*9,gy=y+33+pull*6;
   glove(gx,gy,1.47,1,close,k>=0);
   if(k<0)ball(gx+Math.min(84,-k*345),gy-2+95*k,11,k*23)
  }
  c.restore()
 }
 function plateScene(g){
  c.drawImage(plate,0,0);
  for(let x of [39,138,172,308,342,441])mini(x,x===39||x===441?103:67,1-g.side,0,x<240?1:-1);
  for(let i=0;i<3;i++)if(g.loaded[i])mini([464,250,16][i],i===1?58:114,g.side,0,i===2?1:-1,-1);
  pitcher(g);catcher(g);batter(g);
  if(g.state==='pitch'){
   const a=zone(g.ball.x,g.ball.y,0);oval(...a,3+g.t*7,2,'#24122999')
  }
  if(g.state==='impact'){
   const [px,py]=zone(g.p.x,0,g.p.h);
   for(let i=0;i<24*prefs.particles/100;i++){
    let a=i*2.4,d=9+g.t*(79+i*5);
    line([px+Math.cos(a)*d,py+Math.sin(a)*d],[px+Math.cos(a)*(d+6),py+Math.sin(a)*(d+6)],0,i%2?white:sun)
   }
   const dt=Math.max(0,g.t-.033)*.27;
   const u=zone(g.p.x+g.ball.vx*dt,g.ball.vy*dt,g.p.h+g.ball.vh*dt);
   ball(...u,5,g.t*15)
  }
  windowShot(g);
  return zone
 }
 const grassField=sheet();c=grassField.getContext('2d');grass();c.drawImage(skyline,0,0);dirt(240,248,364,108,3550);c=ctx;
 function closeScene(g){
  const b=g.ball,a=g.active,s=g.pass,bag=g.cameraCut==='bag',time=g.fieldTime,after=g.state==='result'?g.t:0;
  const x=bag?s.end[0]:a.x,y=bag?s.end[1]:a.y;
  const f=bag?-1:s?Math.sign(s.end[0]-a.x)||1:Math.sign((g.takeSpot||b).x-a.x)||1;
  const angle=s?s.angle:Math.atan2((g.takeSpot||b).x-a.x,(g.takeSpot||b).y-a.y);
  const sn=Math.sin(angle),cs=Math.cos(angle);
  const ref=bag?264:225,refY=217,k=69;
  // Preserve the hand and glove scale within reach. Compress only the
  // far part of a throw so its leading edge never disappears at a cut.
  const project=(X,Y,h)=>{
   let u=X-x,v=Y-y,along=u*sn+v*cs,across=u*cs-v*sn;
   const offset=k*((bag?1:f)*along+across*.31),dist=Math.abs(offset);
   const margin=offset<0?ref-12:W-ref-12;
   const span=margin-109;
   const shift=dist<109?dist:109+span*(1-Math.exp(-(dist-109)/span));
   return [ref+Math.sign(offset)*shift,refY-k*h-across*14]
  };
  c.drawImage(grassField,0,0);
  if(bag){
   line([ref-246,270],[ref+211,174],2,white);
   poly(ink,ref-23,216,ref,207,ref+24,213,ref+24,220,ref,229,ref-23,222);
   poly(ice[2],ref-22,214,ref+23,213,ref+23,219,ref,227,ref-22,221);
   poly(white,ref-22,214,ref,206,ref+23,213,ref,222)
  }
  const dt=bag?time-s.at-s.duration:time-g.take;
  const caught=bag?g.receiving:!!g.pick,release=s?time-s.at:-1;
  const incoming=!caught,transfer=!bag&&s&&release>-.25;
  const handPhase=transfer?smooth((release+.25)/.24):0;
  const close=caught?smooth((dt+after)/.085):0;
  const stretch=bag?smooth(1+dt/.43):0,reach=bag?stretch:caught?1:smooth(1-Math.max(0,Math.hypot(b.x-x,b.y-y)-.94)/4.9);
  const scale=1;
  const [bx,by]=project(b.x,b.y,b.h);
  const pos=[(bx-ref)*f/scale,(by-refY)/scale];
  const pocket=bag?project(s.pocket.x,s.pocket.y,s.pocket.h):[bx,by];
  const glovePos=[(pocket[0]-ref)*f/scale,(pocket[1]-refY)/scale];
  const diveReach=a.dive||g.dove?136:66;
  const gloveTarget=[clamp(glovePos[0],-46,bag?100:diveReach),clamp(glovePos[1],-144,-6)];
  let far=lerp([22,-63],gloveTarget,reach);
  if(transfer)far=lerp(lerp(pos,[17,-83],smooth(handPhase*6)),[29,-62],handPhase);
  if(bag)far[0]=Math.max(2,far[0]);
  if(after>0)far=lerp(far,[20,-83],smooth(after/.32));
  let near=bag?[-13+smooth(after/.31)*18,-42]:[1,-67];
  if(!bag&&caught&&!transfer)near=lerp(near,far,smooth(dt/.22));
  if(transfer){
   const start=project(s.start.x,s.start.y,s.start.h);
   near=release<=0?pos:lerp([(start[0]-ref)*f/scale,(start[1]-refY)/scale],[43,-51],smooth(release/.195))
  }
  let bend=bag?.35*stretch:reach*clamp((1.2-b.h)/1.22,0,1);
  let dive=!bag&&a.dive?Math.sin(pi*a.dive/.72)*(1-smooth((dt+after)/.4)):0;
  if(bag){
   const r=g.runners.find(r=>r.to===s.base);
   if(r){
    const left=(r.to-r.pos)*27.43-r.spd*(after+(r.touch&&r.tag===s.base?time-r.touch:0));
    const rx=ref+54+left*56;
    if(rx>-100&&rx<570)player(rx,216,.835,g.side,-1,{running:true,baseStep:left,helmet:true,n:jerseyNos[g.line[g.side]],run:Math.sin(left*2.2),plant:false})
   }
  }
  player(ref,refY,scale,1-g.side,f,{glove:true,close:close*(1-handPhase),held:caught&&!transfer,far,near,hand:transfer,grip:transfer&&release<0,open:smooth((release+.038)/.09),pitch:handPhase,run:incoming&&!bag?Math.sin(time*15):0,spread:bag?stretch:dive,dive,bend:bend+dive*.22,plant:bag,n:[18,28,39,15,6,5,24,31,44][bag?s.receiver.i:a.i]});
  if(incoming||!bag&&s?.released){
   oval(bx,by+b.h*k,8,2,'#34173570');ball(bx,by,6,time*21)
  }
  if(caught&&(dt+after)<.145){
   const z=(dt+after)/.145;
   for(let i=0;i<14*prefs.particles/100;i++){
    let u=i*2.4,R=13+z*19;
    const dot=r=>[ref+far[0]*f+Math.cos(u)*r,refY+far[1]+Math.sin(u)*r];
    line(dot(R),dot(R+7*(1-z)),0,i%2?white:sun)
   }
  }
  if(caught&&dt+after<.37)for(let i=0;i<26*prefs.particles/100;i++){
   let z=(dt+after)*3;rect(ref+(i%2?1:-1)*(17+z*(i%8)*9),refY-Math.sin(z*pi)*i,2,2,i%2?sun:hide[2])
  }
  windowShot(g);
  return project
 }
 // Paint field markings once in world coordinates, so individual flecks
 // of turf and clay stay in the same place while the camera tracks play.
 function park(){
  const layer=sheet();layer.width=1760;layer.height=850;c=layer.getContext('2d');seed=341;
  const m=(x,y)=>[880+6.2*x,620-3.596*y];
  rect(0,0,1760,850,'#147751');
  for(let i=-30;i<29;i++){
   const x=i*8;
   poly(i%2?'#198654':'#147856',...m(x-27,-65),...m(x-19,-65),...m(x+86,175),...m(x+78,175))
  }
  for(let i=0;i<31000;i++)rect(random()*1760,120+random()*730,1+random()*2,1,i%3?'#acd86629':'#031e3d33');
  const ground=bases.map(p=>m(...p));
  const arc=[];
  for(let i=-17;i<=17;i++){const a=i*.052;arc.push(...m(Math.sin(a)*32,17+Math.cos(a)*32))}
  poly('#b3593e',...arc,...ground[1],...ground[0],...ground[3]);
  poly('#d88a53',...arc,...ground[1],...ground[0],...ground[3]);
  poly('#258957',...ground.flat());
  for(let i=0;i<4;i++){
   const a=ground[i],b=ground[i+1];
   line(a,b,9,'#ba6541');line(a,b,7,'#e0995a');dirt(...a,19,11,66);
   for(let j=0;j<260;j++){
    let [x,y]=lerp(a,b,random());rect(x+random()*10-5,y+random()*13-6,2,1,j%2?'#ffc472':'#a7553c')
   }
  }
  for(let i=0;i<1100;i++){
   let a=(random()-.5)*1.54,r=30-random()*5;
   rect(...m(Math.sin(a)*r,17+Math.cos(a)*r),2,1,i%2?'#ffb362':'#ad543c')
  }
  dirt(...m(0,18.44),17,10,70);rect(875,552,11,2,white);
  for(let i of [-1,1]){
   line(ground[0],m(i*73,73),0,white);
   line(m(i*24,15),m(i*31,22),0,white);
   line(m(i*24,15),m(i*22,17),0,white);
   const [x,y]=m(i*14,-2);
   for(let k=0;k<44;k++)rect(x+10*Math.cos(k*.15),y+6*Math.sin(k*.15),2,1,white);
   rect(880+i*10-4,613,8,14,white);rect(880+i*10-3,614,6,12,'#b7623c')
  }
  for(let [x,y] of ground){
   poly(ice[0],x-5,y+1,x,y-2,x+5,y+1,x,y+5);poly(white,x-5,y,x,y-3,x+5,y,x,y+3)
  }
  for(let x=0;x<1760;x++){
   const v=(x-880)/6.2;
   let lo=0,hi=1.02;
   for(let i=0;i<12;i++){const a=(lo+hi)/2;if(Physics.fence(a)*Math.sin(a)<Math.abs(v))lo=a;else hi=a}
   const y=round(m(0,Physics.fence(lo)*Math.cos(lo))[1]);
   rect(x,0,1,y,night);rect(x,y-20,1,20,x%37?'#18406a':ink);rect(x,y-3,1,3,'#102742');rect(x,y-20,1,2,sun);
   for(let i=0;i<3;i++){
    const h=y-22-28*i;rect(x,h-1,1,2,'#49719e');rect(x,h-4,1,2,'#0a132e');
    if(x%4||x%81<8)continue;
    for(let j=0;j<5;j++){
     const yy=h-8-4*j+round(random());
     rect(x,yy,3,2,[red[2],sun,ice[2],blue[2],mint][Math.floor(random()*5)]);rect(x+1,yy-1,1,1,skin[3])
    }
   }
  }
  rect(822,100,116,63,ink);rect(825,103,110,57,'#285675');rect(828,106,104,51,'#092535');
  for(let j=0;j<2;j++){rect(839,115+j*17,15,9,j?red[2]:blue[2]);rect(862,119+j*17,31,1,ice[1])}
  number(121,869,170,white);
  c=ctx;return layer
 }
 const fieldMap=park();
 function wide(g){
  const b=g.ball,t=g.fieldTime;
  const centerX=b.x*.78,centerY=b.y*.84+4,scale=clamp(6.2-b.h*.065,3.4,6.2);
  const pt=(x,y,h=0)=>[240+(x-centerX)*scale,167-(y-centerY)*scale*.58-h*scale*.72];
  const z=scale/6.2,[ox,oy]=pt(0,0);
  c.imageSmoothingEnabled=false;rect(0,0,480,270,night);
  c.drawImage(fieldMap,round(ox-880*z),round(oy-620*z),1760*z,850*z);
  const ground=bases.map(p=>pt(...p));
  const [xx,yy]=[ox+z*28,oy-z*505];
  for(let j=0;j<2;j++)local(xx,yy+j*z*17,z,1,()=>number(g.score[j],0,0,j?white:sun));
  for(let a of g.f){const [x,y]=pt(a.x,a.y);mini(x,y,1-g.side,a.run?Math.sin(t*15):0,Math.sign(b.x-a.x)||1,a===g.active&&Math.hypot(b.x-a.x,b.y-a.y)<5?1:0)}
  for(let r of g.runners){
   let j=Math.min(3,Math.floor(r.pos)),p=lerp(ground[j],ground[j+1],r.pos-j);mini(...p,g.side,r.pos<r.to?Math.sin(t*17):0,j===0||j===3?1:-1,-1)
  }
  oval(...pt(b.x,b.y),7,2,'#0c1727db');
  return pt
 }
 function present(){
  const k=prefs.quality+1;
  if(canvas.width!==W*k){canvas.width=W*k;canvas.height=H*k}
  out.imageSmoothingEnabled=false;out.drawImage(stage,0,0,canvas.width,canvas.height)
 }
 function draw(g,shake){
  seed=343;c=ctx;c.save();
  if(g.field&&shake>.025)c.translate(round(shake*32*(Math.random()-.5)),0);
  g.cameraCut=g.field&&prefs.cinema?g.focusPlay:'';
  let pr=!g.field?plateScene(g):g.cameraCut&&g.cameraCut!=='flight'?closeScene(g):wide(g);
  c.restore();present();ui.clearRect(0,0,1600,900);
  overlay(ui,g,(x,y,h)=>pr(x,y,h).map(v=>v*10/3))
 }
 draw.title=()=>{
  ui.clearRect(0,0,1600,900);
  c.drawImage(plate,0,0);
  player(371,248,1.64,0,-1,{helmet:true,load:.72,n:7,near:[-8,-82],far:[-2,-84],bat:[-50,-138]});
  for(let i=0;i<5;i++)line([236+i*7,129+i*8],[290,136+i*6],0,i%2?sun:white);
  ball(308,148,18,.6);present()
 };
 return draw
}

