'use strict';
(()=>{
const T=window.THREE, forward=new T.Vector3(0,0,-1),dir=new T.Vector3();
class Ordnance{
 constructor(scene,player){
  this.scene=scene;this.player=player;
  this.rails=Array.from({length:4},(_,i)=>player.getObjectByName('rail'+i));
  this.cool=[0,0,0,0];this.rounds=new Map();this.pool=[[],[],[],[]];
  this.traces=[];this.time=-1;
  this.flare=new T.PointLight(0xffb15f,0,36,2);scene.add(this.flare)
 }
 reset(){
  for(const [q,m] of this.rounds){this.scene.remove(m);this.pool[q.rack].push(m)}
  this.rounds.clear();this.cool.fill(0);this.traces=[];this.time=-1;
  for(let r of this.rails)r.visible=true;
  this.flare.intensity=0
 }
 sync(g){
  if(!g){if(this.time>=0)this.reset();return}
  const t=g.clock,dt=t-this.time;
  this.flare.intensity*=Math.exp(-Math.max(0,dt)*17);
  this.time=t;
  for(const [q,m] of this.rounds){
   if(q.dead||g.ending||!g.shots.includes(q)){
    this.scene.remove(m);this.pool[q.rack].push(m);this.rounds.delete(q)
   }
  }
  for(const q of g.shots){
   if(q.kind!=='rocket'||q.age<0)continue;
   let m=this.rounds.get(q);
   if(!m){
    m=this.pool[q.rack].pop()||this.rails[q.rack].clone();
    m.visible=true;this.scene.add(m);this.rounds.set(q,m);this.cool[q.rack]=t-q.age+.625;
    m.userData.ribbon={points:[],end:t};
    this.traces.push(m.userData.ribbon);
   }
   m.position.set(q.x,q.y,q.z);
   if(q.ignited){
    dir.set(q.vx,q.vy,Math.min(-1,q.vz)).normalize();m.quaternion.setFromUnitVectors(forward,dir);
    if(q.age<.23){this.flare.position.copy(m.position);this.flare.intensity=24*(1-(q.age-.1)/.13)}
    const trail=m.userData.ribbon;
    if(dt>0){
     // Keep an independent wake in world space, including after the round impacts.
     const hist=q.history||[];
     for(let i=Math.max(0,hist.length-Math.ceil(dt*60));i<hist.length;i++){
      let a=hist[i],age=(hist.length-1-i)/60;
      if(q.age-age<.096||trail.points.length&&trail.end>=t-age-.001)continue;
      trail.end=t-age;
      trail.points.push({x:a.x,y:a.y,z:a.z,at:t-age,dist:g.travel-age*g.speed});
     }
     if(!hist.length){trail.end=t;trail.points.push({x:q.x,y:q.y,z:q.z,at:t,dist:g.travel})}
    }
   }else m.quaternion.copy(this.player.quaternion)
  }
  this.rails.forEach((r,i)=>r.visible=t>=this.cool[i]&&(g.p.ammo>i||g.shots.some(q=>q.rack===i&&q.age<0)));
  this.traces=this.traces.filter(a=>t-a.end<.45)
 }
 draw(c,g,project,h){
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let ribbon of this.traces){
   let prev=null;
   for(let a of ribbon.points){
    let age=g.clock-a.at;
    if(age>.45)continue;
    const z=a.z+(g.travel-a.dist)*.82;
    if(z>7){prev=null;continue}
    const pt=project(a.x+.8*age*Math.sin(a.z*.31),a.y+.85*age+.16*Math.sin(a.z*.56),z);
    if(!pt){prev=null;continue}
    if(prev){
     let width=Math.max(1.1,Math.min(14,h/(23-z)*(.11+age*.92)));
     c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(pt.x,pt.y);
     const alpha=(1-age/.45)*Math.min(1,(8-z)/22);
     c.strokeStyle='#bcc7cd';c.globalAlpha=alpha*.25;c.lineWidth=width*2.5;c.stroke();
     c.strokeStyle='#fff9ee';c.globalAlpha=alpha*.75;c.lineWidth=width;c.stroke();
    }
    prev=pt
   }
  }
  c.globalAlpha=1;c.globalCompositeOperation='lighter';
  for(const [q,m] of this.rounds){
   if(!q.ignited)continue;
   let pt=project(q.x,q.y,q.z);if(!pt)continue;
   const r=Math.min(28,Math.max(4,h/(22-q.z)*.69)),gr=c.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,r);
   gr.addColorStop(0,'#fffce4');gr.addColorStop(.17,'#ffd58f');gr.addColorStop(.51,'#ff83254a');gr.addColorStop(1,'#ff450000');
   c.fillStyle=gr;c.fillRect(pt.x-r,pt.y-r,2*r,2*r);
  }
  c.restore()
 }
}
window.Ordnance=Ordnance;
})();
