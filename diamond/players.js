'use strict';
const jerseyNos=[7,34,21,55,12,9,47,16,3];
function Players(T,scene){
 const V=(...args)=>new T.Vector3(...args),Y=V(0,1,0),kit=ClubKit(T),cache=new Map(),colors={},models=[];
 const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a.clone().lerp(b,t),ease=t=>clamp(t)**2*(3-2*clamp(t));
 const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry();
 function body(parent,geo,color,x=0,y=0,z=0){
  let mat=typeof color==='string'?(colors[color]??=new T.MeshStandardMaterial({color,roughness:.58})):color;
  const o=geo?new T.Mesh(geo,mat):new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 const group=(p,...a)=>body(p,null,null,...a);
 function ell(p,m,x,y,z,w,h,d){const o=body(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
 function rect(p,m,x,y,z,w,h,d){let o=body(p,cube,m,x,y,z);o.scale.set(w,h,d);return o}
 // Ring profiles allow different jaw, shoulder, ankle and wrist cross sections.
 function form(p,m,rings,n=28){
  const key=JSON.stringify([rings,n]);
  if(!cache.has(key)){
   let pos=[],uv=[],ind=[];
   rings.forEach(([y,w,d=w,z=0],i)=>{
    for(let j=0;j<=n;j++){
     let a=(j/n-.5)*2*Math.PI;
     pos.push(Math.sin(a)*w,y,Math.cos(a)*d+z);uv.push(j/n,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));
     let k=i*(n+1)+j;if(i&&j)ind.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
   });
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();cache.set(key,geo)
  }
  return body(p,cache.get(key),m)
 }
 function segment(p,a,b){let v=b.clone().sub(a);p.position.copy(a);p.scale.y=v.length();p.quaternion.setFromUnitVectors(Y,v.normalize())}
 function make(team,style,pitcher){
  const root=group(scene),hat=team?'#900920':'#0b1637',trim=team?'#ffc849':'#25dfc6',cloth=team?'#d01e31':'#e4edff',ink='#0b1227',shoe='#102047',white='#f3f7ff',skin=style===1?'#bc6b41':'#f6ae77',hair=style===2?team?'#911d25':'#d3d7e1':team?'#47252a':'#1c1928';
  const head=group(root),torso=group(root),hip=group(root);
  form(head,kit.face(team,style),[[-.207,.035,.046,.063],[-.194,.088,.09,.046],[-.149,.146,.141,.024],[-.079,.179,.169,.012],[0,.19,.183],[.082,.183,.176],[.165,.145,.144],[.2,0]],52);
  ell(head,skin,0,-.041,.181,.028,.032,.031);
  ell(head,hair,0,.016,-.065,.202,.182,.177);
  for(let i=-6;i<=6;i++){
   let a=i*.255,j=group(head);j.rotation.y=a;
   let tuft=body(j,new T.ConeGeometry(.046,.146+(style===2?.064:0),5),hair,0,-.087+Math.abs(i)*.01,-.185);
   tuft.rotation.set(.43,0,3.28+i*.05);
  }
  const lid=form(head,kit.helmet(team),[[0,.217,.232],[.022,.226,.241],[.103,.219,.228],[.163,.189,.207],[.199,.147,.169],[.229,.086,.105],[.244,0]],48);
  lid.position.set(0,.055,-.022);lid.rotation.x=.023;
  ell(head,hat,0,.069,.185,.222,.022,.157).rotation.x=.07;
  ell(head,trim,0,.058,.189,.216,.009,.154).rotation.x=.07;
  ell(head,hat,0,.301,-.023,.019,.013,.019);
  for(let j of [-1,1]){
   ell(head,skin,.18*j,-.049,0,.034,.054,.033);
   ell(head,hair,.163*j,.012,.084,.028,.071,.037).rotation.x=-.4;
   if(!pitcher){
    ell(head,hat,.202*j,-.011,-.008,.037,.131,.089).rotation.x=-.22;
    ell(head,trim,.233*j,-.036,0,.009,.041,.034);
    ell(head,ink,.239*j,-.036,0,.009,.032,.026)
   }
  }
  for(let j=-3;j<=3;j++){
   let f=body(head,new T.ConeGeometry(.027,.084,5),hair,j*.04,.052-Math.abs(j)*.004,.176-.005*j*j);
   f.rotation.z=2.64+.13*j
  }
  const jersey=form(torso,kit.shirt(team,pitcher?18:[7,34,21][style]),[[0,.187,.146],[.044,.204,.154],[.08,.191,.145],[.11,.202,.146],[.17,.196,.141],[.291,.241,.159],[.366,.255,.163],[.431,.228,.139],[.468,.122,.116],[.476,.066,.08]]);
  form(torso,hat,[[.441,.156,.13],[.478,.119,.108],[.483,.095,.095]]);
  form(torso,trim,[[.459,.142,.127],[.468,.134,.12]]);
  ell(torso,skin,0,.479,.008,.074,.093,.073);
  ell(hip,white,0,-.055,0,.213,.127,.151);
  form(hip,ink,[[-.042,.212,.159],[.022,.202,.154]]);
  rect(hip,'#acbecf',0,-.008,.158,.074,.049,.018);
  for(let j of [-1,1])rect(hip,white,j*.149,-.01,.106,.031,.077,.023);
  const limbs=[];
  for(let j of [-1,1]){
   const thigh=group(root),shin=group(root),foot=group(root),arm=group(root),fore=group(root),hand=group(root);
   form(thigh,white,[[-.025,.071],[0,.103],[.19,.122],[.6,.109],[.76,.092],[.82,.098],[.87,.091],[.93,.097],[1,.094],[1.07,.072],[1.1,.023]],18);
   rect(thigh,hat,.106*j,.36,0,.012,.47,.023);
   form(shin,ink,[[0,.08],[.32,.084],[.58,.073],[.94,.052],[1.08,.052]],18);
   form(shin,white,[[-.04,.09],[.07,.098],[.13,.084],[.165,.088],[.22,.079]],18);
   for(let i of [.26,.37])form(shin,i<.3?trim:white,[[i,.086],[i+.056,.085]],16);
   ell(foot,shoe,0,-.009,.052,.083,.08,.154);
   ell(foot,trim,0,-.053,.054,.085,.043,.156);
   ell(foot,ink,0,-.068,.058,.085,.034,.153);
   for(let i of [-1,1])ell(foot,white,.078*i,-.008,.062,.009,.014,.054).rotation.x=.27;
   for(let k=0;k<3;k++)rect(foot,white,0,.062-k*.008,.049+k*.027,.08,.008,.012);
   ell(arm,cloth,0,.07,0,.103,.34,.102);
   form(arm,cloth,[[0,.103],[.23,.111],[.64,.093],[.7,.099],[.77,.096]],18);
   form(arm,trim,[[.54,.104],[.61,.101]],18);form(arm,hat,[[.69,.101],[.78,.096]],18);
   form(arm,ink,[[.74,.081],[1.05,.073]],18);
   ell(arm,ink,0,1,0,.076,.218,.076);
   form(fore,pitcher?skin:ink,[[-.04,.064],[.18,.079],[.38,.077],[.74,.052],[1,.048]],18);
   form(fore,trim,[[.63,.068],[.79,.064]],18);form(fore,hat,[[.8,.064],[.954,.06]],18);
   if(pitcher&&j===-1){
    ell(hand,'#5d291a',0,0,0,.144,.133,.097);
    for(let i=-2;i<=2;i++)ell(hand,'#a35327',i*.049,.069,.033,.043,.113,.053).rotation.z=-i*.19;
    ell(hand,'#46211c',0,0,.08,.099,.095,.052);
    for(let k=-2;k<=2;k++){
     ell(hand,'#d28c4d',k*.054,.088,.075,.009,.077,.011).rotation.z=-k*.19;
     for(let p of [0,1,2])ell(hand,'#3b201a',k*.052,.073+p*.032,.087,.018,.006,.008).rotation.z=k*.08
    }
    for(let i=-2;i<=2;i++)ell(hand,'#c98648',i*.043,-.073,.082,.014,.026,.009).rotation.z=.36;
    ell(hand,'#784120',-.13,.018,.054,.053,.111,.059).rotation.z=.6
   }else{
    ell(hand,pitcher?skin:white,0,0,0,.071,.065,.073);
    for(let k=-1;k<=2;k++)ell(hand,pitcher?skin:white,k*.025-.015,.003,.04,.018,.056,.044);
    if(!pitcher){rect(hand,hat,0,.001,.077,.09,.055,.014);rect(hand,trim,0,.002,.087,.057,.012,.01).rotation.z=.43}
   }
   limbs.push({j,thigh,shin,foot,arm,fore,hand})
  }
  const bat=group(root);
  if(!pitcher){
   form(bat,'#e5a45c',[[-.136,.03],[-.119,.033],[-.11,.019],[.21,.019],[.47,.035],[.74,.042],[.769,.037],[.774,0]]);
   form(bat,ink,[[-.112,.022],[.175,.022]]);
   for(let i of [.18,.39,.435,.70])form(bat,i===.18?trim:hat,[[i,i<.2?.024:i<.47?.036:.043],[i+.018,i<.2?.024:i<.47?.036:.043]]);
   for(let i=0;i<9;i++)form(bat,hat,[[i*.026-.102,.023],[i*.026-.095,.023]],16)
  }
  const ball=group(root);ball.visible=false;
  return {root,head,torso,hip,limbs,bat,ball,jersey}
 }
 function backstop(team){
  const root=group(scene),blue='#101930',shell=team?'#972238':'#19376b',edge=team?'#ffba44':'#0adbb9';
  const chest=group(root),mitt=group(root),upper=group(root),lower=group(root),thighs=[];
  ell(chest,shell,0,.34,0,.249,.25,.163);
  for(let j of [-1,1]){
   ell(root,'#dce6fa',.267*j,.175,-.063,.122,.185,.214).rotation.x=.5;
   const leg=group(root);
   ell(leg,'#dce6fa',0,.5,0,.11,.74,.123);
   thighs.push({leg,j});
   ell(root,blue,.30*j,.148,-.24,.095,.156,.084);
   ell(chest,blue,.15*j,.406,.103,.046,.172,.048).rotation.z=j*.3;
   ell(chest,edge,.205*j,.439,-.02,.074,.084,.092);
   ell(chest,shell,j*.184,.617,.035,.045,.118,.094)
  }
  rect(chest,blue,0,.375,.159,.28,.088,.037);
  rect(chest,edge,0,.375,.18,.089,.041,.009);
  ell(chest,blue,0,.61,0,.183,.184,.197);
  ell(chest,shell,0,.688,.016,.201,.158,.204);
  for(let j of [-1,1]){
   rect(chest,blue,j*.083,.703,.195,.086,.027,.016).rotation.z=-j*.22;
   ell(chest,'#64728a',.173*j,.629,.125,.022,.016,.016)
  }
  rect(chest,edge,0,.776,.155,.027,.094,.03).rotation.x=-.75;
  ell(upper,shell,0,.5,0,.077,.74,.077);ell(lower,blue,0,.50,0,.066,.72,.066);
  ell(mitt,'#683124',0,0,0,.14,.136,.079);
  for(let i=-2;i<=2;i++){
   ell(mitt,'#a55327',.045*i,.052,.031,.036,.106,.042).rotation.z=-.22*i;
   ell(mitt,'#e9a866',.053*i,.111,.059,.014,.013,.014)
  }
  rect(mitt,'#502420',0,-.026,.078,.206,.039,.016);
  rect(mitt,'#ffb852',0,-.026,.088,.073,.024,.008);
  const spare=group(chest);ell(spare,blue,0,0,0,.068,.15,.08);spare.position.set(.217,.294,-.027);
  return g=>{
   root.visible=!g.field&&1-g.side===team;
   if(!root.visible)return;
   const after=g.state==='receive'||g.received;
   let read=after?1:g.state==='pitch'?ease((g.t/g.p.t-.18)*1.24):0;
   const x=g.p?.x||0,h=g.p?.h||1,move=read*x*.62;
   root.position.set(move,.02,1.09);
   chest.position.set(.07+read*x*.23,-.042+.025*Math.cos(g.time*3)+read*Math.max(0,h-1)*.19,.07);
   chest.rotation.z=-move*.61;
   const approach=g.state==='receive'?ease(g.t/.086):g.received?1-ease(g.t/.48):0;
   const pull=g.received?.085*(1-ease(g.t/.25)):0;
   const rise=approach*clamp((h-.69)*1.3)*.55;
   chest.position.y+=rise;chest.position.z-=rise*.29;
   for(let {leg,j} of thighs)segment(leg,V(.267*j,.20,-.11),V(.114*j+chest.position.x,.22+chest.position.y,chest.position.z));
   let target=V(-.201+read*x*.39,.515+read*(h-1)*.21,-.39);
   if(after)target.lerp(V(x-move,h-.023,-.49+pull),approach);
   let shoulder=V(-.154+chest.position.x,.43+chest.position.y,-.06-rise*.32),el=mix(shoulder,target,.44).add(V(-.135,-.119,.045));
   segment(upper,shoulder,el);segment(lower,el,target);
   mitt.position.copy(target);mitt.rotation.z=.24-.48*read*x;mitt.rotation.x=-.16-.65*pull
  }
 }
 const catchers=[backstop(0),backstop(1)],shirts=new Map();
 // Primary action players use the same articulated bodies as the batter.
 const fieldPool=new Map();
 function fieldPose(g,a,kind,x,y,dir,running){
  const runner=kind==='runner',bag=kind==='bag',team=runner?g.side:1-g.side;
  const id=kind+team;
  if(!fieldPool.has(id))fieldPool.set(id,make(team,runner?g.line[g.side]%3:1,!runner));
  const {root,head,torso,hip,limbs,bat,ball,jersey}=fieldPool.get(id);
  root.visible=true;bat.visible=ball.visible=false;
  jersey.material=kit.shirt(team,runner?jerseyNos[g.line[team]]:[18,28,39,15,6,5,24,31,44][a.i]);
  const clock=g.fieldTime,pass=g.pass,held=!runner&&!bag&&g.pick===a;
  const after=g.state==='result'?g.t:0,slow=ease(after/.29);
  const since=held?clock-g.take+after:0,release=pass?clock-pass.at:-5;
  const ballPos=g.ball,dist=Math.hypot(ballPos.x-x,ballPos.y-y);
  const near=runner?0:bag?ease(1-(pass.duration-release)/.46):held?1:ease((4.4-dist)/3.7);
  const recovery=held?ease(since/(g.dove?.49:.25)):0;
  const dive=!runner&&!bag&&a.dive?Math.sin(Math.PI*a.dive/.72)*(1-recovery):0;
  const bend=runner?0:bag?.21*near:near*(1-recovery)*clamp((1.29-ballPos.h)/1.13);
  const strain=bag?near*(1-.48*slow):0;
  const turn=held&&pass?ease((release+.215)/.32):0;
  const action=held&&pass?Math.sin(Math.PI*ease((release+.25)/.37)):0;
  const run=running&&!held?Math.sin((clock+after)*16)*(1-near*.76)*(runner?1:1-slow):0;
  const yaw=Math.PI-dir;
  root.position.set(x,0,-y);root.rotation.set(0,yaw,0);root.scale.setScalar(1.26);
  function local(p){return V(p.x-x,p.h,y-p.y).applyAxisAngle(Y,-yaw).multiplyScalar(1/1.26)}
  let pelvis=V(0,.84-.34*bend-.12*strain-.41*dive+.048*Math.abs(run),.19*strain+.23*dive);
  const tilt=.09+.79*bend+.26*strain+.18*Math.abs(run)+.66*dive;
  const twist=runner?.27*run:held?.72*action-.46*turn:-.22*near;
  hip.position.copy(pelvis);hip.rotation.set(tilt*.2,twist*.5,0);
  torso.position.copy(pelvis);torso.rotation.set(tilt,twist,0,'YXZ');
  head.position.copy(pelvis).add(V(0,.675,.032).applyQuaternion(torso.quaternion));
  head.rotation.set(runner?.11:clamp((1.3-ballPos.h)*.45)*.73,twist*.18,0);
  let glove=V(-.31,1,.37),hand=V(.30,.93,.34);
  if(bag){
   glove.lerp(local(pass.pocket),near);
   if(after>0)glove.lerp(V(-.18,1.08,.53),slow);
   hand.lerp(V(.45,1.03,-.38),strain)
  }else if(!runner){
   if(!held){
    const p=local(ballPos);p.y=Physics.clamp(p.y,.08,1.69);p.z=clamp(p.z/1.24)*.79;p.x=Physics.clamp(p.x,-.51,.48);
    glove.lerp(p,near)
   }else{
    const transfer=release<-.25||!pass;
    if(transfer){
     glove.copy(local(ballPos));
     hand.lerp(glove,ease((since-(g.dove?.20:.035))/.19));
     if(g.caught)glove.lerp(V(-.17,1.18,.38),slow)
    }else{
     glove.set(-.09,1.28/1.26,.37/1.26).lerp(V(-.41,.89,-.05),ease((release+.25)/.245));
     hand.copy(local(release<=0?ballPos:pass.start));
     hand.lerp(V(-.22,.67,.54),ease(release/.20))
    }
   }
  }
  for(let {j,thigh,shin,foot,arm,fore,hand:palm} of limbs){
   const plant=bag&&near>.08;
   let ankle=V(j*(.18+.12*bend),.10+Math.max(0,-j*run)*.25,.42*j*run);
   if(runner&&pass.base===1&&j<0){
    const [bx,by]=pass.end,footTarget=local({x:bx+.09,y:by-.09,h:.27});
    const contact=ease(1-Math.abs(footTarget.z)/.51);
    ankle.lerp(footTarget,contact)
   }
   if(plant)ankle.lerp(j===1?V(.04,.206,.065):V(-.16,.095,.81),near);
   if(held&&!bag)ankle.z-=j*(.18+.23*turn);
   if(dive)ankle.lerp(V(j*.17,.25,-.62),dive);
   let joint=V(j*.099,-.06,0).applyQuaternion(hip.quaternion).add(pelvis);
   const knee=mix(joint,ankle,.52).add(V(j*(.036+.097*bend),Math.max(0,j*run)*.11,.078+.18*bend+.133*Math.max(0,run*j)));
   segment(thigh,joint,knee);segment(shin,knee,ankle);foot.position.copy(ankle);foot.rotation.y=j*.18;
   let shoulder=V(j*.22,.365,0).applyQuaternion(torso.quaternion).add(pelvis);
   let target=runner?V(j*.29,1.06-.17*j*run,.19-.36*j*run):j<0?glove:hand;
   const delta=target.clone().sub(shoulder),len=delta.length();delta.normalize();
   const axis=V(j*.7,-.87,-.65);axis.addScaledVector(delta,-axis.dot(delta)).normalize();
   const elbow=mix(shoulder,target,.5).addScaledVector(axis,Math.sqrt(Math.max(.002,.328**2-len*len*.25)));
   segment(arm,shoulder,elbow);segment(fore,elbow,target);palm.position.copy(target);
   if(!runner&&j===1&&held&&pass&&release>=-.25)palm.position.add(V(0,-.02,-.081));
   if(!runner&&j<0){
    if((bag&&g.receiving||!bag&&g.caught)&&after<.2){
     const center=glove.clone().applyAxisAngle(Y,yaw).multiplyScalar(1.26);
     g.cradled={x:x+center.x,y:y-center.z,h:center.y};
    }
    palm.rotation.set(.1-bend*1.85,-.23,.24+near*.16);
    palm.position.add(V(0,-.014,-.104).applyQuaternion(palm.quaternion));
    palm.scale.x=1-.38*(bag?slow:held?ease(since/.08):0)
   }
  }
 }
 function fullField(g){
  for(const m of fieldPool.values())m.root.visible=false;
  g.cradled=g.runnerFocus=null;if(!g.field||!g.active)return;
  const a=g.active,s=g.pass;
  let dir=a.dir;
  if(!g.pick&&Math.hypot(a.x-g.ball.x,a.y-g.ball.y)<3)dir=Math.atan2(g.ball.x-a.x,g.ball.y-a.y);
  fieldPose(g,a,'pick',a.x,a.y,dir,a.run);
  if(s){
   const f=s.receiver;
   fieldPose(g,f,'bag',f.x,f.y,s.angle+Math.PI,f.run);
   const lead=g.runners.find(r=>r.to===s.base);
   if(lead){
    const j=Math.min(s.base-1,Math.floor(lead.pos)),p=Physics.bases[j],q=Physics.bases[j+1];
    const k=lead.pos-j,theta=Math.atan2(q[0]-p[0],q[1]-p[1]);
    const after=g.state==='result'?g.t:0,toFirst=s.base===1;
    const travel=(lead.to-lead.pos)*27.43;
    const passed=lead.tag===s.base?Math.max(0,g.fieldTime-lead.touch):0;
    const offset=Math.min(travel+(toFirst?3.6:0),(after+passed)*lead.spd);
    const right=toFirst?.38:0;
    const x=p[0]+k*(q[0]-p[0])+offset*Math.sin(theta)+right*Math.cos(theta);
    const y=p[1]+k*(q[1]-p[1])+offset*Math.cos(theta)-right*Math.sin(theta);
    fieldPose(g,lead,'runner',x,y,theta,offset<travel+(toFirst?3.6:0));
    g.runnerFocus={x,y};
   }
  }
 }



 function pose(g,pitcher){
  const team=pitcher?1-g.side:g.side,idx=pitcher?0:g.line[team]%3,id=team*4+(pitcher?3:idx);
  const {root,head,torso,hip,limbs,bat,ball,jersey}=models[id]??=make(team,idx,pitcher);
  const hand=pitcher?1:g.hand;
  if(!pitcher){
   let mat=kit.shirt(team,jerseyNos[g.line[team]]);
   if(hand<0){
    if(!shirts.has(mat)){
     let back=mat.clone();back.map=mat.map.clone();back.map.repeat.x=-1;back.map.offset.x=1;back.map.needsUpdate=true;shirts.set(mat,back)
    }
    mat=shirts.get(mat)
   }
   jersey.material=mat
  }
  const {t,state}=g,live=state==='pitch',hit=state==='impact',aim=g.swing>0,taken=state==='receive';
  root.visible=true;root.position.set(pitcher?0:-.865*hand,0,pitcher?-18.44:0);root.scale.setScalar(pitcher?1.53:1);root.scale.x*=hand;
  const swingLength=g.swing===2?.134:.108;
  let phase=hit?1+Math.max(0,t-.032)*5.8:live&&aim?(t-g.swingT)/g.scale/swingLength:taken&&aim?((g.plateTime-g.swingT)/g.scale+t)/swingLength:state==='result'&&aim?2+t:0;
  let swing=ease(phase*.83),finish=ease((phase-.96)/.85),load=state==='wind'?ease(t/.78):live||taken||hit?1:0;
  if(state==='result'){let relax=1-ease(t/.64);swing*=relax;finish*=relax}
  const wind=state==='wind'?t/.78:live?1+t:hit||taken?1.45:state==='result'?1.45:0;
  let kick=Math.sin(Math.PI*clamp(wind/.86)),release=ease((wind-.47)/.55),through=ease((wind-.97)/.35);
  if(state==='result'){through*=1-ease(t/.63);release*=1-ease(t/.63)}
  let bob=.012*Math.sin(g.time*3.1),stride=pitcher?release:load*(1-swing);
  let yaw=pitcher?-.96*kick+.68*through:1.15-.29*stride+.69*swing+.97*finish;
  let base=pitcher?V(0,.89+.04*kick-.14*release,.55*release):V(-.025,.823+bob-.046*stride,.05+.08*stride-.19*swing);
  let chest=pitcher?V(.03*through,.45-release*.06,through*.33):V(.091,.445,-.075*swing);
  const height=hit?g.p.h:aim?g.ah:g.h,ax=hand*(hit?g.p.x:aim?g.ax:g.x);
  if(!pitcher)chest.y+=Math.min(0,height-1)*swing*.32;
  hip.position.copy(base);hip.rotation.y=pitcher?yaw*.6:1.57+.74*ease(phase+.06)*(state==='result'?1-ease(t/.64):1);
  torso.position.copy(base);torso.rotation.set(pitcher?through*.62:swing*.14,yaw,pitcher?-.12*kick:-.105,'ZXY');
  torso.scale.y=chest.y/.435;
  head.position.copy(base).add(chest).add(V(pitcher?-.03:-.057,.225,pitcher?.028:-.045));
  head.rotation.set(pitcher?through*.26:.047,pitcher?-.08*kick:1.05+.66*load+.25*swing,pitcher?0:-.074,'YXZ');
  let h=V(.124,1.26+bob+.051*stride+[0,-.09,.09][idx],.406+.023*stride);
  let k=ease(phase);if(state==='result')k=swing;
  const bunt=g.swing===3;
  const aimAt=V(.383+ax*.73,height+.015,-.016);
  h.lerp(aimAt,k);h.x+=.116*Math.sin(k*Math.PI);h.lerp(V(.282,1.42,-.50),finish);
  let yawBat=(1-k)*(2.81+.08*stride+[0,-.55,.32][idx])-finish*2.44;
  let loft=(1-k)*(1.08-.24*stride+Math.sin(g.time*2)*.04)+finish*.74;
  if(bunt&&k>.1){yawBat*=1-k;loft*=1-k}
  let dir=V(Math.cos(loft)*Math.cos(yawBat),Math.sin(loft),Math.cos(loft)*Math.sin(yawBat));
  bat.position.copy(h);bat.quaternion.setFromUnitVectors(Y,dir);
  ball.visible=pitcher&&!live&&!hit&&!taken&&state!=='result';
  for(let {j,thigh,shin,foot,arm,fore,hand} of limbs){
   let ankle=pitcher?V(j*.166,.103+(j===-1?.61*kick:.32*through),j===-1?kick*.22+release*1.03:-.14-through*.29):V(j===1?-.058:.027,.11+(j===-1?.057*swing:.12*stride),j*(.32+.079*swing));
   let joint=V(j*.092,-.056,0).applyQuaternion(hip.quaternion).add(base);
   const knee=mix(joint,ankle,.52).add(pitcher?V(j*.045,j===-1?.19*kick:0,.094+kick*.136):V(.137-.07*swing,0,j*.053-.12*swing));
   segment(thigh,joint,knee);segment(shin,knee,ankle);foot.position.copy(ankle);foot.rotation.y=pitcher?j*.24:1.45-j*.29+.81*swing;
   let sh=V(j*.217,.364,0).applyQuaternion(torso.quaternion).add(base);
   let target,elbow;
   if(pitcher){
    target=j>0?V(.074+.204*release,1.24+.149*release-.69*through+.35*Math.sin(Math.PI*release),.33+release*.9-.82*Math.sin(Math.PI*release)+.51*through):V(-.113-.145*release,1.235+.16*kick-.43*release,.41+.55*release);
    if(j>0&&g.p&&(live||state==='wind')){
     const b=g.p.start,at=V(b.x/1.53,b.h/1.53-.041,(18.44-b.y)/1.53-.076);
     if(live)target=at.lerp(V(-.29,.73,1.34),ease(t/.183));
     else {
      const turn=ease((wind-.74)/.26);
      target.lerp(at,turn);target.y+=.32*Math.sin(Math.PI*turn);
     }
    }
    elbow=mix(sh,target,.48).add(V(j*.125,release*.24-.16,-.12));if(j>0)ball.position.copy(target).add(V(0,.041,.076))
   }else{
    target=h.clone().addScaledVector(dir,-j*.058);
    let delta=target.clone().sub(sh),l=delta.length();delta.normalize();
    let bend=V(.75,-.74,-j*1.15);
    bend.addScaledVector(delta,-bend.dot(delta)).normalize();
    elbow=mix(sh,target,.51).addScaledVector(bend,Math.sqrt(Math.max(.004,.324**2-l*l/4)));elbow.z+=-j*.082*swing;elbow.x=Math.max(elbow.x,.24*swing);
   }
   segment(arm,sh,elbow);segment(fore,elbow,target);hand.position.copy(target);hand.rotation.z=-j*.29
  }
 }
 return g=>{fullField(g);models.forEach(m=>m.root.visible=false);catchers.forEach(fn=>fn(g));if(!g.field){pose(g,false);pose(g,true);
    if(['wind','ready','charge'].includes(g.state))return models[(1-g.side)*4+3].ball.getWorldPosition(V(0,0,0))
   }};
}

