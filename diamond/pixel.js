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
   if(held)ball(2,-2,9,-.42);
   for(let i=0;i<2;i++){
    const mid=[-1+i*5,-11+i*2-open*(5-i*2)];
    tube([-11,-3+i*3],mid,2.4,skin);
    tube(mid,[5+i*4+open*6,-7+i*3-open*(10-i*3)],2,skin)
   }
   tube([-7,9],[5,6+open*6],2.6,skin)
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
  for(let i=0;i<19;i++)rect(0,88+i*10,480,10,i%2?'#26845c':'#289661');
  for(let i=0;i<920;i++)rect(random()*480,89+random()*181,random()*3,1,i%3?'#49aa65':'#1b7055')
 }
 function battleground(){
  const layer=sheet();c=layer.getContext('2d');seed=56;c.drawImage(skyline,0,0);grass();
  dirt(240,110,211,16,500);oval(240,132,121,29,'#238155');oval(240,132,103,25,'#2d9a61');
  dirt(240,114,41,7,126);rect(230,113,20,2,white);
  for(let side of [-1,1]){
   poly('#d88445',240,221,240+side*273,100,240+side*273,110,240,246);
   line([240,230],[240+side*252,106],1,white)
  }
  dirt(240,244,236,92,2850);
  for(let side of [-1,1]){
   let x=240+side*38;
   for(let i=0;i<2;i++)line([x+side*70*i,180],[x+side*(11+97*i),260],1,white);
   line([x,180],[x+side*70,180],1,white);line([x+side*11,260],[x+side*108,260],1,white)
  }
  poly('#873e37',222,218,258,218,258,228,240,237,222,228);
  poly(white,222,216,258,216,258,226,240,234,222,226);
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
 function shoe(x,y,p,t){
  poly(ink,x-10,y-10,x+4,y-12,x+9,y-7,x+19,y-4,x+20,y+2,x+16,y+4,x-9,y+4);
  poly(p[1],x-8,y-9,x+3,y-10,x+10,y-4,x+17,y-3,x+17,y+1,x-8,y+1);
  line([x-7,y],[x+16,y],0,t);line([x+5,y-6],[x+11,y-4],0,white);rect(x-6,y-7,7,2,p[3])
 }
 function player(x,y,s,team,face,pose={}){
  const {run=0,bend=0,pitch=0,kick=0,load=0,swing=0,n=7,helmet=false,spread=0}=pose;
  const p=team?red:blue,j=team?red:ice,t=team?sun:mint;
  oval(x,y+2,38*s,6*s,'#30193272');
  local(x,y,s,face,()=>{
   const h=-57+20*bend+4*load+7*spread+Math.abs(run)*3;
   const lean=7*bend+pitch*8+swing*7+11*spread+4*Math.abs(run);
   const shoulder=[lean,h-32+10*bend],hip=[-5*load,h];
   for(const side of [1,-1]){
    const front=side===1,k=front?kick:0;
    let foot=[side*(17+load*6+pitch*11+run*15)+(front?spread*34:0),-3-33*k-13*Math.max(0,side*run)-(front?0:pitch*14)];
    if(pose.baseStep!==undefined&&front){
     const lock=smooth(1-Math.abs(pose.baseStep)/.61);
     foot=lerp(foot,[22+pose.baseStep*72,-15],lock);
    }else if(pose.plant&&!front)foot=[0,-8];
    const knee=[side*(16+run*14)+10+14*bend+7*k,-29-27*k-10*Math.max(0,side*run)+11*bend];
    tube([foot[0],foot[1]-5],knee,6,p);tube(knee,lerp(knee,foot,.34),7,ice);tube(lerp(knee,foot,.38),lerp(knee,foot,.46),6,p);
    tube([hip[0]+side*7,h],knee,10,ice);line([hip[0]+side*8,h+3],[knee[0]-5,knee[1]-3],1,p[1]);
    shoe(...foot,p,t)
   }
   const arm=(side,target,bare)=>{
    const A=[shoulder[0]+side*11,shoulder[1]+1],B=target||[side*17+12-run*side*21,h-12-run*side*12];
    const E=lerp(A,B,.51);E[0]-=side>0?1:7;E[1]+=Math.max(1,13-Math.hypot(A[0]-B[0],A[1]-B[1])*.23);
    tube(A,E,8,j);tube(lerp(A,E,.64),lerp(A,E,.78),7,p);tube(E,B,5,helmet?p:skin);
    tube(lerp(E,B,.68),lerp(E,B,.82),5,p);
    if(bare){oval(...B,6,6,ink);oval(...B,5,5,helmet?ice[3]:skin[3]);rect(B[0]-4,B[1],8,2,helmet?ice[1]:skin[1])}
   };
   arm(1,pose.far,!pose.glove);
   tube([hip[0],hip[1]-9],shoulder,16,j);
   poly(j[2],hip[0]-15,h-14,hip[0]+14,h-10,hip[0]+14,h-1,hip[0]-15,h-1);
   for(let i=0;i<4;i++)line([hip[0]-11+i*6,h-4],[shoulder[0]-11+i*6,shoulder[1]-4],0,team?red[1]:ice[2]);
   line([hip[0]-16,h+1],[hip[0]+14,h+1],3,ink);rect(hip[0]+6,h-1,6,4,ice[2]);
   line([hip[0]-12,h-6],[hip[0]-6,h-11],0,j[1]);
   local(lean,shoulder[1]+9,1,face,()=>number(n,n<10?-3:-7,0,team?white:blue[1]));
   tube([lean,shoulder[1]-3],[lean+4,shoulder[1]-11],8,skin);
   line([lean-9,shoulder[1]-7],[lean+4,shoulder[1]-2],2,p[1]);
   head(lean+3+8*bend,shoulder[1]-23+6*bend,team,n,helmet);
   if(pose.bat){
    const a=pose.near,b=pose.bat;
    tube(lerp(a,b,-.14),lerp(a,b,.55),2,hide);tube(lerp(a,b,.42),b,4,hide);
    line(lerp(a,b,.51),lerp(a,b,.94),0,'#ffed9a');tube(lerp(a,b,-.09),lerp(a,b,.15),2,blue)
   }
   arm(-1,pose.near,!pose.hand);
   if(pose.glove)glove(...pose.far,.55,1,pose.close||0,pose.held);
   if(pose.hand)fingers(...pose.near,.48,1,pose.open||0,pose.grip)
  })
 }
 function mini(x,y,team,run=0){
  const p=team?red:blue;oval(x,y,6,1,'#17383b99');
  for(let d of [-1,1])line([x,y-5],[x+d*(2+run*2),y-1],1,white);
  rect(x-3,y-10,7,6,ink);rect(x-2,y-10,5,5,team?red[2]:ice[3]);rect(x-3,y-15,7,6,ink);
  rect(x-2,y-13,5,3,skin[3]);rect(x,y-13,1,2,ink);rect(x-3,y-16,7,3,p[2]);rect(x-4,y-14,8,1,p[3]);rect(x-4,y-7,3,3,hide[1]);rect(x-3,y-17,4,1,p[4]);rect(x-1,y-16,1,2,sun);rect(x+2,y-12,1,1,white);rect(x-3,y-6,6,1,p[1]);rect(x+4,y-9,1,4,skin[3])
 }
 // Fixed behind-plate projection for every pitch, from the set to the catch.
 function zone(x,y,h){
  const d=clamp(y/16.78,0,1),k=1/(1+2.15*d);
  return [240+84*x*k,223-109*d**.78-h*75*k]
 }
 function batter(g){
  const f=g.hand,x=240-84*f,y=225;
  const phase=g.state==='impact'?1+Math.max(0,g.t-.036)*6:g.state==='pitch'&&g.swing>0?(g.t-g.swingT)/g.scale/(g.swing===2?.134:.108):
    g.swing>0&&g.state==='receive'?1+g.t*6:0;
  const hit=smooth(phase),end=smooth((phase-1)/.83),bunt=g.swing===3;
  const load=g.state==='wind'?smooth(g.t/.78):['pitch','impact','receive'].includes(g.state)?1-hit:0;
  const h=g.swing>0?g.ah:g.h;
  let near=lerp([2-7*load,-76+Math.sin(g.time*3)*2],[37+(g.ax||0)*f*26,-h*75+3],hit);
  near=lerp(near,[8,-101],end);
  const angle=mix(-1.95-.26*load,bunt?-.07:.028,hit)-end*2.61;
  const bat=[near[0]+68*Math.cos(angle),near[1]+68*Math.sin(angle)];
  player(x,y,1,g.side,f,{helmet:true,n:jerseyNos[g.line[g.side]],load,swing:hit,near,far:[near[0]+6,near[1]-3],bat})
 }
 function pitcher(g){
  const wind=g.state==='wind',live=g.state==='pitch',ready=g.state==='ready'||g.state==='charge';
  const t=wind?g.t/.78:ready?0:1,step=smooth((t-.46)/.52),kick=Math.sin(pi*smooth(t/.86));
  const after=live?smooth(g.t/.184):!wind&&!ready?1:0;
  let hand=lerp([6,-82],[-38,-112],smooth((t-.27)/.43));
  hand=lerp(hand,[22,-138],smooth((t-.7)/.17));hand=lerp(hand,[24,-93],smooth((t-.87)/.13));
  hand=lerp(hand,[33,-53],after);
  player(240,114,.48,1-g.side,1,{pitch:step,kick,n:18,far:[16+step*14,-82+step*19],near:hand,glove:true,hand:true,grip:wind||ready,open:after});
  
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
  for(let x of [36,102,176,304,378,444])mini(x,x===36||x===444?111:99,1-g.side);
  for(let i=0;i<3;i++)if(g.loaded[i])mini([405,250,72][i],i===1?97:113,g.side);
  pitcher(g);batter(g);
  if(g.state==='receive'||g.state==='result'&&g.received&&g.t<.26){
   const [x,y]=zone(g.p.x,0,g.p.h);glove(x,y+3,.69,1,g.received?g.state==='result'?1:smooth((g.t-g.mittTime)/.091):0,g.received)
  }
  if(g.state==='impact'){
   const [px,py]=zone(g.p.x,0,g.p.h);
   for(let i=0;i<24*prefs.particles/100;i++){
    let a=i*2.4,d=9+g.t*(79+i*5);
    line([px+Math.cos(a)*d,py+Math.sin(a)*d],[px+Math.cos(a)*(d+6),py+Math.sin(a)*(d+6)],0,i%2?white:sun)
   }
   ball(px,py,5)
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
  const ref=bag?289:225,refY=217,k=69;
  const project=(X,Y,h)=>{
   let u=X-x,v=Y-y,along=u*sn+v*cs,across=u*cs-v*sn;
   return [ref+k*((bag?1:f)*along+across*.31),refY-k*h-across*14]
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
  const stretch=bag?smooth(1+dt/.43):0,reach=bag?stretch:caught?1:smooth(1-Math.hypot(b.x-x,b.y-y)/5.5);
  const scale=1;
  const [bx,by]=project(b.x,b.y,b.h);
  const pos=[(bx-ref)*f/scale,(by-refY)/scale];
  const pocket=bag?project(s.pocket.x,s.pocket.y,s.pocket.h):[bx,by];
  const glovePos=[(pocket[0]-ref)*f/scale,(pocket[1]-refY)/scale];
  const gloveTarget=[clamp(glovePos[0],-37,bag?94:62),clamp(glovePos[1],-144,-6)];
  let far=lerp([22,-63],gloveTarget,reach);
  if(transfer)far=lerp([17,-83],[29,-62],handPhase);
  if(bag)far[0]=Math.max(15,far[0]);
  if(after>0)far=lerp(far,[20,-83],smooth(after/.32));
  let near=bag?[-42+smooth(after/.31)*30,-70]:[1,-67];
  if(!bag&&caught&&!transfer)near=lerp(near,far,smooth(dt/.22));
  if(transfer){
   const start=project(s.start.x,s.start.y,s.start.h);
   near=release<=0?pos:lerp([(start[0]-ref)*f/scale,(start[1]-refY)/scale],[43,-51],smooth(release/.195))
  }
  let bend=bag?.35*stretch:reach*clamp((1.2-b.h)/1.22,0,1);
  let dive=!bag&&a.dive?Math.sin(pi*a.dive/.72)*(1-smooth(dt/.4)):0;
  player(ref,refY,scale,1-g.side,f,{glove:true,close:close*(1-handPhase),held:caught&&!transfer,far,near,hand:transfer,grip:transfer&&release<0,open:smooth((release+.038)/.09),pitch:handPhase,run:incoming&&!bag?Math.sin(time*15):0,spread:bag?stretch:dive,bend:bend+dive*.71,plant:bag,n:[18,28,39,15,6,5,24,31,44][bag?s.receiver.i:a.i]});
  if(bag){
   const r=g.runners.find(r=>r.to===s.base);
   if(r){
    const left=(r.to-r.pos)*27.43-r.spd*(after+(r.touch&&r.tag===s.base?time-r.touch:0));
    const rx=ref+26+left*72;
    if(rx>-100&&rx<570)player(rx,226,1,g.side,-1,{baseStep:left,helmet:true,n:jerseyNos[g.line[g.side]],run:Math.sin(left*2.2),plant:false})
   }
  }
  if(incoming||!bag&&s?.released){
   oval(bx,by+b.h*k,8,2,'#34173570');ball(bx,by,6,time*21)
  }
  if(caught&&dt+after<.37)for(let i=0;i<26*prefs.particles/100;i++){
   let z=(dt+after)*3;rect(ref+(i%2?1:-1)*(17+z*(i%8)*9),refY-Math.sin(z*pi)*i,2,2,i%2?sun:hide[2])
  }
  windowShot(g);
  return project
 }
 function wide(g){
  const b=g.ball,t=g.fieldTime;
  const centerX=b.x*.87,centerY=b.y*.83+4,scale=clamp(6.2-b.h*.065,3.4,6.2);
  const pt=(x,y,h=0)=>[240+(x-centerX)*scale,151-(y-centerY)*scale*.58-h*scale*.72];
  rect(0,0,480,270,'#23845b');
  for(let i=-12;i<40;i+=2){let [,v]=pt(0,i*5);rect(0,v,480,scale*2.93,'#29915c')}
  const ground=bases.map(p=>pt(...p));
  for(let i=0;i<4;i++){
   const a=ground[i],b=ground[i+1];line(a,b,9,'#cb7643');oval(...a,17,10,'#cd7840');
   poly(white,a[0]-4,a[1],a[0],a[1]-3,a[0]+4,a[1],a[0],a[1]+3)
  }
  oval(...pt(0,18.44),15,8,'#d98646');
  for(let i of [-1,1])line(ground[0],pt(i*73,73),0,white);
  for(let i=-48;i<48;i++){
   const edge=j=>{const a=j*.018,r=Physics.fence(a);return pt(r*Math.sin(a),r*Math.cos(a))};
   let [x,y]=edge(i),[u,v]=edge(i+1);poly(night,x,y-9,u,v-9,u,-10,x,-10);line([x,y-5],[u,v-5],5,'#1a4053');line([x,y-10],[u,v-10],1,sun);
   if(i%2===0)for(let j=0;j<35;j++)rect(x+random()*15,y-13-random()*54,2,2,[red[2],white,blue[2],sun][j%4])
  }
  for(let a of g.f){const [x,y]=pt(a.x,a.y);mini(x,y,1-g.side,a.run?Math.sin(t*15):0)}
  for(let r of g.runners){
   let j=Math.min(3,Math.floor(r.pos)),p=lerp(ground[j],ground[j+1],r.pos-j);mini(...p,g.side,r.pos<r.to?Math.sin(t*17):0)
  }
  oval(...pt(b.x,b.y),6,2,'#152a3780');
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

