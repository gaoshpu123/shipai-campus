
'use strict';
// Decode only the selected asset. All model data travels inside the offline player.
function geometry17(src){
  if(src.buffer)return src.buffer;
  const g=new T.BufferGeometry(),read=(s,ArrayType=Float32Array)=>{
    const str=atob(s),bytes=new Uint8Array(str.length);
    for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
    return new ArrayType(bytes.buffer);
  };
  for(const [key,name] of [['p','position'],['c','color'],['n','normal']])
    g.setAttribute(name,new T.BufferAttribute(read(src[key]),3));
  g.setIndex(new T.BufferAttribute(read(src.i,Uint16Array),1));
  if(src.j){
    g.setAttribute('skinIndex',new T.BufferAttribute(read(src.j,Uint8Array),4));
    g.setAttribute('skinWeight',new T.BufferAttribute(read(src.w),4));
  }
  return src.buffer=g;
}
const Vehicles17=(()=>{
  const names=['原车','运动两厢','城市 SUV','赛道单座','运动轿车'];
  const paint17=new T.MeshPhongMaterial({vertexColors:true,shininess:29,specular:0x343c47});
  paint17.customProgramCacheKey=()=> 'campus-paint17';
  paint17.onBeforeCompile=s=>{
    paint.onBeforeCompile(s);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float glazing=step(.43,diffuseColor.b)*step(.4,diffuseColor.g)*step(.37,diffuseColor.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.049,.075),glazing);`)
      .replace('outgoingLight+=reflection*(', 'outgoingLight+=reflection*(glazing*.28+');
  };
  function build(i){
    const root=new T.Group(),shell=new T.Group();root.add(shell);
    const wheels=[];
    for(const {name,at,geo} of assets17.cars[i-1]){
      const part=new T.Mesh(geometry17(geo),paint17);
      part.castShadow=part.receiveShadow=true;
      part.name=name;part.position.fromArray(at);shell.add(part);
      if(/^wheel-(front|back)-/.test(name))wheels.push(part);
    }
    const bounds=new T.Box3().setFromObject(shell),dim=bounds.getSize(new V());
    bounds.getCenter(shell.position).negate();shell.position.y=-bounds.min.y;
    root.scale.set(1.94/dim.x,Math.min(1.94/dim.x,1.89/dim.y),4.6/dim.z);
    return {root,wheels};
  }
  function select(c,i){
    if(!c.stock17)c.stock17=c.root.children.slice();
    c.stock17.forEach(o=>o.visible=!i);
    if(c.addon17)c.root.remove(c.addon17.root);
    c.addon17=i?build(i):null;
    if(i)c.root.add(c.addon17.root);
  }
  function tick(c,spin,steer){
    if(c.addon17)for(const m of c.addon17.wheels)m.rotation.set(spin,m.name.includes('front')?-steer*.36:0,0,'YXZ');
  }
  return {names,tick,select};
})();
const Avatar17=(()=>{
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function make(i){
    const root=new T.Group(),bones=[],pairs=[];
    function joint(parent,x,y,z){
      const o=new T.Bone();o.position.set(x,y,z);parent.add(o);bones.push(o);return o;
    }
    const center=joint(root,0,0,0);
    for(const s of sides){
      const shoulder=joint(center,s*.174,1.446,0),elbow=joint(shoulder,s*.274,0,0);
      const hip=joint(center,s*.095,.944,0),knee=joint(hip,0,-.418,.014),ankle=joint(knee,0,-.45,-.019);
      const rest=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-s*PI/2);
      pairs.push({s,shoulder,elbow,hip,knee,ankle,rest,inv:rest.clone().invert()});
    }
    const mesh=new T.SkinnedMesh(geometry17(assets17.people[i-9]),paint);
    mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);root.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();
    function sync(rig,mount=0){
      for(const [k,{s,shoulder,elbow,hip,knee,ankle,rest,inv}] of pairs.entries()){
        const arm=rig?.arms[k],leg=rig?.legs[k];
        if(!arm){shoulder.rotation.z=s*.119;shoulder.quaternion.multiply(rest);continue}
        shoulder.position.y=1.446-.072*mount;shoulder.position.z=.027*mount;
        shoulder.quaternion.copy(arm.quaternion).multiply(rest);
        elbow.quaternion.copy(inv).multiply(arm.children[0].quaternion).multiply(rest);
        hip.quaternion.copy(leg[0].quaternion);knee.quaternion.copy(leg[1].quaternion);
        ankle.quaternion.copy(leg[1].children[1].quaternion);
      }
      if(rig){root.quaternion.copy(rig.root.quaternion);root.position.copy(rig.root.position)}
    }
    sync(null);root.traverse(o=>o.layers.set(3));
    return {root,sync};
  }
  return {make};
})();


;

'use strict';
// Every part keeps the post-sort index assigned by bake(). Only cars actually
// driven get their own batches. Unused cars keep their ordinary district LOD.
// Both drive modes use metres per second. Walking, cycling and traffic keep their own tuning.
const driveGears=[
  {limit:25,accel:16},
  {limit:40,accel:23},
  {limit:55,accel:30}
];
function driveGear(){return driveGears[fastMode===2?2:fastTravel()?1:0]}
const Garage=(()=>{
  const cars=[],moved=[],zero=new T.Matrix4().makeScale(0,0,0);
  let car=null,look=0,pitch=-.254,speed=0,steer=0,spin=0,arm=6.7,brake=false;
  let ghost=false,variant=0;
  const history=[];
  function remember(){
    if(!car||!driveable(car))return;
    const latest=history[history.length-1];
    if(latest&&hypot(latest.x-car.x,latest.z-car.z)<.34)return;
    history.push({x:car.x,z:car.z,h:car.h});
    if(history.length>64)history.shift();
  }
  function phaseButton(){
    const b=$('phase17');
    b.hidden=$('model17').hidden=!car;b.textContent=ghost?'穿透 · 开':'穿透 · 关';
    b.setAttribute('aria-pressed',String(ghost));
    b.title='开关穿透 (N) · 关闭时自动退至最近可行驶处';
  }
  function phase(force=false){
    if(!car)return false;
    let moved=false;
    if(!ghost){remember();ghost=true}
    else{
      if(!driveable(car)){
        let safe;
        for(let i=history.length-1;i>=0;i--)if(driveable(history[i])){safe=history[i];break}
        if(!safe){
          for(let r=1;r<=16&&!safe;r++)for(let j=0;j<24;j++){
            const opt={x:car.x+r*sin(j*PI/12),z:car.z+r*cos(j*PI/12),h:car.h};
            if(driveable(opt)){safe=opt;break}
          }
        }
        if(!safe&&!force){toast('附近没有可停车的位置，请继续开到空地');return false}
        const dest=safe||history[0];if(dest)Object.assign(car,dest);
        speed=steer=0;update();moved=true;
      }
      ghost=false;
    }
    phaseButton();
    if(!force)toast(ghost?(touchDevice18.matches?'穿透已开':'穿透已开 · 再按 N 恢复碰撞'):moved?'穿透已关 · 已回到可行驶处':'穿透已关 · 恢复碰撞');
    return true;
  }
  function changeModel(){
    if(!car)return;
    variant=(variant+1)%Vehicles17.names.length;
    Vehicles17.select(car,variant);update();toast('当前车模 · '+Vehicles17.names[variant]);
  }
  const at=(c,u,v)=>[c.x+cos(c.h)*u+sin(c.h)*v,c.z+sin(c.h)*u-cos(c.h)*v];
  function distance2(x,z,h,px,pz){
    const a=px-x,b=pz-z,dx=max(0,abs(a*cos(h)+b*sin(h))-.97),dz=max(0,abs(a*sin(h)-b*cos(h))-2.32);
    return dx*dx+dz*dz;
  }
  function shape(c){
    const poly=[[-.97,-2.31],[.97,-2.31],[.97,2.31],[-.97,2.31]].map(p=>at(c,...p));
    const x=poly.map(q=>q[0]),z=poly.map(q=>q[1]);
    const e=[min(...x),min(...z),max(...x),max(...z),poly];
    e.parked=c;return e;
  }
  function refresh(){
    collisionCells.clear();roadCells.clear();edgeCells.clear();cameraCells.clear();
    collisionIndex();indexCameraWalls();CampusNav.invalidate();
  }
  function unpack(c,destination=scene){
    if(c.root)return;
    const parent=new T.Group(),inv=new T.Matrix4().makeRotationY(c.h-PI).multiply(new T.Matrix4().makeTranslation(-c.x,-.084,-c.z));
    c.root=parent;destination.add(parent);if(destination===scene)moved.push(c);c.axles=[];
    const batches=new Map();
    for(const {mesh,i,m,tone,type,localOnly} of c.parts){
      if(!localOnly){mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true}
      const local=localOnly?m.clone():inv.clone().multiply(m),e=local.elements;
      const wheel=['tire','rim'].includes(type)||type==='box'&&abs(e[13]-.337)<.003&&abs(e[14])>1.37;
      const ax=wheel?Math.sign(e[12]):0,bz=wheel?(e[14]>0?1.433:-1.42):0;
      const key=[type,mesh.material.id,ax,bz].join('/');
      if(!batches.has(key))batches.set(key,{type,material:mesh.material,ax,bz,parts:[]});
      if(wheel){e[12]-=ax*.89;e[13]-=.335;e[14]-=bz}
      batches.get(key).parts.push([local,tone]);
    }
    for(const {type,material,parts,ax,bz} of batches.values()){
      const mesh=new T.InstancedMesh(geos[type],material,parts.length);
      parts.forEach(([local,tone],i)=>{mesh.setMatrixAt(i,local);mesh.setColorAt(i,tone)});
      mesh.castShadow=type==='shell'||type==='roof';mesh.receiveShadow=true;
      if(ax){mesh.position.set(.89*ax,.335,bz);c.axles.push(mesh)}
      parent.add(mesh);
    }
    c.lamps=new T.MeshBasicMaterial({color:0xf42b1b});
    const geo=new T.BoxGeometry(.365,.066,.036);
    for(const s of sides){
      const m=new T.Mesh(geo,c.lamps);
      m.position.set(.6*s,.811,-2.305);parent.add(m);
    }
    c.parts.length=0;
  }
  function update(){
    car.root.position.set(car.x,max(.073,campusFloor(car.x,car.z)),car.z);
    car.root.rotation.y=PI-car.h;
    for(const m of car.axles)m.rotation.set(spin,m.position.z>0?-steer*.36:0,0,'YXZ');
    Vehicles17.tick(car,spin,steer,brake);
    car.lamps.color.set(brake?0xff6047:evening>.5?0xff2818:0xa61316);
    Object.assign(hero,{x:car.x,z:car.z,yaw:car.h+look});
    motion.velocity.set(speed*sin(car.h),0,-speed*cos(car.h));
  }
  function nearest(){
    if(!started||cameraOpen||hero.alt||ride.active||motion.lift||motion.vy||watching||activePage)return null;
    let best=null,dist=Infinity;
    for(const c of cars.concat(Traffic7.cars)){
      if(c.transit&&c.v>1.3)continue;
      if(abs(c.x-hero.x)>4.4||abs(c.z-hero.z)>4.4)continue;
      const a=hero.x-c.x,b=hero.z-c.z;
      const u=a*cos(c.h)+b*sin(c.h),v=a*sin(c.h)-b*cos(c.h);
      const d=hypot(abs(u)-.98,max(0,abs(v)-1.18));
      if(d>1.84||d>=dist)continue;
      const [x,z]=at(c,Math.sign(u)*1.04,clamp(v,-1.08,1.08));
      let clear=true;
      for(let i=0;i<12;i++){
        const t=i/12,X=mix(hero.x,x,t),Z=mix(hero.z,z,t);
        if(residenceGate.blocks(X,Z)||abs(groundHeight(X,Z)-groundHeight(hero.x,hero.z))>.24||colliderHit(X,Z,.009,c.wall)){clear=false;break}
      }
      if(clear&&driveable(c)){best=c;dist=d}
    }
    return best;
  }
  function driveable(c){
    if(!Traffic7.free(c,c))return false;
    const C=cos(c.h),S=sin(c.h);
    for(const v of [2.17,-2.17,1.31,-1.31,0,.66,-.66])for(const u of [-.843,0,.843]){
      const x=c.x+u*C+v*S,z=c.z+u*S-v*C;
      if(blocked(x,z,-.102,c.wall)||groundHeight(x,z)>.115||residenceGate.blocks(x,z)||inside(x,z,works19)||
        ceilingAt(x,z)<1.9||onBoardwalk(x,z))return false;
    }
    for(const p of pedestrians)if(abs(c.x-p.px)<3.6&&abs(c.z-p.pz)<3.6&&distance2(c.x,c.z,c.h,p.px,p.pz)<.51**2)return false;
    return true;
  }
  function exitPoint(){
    for(const v of [.43,-.54,1.27,-1.38,1.86,-1.97])for(const side of [-1,1]){
      let ok=true;
      for(let k=1;k<=6;k++){
        const [x,z]=at(car,side*(.88+k*.134),v);
        if(Traffic7.contact(x,z,.74)||blocked(x,z,.052)||residenceGate.blocks(x,z)||!Crowd.open(x,z)||groundHeight(x,z)>.19||inside(x,z,works19)){ok=false;break}
      }
      if(ok)return at(car,side*1.684,v);
    }
    return null;
  }
  function park(force=false){
    if(!car)return true;
    if(ghost&&!phase(force))return false;
    const dest=exitPoint();
    if(!dest&&!force){toast('两侧没有下车空间，请把车移到开阔处');return false}
    speed=steer=0;look=0;brake=false;update();
    car.wall=shape(car);solids.push(car.wall);car=null;refresh();
    releaseMotion();resetMovement();
    if(dest)[hero.x,hero.z]=dest;
    hero.tilt=0;hero.fov=63;hero.eye=1.72;
    $('play').classList.remove('driving');$('carStatus').hidden=true;
    phaseButton();history.length=0;
    if(!force){Crowd.arrive();toast(touchDevice18.matches?'已停车 · 靠近车门可再上车':'已停车 · 靠近车门按 F 可再上车')}
    return true;
  }
  function toggle(){
    if(car){park();return true}
    const c=nearest();if(!c)return false;
    if(c.transit){
      if(!Traffic7.take(c))return false;
      cars.push(c);
    }else{
      const i=solids.indexOf(c.wall);if(i<0)return false;
      solids.splice(i,1);refresh();
      if(!driveable(c)){solids.push(c.wall);refresh();toast('此处车位受阻，请换旁边的车');return true}
    }
    CampusNav.stop();leavePreview();releaseMotion();resetMovement();
    car=c;unpack(c);ghost=true;history.length=0;remember();phaseButton();Vehicles17.select(c,variant);speed=steer=look=spin=0;arm=6.7;pitch=-.254;
    $('fieldTip').hidden=true;$('play').classList.add('driving');$('carStatus').hidden=false;
    WalkCam.hide();update();drawPlayer();
    toast(touchDevice18.matches?'穿透已开 · 左手转向，右手按住油门':'穿透已开 · W / S 前后 · X 提速 · 空格急刹 · N 穿透 · R 换车模');
    return true;
  }
  function tick(dt,gas,turn){
    if(performance.now()>motion.lookUntil&&abs(speed)>.8){
      look=T.MathUtils.damp(look,0,3.8,dt);pitch=T.MathUtils.damp(pitch,-.254,2,dt);
    }
    const {limit,accel}=driveGear(),stop=keys.has('Space')||Touch18.braking;
    const target=stop?0:gas*(gas<0?5.5:limit);
    brake=stop||gas*speed<0;
    // Keep collision sweeps short even at the new top speed.
    const stepTime=min(1/180,.16/max(1,abs(speed),abs(target)));
    for(let left=dt;left>1e-7;left-=stepTime){
      const t=min(left,stepTime),v=abs(speed);
      const a=stop?max(60,2.35*limit,2.35*v):
        gas*speed<0?max(32,1.25*v):!gas?3.8+.24*v:gas<0?9:accel;
      speed+=clamp(target-speed,-a*t,a*t);
      steer=T.MathUtils.damp(steer,turn,10,t);
      if(!speed)continue;
      // Preserve low-speed manoeuvrability without losing steering at high speed.
      const ds=speed*t,dh=ds*steer*.218/(1+.008*speed*speed/sqrt(1+speed*speed/484));
      const next={x:car.x+ds*sin(car.h+dh/2),z:car.z-ds*cos(car.h+dh/2),h:car.h+dh};
      if(ghost?!groundZone(next.x,next.z):!driveable(next)){speed=0;brake=true;break}
      Object.assign(car,next);spin=(spin+ds/.335)%TAU;
    }
    if(ghost)remember();
    update();
  }
  function draw(dt){
    const h=car.h+look,dir=new V(sin(h)*cos(pitch),sin(pitch),-cos(h)*cos(pitch));
    const origin=new V(car.x,car.root.position.y+1.58,car.z);
    let r=6.75+.062*abs(speed);
    for(let i=.12;!ghost&&i<=r+.1;i+=.12){
      const x=origin.x-dir.x*i,z=origin.z-dir.z*i,y=origin.y-dir.y*i;
      if(cameraObstacle(x,z)||y>ceilingAt(x,z)-.18||y<groundHeight(x,z)+.34||Crowd.lens(x,y,z)){
        r=max(0,i-.23);break
      }
    }
    arm=min(r,dt?T.MathUtils.damp(arm,r,9,dt):r);
    const eye=origin.clone().addScaledVector(dir,-arm);
    pose([...eye.toArray(),...eye.clone().add(dir).toArray(),fits(64+min(15,.32*abs(speed)))]);
    $('carStatus').textContent=(speed<-.01?'倒车  ':'')+Math.round(abs(speed)*3.6)+' 公里/时';
    drawWorld(playingTime);hud();
  }
  function prompt(){
    const b=$('carBtn'),visible=!!car||!!nearest();
    if(b.hidden===visible)b.hidden=!visible;
    const label=car?'下车':'上车';
    if($('carLabel').textContent!==label)$('carLabel').textContent=label;
  }
  function rotate(dx,dy){
    look+=dx;pitch=clamp(pitch+dy,-1.17,-.048);motion.lookUntil=performance.now()+1150;
  }
  function freeze(){speed=steer=0}
  function guard(){if(!car)return false;toast('按 F 下车后再操作');return true}
  return {shape,phase,changeModel,get ghost(){return ghost},get variant(){return variant},unpack,cars,moved,toggle,park,tick,draw,prompt,rotate,nearest,at,guard,freeze,distance2,driveable,
    get active(){return car},get speed(){return speed}};
})();

;

'use strict';
// Atlas-space corrections, keyed to 142534, 142939 and 144543. Keep the
// route, original building shells and play RNG intact. Register the two
// recessed service walls independently from the walk-through main entrance.
function campusSixth(){
  const state=seed;
  seed=6121429;
  try{
    const S=PI/2, sides=[-1,1], light=0xe2e0d7,iron=0x535556,dust=0xb5b1a6;
    const piece=(x,y,z,w,h,d,c,a=0)=>box(x,y,z,w,h,d,c,a,mat,false);
    const paint=(w,h,draw)=>new T.MeshLambertMaterial({map:texture(w,h,draw)});
    const floorTile=(x,z,w,d,y,m,c=0xffffff)=>instance('tile',x,y,z,w,d,1,c,-S,0,0,m,false);
    function plane(x,z,a){
      const ca=cos(a),sa=sin(a);
      const p=(u,v)=>[x+u*ca+v*sa,z-u*sa+v*ca];
      const b=(u,y,v,w,h,d,c)=>{
        const [X,Z]=p(u,v);piece(X,y,Z,w,h,d,c,a);
      };
      const q=(u,y,v,w,h,m,c=0xffffff)=>{
        const [X,Z]=p(u,v);instance('tile',X,y,Z,w,h,1,c,0,a,0,m,false);
      };
      function drain(u,t,bottom=.12,depth=.19){
        b(u,(t+bottom)/2,depth,.123,t-bottom,.123,0xb0aa9d);
        for(let y=bottom+.35;y<t;y+=3.57)b(u,y,depth*.5,.164,.082,depth+.18,0x77766f);
      }
      function ac(u,y,d=.36){
        b(u,y,d,1.065,.713,.582,0xc3c1b4);
        b(u,y-.383,d*.5+.096,.94,.072,d+.36,iron);
        q(u,y,d+.3,1.046,.701,fan);
        b(u+.383,y+.057,d*.5,.061,.428,d+.123,0x9c9b90);
      }
      return {b,q,p,drain,ac};
    }
    const fan=paint(128,80,g=>{
      g.fillStyle='#d3d0c4';g.fillRect(0,0,128,80);
      g.fillStyle='#333638';g.beginPath();g.arc(46,40,36,0,TAU);g.fill();
      for(let k=4;k<37;k+=3.9){
        g.strokeStyle='#b4b3ab';g.lineWidth=1.4;g.beginPath();g.arc(46,40,k,0,TAU);g.stroke();
      }
      for(let k=0;k<10;k++){g.fillStyle='#747777';g.fillRect(91,21+4*k,24,1.9)}
      g.fillStyle='#627084';g.fillRect(91,9,24,7);
    });
    // Single instanced panels keep interior shade, real sill spacing, thin
    // secondary bars and narrow curtains visible without per-bar meshes.
    const sash=paint(384,256,(g,W,H)=>{
      g.fillStyle='#c6c4b9';g.fillRect(0,0,W,H);
      g.fillStyle='#444747';g.fillRect(6,8,W-12,H-13);
      for(let i=0;i<4;i++){
        const x=11+92*i;
        g.fillStyle=['#3e494a','#536060','#6b7571','#445051'][i];g.fillRect(x,11,87,47);
        const grad=g.createLinearGradient(x,65,x,246);
        grad.addColorStop(0,'#485253');grad.addColorStop(1,'#1f2a2d');
        g.fillStyle=grad;g.fillRect(x,65,87,180);
        for(let j=0;j<[8,3,0,7][i];j++){
          g.fillStyle=j%2?'#dedad5bb':'#a6a397c0';g.fillRect(x+9*j,65,9,180);
        }
      }
      g.fillStyle='#20232140';g.fillRect(0,0,W,22);
    });
    const barred=paint(384,256,(g,W,H)=>{
      g.drawImage(sash.map.image,0,0);
      for(let x=9;x<W;x+=16){
        g.fillStyle='#222525aa';g.fillRect(x+3,0,3,H);
        g.fillStyle='#bfc0b7';g.fillRect(x,0,3.1,H);
      }
      for(const y of [5,65,157,247]){g.fillStyle='#c1c0b8';g.fillRect(3,y,W-6,4)}
    });
    const panel=paint(256,256,(g,W,H)=>{
      g.fillStyle='#d5d5cf';g.fillRect(0,0,W,H);
      for(let j=0;j<256;j+=16){
        g.fillStyle='#96999683';g.fillRect(j,0,.96,H);g.fillRect(0,j,W,.86);
      }
      for(let x=0;x<256;x+=2){
        g.fillStyle='#5d5b4f0c';g.fillRect(x,0,rand(2,6),rand(16,128));
      }
    });
    const old=paint(512,512,(g,W,H)=>{
      g.fillStyle='#99948b';g.fillRect(0,0,W,H);
      for(let i=0;i<6200;i++){
        const r=i<360?rand(3,24):rand(.5,3.6);
        g.fillStyle=pick(['#e2d7c52a','#39312a1a','#4e453325','#dccbbd21']);
        g.beginPath();g.ellipse(rand(0,W),rand(0,H),r*1.29,r,rand(-.4,.4),0,TAU);g.fill();
      }
      for(let k=1;k<=3;k++){
        g.fillStyle='#3f413faa';g.fillRect(k*W/3-1.75,0,2.15,H);g.fillRect(0,k*H/3-1.75,W,2.15);
      }
      for(let j=0;j<4;j++){
        let x=rand(0,W),y=rand(0,H);g.strokeStyle='#4c443999';g.lineWidth=1.14;
        g.beginPath();g.moveTo(x,y);
        for(let k=0;k<24;k++){x+=rand(-5,9);y+=rand(-5,5);g.lineTo(x,y)}
        g.stroke();
      }
    });
    const loam=paint(256,256,(g,W,H)=>{
      g.fillStyle='#786247';g.fillRect(0,0,W,H);
      for(let i=0;i<2950;i++){
        g.fillStyle=pick(['#352b24a8','#655444','#a58757','#706339','#99814b','#827348','#5e652e']);
        g.beginPath();g.ellipse(rand(0,W),rand(0,H),rand(.75,6.31),rand(.56,2.42),rand(-3,3),0,TAU);g.fill();
      }
    });
    const vent=paint(128,256,(g,W,H)=>{
      g.fillStyle='#272c30';g.fillRect(0,0,W,H);
      for(let y=3;y<256;y+=8){
        g.fillStyle='#464c51';g.fillRect(0,y,W,4);
        g.fillStyle='#606468';g.fillRect(0,y,W,1);
      }
      g.fillStyle='#222627';g.fillRect(61,0,5,H);
    });

    function mathGate(){
      // 142534 00:00–00:24 and 142939 15:40–15:56. Older slabs along the
      // cable drums. Keep the tree rims, water covers and raised yard clear.
      for(let i=0;i<7;i++)floorTile(122.29,-78.87+(i+.5)*3.74,3.78,3.74,.168,old,i%2?0xf6f4ee:0xf0ebe7);
      for(let i=0;i<6;i++)floorTile(122.29,-44.46+(i+.5)*3.46,3.78,3.46,.167,old);
      for(const z of [-78,-69,-61,-55,-44,-36,-28]){
        for(const x of [108.3,123.7]){
          floorTile(x,z,1.347,2.091,.184,loam);
          for(let j=0;j<5;j++){
            const a=j*1.257+rand(-.17,.17),u=cos(a),v=sin(a);
            beam([x+.239*u,rand(.36,.57),z+.235*v],[x+.571*u,.185,z+.883*v],.139,0x695744,'cone');
          }
        }
      }
      for(let i=0;i<5;i++)floorTile(125.69,-73.135+3.72*i,1.469,3.71,.158,loam,0xe6e0d7);
      // The return has a blind tiled side and a smaller strip of barred
      // openings. Preserve the visible condensers on both corners.
      const f=plane(132.4,-35,-S);
      for(let j=0;j<6;j++){
        const y=2.44+3.45*j;
        f.b(2.443,y-.173,.115,7.96,3.446,.277,0xc8c7bd);
        for(const k of [0,1])f.q(.453+k*3.98,y-.171,.259,3.978,3.445,panel,j%2?0xffffff:0xf8f8fa);
        f.b(-2.098,y,.045,.872,2.19,.255,0x868783);
        f.q(-2.098,y,.184,.74,2.056,vent);
        f.q(-4.14,y,.221,2.58,1.966,barred);
        f.b(.501,y+1.345,.224,14.563,.093,.274,0x817d72);
        for(const u of [-4.94,1.85,5.89])f.b(u,y+1.345,.281,.092,.21,.194,0x66645c);
      }
      f.drain(-1.415,21.26,.178,.342);
      f.drain(6.059,16.624,.131,.33);
      // 142534 01:25–01:40.4. The paving changes at the steel threshold.
      // The existing paired lids and the folding gate remain intact.
      for(let k=0;k<8;k++)for(const z of [-50.71,-46.81]){
        floorTile(134.418+3.989*k,z,3.989,3.899,.213,old,k%3?0xcfc8bd:0xe3ded5);
      }
      for(let k=0;k<3;k++)floorTile(122.153+2.946*k,-48.9,2.945,1.827,.209,old);
      floorTile(130.59,-49.08,2.807,1.435,.214,old);
      piece(132.441,.224,-49.7,.144,.027,2.964,0x434443);
      for(let i=0;i<12;i++)piece(132.44,.24,-51.034+i*.241,.161,.014,.023,0x6c6d66);
      for(let i=0;i<4;i++){
        const y=.72-i*.13,z=-52.898+(i+.5)*.4;
        piece(139.354,y-.063,z+.199,12.896,.112,.02,0x676052);
        for(let k=0;k<3;k++)floorTile(135.048+4.307*k,z-.014,4.305,.28,y+.008,old,0xded8c7);
      }
      // Return walls of the courtyard visible through the gate. Leave the
      // red street front carrying the research centre sign intact.
      function paleReturn(wall,cols,step,rows,first,dy,w){
        for(let j=0;j<rows;j++){
          const y=first+j*dy;
          wall.b(0,y-.159,.077,cols*step+.48,dy-.024,.196,j?0xd1cfc6:0xa7aaa2);
          for(let i=0;i<cols;i++){
            const u=(i-(cols-1)/2)*step;
            wall.q(u,y,.203,w,2.029,j<2?barred:sash,(j+2*i)%3?0xffffff:0xd0ceca);
          }
          wall.b(0,y-1.184,.202,cols*step+.55,.192,.281,0x91928b);
          wall.b(0,y+1.238,.212,cols*step+.59,.204,.511,light);
        }
        for(const y of [1.057,3.638,3.873])wall.b(0,y,.363,cols*step+.52,.148,.155,iron);
        for(let i=0;i<cols;i++)wall.b((i-cols*.5)*step,3.719,.231,.139,.466,.482,0x73726a);
      }
      paleReturn(plane(70.85,-54,S),6,3.74,5,2.347,3.57,2.81);
      for(const s of sides)paleReturn(plane(87.023,-54+11.71*s,s<0?0:PI),8,3.989,6,2.276,3.55,2.936);
    }

    function southAndSchool(){
      // 01:08–01:18. Warm, deeper two-storey podium in front of the silver
      // horizontal shades. Keep the existing hotel canopy, stone and driveway.
      const h=plane(170,24.12,PI),sand=0xc6b09c;
      for(const side of sides){
        for(const j of [1,2,3]){
          const u=6.53*j*side;
          for(const y of [2.32,5.94]){
            h.b(u,y,.106,5.889,2.178,.243,0x484442);
            h.q(u,y,.233,5.748,2.082,sash,0xb0b5b7);
            h.b(u,y-1.167,.38,6.12,.241,.854,0x9d8a7a);
            h.b(u,y+1.303,.288,6.46,.385,.737,sand);
          }
        }
        for(let i=0;i<4;i++){
          const u=side*(3.265+6.53*i);
          h.b(u,4.157,.369,.851,8.027,1.022,sand);
          h.b(u,4.126,.887,.242,7.916,.071,0xb49c8c);
        }
        h.b(side*13.636,4.019,.402,20.159,.906,.968,sand);
        h.b(side*13.636,8.021,.396,20.159,.752,.985,sand);
        h.b(side*13.636,8.409,.635,20.314,.157,1.41,0xd7caba);
        const end=plane(170+17.14*side,44.38,S*side);
        for(let j=0;j<10;j++){
          const y=10.38+j*3.76;
          // Only the middle light well is visible on the flank in 01:16.
          end.b(0,y,.087,26.901,.069,.213,0xb9b8b1);
          end.b(0,y+1.58,.123,26.982,.172,.316,0xaca9a5);
          end.q(1.14*side,y,.127,1.396,2.541,vent);
        }
        end.drain(side*10.531,48.212,8.11,.193);
      }
      // Geoscience has rows of single and paired external units. Break up
      // the long ribbon on the courtyard side, following its six floor levels.
      const geo=plane(261,26.5,0);
      for(let i=-7;i<=7;i++){
        const u=i*4.45;
        geo.b(u-2.047,11.74,.074,.692,23.265,.29,light);
        for(let j=0;j<6;j++){
          const y=2.21+j*3.72;
          geo.q(u,y,.213,3.384,2.067,j?sash:barred,(i+j)%3?0xf7f8ff:0xbcc8d4);
          if(j&&!(Math.abs(i*2+j)%5))geo.ac(u+.91,y-1.138,.493);
        }
      }
      for(let j=0;j<6;j++)geo.b(0,1.038+j*3.72,.151,68.77,.234,.42,0xb6c8d1);
      for(const i of [-5,-2,2,5])geo.drain(i*4.45-2.074,23.267,.11,.29);
      // Third teaching building. Use the existing rotated rear and rake the
      // end wall profile back from the road; the entry walk belongs to the hut.
      const a=PI+.55,art=plane(364.335,-6.315,a);
      const rear=plane(...art.p(0,-16.685),a+PI);
      for(let i=0;i<19;i++){
        const u=(i-9)*4.241;
        rear.b(u,6.277,.135,.317,12.48,.354,0xe0c086);
        if(i<18&&i%4===1){
          rear.drain(u,12.471,.071,.385);
          rear.ac(u+1.568,5.323,.446);
        }
      }
      for(let j=0;j<3;j++)rear.b(0,4.252+j*4.052,.191,77.64,.468,.543,0xd8bb89);
      for(const s of sides){
        const f=plane(...art.p(39*s,-8.41),a+S*s);
        for(let i=-1;i<=1;i++)f.b(i*3.881,6.393,.144,.303,12.443,.423,0xe1c898);
        for(let k=1;k<=2;k++)f.ac((k===1?1:-1)*1.936,1.51+4.053*k,.378);
      }
      // 12:27–12:31. Low air conditioning condensers and gridded light
      // window surrounds below the pavement trees, away from the lettered entry.
      const tech=plane(379,-98.69,PI);
      for(const s of sides){
        for(let i=3;i<7;i++){
          const u=s*4.15*i;
          tech.b(u,1.984,.189,3.933,3.912,.42,0xcfcfc9);
          tech.q(u,1.977,.417,3.917,3.879,panel);
          tech.b(u,2.281,.454,3.429,2.328,.105,0x555651);
          tech.q(u,2.281,.517,3.324,2.246,sash);
          tech.ac(u-s*.89,.623,.727);
        }
      }
      for(const x of [359.11,367.7,375.93,385.65,394.31]){
        floorTile(x,-114.43,1.462,1.453,.148,loam);
      }
      for(let k=0;k<16;k++)floorTile(340.368+k*3.95,-116.274,3.948,2.91,.138,old,0xe8e9e4);
    }

    // 04:20–04:39. Follow the two benches, existing pits and true crossing
    // widths from midThird. Preserve the asphalt and both white edge lines.
    function shadedJunction(){
      for(let k=0;k<2;k++){
        floorTile(324.19,-62.56+2.66*k,3.617,2.655,.104,old);
        floorTile(324.19,-54.618+2.871*k,3.617,2.866,.104,old);
      }
      for(let k=0;k<5;k++)floorTile(317.198+3.456*k,-57.32,3.451,2.485,.113,old);
      for(const [x,z,w,d] of [[319.37,-61.387,5.961,5.621],[329.46,-61.501,6.831,5.814],
          [319.907,-52.633,4.799,6.836],[328.961,-52.875,5.823,6.322]]){
        piece(x,.008,z,w,.149,d,0x6f6049);
        floorTile(x,z,w-.016,d-.016,.086,loam);
      }
      for(const [x,z] of [[317.85,-63.64],[325.86,-64.64],[319.77,-51.6],[327.87,-52.95],[332,-60]]){
        for(let k=0;k<5;k++){
          const a=k*1.257+rand(-.21,.21),u=cos(a),v=sin(a);
          beam([x+.169*u,.391,z+.169*v],[x+.732*u,.135,z+.832*v],.138,0xdad4c7,'cone');
        }
      }
    }
    function liru(){
      // 05:27–06:33. Yellow hatch, white blind panel, dark paired vents
      // and two offset parapet levels. Neither apron crosses the lobby doors.
      const south=plane(259,-141,0),warm=0xe5e3db;
      for(const s of sides){
        const u=24.937*s;
        south.b(u,12.554,.832,6.311,11.78,1.973,warm);
        for(let k=-3;k<=3;k++)south.b(u+.929*k,12.583,1.827,.023,11.673,.026,0xbcbdb6);
        for(let k=0;k<3;k++){
          // Short return at the open corner beside the solid sheet.
          south.b(s*29.05,6.617+k*4,.901,1.635,.357,1.633,light);
        }
        south.b(u,3.161,-.504,10.166,6.119,1.514,0xe1dfd6);
        wall(259+u,-141.316,10.167,1.69);
        south.b(u,4.657,.902,10.334,1.958,1.408,warm);
        south.b(u,3.673,.645,10.338,.195,2.023,0xb6b2a8);
        south.b(u,5.67,1.503,10.341,.089,.291,0xb4b5ad);
        for(let k=-5;k<=5;k++)south.b(u+.915*k,4.657,1.616,.024,1.93,.022,0xbebeb7);
        for(const k of [0,1]){
          const v=s*(21.293+1.803*k);
          south.b(v,1.752,.264,1.564,3.217,.175,0xa4a69f);
          south.q(v,1.752,.365,1.437,3.109,vent);
        }
        south.b(26.715*s,1.496,.364,4.137,2.713,.27,0x9c9d95);
        for(const t of sides){
          const v=26.715*s+.927*t;
          south.b(v,1.422,.467,1.841,2.555,.096,0xc6c7bf);
          south.b(v-.663*t,1.246,.522,.053,.315,.035,iron);
        }
        // Extend the gallery around the service return. Treads and movement
        // samples under it are untouched. The upper side lights remain open.
        const f=plane(259+30*s,-151.628,S*s);
        f.b(-4.872*s,4.686,.823,11.625,1.938,1.682,warm);
        f.b(-4.872*s,3.681,.784,11.635,.174,1.786,0xb1b1aa);
        f.b(-4.872*s,5.671,1.588,11.661,.079,.247,0xb5b6ae);
        for(let k=0;k<11;k++)f.b(-k*s,4.673,1.671,.026,1.941,.031,0xc2bfb7);
        for(let j=0;j<10;j++){
          const end=plane(259+28*s,-153,S*s),y=21.13+j*3.55;
          for(let i=-1;i<5;i++)end.b((i*2.068-4.329)*s,y,.147,.091,2.844,.254,0xb6c2be);
        }
      }
      // 06:33–07:45. Set the tall side panel on the slabs south of the
      // crossing. Shadowed soffit, exposed transverse beams, rail at the edge.
      for(const s of sides){
        const x=s<0?223:294,edge=x+s*7.38;
        const front=plane(edge,-180,S*s);
        for(let j=0;j<4;j++){
          const y=5.18+4.25*j;
          front.b(0,y-.13,-3.175,37.115,.166,6.431,0x66696a);
          front.b(0,y+.415,-.027,37.2,1.246,.232,0xe2e2db);
          front.b(0,y-.246,.052,37.191,.092,.125,0xa6a8a6);
          for(let i=0;i<11;i++){
            const v=-17.661+i*3.533;
            front.b(v,y-.294,-3.197,.135,.263,6.407,0x8b8d8d);
            front.b(v,y+.402,.093,.027,1.202,.028,0xb3b2ac);
          }
        }
        front.b(-14.281*s,13.451,.127,8.487,16.937,.35,warm);
        for(let k=0;k<=8;k++)front.b(-(10.278+k)*s,13.426,.314,.031,16.832,.028,0xb9b9b3);
        front.b(-14.281*s,4.909,-3.318,8.477,.24,7.224,0xbcbeb9);
        for(let k=0;k<6;k++)front.b(-(10.646+1.441*k)*s,4.762,-3.326,.063,.137,7.129,0x727574);
        const end=plane(x,-161.385,0);
        end.b(4.119*s,13.45,.12,6.903,16.937,.303,warm);
        for(let k=0;k<6;k++)end.b((1.364+k*1.106)*s,13.41,.277,.023,16.871,.021,0xbfbfb6);
        // Low service opening on the original enclosed end only.
        const base=plane(x+s*4.8,-166.2,S*s);
        base.b(0,2.551,.061,7.786,4.926,.179,0xdad8cf);
        base.b(.48,1.535,.167,1.52,2.78,.088,0x565653);
        base.q(.48,3.618,.173,1.502,.966,vent);
      }
      for(let j=0;j<9;j++)floorTile(305.6,-233.111+j*6.34,4.835,6.337,.133,old,0xfdfdf7);
      for(const [x,z] of [[291.47,-128.7],[302.34,-114.7],[311.64,-162],[311.64,-153.5],[311.64,-145],[311.64,-137]]){
        floorTile(x,z,1.501,1.517,.158,loam);
      }
      // Preserve the central crossing around the monument and the raised kerb.
      for(const x of [246.72,258,268.93,280,292.58,301.91,314.7])floorTile(x,-106.25,1.71,1.71,.146,loam);
    }

    function kitchen(){
      // Aerial 107 anchors the upper bar and its two rows of collectors.
      // Follow its setback, with windows borrowed from the visible side at 09:32.
      const ang=Math.atan2(7.14,87.31)-S;
      const datum=plane(322.88+7.14*39/87.31,-210.3,ang);
      const back=plane(...datum.p(-1.392,-18.279),ang+PI);
      for(let i=-6;i<=6;i++){
        const u=i*4.136;
        for(let j=0;j<3;j++){
          const y=11.913+3.814*j;
          back.q(u,y,.034,2.619,2.148,sash,(i+j)%2?0xdbd7d0:0xffffff);
          back.b(u,y-1.141,.122,2.753,.179,.353,dust);
          if((j+i)%3===1)back.ac(u+.645,y-1.642,.427);
        }
        if(i%3===0)back.drain(u-1.824,21.89,9.84,.165);
      }
      const lower=plane(...datum.p(4.379,-63.922),ang+PI);
      for(let i=-9;i<=9;i++){
        const u=i*4.397;
        lower.b(u-1.884,4.87,.037,.353,9.573,.247,0xe0d7bd);
        for(const y of [2.616,7.026])lower.q(u,y,.061,2.713,2.11,i%4?barred:vent);
        if(i%4===0)lower.drain(u-1.748,9.591,.14,.184);
      }
      for(const y of [.667,4.687,9.317])lower.b(0,y,.133,86.941,.181,.376,0xb4a792);
      // Narrow return under the projecting restaurant windows.
      for(const u of [-15.64,-9.21,9.91,14.26])datum.ac(u,4.974,.877);
      for(let j=0;j<4;j++)floorTile(329.693,-176.411+3.414*j,3.906,3.402,.126,old);
    }

    function east(){
      // 10:57–11:07. Keep the piloti physically open. The back of the
      // colonnade is 3.12 m behind the old columns, shading the pavement.
      const under=plane(505.484,-191.38,-S);
      under.b(0,1.988,.059,19.57,3.894,.152,0x696965);
      for(let i=0;i<4;i++){
        const u=-7.22+i*4.883;
        under.q(u,1.939,.157,4.145,3.321,i===1?vent:sash,0x79796d);
        under.b(u,3.72,1.776,4.821,.346,3.859,0x625e55);
        under.b(u,3.461,1.723,.139,.246,3.619,0x5d5c58);
        piece(503.56,.023,-191.38+u,3.765,.218,4.84,0x77746c);
        floorTile(503.56,-191.38+u,3.762,4.837,.137,old,0xaaa598);
      }
      const long=plane(508.454,-191.38,S),end=plane(505.411,-181.525,0);
      for(let j=0;j<9;j++){
        const y=5.904+3.471*j;
        long.b(0,y-1.249,.095,19.666,.215,.336,0xbcb6aa);
        for(let k=-2;k<=2;k++){
          const u=k*3.741;
          long.q(u,y,.032,2.533,2.123,sash,(j+k)%2?0xffffff:0xd6d5d0);
          if((k+j)%4===0)long.ac(u+.724,y-.995,.382);
        }
        end.q(-.656,y,.034,2.179,1.892,sash);
        end.q(1.57,y,.034,.683,2.221,vent);
        end.b(0,y-1.178,.148,6.073,.247,.412,dust);
      }
      for(const u of [-9.317,1.812,9.31])long.drain(u,35.34,4.052,.251);
      const first=plane(518,-205.7,PI+.06);
      const rear=plane(...first.p(-3,-4.154),.06);
      for(const u of [-13.832,-6.972,7.126,14.381])rear.drain(u,30.245,.148,.27);
      for(let i=0;i<8;i++)rear.ac(i%2?9.58:-9.68,4.247+i*3.301,.479);
      // 11:49–11:59. Jointed, bolted deck above the existing shallow plate.
      for(let j=0;j<8;j++){
        const x=486.159+.395*(j+.5)/8,z=-170.441+6.681*(j+.5)/8;
        piece(x,.121,z,1.167,.017,.819,j%3?0x696861:0x767572,.059);
        for(const s of sides)piece(x+.467*s,.133,z-.028*s,.078,.009,.079,0x3f403f,.059);
      }
      // Weathered tree rims on both approaches. Keep construction hoarding,
      // crossing and bend untouched. No objects on the lane or behind the fence.
      for(const [x,z] of [[485,-208.5],[484.95,-201],[486.11,-194],[487.6,-185.4],
          [486.87,-174.56],[498.18,-182.78],[498.76,-173.02],[498.02,-165.87]]){
        floorTile(x,z,2.091,2.044,.144,loam);
      }
      for(const s of sides)for(let j=0;j<4;j++){
        piece(383+s*2.024,.021,-134.27+j*3.734,1.679,.197,3.734,0x6d5a3e);
        floorTile(383+s*2.024,-134.27+j*3.734,1.671,3.733,.123,loam,0xcfcabb);
      }
    }
    mathGate();southAndSchool();shadedJunction();liru();kitchen();east();
  }finally{seed=state}
}


;

'use strict';
// 160722, 00:08–41:10. Keep the original replay and the extra still cameras
// separate. All geometry below is in the campus coordinate system.
function lakeSixth(){
  const saved=seed;seed=16072206;
  const milk=0xd4cfc4,stone=0x898481,alu=0x989895,ink=0x3d4243,gray=0x736d64;
  // Positive v is always out of the wall, including along the light well.
  function frame(x,z,a){
    const c=cos(a),s=sin(a),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    function put(u,y,v,w,h,d,color,shadow=false){
      const [X,Z]=at(u,v);box(X,y,Z,w,h,d,color,a,mat,shadow);
    }
    function unit(u,y,v){
      put(u,y-.316,v+.22,.947,.091,.56,gray);
      put(u,y,v+.2,.892,.57,.453,0xbdbcb4);
      put(u-.119,y,v+.439,.472,.435,.036,ink);
      for(let k=-1;k<=1;k++)put(u-.119,y+.119*k,v+.46,.491,.029,.017,alu);
    }
    return {a,at,put,unit};
  }
  function edge(n,k,inner=false){
    const f=atlas.plan.forms[n],r=inner?f.holes[0]:f.outer;
    const [x,z]=r[k],[X,Z]=r[(k+1)%r.length];
    return {...frame((x+X)/2,(z+Z)/2,Math.atan2(z-Z,X-x)+PI),w:hypot(X-x,Z-z)};
  }
  function open(x,z,w,d=w){
    return !onWater(x,z)&&!inHouse(x,z,min(.95,w*.5))&&
      !solids.some(([a,b,c,e])=>x>a-w/2&&x<c+w/2&&z>b-d/2&&z<e+d/2)&&
      !(typeof fieldFrames!=='undefined'&&fieldFrames.some(([,,X,Z])=>abs(x-X)<w/2+.91&&abs(z-Z)<d/2+.91));
  }
  function plant(x,z,h=12.7){
    if(!open(x,z,3.34))return;
    tree(x,z,h,0,false,true,true);
  }
  function verge(x,z,X,Z,w=.9,h=.57,level=.05){
    const n=Math.ceil(hypot(X-x,Z-z)/(w*.92));
    for(let j=0;j<n;j++){
      const u=mix(x,X,(j+.5)/n),v=mix(z,Z,(j+.5)/n);
      if(onWater(u,v)||inHouse(u,v,.17))continue;
      instance('rock',u,level+h*.36,v,w*1.29,h,w,pick([0x425c31,0x546a35,0x66773c]),.08,rand(0,PI),0,mat,false);
      instance('tile',u,level+h*.77,v,w*1.35,h,1,0x5e7637,-1.13,rand(0,PI),.24,sprays[0],false);
    }
  }
  function earth(x,z,rx,rz){
    if(onWater(x,z)||inHouse(x,z,.3))return;
    disk(x,.009,z,rx,.035,0x655b43,rz);
    for(let j=0;j<5;j++)disk(x+cos(j*2.4)*rx*.64,.024,z+sin(j*2.4)*rz*.78,rx*.43,.01,
      pick([0x796849,0x75734c,0x605c43]),rz*.31);
  }
  function post(x,z,kind){
    if(!open(x,z,kind?.84:.56))return;
    if(kind){
      box(x,.168,z,.459,.144,.458,ink);
      for(let k=0;k<6;k++)disk(x,.296+.103*k,z,.157-k*.018,.106,k%2===0?0x355570:milk);
    }else{
      disk(x,.166,z,.24,.197,stone);
      instance('ball',x,.443,z,.526,.526,.526,0x9e9a92,0,0,0,mat,true);
    }
    wall(x,z,.48,.48);
  }
  // Foreground running bond bricks. Texture follows the long axis of each
  // street. No shared material changes to stairs or sloping bridge decks.
  function paver(){
    const map=texture(384,384,(g,N)=>{
      g.fillStyle='#614b46';g.fillRect(0,0,N,N);
      for(let i=0;i<12;i++)for(let j=-1;j<24;j++){
        g.fillStyle=pick(['#975b50','#91584e','#996556','#915450','#956258','#955951','#895749']);
        g.fillRect(i*32+.71,(j+.5*(i%2))*16+.71,30.58,14.58);
      }
      for(let k=0;k<8600;k++){
        g.fillStyle=k%2?'#edd2ae1f':'#392b2537';
        g.fillRect(rand(0,N),rand(0,N),1.37,1.79);
      }
    });
    const m=new T.MeshLambertMaterial({map});
    return (x,z,X,Z,w,y)=>{
      const n=max(1,Math.round(hypot(X-x,Z-z)/2.88)),a=Math.atan2(X-x,Z-z);
      for(let j=0;j<n;j++)instance('tile',mix(x,X,(j+.5)/n),y,mix(z,Z,(j+.5)/n),
        w,hypot(X-x,Z-z)/n,1,0xffffff,-PI/2,a,0,m,false);
    };
  }
  // Rear walls use the height, pitch, footprint and voids of the source mesh.
  // The returns hidden by trees in the video are estimates. No new named doors.
  function bays(f,w,count,y0,rise,top,color,tint,units=true){
    const n=max(1,Math.round((w-1.2)/4.49)),pitch=(w-1.2)/n;
    const {put,unit}=f;
    put(0,top+.14,.056,w,.336,.46,color,true);
    put(0,top-.214,.186,w,.133,.519,gray);
    for(let j=0;j<count;j++){
      const y=y0+j*rise;
      put(0,y,.241,w-1.12,rise*.563,.142,tint);
      put(0,y-rise*.296,.295,w-.81,.171,.573,color,true);
      put(0,y+.36,.327,w-1.13,.071,.095,alu);
      for(let i=0;i<n;i++){
        const u=(i+.5-n*.5)*pitch;
        put(u,y,.324,.073,rise*.574,.126,j%2?alu:gray);
        if((j*3+i)%7===2)put(u+pitch*.207,y,.322,pitch*.37,rise*.547,.047,0x726960);
        if(units&&(i+2*j)%5===1&&j>0)unit(u-pitch*.322,y-.665,.345);
      }
    }
    for(let i=0;i<=n;i++)put((i-n*.5)*pitch,top*.5,.204,i%3?.285:.617,top,.506,i%3?color:milk);
    for(const s of [-1,1])put(s*(w*.5-.341),top*.5,.32,.097,top,.252,alu);
  }
  function equipment(x,z,y,a){
    const {put}=frame(x,z,a);
    put(0,y+.154,0,4.65,.357,3.38,gray);
    put(0,y+1.064,0,4.22,1.54,2.99,0xb7ad9d,true);
    put(0,y+1.88,0,4.55,.189,3.28,milk,true);
    for(const s of [-1,1]){
      put(0,y+1.047,s*1.507,3.18,.898,.067,ink);
      for(let i=-2;i<=2;i++)put(0,y+1.047+i*.156,s*1.579,3.27,.055,.127,alu);
    }
  }
  function wings(){
    // Tian Jiabing has a rectilinear U-shaped core. The navigation outline
    // rotated by five degrees does not line up with these six wall planes.
    for(const x of [327,375]){
      const signX=x<350?-1:1;
      bays(frame(x,-448.2,PI),9,6,2.43,3.687,23.34,0xb08275,0x414849,false);
      bays(frame(x+signX*4.5,-431.85,PI*signX/2),32.7,6,2.43,3.687,23.34,0xb17a72,0x465155);
      bays(frame(x-signX*4.5,-431.85,-PI*signX/2),32.7,6,2.43,3.687,23.34,milk,0x4a5050);
      bays(frame(x+signX*5,-408.2,PI*signX/2),14.19,6,2.43,3.687,23.15,0xb58577,0x454b4e,false);
      equipment(x,-439.2,23.34,0);
    }
    bays(frame(351,-415.31,PI),39,6,2.43,3.687,23.15,milk,0x515452);
    // Southern gables across the street from the shops. Leave the public
    // service yard and the two internal courtyards completely uncovered.
    for(const id of [37,38]){
      const f=edge(id,2);
      bays(f,f.w,5,5.12,3.41,id===37?21.75:21.69,0xc7b3a5,0x4b5255);
    }
    for(const [id,k,count,base,step,top] of [[47,2,6,2.94,3.64,23],[46,6,5,2.17,3.49,18.2],
      [46,8,5,2.17,3.49,18.2],[46,10,5,2.17,3.49,18.2],[49,3,4,2.17,3.49,14.71],
      [50,1,5,1.94,3.112,16.25],[50,2,5,1.94,3.112,16.25],[50,3,5,1.94,3.112,16.25]]){
      const f=edge(id,k);
      bays(f,f.w,count,base,step,top,id===47?0xc19985:0xcac7ba,id===50?0x395252:0x555557);
    }
    for(const k of [1,3]){
      const f=edge(47,k,true);bays(f,f.w,6,2.94,3.64,23,0xc7b4a1,0x465252,false);
    }
    equipment(608,-245,23,.061);
    equipment(604,-217,18.2,0);
    equipment(691,-201.6,16.25,-.123);
    const h=edge(49,2);
    for(let j=0;j<3;j++)for(const u of [-12.8,-8.5,-2.35,2.86,8.38,12.43])h.unit(u,5.64+j*3.48,1.321);
  }

  function east(brick){
    // 16:50–17:51. East return of Qin Garden. Turn the parapets into
    // the end bays and leave the depth behind each rail open to the light.
    const f=edge(47,1),{put,at}=f,U=-6.8;
    put(U,11.38,.341,10.78,22.76,.36,0x666867);
    for(const s of [-1,1]){
      put(U+s*5.233,11.46,1.097,.475,22.92,2.372,milk,true);
      put(U+s*5.489,11.46,1.695,.092,22.92,.115,alu);
    }
    for(let j=0;j<6;j++){
      const y=.183+3.798*j,u=U+(j%2?-1:1)*2.834;
      put(U,y,1.233,10.62,.272,2.541,0xc8c2b7,true);
      put(U,y+.495,2.323,10.53,1.077,.217,milk,true);
      put(U,y+1.052,2.328,10.615,.082,.329,0xa7a29b);
      put(u,y+1.412,.529,2.242,2.611,.089,0x353939);
      put(u,y+2.672,.593,2.387,.085,.093,alu);
      put(u,y+1.412,.607,.083,2.541,.166,alu);
      put(2*U-u,y+2.197,.535,1.82,1.269,.129,0x394849);
      put(2*U-u,y+2.202,.624,.059,1.37,.078,milk);
      put(U,y+3.399,.708,1.378,.046,.225,0xdfdec0);
      for(const side of [-1,1])put(U+side*4.59,y+1.279,1.833,.178,2.615,.213,0xb3aaa1);
      // The solid stair flights and their railings are built together in lake7.js.
    }
    put(U,22.973,1.179,11.15,.344,2.69,milk,true);
    for(let i=-4;i<=4;i+=2)wall(...at(U+i,1.174),2.66,2.29);
    // Low concrete wall with blue inserts, ashlar slots and the curbside
    // vehicles. Leave the west-side service lane clear of new building mass.
    put(6.13,.555,1.11,13.4,1.092,.297,0xaba49b);
    for(let j=0;j<5;j++){
      put(1+j*2.521,.682,1.268,1.59,.156,.037,0x476e9e);
      wall(...at(1+j*2.521,1.112),.55,2.61);
    }
    path(646.386,-268.81,647.776,-245.22,2.56,0x6b6965,.083,.086);
    path(645.033,-268.8,646.422,-245.23,.176,0x938e84,.134,.148);
    for(let j=0;j<4;j++){
      const z=-265.81+j*5.86,x=646.61+j*.302;
      if(open(x,z,2.41,5.23))streetCar(x,z,PI+.051,[0xe5e2dc,0xdedcd6,0x747880,0x343945][j]);
    }
    for(const z of [-270.4,-261.3,-250.85,-244.9])plant(644.87+(z+270)*.046,z,13.5);
    for(let j=0;j<8;j++)path(654.1,-230.03+j*.63,661.67,-230.57+j*.63,.316,0xdcd3be,.11,.018);
    for(const [x,z] of [[662.48,-224.3],[662.76,-222.53],[663.13,-220.78],[663.51,-219.03]])post(x,z);
    if(open(664.92,-219.94,.65)){
      disk(664.92,1.719,-219.94,.067,3.39,alu);
      box(664.92,2.582,-219.94,1.312,.937,.098,0x254f78);
      for(const s of [-1,1])for(const y of [2.318,2.556,2.797])box(664.92,y,-219.94+s*.055,.972,.043,.019,milk,0,mat,false);
      wall(664.92,-219.94,.164,.165);
    }
    // 18:31 faces the ribbed panels above the existing caution stripe.
    const q=frame(687.5,-222,Math.atan2(-22,29));
    for(let i=-6;i<=6;i++)for(const s of [-1,1])q.put(i*2.592+s*.394,1.646,.077,.052,2.213,.048,0x949fa4);
    // 19:03–19:17. Retain all existing panel colliders. Convert the canal
    // side of the final two spans to the pale, stained masonry in the walk.
    for(const [x,z,X,Z] of [[746,-191,773,-194],[780,-194,800,-190]]){
      const g=frame((x+X)*.5,(z+Z)*.5,Math.atan2(z-Z,X-x)),len=hypot(X-x,Z-z);
      g.put(0,1.422,.19,len,2.69,.196,0xb9b4a7);
      g.put(0,2.791,.154,len+.21,.154,.535,0x716f66,true);
      g.put(0,.33,.282,len,.521,.139,gray);
      for(let j=0;j<len-.6;j+=3.2){
        const u=j+.32-len/2;
        g.put(u,1.484,.309,.29,2.843,.23,0x8e8981);
        g.put(u+.715,.78,.301,.82,.45,.045,0xa09885);
        g.put(u+.78,2.475,.302,1.12,.33,.052,0x555349);
      }
    }
    for(const [x,z,X,Z] of [[746,-187.69,780.29,-186.7],[780.29,-186.7,799.51,-181.21],[799.51,-181.21,809.8,-171.9]]){
      const a=Math.atan2(X-x,Z-z),len=hypot(X-x,Z-z);
      const {put}=frame((x+X)*.5,(z+Z)*.5,a);
      for(const s of [-1,1]){
        put(2.44*s,.12,0,.138,.074,len,gray);
        put(2.229*s,.127,0,.064,.016,len,0xc09b62);
      }
      for(let i=-len/2+1.8;i<len/2;i+=2.73)put(0,.13,i,4.326,.009,.026,0x6b635d);
    }
    // Short work panels between the lane and the promenade, not in the
    // middle of the footway. Independent sections leave the existing trees.
    for(let j=0;j<6;j++){
      const x=783+j*2.484,z=-180.59+j*.709;
      if(!open(x,z,2.38,.98))continue;
      const g=frame(x,z,-.278);
      g.put(0,1.01,0,2.53,1.98,.124,0x939da0);
      g.put(0,.248,0,2.53,.313,.255,0x6a665c);
      g.put(-1.193,1.044,0,.083,2.094,.209,stone);
      wall(x,z,2.44,.699);
    }
    // The first shops after the corner are recessed under the orange fascia.
    const m=edge(55,0);
    for(let j=-5;j<=5;j++){
      const u=8.034*j;
      for(let k=-3;k<=3;k++)m.put(u+k*1.054,8.886,1.55,.067,3.071,.171,0xaca69b);
      m.put(u,9.362,1.558,7.591,.079,.161,0xc2bbac);
      if(j<3)continue;
      m.put(u,2.345,1.634,4.379,3.376,.179,0x343d3e);
      for(let k=-2;k<=2;k++)m.put(u+k*.97,2.306,1.751,.074,3.346,.117,alu);
      m.put(u,3.212,1.744,4.323,.091,.161,alu);
      m.put(u,4.01,2.011,6.16,.133,1.112,0x785950,true);
      for(const s of [-1,1])m.put(u+s*2.377,2.319,1.848,.407,3.48,.768,0xb07f70);
      m.unit(u+2.344,7.88,1.553);
    }
    // Edge 3 now carries the measured laundry frontage.
    for(const k of [1,2]){
      const g=edge(55,k);bays(g,g.w,3,2.256,3.447,11.26,0xb17f72,0x495155,false);
    }
    for(const u of [-21.6,-13,2,11.4,18.1]){
      verge(...m.at(u-1.65,8.51),...m.at(u+1.65,8.51),1.36,.573,.161);
      m.put(u,.173,8.54,3.987,.092,1.421,0x79765c);
    }
    for(let j=0;j<9;j++){
      const t=9.26+8.12*j,x=874.74+.4146*t,z=-242.71-.91*t;
      earth(x-5.94,z-2.76,1.61,1.49);
      path(x-6.68,z-.76,x-5.09,z-4.27,1.39,0x827553,.123,.049);
    }
    path(880.84,-316.32,902.11,-313.44,2.13,0x928a82,.126);
    box(894.4,.13,-314.52,.871,.026,.842,gray,.129,mat,false);
    for(let k=-2;k<=2;k++)box(894.4+.109*k,.144,-314.52,.052,.008,.608,ink,.129,mat,false);
    if(open(891.8,-317.23,2.46,1.1)){
      box(891.8,.49,-317.23,1.96,.133,.487,0x786453);
      for(const s of [-1,1])box(891.8+s*.717,.257,-317.23,.105,.464,.414,ink);
      wall(891.8,-317.23,2,.56);
    }
    path(812.67,-302.78,812.67,-326.31,2.242,0xa19789,.141);
    for(let i=0;i<17;i++)box(812.67,.141,-303.4-i*1.4,2.219,.014,.031,gray,0,mat,false);
    verge(810.53,-305,810.53,-322,1.197,.456);
    for(const x of [807.67,810.13,817.63])post(x,-326.47,true);
    for(const x of [807.91,810.18])plant(x,-321.41);
    brick(646.77,-312.14,636.11,-304.52,2.29,.148);
  }

  function shore(brick){
    for(const r of [[208,-277,211.54,-283],[328,-296.4,334,-297.5],[335,-297.5,345,-298.17],
      [347,-297.68,360,-296.62],[349,-292.43,361,-291.97]])verge(...r,1.19,.65);
    for(const z of [-292.77,-297.11])path(349,z,362.74,z+.48,.199,stone,.138,.058);
    for(const [x,X,y] of [[548.33,550.22,.17],[550.22,552.14,.173],[552.14,556.64,.177]])
      brick(x,qinyuanWalkZ(x),X,qinyuanWalkZ(X),2.16,y);
    path(548.2,-274.42,551.43,-277.27,.18,stone,.171,.074);
    // This is the walkway opposite Qin Garden, not the one beside its main steps.
    const g=frame(604.9,-300.19,.121);
    brick(...g.at(-39.57,0),...g.at(39.57,0),3.047,.185);
    for(const u of [-35,-25,-16,-4,11,18,27,34.6]){
      const [x,z]=g.at(u,1.868);
      if(!open(x,z,2.13))continue;
      g.put(u,.105,1.868,1.55,.121,1.312,stone);
      g.put(u,.165,1.868,1.379,.042,1.197,0x675641);
      tree(x,z,12.4,0,false,true,true);
    }
    for(const u of [-31,-20,-6,9,23,34])verge(...g.at(u-2.42,-4.89),...g.at(u+2.69,-4.89),1.427,.635);
    for(const [x,z,rx,rz] of [[585,-313,3.1,2],[590,-314.29,2.45,1.45],[598.84,-309.67,1.31,1.68],
        [608.93,-311.49,1.39,2.82],[570.7,-333.2,2.45,2.09],[573.16,-329.9,2.18,1.94],
        [429.56,-374.04,1.85,1.76],[436.49,-376.55,2.14,1.91],[305,-359,2.11,1.4],[302.5,-351,1.67,2.22]])earth(x,z,rx,rz);
    verge(599.87,-307.4,607.78,-306.92,.948,.45);
    verge(569.71,-334.2,575.81,-330.39,1.878,.978);
    verge(575.41,-331.37,580.8,-328.48,1.492,.641);
    for(const [x,z] of [[571.69,-330.64],[578.09,-332.12],[571.14,-325.9],[596.11,-319.13],[427.6,-376.61]])plant(x,z,13.27);
    path(566,-335.4,566.4,-326.34,2.464,0x8e8376,.161);
    path(566.4,-326.34,570.73,-321.83,2.464,0x8b8178,.163);
    for(let i=0;i<9;i++)box(566.02+i*.044,.162,-334.96+i*1.058,2.446,.009,.027,gray,.044,mat,false);
    for(const [x,X] of [[321,346.13],[359.7,379.4],[381.94,400.13]]){
      const z=u=>-380.79-(u-332)*.0276;
      brick(x,z(x),X,z(X),2.382,.157);
      path(x,z(x)-1.24,X,z(X)-1.24,.129,gray,.181,.065);
      for(let u=x+2.8;u<X-.9;u+=6.7){
        const Z=z(u)-2.229;
        earth(u,Z,1.744,.714);plant(u,Z,12.45);
        if(u+3.1<X)verge(u+.67,Z,u+3.13,Z-.09,.936,.496);
      }
    }
    path(305.73,-358.91,308.28,-350.7,.318,stone,.119);
  }
  function steel(brick){
    // Plaques are on the northern face only. Video shows raised individual
    // inserts, rivets and a light metal strip. No guess at inscription text.
    for(let i=0;i<24;i++){
      if((i>=6&&i<=11)||i===20)continue;
      const x=240.346+1.9*i;
      for(const y of [1.421,2.327]){
        box(x-.549,y,-324.975,.498,.666,.048,pick([0x78382d,0x8a4637,0x914a38]),0,mat,false);
        box(x-.549,y+.04,-325.003,.327,.45,.027,0x6e392e,0,mat,false);
        for(const s of [-1,1]){
          box(x-.55+s*.206,y+.276,-325.013,.032,.035,.031,0xb68356,0,mat,false);
          box(x+.843*s,y,-324.972,.036,.761,.043,0x633326,0,mat,false);
        }
        for(let k=0;k<3;k++)box(x+.215,y+.112-k*.131,-324.985,1.039-.11*k,.063,.049,0x67382d,0,mat,false);
        box(x+.263,y-.35,-324.987,1.139,.083,.046,0xa9a399,0,mat,false);
      }
    }
    // 35:44–35:56. Red brick turns around low clipped bushes before the
    // free-standing stair. Do not close either side of the crossing.
    brick(161.41,-386.04,181.54,-387.85,2.32,.155);
    path(160.37,-388.55,178.44,-390.4,.199,stone,.161,.087);
    for(const [x,z] of [[162.47,-389.74],[164.74,-389.89],[167.4,-390.21],[173.44,-390.81],[177.36,-391.17]]){
      earth(x,z,1.129,.91);
      instance('ball',x,.559,z,1.683,1.352,1.446,0x53632f,0,0,0,mat,false);
    }
    for(const z of [-343.2,-353.41,-369.7])verge(183.12,z,183.34,z+5.1,1.093,.635);
    for(const x of [165.6,171.93,179.24])plant(x,-392.054,13.3);
    for(const p of [[160.47,-384.64],[169.11,-389.29],[176.31,-389.89]])post(...p,true);
    // Exposed east end of the running track fence. The parking lane at
    // x=151.4 and both gaps between bike shelters have to remain open.
    const x=143.818,z=-395.77;
    for(let j=0;j<2;j++){
      const X=x+j*2.697;
      box(X+1.346,.353,z,2.69,.708,.236,0x8d4a3b);
      for(const y of [.781,2.228,2.781])box(X+1.346,y,z,2.699,.069,.082,0xa13e34);
      for(let k=0;k<12;k++)box(X+.189+k*.217,1.764,z,.042,2.253,.048,0x993732,0,mat,false);
      box(X+2.697,1.553,z,.342,3.106,.34,milk);
      for(let k=0;k<3;k++)box(X+2.697,2.63+.129*k,z,.358,.071,.36,0x943735,0,mat,false);
    }
    wall(x+2.704,z,5.64,.315);
    path(145.758,-395.98,145.758,-413.46,.927,0x8c857a,.105);
    path(145.758,-395.98,145.758,-413.46,.311,ink,.113);
    for(let j=0;j<55;j++)box(145.758,.117,-396.15-.313*j,.391,.015,.084,alu,0,mat,false);
    path(141.23,-396,141.23,-407.1,7.45,0x7b8048,.089);
  }
  function school(){
    // 37:30–37:43. The old signed south porch does not face the track.
    const f=frame(78,-368.36,PI),{put}=f;
    put(0,.302,.82,15.04,.639,2.16,0x9d9288);
    // The north portal is closed, so its landing and risers are part of the
    // building envelope. Their furthest edge is still south of the curb.
    for(let j=0;j<3;j++)put(0,.259-j*.073,1.997+j*.219,15.03,.513-j*.146,.232,0xb8afa5);
    wall(78,-369.46,15.021,2.88);
    put(0,2.354,.567,6.433,3.572,.912,0x3c4141);
    for(let i=-3;i<=3;i++)put(i*.96,2.243,1.051,.079,3.328,.148,0x302f2d);
    for(let i=-3;i<3;i++)put((i+.5)*.96,2.013,1.038,.884,2.749,.093,i===-1||i===0?0x877862:0x56605e);
    for(const s of [-1,1])put(s*.132,1.892,1.149,.056,1.136,.097,0xb4a076);
    put(0,3.418,1.098,6.02,.102,.114,ink);
    put(-5.044,2.319,.926,4.298,3.556,1.846,0x735f52,true);
    put(5.022,2.319,.593,4.184,3.556,1.19,0x937e6d,true);
    for(const u of [3.14,5.589])put(u,2.319,1.33,.68,3.557,1.294,0x6c5b55,true);
    put(0,4.609,1.17,15.129,1.185,3.197,0xd8d5ce,true);
    put(0,4.028,1.29,15.11,.084,3.128,0xb8b4ae);
    for(let j=-4;j<=4;j++){
      put(j*1.566,4.601,2.767,.026,1.11,.017,0xaea99f);
      if(j%2===0)put(j*1.566,4.003,2.022,.277,.059,.268,0xede8c7);
    }
    sign('教育科学学院',77.12,4.79,-371.154,4.127,.567,'#22364c','Microsoft YaHei',PI);
    sign('School of Education',77.12,4.311,-371.153,3.11,.241,'#2b3d54','Arial',PI);
    // A single printed plate for the eight legible gilt characters.
    const plate=texture(256,512,(g,w,h)=>{
      g.fillStyle='#dbaf6a';g.textAlign='center';g.textBaseline='middle';
      g.font='bold 94px "KaiTi","Microsoft YaHei",sans-serif';
      ['有为有守','有志有能'].forEach((line,i)=>[...line].forEach((c,k)=>g.fillText(c,64+128*i,64+128*k)));
    });
    instance('tile',83.27,2.473,-370.231,.924,1.925,1,0xffffff,0,PI,0,
      new T.MeshLambertMaterial({map:plate,transparent:true,alphaTest:.22}),false);
    for(const s of [-1,1]){
      const u=10.17*s;
      put(u,.427,1.216,4.93,.891,1.372,0x9b9487);
      put(u,.927,1.216,5.01,.146,1.498,0xb4ae9e);
      wall(...f.at(u,1.22),5,1.429);
      verge(...f.at(u-2.21,1.214),...f.at(u+2.21,1.214),.911,.73,.973);
    }
    for(const x of [70.99,74.37,78.12,81.77,85.26])post(x,-371.224);
  }

  function west(brick){
    for(const [x,X] of [[-93.5,-80.41],[-78.88,-55.43],[-53.71,-36.2]]){
      brick(x,-386.096,X,-386.096,2.89,.153);
      for(let u=x+1.7;u<X;u+=5.54)earth(u,-388.39,1.061,.74);
    }
    for(const x of [-95.72,-92.8,-90.5])verge(x,-382.69,x+1.71,-382.69,1.276,.993);
    for(const x of [-117.91,-114.42])post(x,-369.82);
    // 40:13. A dark service hatch between the employment office and the
    // food counter. Reinforce the existing yellow curb, keep doors clear.
    const b=frame(-122.21,-364,PI),{put}=b;
    put(0,1.943,.457,4.146,3.219,.365,0x777674);
    put(0,1.625,.673,1.579,2.555,.138,0x353838);
    for(const s of [-1,1])put(.849*s,1.65,.766,.103,2.633,.189,alu);
    put(0,2.914,.767,1.802,.111,.206,alu);
    put(.533,1.419,.766,.077,.38,.111,milk);
    put(1.929,2.248,.86,.581,3.776,.494,0x28618a);
    b.unit(1.262,.669,.715);
    wall(-122.23,-364.504,4.267,1.016);
    for(const [x,X] of [[-152.26,-124.39],[-159.3,-156.98],[-155.65,-152.5]])
      path(x,-366.43,X,-366.43,.049,0xdcad4e,.347,.017);
    // 40:48. Keep the raised prompt on the reader body, outside both
    // retracting wings. No additional plane across the clear lane.
    for(const x of [-157.52,-156.2,-154.88]){
      box(x,1.428,-359.903,.208,.181,.06,ink,0,mat,false);
      box(x,1.423,-359.938,.186,.151,.019,0xc4cbc2,0,mat,false);
      sign('请刷卡',x,1.433,-359.953,.178,.067,'#244e42','Microsoft YaHei',PI);
      box(x,1.371,-359.952,.11,.012,.011,0x2cdc7d,0,mat,false);
    }
    // Keep the exact existing tread heights. The clip goes up a second
    // flight beyond the model. The first landing is still the playable end.
    for(const j of [0,4,8]){
      const x=-158.54-j*.307,y=.341+.163*(j+1);
      box(x+.079,y+.006,-354.173,.069,.009,2.339,0xb39851,0,mat,false);
      box(x+.161,y-.072,-354.173,.019,.112,.748,0xd3af47,0,mat,false);
      for(let k=-3;k<=3;k++)instance('box',x+.174,y-.072,-354.173+.097*k,.011,.098,.049,0x3c3b35,.433,0,0,mat,false);
    }
    disk(-162.247,3.006,-353.281,.061,2.414,0x8e3027);
    for(const y of [2.074,2.894,3.712]){
      box(-162.363,y,-353.281,.288,.082,.178,alu);
      disk(-162.247,y,-353.281,.088,.08,0x752f24);
    }
  }
  try{
    const brick=paver();
    wings();east(brick);shore(brick);steel(brick);school();west(brick);
  }finally{seed=saved}
}


;

'use strict';
Object.assign(extraFrames5,/*SHIPAI:extraViews*/null);


;

'use strict';
// 01, 02, 06 and aerial 107. Coordinates follow district_residence, district_west,
// district_college, district_southfix and district_eastwalk. No new through-road barriers.
function westSixth(){
  const previous=seed;seed=6021103;
  const ivory=0xe0dcd0,edge=0xb7b8b2,coal=0x454847,rose=0xb9655e,base=0x888583,
    tint=0x4c656b,sand=0xc9bdb0,steel=0x849395,gray=0x777b7c,leaf=0x355953;
  // u = along a frontage, v = away from it. Use the same transform for the ground hull.
  function front(x,z,a=0){
    const c=cos(a),s=sin(a);
    const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    function add(u,y,v,w,h,d,color,m=mat,sh=false){
      const [X,Z]=point(u,v);
      box(X,y,Z,w,h,d,color,a,m,sh);
    }
    add.hull=(u,v,w,d)=>{
      const p=[point(u-w/2,v-d/2),point(u+w/2,v-d/2),point(u+w/2,v+d/2),point(u-w/2,v+d/2)];
      if(abs(c)<.001||abs(s)<.001)solids.push(bounds(p));
      else wallIndex.push([...bounds(p),p]);
    };
    add.text=(txt,u,y,v,w,h,color='#513132')=>{
      const [X,Z]=point(u,v);
      sign(txt,X,y,Z,w,h,color,'SimHei',a);
    };
    add.point=point;
    return add;
  }
  // Aerial detail is concentrated on ungarnished walls, keeping existing balconies,
  // windows and roof forms. Thin inserts can share the ordinary scene cells and LODs.
  function light(f,u,y,w,h,color=tint,n=3){
    f(u,y,.05,w,h,.117,color,glass);
    f(u,y-h*.5,.112,w+.18,.104,.31,edge);
    f(u,y+.253*h,.123,w,.05,.041,edge);
    for(let k=1;k<n;k++)f(u+(k/n-.5)*w,y,.128,.056,h,.063,edge);
  }
  function ac(f,u,y){
    f(u,y,.249,.876,.545,.498,ivory);
    f(u-.08,y,.507,.586,.399,.03,0x67706f);
    for(const s of sides)f(u,y+.108*s,.526,.572,.026,.02,edge);
  }
  const keep=fieldFrames.map(([, ,x,z])=>[x,z,1.45]);
  for(const {pose:[x,,z]} of fieldViews)keep.push([x,z,1.5]);
  for(const {x,z} of stations)keep.push([x,z,1.6]);
  for(const g of groups.values())if(g.type==='cone'&&g.material===bark){
    for(const [m] of g.items){
      const e=m.elements;
      if(e[13]-.5*e[5]<.18&&e[5]>2.5)keep.push([e[12]-.5*e[4],e[14]-.5*e[6],.54]);
    }
  }
  function empty(x,z,w,d){
    const W=w/2+.12,D=d/2+.12;
    return !keep.some(([u,v,r])=>abs(x-u)<W+r&&abs(z-v)<D+r)&&
      !solids.some(([a,b,c,f])=>a<x+W&&c>x-W&&b<z+D&&f>z-D)&&
      !inHouse(x,z,.16)&&!sides.some(s=>sides.some(t=>inHouse(x+s*W,z+t*D,.06)))&&
      !onWater(x,z)&&!againstFence(x,z);
  }
  function shrubsAt(x,z,w,d,h=.65){
    if(empty(x,z,w,d))hedge(x,z,w,d,h);
  }
  function row(x,z,n,along=false){
    for(let k=0;k<n;k++){
      const X=x+(along?0:.91*k),Z=z+(along ? .91*k : 0),W=along?1.82:.78,D=along ? .78 : 1.82;
      if(!empty(X,Z,W,D))continue;
      ebike(X,Z,(along?0:PI/2)+rand(-.045,.045),pick([0x46454b,0x335467,0xa4c9bd,0xe3d4bd]));
      wall(X,Z,W,D);
    }
  }
  function paved(x,z,X,Z,w,c,h=.132){
    path(x,z,X,Z,w,c,h,h+.012);
  }
  function residence(){
    // 01 02:37–02:50, two cuts. West One's east end is a candidate, not an identified room.
    // It opens onto the north-south lane with a fenced court to the left on exit.
    const f=front(-110.95,-517.2,PI/2),pink=0xc97b78;
    f(-4.496,1.702,.065,4.589,3.165,.127,pink);
    f(-4.496,.294,.163,4.588,.458,.234,0x443f45);
    f(-5.338,1.617,.306,.093,3.021,.095,pink);
    f(-5.334,.353,.318,.118,.343,.133,ivory);
    // The westSeventh grille and the sampled 02:44 plaque occupy this face.
    // Splayed menu boards, grille over the drain and the small raised entry apron.
    for(const [u,col] of [[-4.76,0x248b8c],[-3.38,0xe7ac39]]){
      const h=u<-4 ? .87 : 1.087;
      for(const s of sides)f(u+s*.333,h/2+.137,.741,.039,h,.039,coal);
      f(u,.167,.74,.722,.08,.52,coal);
      f(u,.15+h*.54,.769,.677,h*.86,.072,col);

      for(let k=0;k<3;k++)f(u,.143+h*(.288+k*.115),.817,.517,.061,.023,k===1?ivory:0xa2443d);
      f.hull(u,.737,.732,.531);
    }
    f(-4.585,.113,1.277,4.061,.049,.317,sand);
    for(let j=0;j<27;j++)f(-6.496+.147*j,.14,1.277,.058,.021,.235,coal);
    f(0,.128,1.238,4.374,.222,1.19,sand);
    f(0,.079,1.998,4.43,.131,.33,base);
    for(const s of sides){
      f(2.117*s,1.099,1.43,.046,.053,1.024,steel);
      for(let j=0;j<8;j++)f(2.117*s,.67,1+j*.13,.032,.87,.031,steel);
      f.hull(2.117*s,1.442,.073,1.086);
    }
    // The ninth-floor block opposite Yongyuan previously had four bare end walls.
    for(const s of sides)for(const t of sides){
      const b=front(-59.1+s*23.7,-569.2+t*11.61,s*PI/2);
      b(0,.507,.063,9.813,.858,.184,base);
      for(let j=0;j<9;j++){
        const y=1.785+j*3.264;
        b(0,y,.047,9.81,1.71,.121,j%2?0xc2887d:0xd7cfc7);
        for(const k of [-1,0,1]){
          b(k*2.64,y,.134,1.919,1.257,.082,k&&j%3?0x59696b:tint,glass);
          b(k*2.64,y,.195,.063,1.259,.052,edge);
        }
        if(j>0&&t===1&&j%2)ac(b,3.85,y-1.05);
      }
      b(-4.276,14.49,.222,.117,28.953,.142,edge);
      b(0,29.32,.194,9.9,.287,.738,ivory);
    }
    // 107 00:58. Both tall bars behind the little courts need a northern elevation.
    for(const [x,z,a,d,w,dy,n] of [[1.354,-594.65,0,6.15,42.8,3.221,10],[10.462,-608.521,-PI/6,5.6835,39.808,3.01,10]]){
      const b=front(x-d*sin(a),z-d*cos(a),a+PI);
      for(let j=0;j<n;j++){
        const y=1.688+j*dy;
        b(0,y,.061,w-1.08,1.525,.128,j%3===0?0x576367:0x4c575f,glass);
        b(0,y-.837,.146,w-.64,.159,.484,ivory);
        for(let i=-3;i<=3;i++)b(i*(w-.99)/8,y,.122,.547,1.544,.24,0xd7b1a9);
      }
      for(const s of sides)b(s*(w*.5-1.125),15.1,.221,.106,30.1,.115,edge);
    }
    // Rear wall and a roof return at the 275 mm setback between the dining blocks.
    const rear=front(-57.14,-639.47,PI);
    for(let i=-4;i<=4;i++){
      for(const y of [2.915,7.013])light(rear,4.63*i,y,3.961,2.854,leaf,4);
      rear(4.63*i+2.271,4.831,.123,.27,9.58,.358,rose);
      if(i%2===0)ac(rear,4.63*i+1.12,5.136);
    }
    rear(0,9.67,.213,43.671,.226,.71,ivory);
    for(const [z,w,d,h] of [[-610.26,44.41,18.43,9.85],[-630,43.58,20.94,9.68]]){
      const x=z<-620?-57.14:-57;
      box(x,h+.043,z,w+.041,.106,d+.045,0x8a8a81);
      for(const s of sides){
        box(x+s*(w/2-.138),h+.235,z,.266,.319,d,ivory);
        box(x,h+.24,z+s*(d/2-.133),w,.327,.216,sand);
      }
      for(let j=-3;j<=3;j++)box(x+j*5.304,h+.105,z,.046,.024,d-.41,steel,0,mat,false);
    }
    // Short service strips stop at the two actual intersections of the dormitory lane.
    paved(-107.91,-536.97,-107.91,-500.11,2.886,0xaa9890);
    paved(-103.8,-543.11,-103.8,-588.11,2.08,0xa17a71);
    paved(-98.19,-536.25,-98.19,-500.37,1.745,0xad9786,.127);
    // The old locker is set back beyond the planted strip. The shorter bank
    // faces the same way at the southern end of the frontage (01 01:35).
    for(const z of [-508.74,-506.36,-503.97]){
      if(!empty(-94.41,z,.98,3.21))continue;
      const c=front(-94.41,z,-PI/2);
      c(0,1.091,0,3.046,1.975,.73,0x294c77);
      c(0,2.353,.139,3.28,.131,1.292,0x3b4144,mat,true);
      for(const s of sides)c(1.427*s,1.271,-.312,.067,2.303,.068,coal);
      for(let j=-3;j<=3;j++){
        c(j*.429,1.121,.373,.404,1.869,.041,j===0?coal:0x3d68a8);
        if(j===0)c(0,1.558,.408,.303,.382,.052,0x132336);
        else for(let k=0;k<5;k++)c(j*.429,.453+k*.297,.401,.392,.021,.025,0x203c61);
      }
      c.hull(0,0,3.047,.751);
      break;
    }
    row(-108.84,-527.53,6,true);row(-108.84,-510.46,5,true);
    for(const z of [-577.2,-567.5,-556.66,-546.13])shrubsAt(-101.87,z,.912,5.16);
    for(const x of [-79.5,-70.1,-47.03,-38.33])shrubsAt(x,-595.17,4.115,.74,.479);
  }
  function artRoute(){
    // 01 03:31–03:59. The 5-by-5 plaque wall, ceiling ribs and return stair exist.
    // Tie the wall into the beam, leave the middle and the east stair approach open.
    const f=front(-142.037,-276.68,PI/2);
    f(0,3.581,-.449,6.133,.514,1.03,rose);
    f(0,.295,-.393,5.77,.23,.971,0x653c36);
    for(const s of sides){
      f(s*2.87,1.881,-.41,.167,3.432,1.089,0x784039);
      box(-137,3.635,-276.41+s*2.93,10.546,.255,.376,ivory,0,mat,false);
    }
    f.hull(0,-.381,5.872,1.258);
    for(const [u,v,w,h,c] of [[1.46,.66,.794,1.931,0xe6bf34],[5.479,.011,.663,1.487,0xa32b27]]){
      f(u,.202,v,w+.132,.097,.476,edge);
      f(u,.243+h*.5,v,w,h,.138,c);
      f(u,.242+h*.854,v+.089,w*.845,.262,.05,0x9f2826);
      for(let i=0;i<4;i++){
        f(u,.369+i*.177,v+.076,w*.874,.153,.038,i%2?0x9b2927:0x3f5478);
        f(u,.374+i*.177,v+.101,w*.658,.031,.026,ivory);
      }
      if(h>1.6){
        f(u,1.284,v+.086,.669,.446,.047,0x488664);
        f(u,1.511,v+.112,.606,.043,.017,0x7eb6a5);
      }
      f.hull(u,v,w+.131,.474);
    }
    // West return and two short ends of the north range. Retain its existing long rear bands.
    const side=front(-163,-281.8,-PI/2);
    for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
      const y=2.134+j*3.564;
      light(side,i*4.73,y,3.011,2.04,0x47555a,3);
      if(j&&i)ac(side,i*4.73+1.11,y-1.421);
    }
    for(const s of sides){
      const end=front(-136.97+16.66*s,-309.515,s*PI/2);
      for(let j=0;j<3;j++){
        light(end,-1.76,2.201+3.548*j,2.87,1.985,tint,3);
        light(end,1.734,2.201+3.548*j,2.231,1.985,0x586970,2);
      }
    }
    // 02 04:42–04:48. Blue-green exhibition print turned towards Zijing West.
    const poster=front(-128.54,-237.449,PI);
    poster(0,5.21,.371,4.997,7.26,.107,0x278990);
    poster(-.1,4.03,.437,4.48,4.228,.052,0x237f7a);
    for(let k=0;k<9;k++)poster((k-4)*.466,3.749+.31*sin(k),.481,.367,1.79+.57*cos(k),.043,
      [0x6baf91,0x308a78,0x57a999,0x2a846f][k%4]);
    poster(0,7.34,.471,3.996,1.509,.042,0x22649b);
    poster.text('美术学院',0,7.667,.501,2.36,.462,'#f0db72');
    poster.text('作品展',0,7.029,.501,2.071,.47,'#eeeacc');
    for(const z of [-228.08,-210.83,-193.58]){
      const b=front(-157.6,z,-PI/2);
      for(let j=0;j<6;j++){
        light(b,1.064,2.091+3.735*j,1.407,1.963,0x4d646a,2);
        if(j&&j%2===0)ac(b,2.578,1.561+3.735*j);
      }
      b(3.872,11.657,.172,.114,23.274,.153,edge);
    }
    const back=front(-129.51,-189.11);
    for(let j=0;j<2;j++)for(let i=-1;i<=1;i++)light(back,4.233*i,2.547+4.294*j,3.276,2.015,0x4d666b,4);
    back(0,9.954,.107,15.106,.174,.434,edge);
    // Brick walk north of the westbound lane, up to the library forecourt.
    paved(-95.61,-259.25,-44.5,-259.25,2.734,0xaa8277,.155);
    for(const s of sides)paved(-95.61,-259.25+s*1.337,-44.5,-259.25+s*1.337,.114,sand,.165);
    for(let i=0;i<22;i++)paved(-94.4+i*2.317,-260.55,-94.4+i*2.317,-257.99,.032,0x907269,.161);
    for(const x of [-92.95,-84.16,-77.76,-65.93,-56.35,-47.94])shrubsAt(x,-261.33,4.265,.861,.588);
    for(const x of [-116.58,-82.32,-51.72])if(empty(x,-257.67,.285,.285)){
      blueLamp(x,-257.67,0);wall(x,-257.67,.206,.207);
    }
    row(-154.54,-242.7,6);row(-151.4,-265.665,5);
  }
  function avenue(){
    // After 02 06:00 the camera has turned EAST. 06:10–06:45 the long pink-pier
    // range of Humanities is on the right, followed by the red projecting entrance.
    Site17.mode=1;
    for(const [x,w] of [[-89.04,20.87],[-44.318,15.598]]){
      const b=front(x,-364.5,PI),n=x<-75?4:3;
      for(let i=0;i<=n;i++)b((i/n-.5)*w,12.498,.224,.413,24.92,.514,0xc49280);
      for(let j=0;j<7;j++){
        const y=2.09+j*3.49;
        b(0,y-1.185,.241,w,.346,.356,ivory);
        b(0,y+1.085,.212,w,.169,.38,0xc1b8b0);
      }
    }
    // Conference hall north, between the corner shafts of the aerial model (#20).
    Site17.mode=2;
    const a=PI+.034918,b=front(9.885,-367.635,a);
    for(const s of sides){
      b(3.241*s,3.725,.412,.947,7.429,.912,0x904537);
      for(const j of [0,1]){
        b(s*1.325,2.068+j*3.423,.341,2.374,2.99,.711,leaf,glass);
        b(s*1.325,2.068+j*3.423,.701,.109,2.972,.089,steel);
      }
      for(let j=0;j<3;j++)b(s*(5.11+j*3.75),4.221,.277,.181,8.129,.486,ivory);
      b(9.827*s,.436,.46,10.644,.716,.922,edge);
      b.hull(9.827*s,.433,10.644,.951);
    }
    b(0,4.012,.586,7.338,.614,1.822,0x733e37);
    b(0,7.527,.928,8.126,1.065,2.833,0xa14c43,mat,true);
    b(0,8.083,.923,8.172,.118,2.895,gray);
    b(0,.325,.802,7.6,.65,1.648,base);
    b.hull(0,.542,7.612,1.054);
    for(let j=0;j<4;j++){
      const h=.675-.136*j;
      b(0,h*.5,1.804+.36*j,7.616,h,.374,sand);
    }
    Site17.mode=0;
    for(const [x,X,z] of [[-100,-74,-370],[-53.87,-27.26,-369.39],[-18.18,35.71,-370.54],[45.22,108.93,-370.59]]){
      paved(x,z,X,z,2.146,0xa28075,.153);
      for(const s of sides)paved(x,z+s*1.031,X,z+s*1.031,.087,edge,.162);
    }
    for(const x of [-98,-95,-40.4,-36.1,-32.904])shrubsAt(x,-367.03,5.147,.876,.712);
    for(const x of [-99.8,-40.3,-5.733,23.2,50.463,67.741,89.236])row(x,-368.663,7);
    for(const x of [-101.75,-76.28,-15.48,29.261,73.14,111.36])if(empty(x,-371.12,.256,.256)){
      blueLamp(x,-371.12,PI);wall(x,-371.12,.23,.23);
    }
  }
  function eastReturn(){
    // 02 17:23–18:23. Blue construction wrap is opposite the material institute.
    // In the campus model there is a narrow gap between #47 and #46. Do not cover
    // either residence or the existing turn by the two zebra crossings.
    const ox=639.36,oz=-233.26,w=15.23,d=10.296;
    block(ox,oz,w,12.33,d,0x467f9e);
    box(ox,12.431,oz,w+.094,.221,d+.117,0x787b75);
    for(const s of sides){
      for(const [x,z,a,span] of [[ox,oz+s*d/2,s>0?0:PI,w],[ox+s*w/2,oz,s*PI/2,d]]){
        const f=front(x,z,a),n=Math.round(span/2.57);
        f(0,1.564,.402,span+.929,3.06,.832,0x3a603b);
        f(0,3.123,.479,span+.952,.105,.871,edge);
        for(let j=0;j<5;j++){
          f(0,4.117+1.828*j,.047,span,1.81,.129,j%2?0x3782ae:0x397da1);
          f(0,4.981+1.828*j,.126,span+.24,.066,.095,0x345f77);
        }
        for(let i=0;i<=n;i++)f((i/n-.5)*span,7.682,.149,.067,9.159,.116,0x497080);
        for(const t of sides){
          f(t*span*.256,1.787,.869,2.478,1.165,.086,0x3699bb);
          for(let j=0;j<4;j++)f(t*span*.256,1.483+j*.224,.923,1.955,.052,.027,0x95d6e4);
        }
      }
      box(ox,12.684,oz+s*(d/2-.108),w,.45,.172,edge,0,mat,false);
      box(ox+s*(w/2-.108),12.684,oz,.174,.45,d,edge,0,mat,false);
    }
    wall(ox,oz,w+1.707,d+1.712);
    paved(647.926,-239.11,647.926,-226.67,2.761,0x9c9790);
    paved(631.11,-226.219,649.231,-226.219,1.903,0x968e85);
    // The red booth and the low two-storey block occupy the yard between #50 and #54.
    // In front of them the modelled road changes heading; use the actual tangent.
    const a=PI-Math.atan2(11.53,13.18),g=front(700.289,-196.16,a);
    g(0,1.545,0,2.326,3.09,2.729,0xb48176,mat,true);
    g.hull(0,0,2.346,2.769);
    g(0,3.072,.123,2.782,.251,3.318,0x765753);
    g(0,.278,.013,2.414,.421,2.764,0x7a726e);
    g(0,1.746,1.385,1.79,1.381,.088,0x567276,glass);
    for(let i=-1;i<=1;i++)g(.829*i,1.748,1.439,.057,1.38,.038,edge);
    for(const y of [1.08,2.217,2.389])g(0,y,1.438,1.813,.058,.084,edge);
    g(-1.178,1.213,-.11,.095,2.395,1.229,0x504847);
    g(-1.233,1.679,-.121,.055,1.262,.979,tint,glass);
    for(const s of sides)g(s*.892,3.215,.123,.073,.059,3.202,edge);
    // Peach grille wall curved down to reveal the four horizontal bars in each bay.
    for(let i=0;i<4;i++){
      const p=-7.73-i*2.581;
      g(p,.403,1.049,2.615,.796,.281,0xbf8377);
      for(let j=-2;j<=2;j++)g(p+j*.497,.862+.169*abs(j),1.044,.505,.169+.338*abs(j),.269,0xc88f85);
      g(p+1.289,1.354,1.045,.293,2.663,.381,0xbb7969);
      g(p+1.289,2.748,1.044,.399,.121,.485,0xcc9b8f);
      for(let j=0;j<4;j++)g(p,1.273+j*.257,1.054,2.445,.043,.068,0x967f78);
    }
    g(-16.76,1.327,1.049,.303,2.65,.386,0xbf8377);
    g.hull(-11.6,1.044,10.616,.396);
    // The pivot is raised, permitting foot traffic into the yard.
    g(-2.36,.619,1.165,.383,1.099,.329,0xe1a82e);
    g(-2.36,1.243,1.161,.403,.178,.358,coal);
    g(-2.359,2.692,1.155,.117,2.935,.081,ivory);
    for(let i=0;i<4;i++)g(-2.359,1.591+i*.701,1.156,.128,.223,.086,0xd98631);
    g.hull(-2.36,1.162,.403,.383);
    const [cx,cz]=g.point(-8.842,-5.02),yw=11.412,yd=4.74;
    const yard=front(cx,cz,a);
    yard(0,3.265,0,yw,6.53,yd,0xc58678,mat,true);
    yard.hull(0,0,yw,yd);
    yard(0,6.546,0,yw+.28,.257,yd+.31,0xa06a5f);
    yard(0,6.698,0,yw-.08,.061,yd-.12,0xa19385);
    for(const s of sides){
      const f=front(...yard.point(0,s*yd/2),s>0?a:PI+a);
      for(let j=0;j<5;j++){
        const u=(j-2)*2.239;
        light(f,u,4.764,1.142,1.607,0x687679,2);
        if(j%2)ac(f,u+.349,3.61);
        f(u,1.442,.034,2.014,2.391,.106,0x605e5c);
        f(u,1.748,.102,1.922,1.584,.053,0x697581,glass);
        f(u,1.741,.145,.067,1.578,.055,edge);
      }
      f(0,2.978,.336,yw+.101,.193,.829,0x9e6e60);
    }
    g(-7.756,.052,-.834,17.853,.128,4.065,0xa2988d);
    // Matching yellow hatch along the existing east-side grey hoarding, outside the lane.
    const theta=-Math.atan2(31.3,43.93),p=front(657.84,-237.22,theta);
    for(let i=0;i<12;i++){
      const k=20.5+2.73*i;
      for(const s of sides)paved(...p.point(k-.92,-4.849+s*.789),...p.point(k+.92,-4.849-s*.789),
        .084,0xd8b66d,.156+s*.003);
    }
    for(const s of sides)paved(...p.point(19.42,-4.849+s*.799),...p.point(51.641,-4.849+s*.799),.09,0xd9b870,.158);
    for(let i=0;i<7;i++)paved(...p.point(14.01+5.66*i,0),...p.point(16.917+5.66*i,0),.089,0xd8b469,.152);
    const warning=front(681.825,-226.305,-Math.atan2(22,29));
    warning(0,1.794,.164,1.891,.778,.168,0x406785);
    warning.text('注意行人',0,1.823,.268,1.547,.377,'#ffe5ab');
    // Carry the warning grid around the kink. The stones are on the shoulder,
    // over 3.8 m outside the centre line and clear of the turning lane.
    g(-12.759,.063,12.754,17.063,.129,2.374,0x85807d);
    for(const s of sides)g(-12.759,.141,12.754+s*.861,16.976,.029,.076,0xd8b879);
    for(let i=0;i<8;i++){
      const u=-5.29-i*2.103;
      for(const s of sides)paved(...g.point(u-.976,12.754+s*.87),...g.point(u+.976,12.754-s*.87),
        .069,0xcba567,.156+s*.003);
      if(i%2===0){
        const [x,z]=g.point(u,12.258);
        if(!empty(x,z,.49,.49))continue;
        disk(x,.189,z,.258,.147,0x88837a);
        instance('ball',x,.427,z,.487,.488,.488,0xbbb9ad,0,0,0,mat,false);
        wall(x,z,.502,.502);
      }
    }
  }
  function southernLoop(){
    // 01 05:51–06:42 the red classroom range is on the left as the camera heads
    // south towards the gate. Leave the route from the pool to each side street open.
    // The rendered asphalt follows x=37 rather than the slightly skewed map trace.
    paved(37,-87.081,37,-23.371,6.64,0x737674,.161);
    for(const s of sides)for(const [z,Z] of [[-87.32,-62.13],[-44.79,-24.27]])
      paved(37+s*3.181,z,37+s*3.181,Z,.087,ivory,.174);
    paved(31.585,-85.77,31.753,-55.32,2.099,0xb6aa98,.14);
    paved(31.753,-50.26,31.915,-24.1,2.084,0xb7aba3,.14);
    row(31.644,-77.732,7,true);row(31.773,-65.271,5,true);row(31.88,-41.86,4,true);
    for(const z of [-81.6,-75.7,-68.79,-40.4,-27.8])shrubsAt(29.881,z,1.341,3.851,.477);
    // West of the gate axis, the red exhibition runs parallel to the narrow walk.
    for(const z of [-11.5,-16.82,-22.14,-27.46,-32.78]){
      const d=3.714;
      if(!empty(-12.787,z,.126,d-.12))continue;
      const b=front(-12.787,z,PI/2);
      b(0,1.324,0,d,1.274,.097,0x993d3c);
      b(0,.734,.051,d,.114,.074,0x763c3c);
      for(const t of sides)b(t*(d/2-.1),1.074,-.017,.086,2.052,.111,steel);
      for(let j=0;j<8;j++)b((j-3.5)*.368,1.375,.072,.273,.137,.043,0xd8b38d);
      b.hull(0,0,d,.14);
    }
    for(const z of [-13.34,-18.12,-22.96,-27.78])shrubsAt(-10.056,z,.628,4.234,.554);
    for(const x of [-29.26,-23.45])row(x,-55.1,4);
    // Portable blue/pink display at the side of First Hall. No post in the stair or ramp.
    for(const x of [8.97,10.41,13.053])if(empty(x,-102.121,2.01,.61)){
      const f=front(x,-102.121);
      f(0,1.519,0,1.98,1.719,.107,0x328fac);
      for(let i=0;i<9;i++){
        const u=(i-4)*.215;
        f(u,.969+.081*sin(i),.059,.208,.41+.16*sin(i),.056,i%2?0xc4748c:0x469abe);
      }
      for(const s of sides){
        f(s*.738,.557,0,.18,.17,.578,coal);
        f(s*.739,.917,-.062,.059,.84,.054,steel);
      }
      for(let j=0;j<3;j++)f(0,1.724+.132*j,.069,1.54-j*.147,.041,.039,ivory);
      f.hull(0,0,2.021,.371);break;
    }
    // The hotel sign and stone already exist. Ground it on a dark stepped planter.
    box(185.993,.198,9.606,10.31,.282,1.471,0x444744);
    box(185.993,.343,9.606,10.055,.112,1.362,0x5a5954,0,mat,false);
    wall(185.993,9.606,10.309,1.478);
    for(const x of [182.213,185.611,188.924])shrubsAt(x,8.431,3.14,.674,.366);
    for(const x of [195.68,200.428])shrubsAt(x,11.231,4.143,.931,.779);
    // Geography. Back curtain wall, third teaching and hotel side returns are in campus6.
    for(const s of sides){
      const b=front(261+35*s,19.93,s*PI/2);
      for(let j=0;j<6;j++){
        const y=2.21+3.72*j;
        b(0,y+1.421,.093,12.83,.381,.274,0xb2c4cc);
        for(const t of sides)light(b,t*2.557,y,2.084,1.933,t>0?0x728085:tint,2);
        if(j>0&&j<5)ac(b,s*3.697,y-.736);
      }
      b(-5.36,11.657,.131,.13,23.187,.147,steel);
      b(0,.411,.068,12.85,.676,.212,base);
    }
    for(const x of [229.012,246.833,251.027,272.09,279.783,292.106])shrubsAt(x,11.746,3.61,.929,.694);
    // Both blank high side returns on #138. Preserve the blue and ochre side strips.
    const hall=front(478.6,-58.995,-.00718);
    for(const s of sides){
      const b=front(...hall.point(-5+s*37.49,-31.97),s*PI/2-.00718);
      for(let j=0;j<4;j++){
        const y=2.412+j*4.123;
        for(const i of [-1,0,1])light(b,i*3.677,y,2.693,1.921,0x536570,3);
        b(0,y+1.307,.175,12.897,.211,.399,s<0?0x516887:0xac745a);
      }
      b(-5.85,9.361,.121,.139,18.513,.126,edge);
      b(0,18.187,.073,12.891,.465,.194,ivory);
      const end=front(...hall.point(-5+s*36.87,-32),s*PI/2-.00718);
      light(end,0,21.03,10.264,2.337,0x48616a,9);
      end(0,22.462,.219,11.261,.154,.483,ivory);
    }
    // The upper glass seen in the interior shot has a white transverse beam.
    const top=front(478.6,-58.995,-.00718);
    top(2.39,7.61,-38.869,12.897,.427,.579,ivory);
    for(let k=0;k<7;k++)top(-3.11+k*1.842,7.309,-38.981,1.41,.061,.109,0xebe6d0,glow);
    // Repeat the rhythm of the street-facing arches on the back of the solid stand,
    // leaving its end stairs and all of the actual arches untouched.
    const stand=front(421.36,39,-PI/2);
    for(let j=0;j<15;j++){
      const u=9.23*(j-7);
      stand(u,3.184,.107,.239,6.192,.311,0x94867a);
      if(j%3===0)stand(u+.354,3.196,.219,.093,6.228,.143,0x576264);
      light(stand,u+1.716,2.347,2.126,1.411,0x596468,3);
      if(j%4!==2)light(stand,u-2.241,2.347,2.528,1.411,0x69777a,3);
      else stand(u-2.24,1.55,.066,2.509,2.874,.145,0x4f5952);
    }
    stand(0,.458,.103,144.45,.753,.233,0x75766f);
    stand(0,3.69,.168,144.45,.204,.416,0xb0a293);
    stand(0,6.5,.124,144.45,.179,.384,ivory);
    for(const z of [-25.17,-17.86,-9.79,8.127,16.36,27.38,35.472,48.458,66.42,82.193,94.4])
      shrubsAt(420.11,z,1.062,4.241,.592);
    // 01 13:19–13:29 and 107. Finish the west stand upper rear and the service paths.
    const west=front(36.28,-490,-PI/2);
    for(let j=-4;j<4;j++){
      const u=(j+.5)*8.37;
      west(u,8.881,.078,7.871,3.341,.17,0x475c68,glass);
      for(let i=0;i<5;i++)west(u+(i-2)*1.48,8.871,.191,.082,3.381,.095,edge);
      west(u,7.117,.176,8.37,.251,.439,0x9f443b);
      west(u,10.65,.159,8.371,.272,.412,sand);
      west(u-4.131,5.861,.184,.203,11.64,.395,ivory);
    }
    paved(33.889,-524.773,33.889,-455.615,2.71,0x99867d,.144);
    paved(33.889,-524.323,42.228,-524.323,1.894,0xaca194,.146);
    paved(33.889,-455.593,42.228,-455.593,1.894,0xaca194,.146);
  }
  function walkToTheatre(){
    // 02 09:47–10:15. Brick lane and short bay planters up to the sculpture.
    paved(194.43,-369.82,194.136,-335.68,2.216,0xa67870,.149);
    for(const s of sides)paved(194.43+s*1.042,-369.82,194.136+s*1.042,-335.68,.135,edge,.162);
    for(const z of [-365.27,-358.92,-351.11,-344.365])shrubsAt(196.058,z,.938,4.177,.743);
    for(let i=0;i<5;i++)paved(192.51,-327.47+i*2.77,196.12,-327.47+i*2.77,.083,ivory,.154);
    paved(194.117,-335.6,194.117,-319.25,2.281,0xa8857b,.157);
    paved(194.117,-319.25,202.761,-318.888,2.25,0xa59486,.161);
    // At the west foot the ascent runs south, curving towards the plaza. Keep the
    // central landing at (289.1,-325.4) clear and keep the ornamental slope untouched.
    paved(289.11,-332.76,289.11,-324.292,3.899,0xb5aea2,.143);
    for(const s of sides){
      paved(289.11+s*1.898,-332.76,289.11+s*1.898,-324.38,.129,edge,.157);
      if(s>0)shrubsAt(291.76,-329.146,.961,4.734,.547);
    }
    row(291.55,-325.52,1,true);
    // Northern brick promenade. Dark tree pits are fitted round existing trunks.
    // Only use recorded roots, not the protected photo-camera points.
    for(const [x,z,r] of keep)if(r===.54&&x>354&&x<597&&abs(z+282.57+.085*(x-394))<2.22){
      box(x,.083,z,1.323,.184,1.343,0x866e5e,.085,mat,false);
      box(x,.167,z,1.108,.031,1.137,0x69503b,.085,mat,false);
      for(const s of sides)beam([x,.369,z],[x+s*.457,.192,z+s*.261],.097,0x6e5840,'cone');
    }
    for(const x of [361.88,376.29,391.26,407.14,444.56,460.93,475.25,506.31,522.7,536.844,553.88,574.125]){
      const z=-286.177-.085*(x-394);
      shrubsAt(x,z,4.82,.913,.571);
    }
  }
  try{
    residence();artRoute();avenue();eastReturn();southernLoop();walkToTheatre();
  }finally{seed=previous}
}


;

'use strict';
// User footage 142939. Each UV patch samples only the corresponding physical
// surface. Coordinates below refer to the 450 x 800 reference sheets. The
// original aspect ratio is preserved in the 1080 x 1920 offline textures.
function alleySixth(){
  streetCar(-165.66,-379.27,PI/2,0x436083);
  // A shaded turning apron outside both metal doors. Stop the white edge
  // at the junction. It does not cross the other lane or reach the treads.
  const lane=(x,z,X,Z,w,y)=>{
    box((x+X)/2,y-.047,(z+Z)/2,w,.094,hypot(X-x,Z-z)+.04,0x545658,Math.atan2(X-x,Z-z),asphalt,false);
    disk(x,y-.034,z,w/2,.064,0x545658,w/2,asphalt);
    avenues.push([x,z,X,Z,w]);
  };
  lane(348.31,-47.55,348.31,-42.25,2.66,.123);
  lane(348.34,-46.83,343.19,-47.38,2.19,.128);
  lane(349.29,-38.33,359.64,-38.33,2.46,.134);
  lane(345.03,-38.96,348.71,-40.67,2.54,.143);
  path(344.99,-46.06,347.01,-45.83,.089,0xe9e4d6,.144,.012);
  path(347.01,-45.83,347.01,-43.98,.089,0xe9e4d6,.144,.012);
  path(349.68,-39.396,359.68,-39.396,.081,0xe1dacd,.148,.006);
  for(let j=0;j<13;j++){
    const a=2.38*j;
    instance('rock',346.62+.44*cos(a),.202,-45.57+j*.214,.41,.26,.56,0x5d7238,.27,a,.1,mat,false);
  }
  // Return edges on the upper path and the utility-room condensation drain.
  for(const z of [-40.5,-46.98])disk(350.67,2.202,z,.052,4.26,0x95968d);
  beam([354.18,2.717,-39.912],[353.09,2.73,-40.29],.053,0xe5ddd0);
  beam([353.09,2.73,-40.29],[353.07,3.62,-40.32],.046,0xeee2d7);
  const turn=PI+.55;
  function pt(u,y,v){return [364.335-cos(.55)*u-sin(.55)*v,y,-6.315+sin(.55)*u-cos(.55)*v]}
  // A low grass retaining edge and the weathered ends of the two gutters.
  for(let i=0;i<15;i++){
    const v=23.245+i*.81,u=6.88-.108*max(0,i-8);
    const height=1.064+.109*sin(i*.39);
    box(...pt(u,height*.5,v),.354,height,.843,0x6b6759,turn,mat,false);
    box(...pt(u,height+.034,v),.413,.081,.832,0x989081,turn,mat,false);
    for(let k=0;k<3;k++){
      box(...pt(u+.18,.189+.289*k,v+.084*cos(i)),.025,.191+.061*sin(i+k),.643,k===0?0x706c62:0x888379,turn,mat,false);
    }
    for(let k=0;k<4;k++){
      instance('rock',...pt(u-.45-k*.42,height-.12-k*.18,v),.97,.467,.99,
        [0x63773b,0x788641,0x637d3c,0x627639][(i+k)%4],0,i,.03,mat,false);
    }
  }
  for(const [u,v] of [[2.82,36.44],[-2.55,20.72]]){
    const [x,,z]=pt(u,0,v);
    disk(x,2.76,z,.057,5.49,0x3b85a3);
    disk(x,.778,z,.104,1.55,0x226295);
    beam([x,5.47,z],[x+.86,5.49,z],.072,0xdfede4);
    box(x+.83,5.444,z,.51,.107,.19,0xd7e4dc);
    wall(x,z,.16,.16);
  }
  for(let j=0;j<36;j++){
    const u=j%2===0?-1:1,v=11.45+j*.462;
    for(let k=0;k<3;k++){
      const a=1.392+.099*sin(j*2+k)+k*.185,y=.14+1.12*clamp((v-11)/14);
      instance('tile',...pt(u*a,y+.052,v+.12*k),.418,.277,1,0x71904a,-.31,k+j*2.4,-.05,sprays[0],false);
    }
  }
}

;

'use strict';
const roads7=[
["西门 · 玉兰西路",9,9.4,[[-153.32,-378.52,2.67],[-153.32,-373.12,2.67],[-142,-373.2],[-110,-373.18],[144,-374.61],[185,-375.56,6],[187.94,-314.19,6],[-106.25,-314.57,5],[-106.25,-378.51,5]]],
["文科楼 · 北区林荫道",10,10.6,[[189,-376.17],[304,-385.94],[543,-392.8],[666.91,-395.38,7],[666.82,-378.03,4],[650.97,-361.4,5],[651.28,-333.92],[652.4,-309.4,5],[640.4,-299.12],[546.2,-287.74],[217,-259.46,4],[205.43,-261.32,3],[193.31,-269,5]]],
["华师大厦 · 砺儒楼",8,9.2,[[36,-93.41,6],[107.14,-93.36,6],[107.14,-175.89,5],[200.15,-175.73,5],[200.97,-93.74,5],[202.41,-5.55,6],[39.6,-2.59,6]]],
["南门 · 数科院",4,8.1,[[-114.7,-93.5,5],[-39.54,-93.92,6],[-38.98,-0.94,6],[-115.85,-17.34,6],[-122.58,-20.47,4],[-123.12,-67.64]]],
["东区 · 荷塘",5,9.5,[[656.02,-311,5],[668,-319.62],[706.3,-327.48],[853.9,-333.65,6],[852.11,-427.68,6],[847.57,-427.34],[820,-412.82],[784,-401.48],[745.88,-395.25],[670.43,-394.44,6],[670.18,-376.78,5],[655.08,-360.51,5],[655.26,-334.25]]],
["东区 · 教师村",5,10.4,[[848.94,-465.28,5],[851,-434.28,5],[1032.66,-438.95,7],[1045.86,-540.48,7],[845.38,-540.42,6]]],
["材料所 · 体育馆 · 沁园",11,8.7,[[658.38,-237.65,4],[680,-222.1,6],[695.83,-214.87,4.5],[704.21,-208,3.5],[715,-193,3],[720,-190.4,4],[747,-188.6],[780,-187.62],[800.2,-182.45,4],[813.9,-167.08,4],[817.3,-154.53,5],[754.04,-108.99,6],[635,-109.63],[416.56,-106.21,6],[407.45,-208.23,5],[552.75,-221.02,5],[550,-245,5],[545.21,-263,6],[544.7,-284.09,6],[642.12,-295.62,5],[655.2,-299.7,3.5],[655.27,-278],[658.1,-250]]]
];
// Horizontal campus coordinates. Rounded corners with continuous tangents.
// Samples are reparameterised by travelled distance, including the closing bend.
function circuit7([name,count,speed,p]){
  const knots=[],seg=[],samples=[];
  let length=0;
  for(let i=0;i<p.length;i++){
    const [x,z,r=6]=p[i],vec=([a,b])=>[a-x,b-z],l=vec(p[(i+p.length-1)%p.length]),m=vec(p[(i+1)%p.length]);
    const v=hypot(...l),w=hypot(...m),k=min(r,v*.495,w*.495);
    knots.push([[x+l[0]*k/v,z+l[1]*k/v],[x,z],[x+m[0]*k/w,z+m[1]*k/w]]);
  }
  function add(a,b,d,curve){
    const n=curve?max(8,Math.ceil(4*(hypot(b[0]-a[0],b[1]-a[1])+hypot(d[0]-b[0],d[1]-b[1])))):1;
    for(let j=0;j<n;j++){
      const t=j/n,s=1-t;
      const f=i=>s*s*a[i]+2*s*t*b[i]+t*t*d[i];
      seg.push([f(0),f(1)]);
    }
  }
  for(let j=0;j<p.length;j++){
    const [a,b,c]=knots[j],d=knots[(j+1)%p.length][0];
    add(a,b,c,true);add(c,c,d,false);
  }
  for(let i=0;i<seg.length;i++){
    const [x,z]=seg[i],[u,v]=seg[(i+1)%seg.length];
    const d=hypot(u-x,v-z);
    seg[i].push(length,d);
    length+=d;
  }
  const n=Math.ceil(length*4),step=length/n;
  for(let k=0,j=0;k<n;k++){
    const s=k*step;
    while(j+1<seg.length&&seg[j+1][2]<=s)j++;
    const [x,z,l,d]=seg[j],[u,v]=seg[(j+1)%seg.length],t=(s-l)/d;
    samples.push({x:mix(x,u,t),z:mix(z,v,t)});
  }
  const get=k=>samples[(k+n)%n];
  for(let i=0;i<n;i++){
    const a=get(i-3),b=get(i+3);
    samples[i].h=Math.atan2(b.x-a.x,a.z-b.z);
  }
  for(let i=0;i<n;i++){
    const d=get(i+5).h-get(i-5).h,curve=Math.atan2(sin(d),cos(d))/(10*step);
    samples[i].wheel=clamp(curve*2.85,-.58,.58);
    samples[i].limit=min(speed,sqrt(2.85/max(.001,abs(curve))));
  }
  for(let k=2*n-1;k>=0;k--){
    const s=get(k%n),v=get((k+1)%n);
    s.limit=min(s.limit,sqrt(v.limit*v.limit+6.8*step));
  }
  function position(t,out={}){
    const u=(t%length+length)%length/step,i=floor(u)%n,m=u-floor(u),a=get(i),b=get(i+1);
    out.x=mix(a.x,b.x,m);out.z=mix(a.z,b.z,m);
    let d=b.h-a.h;if(abs(d)>PI)d-=Math.sign(d)*PI*2;
    out.h=a.h+d*m;out.wheel=mix(a.wheel,b.wheel,m);out.limit=mix(a.limit,b.limit,m);
    return out;
  }
  return {samples,speed,name,count,step,length,position};
}

;

'use strict';
// 029 · 037 · 067 · 094. The four meshes follow the original survey grid.
// Preserve the old route and its clearances; supplemental poses live in teach.json.
function teachSeventh(){
  const keep=seed;seed=713337;
  try{
    const S=PI/2,white=0xd8d7ca,silver=0x85887e,graph=0x373a3b;
    const b=(x,y,z,w,h,d,c,a=0)=>box(x,y,z,w,h,d,c,a,mat,false);
    const decal=(x,y,z,w,h,a,m,c=0xffffff)=>instance('tile',x,y,z,w,h,1,c,0,a,0,m,false);
    const paving=(x,z,w,d,y,m,c=0xffffff,a=0)=>instance('tile',x,y,z,w,d,1,c,-S,a,0,m,false);
    const material=(w,h,fn)=>new T.MeshLambertMaterial({map:texture(w,h,fn)});
    const clear=(x,z,w,d)=>!inHouse(x,z,.19)&&
      !solids.some(([l,t,r,B])=>x+w*.5>l&&x-w*.5<r&&z+d*.5>t&&z-d*.5<B)&&
      !fieldFrames.some(([,,X,Z])=>abs(x-X)<w*.5+1&&abs(z-Z)<d*.5+1)&&
      !fieldViews.some(({pose:[X,,Z]})=>abs(x-X)<w*.5+.66&&abs(z-Z)<d*.5+.66);
    function grain(g,W,H,n,tints,size=2.4){
      for(let j=0;j<n;j++){
        const x=rand(0,W),y=rand(0,H);
        g.fillStyle=pick(tints);g.beginPath();
        g.ellipse(x,y,rand(.41,size),rand(.26,size*.73),rand(-1,1),0,TAU);
        g.fill();
      }
    }
    function wash(g,W,H,c='#7e745f'){
      g.fillStyle=c;g.fillRect(0,0,W,H);
      grain(g,W,H,260,['#19201a0d','#4b452615','#cabba321','#dbdacc25'],31);
      grain(g,W,H,8210,['#29201a40','#3a403826','#c9bca745','#dcdbd449']);
    }
    const dirt=material(384,384,(g,W,H)=>{
      wash(g,W,H,'#67533c');
      grain(g,W,H,760,['#a9845149','#514e2f8b','#47472caf','#8e693e8c'],10);
    });
    const lawn=material(384,384,(g,W,H)=>{
      wash(g,W,H,'#707240');
      for(let i=0;i<13541;i++){
        const x=rand(0,W),y=rand(0,H);
        g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-3,3),y+rand(1,6));
        g.strokeStyle=pick(['#aa9e5684','#39462596','#aaa16c94','#44462eaf']);g.lineWidth=1.45;g.stroke();
      }
    });
    const ceramic=material(256,256,(g,W,H)=>{
      g.fillStyle='#8d8b83';g.fillRect(0,0,W,H);
      for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){
        g.fillStyle=pick(['#dcdbd4','#e8e6de','#d4d1ca','#e3e2dc']);
        g.fillRect(x+1,y+1,14.8,14.8);
      }
      const f=g.createLinearGradient(0,0,0,H);
      f.addColorStop(0,'#9186744c');f.addColorStop(.09,'#91867400');f.addColorStop(.75,'#6d665b00');
      f.addColorStop(.76,'#6d665b45');f.addColorStop(1,'#4c45396d');g.fillStyle=f;g.fillRect(0,0,W,H);
    });
    // Both sides of the gate show a worn inspection strip. One repeated cover has
    // paired lift holes. Its edge is after the arch, not on the traffic lane.
    const slab=material(384,384,(g,W,H)=>{
      wash(g,W,H,'#a09a8f');
      g.fillStyle='#494138';g.fillRect(0,0,3,H);g.fillRect(0,0,W,3);
      for(let j=0;j<4;j++){
        let x=j*127,y=30;g.beginPath();g.moveTo(x,y);
        for(let k=0;k<39;k++){x+=rand(-11,10);y+=rand(-4,10);g.lineTo(x,y)}
        g.strokeStyle='#362b2391';g.lineWidth=1.02;g.stroke();
      }
    });
    const lids=material(512,112,(g,W,H)=>{
      wash(g,W,H,'#8b7f73');
      for(let k=0;k<4;k++){
        g.strokeStyle='#473f39';g.lineWidth=2;g.strokeRect(k*128+1,1,126,110);
        for(let j=0;j<2;j++){
          g.fillStyle='#322c25';g.fillRect(k*128+57,24+j*61,11,5);
          g.fillStyle='#dfcfbd';g.fillRect(k*128+57,29+j*61,11,2);
        }
      }
    });
    const mottled=material(384,160,(g,W,H)=>{
      wash(g,W,H,'#6d6b63');
      for(let j=0;j<145;j++){
        g.fillStyle=pick(['#292c24a3','#564d3c64','#68623987']);
        g.fillRect(rand(0,W),0,rand(.8,6.3),rand(5,49));
      }
      for(let x=0;x<W;x+=91){g.fillStyle='#454237';g.fillRect(x,0,1.5,151)}
    });
    function root(x,z,r,h=.14){
      for(let j=0;j<8;j++){
        const a=j*.782+rand(-.19,.18),u=cos(a),v=sin(a),t=rand(.67,1.06)*r;
        beam([x+.145*u,h+.657,z+.145*v],[x+.49*t*u,h+.119,z+.49*t*v],.18,0xdedbce);
        beam([x+.49*t*u,h+.119,z+.49*t*v],[x+t*u,h+.011,z+t*v],.117,0xcfcabc);
      }
    }
    function banyan(x,z,h,r=.47,crown=3.2){
      if(!clear(x,z,r+.21,r+.21))return;
      const dx=rand(-.251,.25);
      pith(x,z,dx,h,r,crown);
      root(x,z,1.03);
      shade(x,z,5.81,4.76,.42,.174);
      markAirspace(x-crown-1,z-crown-1,x+crown+1,z+crown+1,h+1.8);
      wall(x,z,r*1.23,r*1.23);
    }
    // Open-spreading boughs let the podium and pipes stay visible between tree crowns.
    function pith(x,z,dx,h,r,crown){
      branch(x,0,z,x+dx,h*.64,z-.12,r*1.54);
      beam([x,.07,z],[x+.18*dx,1.28,z-.026],r*1.537,r>.22?0xd9d6c9:0x356555);
      for(let i=0;i<9;i++){
        const a=2.4*i+x,t=i/9,R=crown*(1-t*.76),u=x+dx+cos(a)*R,v=z-.129+sin(a)*R*.72;
        const y=h*(.688+.287*t),ax=mix(x,u,.58),az=mix(z,v,.58);
        branch(x+dx*.56,h*(.37+.113*t),z-.067,ax,y-1.47,az,r*.72);
        branch(ax,y-1.47,az,u,y,v,r*.33);
        const oldTree=r>.22;
        if(oldTree)instance('rock',u,y+.22,v,h*.107,h*.123,h*.108,pick([0x557036,0x405c32,0x5a7032]),0,a,0,mat,false);
        for(let j=0;j<4;j++){
          const q=j*1.57,reach=oldTree?.774:.296,scale=oldTree?.379:.222;
          instance('tile',u+reach*cos(q),y+reach*.61*sin(a+q),v+reach*sin(q),h*scale,h*scale*.86,1,pick(foliage),-1.127+j*.576,a+q,.4,sprays[0],j===3);
        }
      }
    }

    function sideGate(){
      // 142534 01:35–01:40 and 144543 00:00. Real tile joints on the two
      // projecting piers; stop the folded gates at their old collision lines.
      for(const s of sides){
        const z=-49.7+1.534*s;
        b(132.528,1.599,z,.353,3.193,.278,0xccc8bf);
        decal(132.711,1.62,z,.281,3.077,S,ceramic);
        for(let k=0;k<2;k++){
          const Z=z+s*(1.302+k*2.238);
          decal(132.665,1.371,Z,2.239,2.537,S,ceramic);
          b(132.528,2.664,Z,.295,.063,2.239,0x9a9b92);
        }
        beam([132.523,2.855,z],[132.523,2.666,z+1.16*s],.051,0x88877a);
        for(const y of [.581,1.779,2.613]){
          b(132.704,y,z-s*.118,.147,.128,.102,0x79604a);
          disk(132.697,y,z-s*.166,.052,.243,0x755333);
        }
        for(let k=0;k<5;k++)b(132.745+k*.324,.7,-49.7+1.443*s,.264,.756,.037,0xbcbcb3);
      }
      // Subtle upturned tie above the open leaves. Keep the full old 2.77 m clearance.
      for(let j=0;j<8;j++){
        const point=k=>[132.58,3.163+.089*sin(k*PI/8),-51.234+k*.3835];
        beam(point(j),point(j+1),.057,0xb7b49c);
      }
      markAirspace(132.332,-51.404,132.762,-47.989,3.295);
      for(let k=0;k<5;k++){
        const x=124.393+2.862*k;
        paving(x,-49.697,2.86,2.531,.226,slab,k%2?0xe0dbd4:0xece8df);
      }
      for(let k=0;k<3;k++)paving(127.747+k*3.96,-49.786,3.958,.875,.231,lids);
      paving(135.89,-48.657,4.599,.573,.229,lids,0xd6d3ce);
      b(132.454,.241,-49.7,.112,.027,2.766,0x675847);
      // Layered grey ducts lie on the back wall of the U-shaped block.
      for(const y of [1.167,1.681]){
        beam([71.467,y,-64.297],[71.467,y,-42.841],.277,0x85847b);
        for(let i=0;i<10;i++){
          const z=-63.92+i*2.291;
          beam([71.467,y,z-.055],[71.467,y,z+.055],.316,0x555758);
          b(71.217,y-.182,z,.659,.072,.144,0x565550);
        }
      }
      for(const z of [-63.534,-53.257,-45.975]){
        disk(71.663,5.843,z,.178,8.69,0x7e8179);
        markAirspace(70.856,z-.17,71.94,z+.17,10.4);
        for(let j=0;j<4;j++)disk(71.663,2.014+2.674*j,z,.214,.151,0x595851);
        beam([71.663,1.668,z],[71.379,1.67,z],.289,0x777a70);
        beam([71.663,10.17,z],[70.894,10.17,z],.354,0x777a70);
      }
      // Sideward view through the gate retains the west street and its bollards.
      for(const [x,z] of [[125.552,-53.09],[124.797,-52.896],[123.819,-52.391],[124.017,-46.035]]){
        banyan(x,z,12.11,.353,2.43);
      }
      for(let j=0;j<4;j++){
        const x=124.647+j*.957;
        if(clear(x,-47.591,.661,1.41)){
          ebike(x,-47.591,1.39+rand(-.067,.067),j===1?0x48a49b:0x2585c4);
          wall(x,-47.591,.651,1.36);
        }
      }
    }
    function hotel(){
      // 142939 01:02–01:26. Brick strip, white tree bases, cropped tree, service
      // cabinet, railing, warm stone and split windows in that order.
      const sand=material(512,224,(g,W,H)=>{
        g.fillStyle='#c5ae99';g.fillRect(0,0,W,H);
        grain(g,W,H,11000,['#bba38f78','#ebdccd71','#92817454'],1.95);
        for(let y=0;y<H;y+=56){
          g.fillStyle='#877868';g.fillRect(0,y,W,1.1);
          for(let x=(y/56%2)*59;x<W;x+=121)g.fillRect(x,y,1,56);
        }
      });
      const brick=material(384,256,(g,W,H)=>{
        g.fillStyle='#635042';g.fillRect(0,0,W,H);
        for(let j=0;j<16;j++)for(let i=-1;i<12;i++){
          g.fillStyle=pick(['#905b50','#9d6456','#a06a5c','#a57360','#8a6153']);
          g.fillRect(i*32+(j%2)*16,j*16,31,15);
        }
        grain(g,W,H,2640,['#c5b6944a','#3e31213c']);
      });
      for(let i=0;i<7;i++)paving(141.937+i*3.343,6.833,3.34,3.54,.149,brick);
      for(let j=0;j<4;j++){
        const x=150.76+j*2.561;
        b(x,.388,10.263,2.563,.757,.381,0x737369);
        decal(x,.437,10.062,2.561,.621,PI,mottled);
        b(x,.801,10.253,2.569,.095,.445,0x9f9b8b);
      }
      wall(154.6015,10.263,10.257,.388);
      for(const x of [152.469,157.65]){
        for(const y of [.778,3.826,7.471]){
          b(x,y,23.466,5.199,1.312,1.457,0xc6af9b);
          decal(x,y,22.729,5.19,1.31,PI,sand);
        }
        for(const y of [2.289,5.678]){
          b(x,y,23.512,4.534,1.812,1.304,0x293134);
          for(let k=0;k<=4;k++){
            b(x-2.245+k*1.123,y,22.822,.064,1.835,.127,0x888d89);
            if(k<4)b(x-1.684+1.123*k,y+.551,22.788,1.117,.059,.129,0xa8aaa6);
          }
        }
      }
      for(let j=0;j<3;j++){
        const x=149.878+j*5.181;
        b(x,4.051,23.382,.754,7.992,1.623,0xbfa794);
        decal(x,4.05,22.561,.747,7.925,PI,sand);
      }
      // Keep the west parking row and hotel driveway unobstructed.
      for(let i=0;i<3;i++){
        const x=151.206+i*3.465;
        b(x,2.232,22.203,3.47,.077,.108,0x64645b);
        b(x,1.009,22.203,3.47,.096,.108,0x73746d);
        b(x-1.73,1.174,22.203,.129,2.258,.127,0x5b5c57);
        for(let k=0;k<14;k++)b(x-1.614+k*.249,1.614,22.203,.035,1.217,.041,0x85857c);
      }
      wall(155.051,23.162,11.161,2.016);
      markAirspace(149.47,22.52,160.64,24.17,8.13);
      for(const [x,z,h] of [[143.415,7.974,12.278],[149.031,6.455,13.204],[156.682,6.55,14.425]])banyan(x,z,h,.496,4.225);
      if(clear(159.82,7.78,.6,.6)){
        branch(159.82,.122,7.78,159.626,5.952,7.606,.522);
        branch(159.671,4.286,7.649,160.435,5.591,7.757,.278);
        beam([159.82,0,7.78],[159.784,1.31,7.754],.556,white);
        root(159.82,7.78,1.22);wall(159.82,7.78,.543,.544);
        markAirspace(159.47,7.451,160.547,8.058,6.037);
      }
      const x=154.181,z=6.253;
      if(clear(x,z,2.252,.795)){
        b(x,1.209,z,2.208,2.153,.768,0x514f47);
        b(x,2.314,z,2.31,.114,.875,0x48483f);
        b(x,.22,z,2.381,.233,.878,0x7a7970);
        for(const s of sides){
          b(x+.524*s,1.184,z-.392,1.011,1.854,.031,0x605e55);
          b(x+.184*s,1.225,z-.436,.049,.317,.048,0x383836);
          for(let j=0;j<9;j++)b(x+.54*s,.416+j*.047,z-.421,.688,.013,.017,0x4a4841);
          b(x+.623*s,1.397,z-.423,.227,.112,.018,s>0?0x587d91:0x8e573d);
        }
        wall(x,z,2.354,.842);
      }
      const pole=151.911;
      if(clear(pole,5.513,.185,.185)){
        disk(pole,2.61,5.513,.056,5.037,0x266b9c);
        beam([pole,5.12,5.513],[pole,5.414,4.295],.059,0xb7b9b9);
        b(pole,5.379,4.225,.262,.079,.822,iron);
        for(const s of sides)b(pole+.261*s,3.163,5.546,.408,1.013,.055,0x5c86a1);
        wall(pole,5.513,.154,.154);
        markAirspace(pole-.472,3.79,pole+.472,5.62,5.49);
      }
      for(let i=0;i<9;i++){
        const x=155.197+.776*i,z=i%2?9.121:9.04;
        if(!clear(x,z,.722,1.553))continue;
        ebike(x,z,1.531+rand(-.036,.101),[0xe9b431,0xf5cc27,0x43a89e,0x3b484e][i%4]);
        wall(x,z,.692,1.533);
      }
    }
    function liru(){
      // 142939 06:07–06:37: recessed east service gallery, blind high wall
      // with vertical seams, framed corner and open return along the wing.
      const warm=0xe6e2da;
      markAirspace(284.25,-150.998,291.891,-138.168,18.976);
      markAirspace(288.926,-154.437,291.837,-150.998,5.683);
      b(290.223,6.492,-144.554,3.242,.37,12.57,warm);
      b(290.157,18.66,-144.641,3.384,.536,12.706,warm);
      b(291.326,12.581,-147.318,.723,11.852,7.106,0xdeddd4);
      for(let j=0;j<=8;j++)b(291.699,12.581,-150.734+j*.867,.031,11.839,.026,0xbcb7ae);
      for(let j=0;j<3;j++){
        const z=-138.469-2.61*j;
        b(291.551,12.562,z,.386,11.97,.319,warm);
        b(290.307,12.562,z,1.919,11.851,.158,0xc9c7c0);
      }
      for(let i=0;i<3;i++){
        const y=6.612+4.01*i;
        b(290.447,y,-141.151,2.593,.258,5.482,warm);
        for(let k=0;k<2;k++){
          b(290.322,y+1.049,-141.13+k*2.511,.648,1.917,.166,0xd6d3ca);
          b(290.763,y+2.813,-141.3+k*2.658,2.034,.224,.14,warm);
        }
      }
      for(let j=0;j<7;j++){
        b(290.384,6.301,-138.544-j*1.67,2.778,.023,.031,0xb4b2ab);
        b(290.376,18.375,-138.442-j*1.701,2.819,.021,.026,0x99998f);
      }
      b(291.447,12.489,-138.438,.52,12.171,.411,warm);
      b(290.041,12.489,-138.445,.286,12.171,.334,warm);
      for(let j=0;j<=3;j++){
        b(287.901,6.602+3.967*j,-138.578,7.122,.273,.387,warm);
        b(287.838,6.434+3.967*j,-138.769,7.139,.076,.499,0xd1d0c9);
      }
      // The return slab above the door and its posts terminate inside
      // the planting strip. Keep the access walk on x=295 free.
      b(290.333,3.697,-147.25,2.634,.291,14.351,0xc7c6bd);
      b(291.246,4.652,-147.237,.812,1.879,14.287,warm);
      b(291.626,5.621,-147.239,.174,.113,14.33,0xbbbbb2);
      for(let k=0;k<=12;k++)b(291.661,4.657,-140.173-1.173*k,.021,1.88,.023,0xb2b1ac);
      for(const z of [-141.049,-147.56,-154.1]){
        if(!clear(290.747,z,.492,.52))continue;
        b(290.747,1.842,z,.452,3.67,.47,0xb5b5ae);
        wall(290.747,z,.452,.471);
      }
      for(let i=0;i<5;i++){
        const z=-137.271-4.023*i;
        paving(297.131,z,2.907,4.02,.163,lawn,i%2?0xfff6dc:0xf8e7d3);
      }
      for(const [x,z,h] of [[294.89,-134.221,4.573],[297.65,-141.512,6.24],[297.46,-148.485,5.771]]){
        if(!clear(x,z,1.791,1.692))continue;
        pith(x,z,.115,h,.105,1.218);wall(x,z,.237,.247);
        markAirspace(x-2,z-2,x+2,z+2,h+1.27);
        for(let k=0;k<3;k++){
          const a=k*TAU/3+.339;
          beam([x+.817*cos(a),.17,z+.817*sin(a)],[x,1.766,z],.051,0x236756);
        }
        disk(x,1.711,z,.109,.22,0x2a5b52);
        paving(x,z,1.113,1.084,.172,dirt);
      }
      for(const z of [-137.899,-145.281]){
        const x=298.177;
        if(!clear(x,z,.29,.29))continue;
        disk(x,1.96,z,.061,3.919,graph);
        disk(x,3.978,z,.317,.103,0xa6a39e);
        disk(x,3.931,z,.26,.044,0xeadcb1);
        wall(x,z,.169,.167);
        markAirspace(x-.32,z-.32,x+.32,z+.32,4.036);
      }
    }
    function crossing(){
      // 142939 11:38–11:58. Two bands of steel before the crossing, tree
      // island, blue temporary direction sign and the backs of two grey signs.
      // The left hand construction fence is retained at its surveyed boundary.
      const metal=material(160,512,(g,W,H)=>{
        wash(g,W,H,'#858582');
        for(let j=0;j<6;j++){
          const y=H*j/6;
          g.fillStyle='#464849';g.fillRect(0,y,W,2);
          for(const x of [9,W-11])for(let k=0;k<2;k++){
            g.fillStyle='#434641';g.fillRect(x,y+10+k*59,4,4);
          }
        }
        for(let j=0;j<84;j++){
          g.strokeStyle=j%4?'#37393946':'#b8b1a078';g.beginPath();
          const v=rand(0,H);g.moveTo(0,v);g.lineTo(rand(18,146),v+rand(-5,4));g.stroke();
        }
      });
      paving(486.373,-167.099,1.203,6.605,.141,metal,0xe7e3dd,.059);
      for(const s of sides)b(486.363+s*.613,.133,-167.099-.037*s,.041,.039,6.705,0x5f5148,.059);
      for(const [x,z] of [[486.87,-174.56],[478.34,-172.95],[498.76,-173.02],[498.02,-165.87]]){
        root(x,z,1.278,.155);
        paving(x,z,2.352,2.196,.162,dirt,0xc5c5c5);
        for(let j=0;j<21;j++){
          const a=j*2.4,L=rand(.62,1.31);
          instance('rock',x+L*cos(a),.168,z+L*sin(a),.097,.017,.164,pick([0x907a53,0x55422c,0x666838]),0,a,0,mat,false);
        }
      }
      // Kerb follows the inside radius of the turn. Keep the old lane clear.
      const curb=(t)=>[485.441+3.027*cos(t),-174.448+3.027*sin(t)];
      for(let k=0;k<18;k++){
        const [x,z]=curb(k*PI/36),[u,v]=curb((k+1)*PI/36);
        b((x+u)/2,.15,(z+v)/2,.206,.172,hypot(x-u,z-v)-.007,0xaaa394,Math.atan2(u-x,v-z));
        path(x+.283*cos(k*PI/36),z+.283*sin(k*PI/36),u+.283*cos((k+1)*PI/36),v+.283*sin((k+1)*PI/36),.081,0xdacdb4,.115,.013);
      }
      disk(486.604,.036,-173.49,1.552,.226,0x645441,1.648);
      const x=487.349,z=-172.62;
      b(x,.686,z,.869,.885,.061,0x3c73a1,.706);
      for(let i=0;i<6;i++){
        const t=i*.115-.287;
        b(x+t*.761+.025,.956,z-t*.649+.029,.079,.058,.018,0xb7d2cf,.706);
      }
      b(x,1.116,z,.876,.056,.062,0xb2c4c8,.706);
      for(const s of sides)beam([x+s*.331,.184,z-s*.281],[x+s*.331,1.142,z-s*.281],.049,0x696d69);
      sign('←',x+.034,.696,z+.045,.619,.427,'#f4f1d8','Arial',.706);
      wall(x,z,.735,.674);
      for(const [u,v] of [[485.155,-171.979],[497.754,-171.163]]){
        if(!clear(u,v,.153,.153))continue;
        disk(u,2.934,v,.067,5.858,0x908f89);
        b(u,5.726,v,2.213,.777,.079,0x898984,.184);
        for(const h of [5.487,5.947])b(u, h,v+.064,2.132,.043,.067,0xb4b5ae,.184);
        wall(u,v,.167,.167);
        markAirspace(u-1.14,v-.26,u+1.14,v+.26,6.13);
      }
      // Along the service turn, blue cones remain on the shoulder.
      for(const [u,v] of [[484.002,-171.047],[487.46,-171.497],[498.088,-175.096],[498.13,-178.993]]){
        if(!clear(u,v,.344,.344))continue;
        b(u,.13,v,.389,.076,.389,0x555855);
        instance('cone',u,.397,v,.294,.489,.294,0x477599,0,0,0,mat,false);
        disk(u,.32,v,.124,.076,white);
        disk(u,.517,v,.081,.076,white);
        wall(u,v,.354,.354);
      }
    }
    sideGate();hotel();liru();crossing();
  }finally{seed=keep}
}

;

'use strict';
// Route 160722. Blended into existing geometry before the instance batches
// are finalised. Coordinates in metres. Never offset the surveyed camera nodes.
function lakeSeventh(){
  const saved=seed;seed=16072207;
  const stone=0x999589,gray=0x6f726d,silver=0xb6b8b1,cream=0xd9d8ce,
    charcoal=0x373c3e,terra=0xa96e62,leaf=0x527136,blue=0x277494;
  function frame(x,z,a){
    const c=cos(a),s=sin(a),at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const pt=(u,h,v)=>[x+c*u+s*v,h,z-s*u+c*v];
    const put=(u,h,v,w,t,d,C,shadow=false,m=mat)=>box(...pt(u,h,v),w,t,d,C,a,m,shadow);
    return {a,at,pt,put};
  }
  function side(id,k){
    const row=geo.forms[id].outer,[x,z]=row[k],[X,Z]=row[(k+1)%row.length];
    return frame((x+X)*.5,(z+Z)*.5,Math.atan2(z-Z,X-x)+PI);
  }
  // Work within the free curb strip, outside all marked roads and both sets
  // of review points. Use oriented contours at the two oblique storefronts.
  function clear(x,z,w,d){
    if(inHouse(x,z,.5*max(w,d))||onWater(x,z)||againstFence(x,z))return false;
    if(solids.some(([a,b,c,e])=>x>a-w*.5-.09&&x<c+w*.5+.09&&z>b-d*.5-.09&&z<e+d*.5+.09))return false;
    if(fieldFrames.some(([,,X,Z])=>abs(x-X)<w*.5+1&&abs(z-Z)<d*.5+1)||
       fieldViews.some(p=>abs(x-p.pose[0])<w*.5+.81&&abs(z-p.pose[2])<d*.5+.81))return false;
    return !avenues.some(([l,n,r,b,width])=>{
      const u=r-l,v=b-n,t=clamp(((x-l)*u+(z-n)*v)/(u*u+v*v||1));
      const dx=max(0,abs(x-l-t*u)-w*.5),dz=max(0,abs(z-n-t*v)-d*.5);
      return dx*dx+dz*dz<(width*.5+.18)**2;
    });
  }
  function shrub(x,z,size=.86,y=.161,round=false){
    if(inHouse(x,z,.12)||onWater(x,z))return;
    const h=size*(round?.77:.55);
    if(round)disk(x,(y+.292)*.5,z,.049,y+.45,0x65442e);
    const top=y+(round?.173:.025)+h*.445;
    instance('rock',x,top,z,size,h,size*.92,pick([0x628039,leaf,0x586936]),0,rand(0,PI),0,mat,true);
    for(let i=0;i<5;i++){
      const a=i*2.4+x;
      if(round)instance('rock',x+size*.205*cos(a),top+.074*h,z+size*.218*sin(a),
        size*.681,h*.778,size*.63,pick([0x587234,0x466027,leaf]),.1,a,.08,mat,true);
      instance('tile',x+size*.294*cos(a),top+h*rand(.1,.36),z+size*.298*sin(a),.757*size,.57*size,1,
        pick(shrubs),-.731,a,.131,sprays[0],false);
    }
  }
  function cubeLamp(x,z){
    if(!clear(x,z,.28,.28))return;
    disk(x,1.538,z,.048,2.89,0xdde0d8);
    disk(x,.192,z,.099,.69,0xc3c0b6);
    disk(x,2.903,z,.118,.319,0x365673);
    instance('cone',x,3.108,z,.584,.34,.584,0xe4e7db,PI,0,0,glow,false);
    for(let i=0;i<3;i++)disk(x,3.311+i*.052,z,.334-i*.066,.056,0x50758a);
    wall(x,z,.192,.192);
  }
  // Three shared finishes, with aligned grout instead of crossing strips.
  function surface(kind){
    const map=texture(512,512,(g,n)=>{
      const brick=kind===1,wall=kind===2;
      g.fillStyle=wall?'#a3947f':brick?'#63564d':'#79716c';
      g.fillRect(0,0,n,n);
      const W=brick?32:128,H=brick?16:128;
      for(let i=0;i<n/W;i++)for(let j=-1;j<n/H;j++){
        g.fillStyle=wall?'#b1ac9d':brick?pick(['#995f52','#865449','#955a4c','#765247','#995e53','#804b42']):
          pick(['#98958c','#969289','#99958d','#99958e']);
        g.fillRect(i*W+.6,(j+(i%2&&brick?.5:0))*H+.54,W-1.17,H-1.08);
      }
      if(wall){
        for(let i=0;i<96;i++){
          const x=rand(0,n),h=rand(9,134),v=rand(0,20);
          g.fillStyle=pick(['#403a323f','#31401635','#422c2929','#40231527']);
          g.fillRect(x,v-20,rand(1,9),h);
          g.fillRect(n-x,n-h,rand(3,23),h);
        }
      }
      for(let i=0;i<19000;i++){
        g.fillStyle=pick(['#38241d32','#4a513320','#eee2c623','#72564730']);
        g.fillRect(rand(0,n),rand(0,n),rand(.6,4),rand(.61,3));
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return new T.MeshLambertMaterial({map,side:T.DoubleSide});
  }
  const slab=surface(0),brick=surface(1),aged=surface(2);
  function band(x,z,X,Z,w,y,m=slab,col=0xffffff){
    const l=hypot(X-x,Z-z),n=max(1,Math.round(l/(m===brick?3.72:5.72)));
    const a=Math.atan2(X-x,Z-z);
    box((x+X)*.5,(y-.082)*.5,(z+Z)*.5,w,y+.076,l,0x827a6e,a,mat,false);
    for(let j=0;j<n;j++){
      const u=(j+.5)/n;
      instance('tile',mix(x,X,u),y,mix(z,Z,u),w,l/n,1,col,-PI/2,a,0,m,false);
    }
  }
  function patch(x,z,w,d,y){
    disk(x,(y-.076)*.5,z,w,y+.076,0x6c5b44,d);
    for(let k=0;k<17;k++){
      const a=k*2.4,r=.895*sqrt(k/17);
      instance('puff',x+cos(a)*w*r,y+.007,z+sin(a)*d*r,.187,.017,.098,pick([0xa7854d,0x665834,0x88734a,0xadb06d]),0,a,0,mat,false);
    }
  }
  // 14:36–14:51. The lamp and the striped cone belong on the paving,
  // before the square tree pit. Keep the west stair fan clear.
  function coffee(){
    const x=551.148,z=qinyuanWalkZ(x)+.409;
    if(clear(x,z,.26,.26)){
      blueLamp(x,z,PI+.113);
      for(let j=0;j<5;j++)disk(x,.36+j*.479,z,.091,.039,0x5e89a3);
      wall(x,z,.233,.233);
    }
    if(clear(x-.39,z+.17,.401,.402)){
      box(x-.39,.219,z+.17,.394,.119,.408,charcoal,.166,mat,false);
      instance('cone',x-.39,.536,z+.17,.282,.61,.282,blue,0,0,0,mat,false);
      for(let i=0;i<3;i++)disk(x-.39,.333+i*.166,z+.17,.127-i*.034,.063,0xe5e1d8);
      wall(x-.39,z+.17,.393,.393);
    }
    for(const X of [552,557,564]){
      const Z=qinyuanWalkZ(X);
      for(let k=0;k<24;k++){
        const u=(k%6-2.5)*.197,v=(floor(k/6)-1.5)*.261;
        if(u*u+v*v>.117)instance('tile',X+u,.223,Z+v,.351,.197,1,pick(shrubs),-.964,k*2.4,.071,sprays[0],false);
      }
    }
    for(let j=0;j<98;j++){
      const X=rand(550.5,567.8),Z=qinyuanWalkZ(X)+rand(-1.081,1.082);
      instance('puff',X,.184,Z,rand(.032,.09),.009,.036,pick([0xb96591,0xcf8ca3,0x999251,0x8f6552]),0,j*1.69,0,mat,false);
    }
    const f=side(47,0);
    for(let j=0;j<15;j++){
      const u=29.31+j*1.042;
      shrub(...f.at(u,7.616),1.13,.164);
    }
    for(let i=0;i<7;i++){
      const [xx,zz]=f.at(34.767+i*1.29,5.61);
      if(clear(xx,zz,.711,1.706)){
        ebike(xx,zz,PI/2+rand(-.14,.18),pick([0x65866f,0xb9ab87,0x394847,0x487489]));
        wall(xx,zz,.689,1.69);
      }
    }
  }
  // 17:08–17:27. Real treads run down towards the right return in this
  // direction. Omit the older opposite-facing diagonal bars in lake6.js.
  function eastStair(){
    const f=side(47,1),U=-6.8;
    for(let j=0;j<6;j++){
      const level=.183+3.798*j;
      for(let k=0;k<19;k++){
        const u=U+3.609-.401*k,y=level+.1999*(k+1);
        f.put(u,y-.131,1.591,.411,.261,1.004,0xc6c3b8);
        f.put(u,y+.004,1.592,.401,.057,1.046,0xe1ded6);
      }
      const a=f.pt(U+3.782,level+.063,2.092),b=f.pt(U-3.794,level+3.781,2.092);
      beam(a,b,.132,cream,'box',.261);
      beam(f.pt(U+3.78,level+1.017,2.123),f.pt(U-3.79,level+4.782,2.123),.058,silver);
      for(let k=0;k<11;k++){
        const u=U+3.655-.737*k;
        f.put(u,level+.66+.364*k,2.111,.032,1.131,.034,silver);
      }
      f.put(U+4.51,level+.113,1.615,1.51,.239,1.118,stone);
      f.put(U-4.51,level+3.669,1.611,1.47,.256,1.09,stone);
      for(const s of sides){
        f.put(U+s*5.252,level+1.859,2.287,.108,3.811,.148,0xb8b6ae);
        f.put(U+s*5.252,level+1.267,2.276,.16,.184,.192,0x777a72);
      }
    }
    // Low blue strips face the parked row. Leave gaps in front of the
    // exterior flight, and retain the fourth-round tree wells outside the row.
    const curb=frame(644.518,-267.36,1.619);
    for(let j=0;j<4;j++){
      const u=-j*2.487;
      curb.put(u,.637,0,2.486,1.277,.243,0xe1dfd6,false,aged);
      curb.put(u,1.288,0,2.49,.096,.31,0x939284);
      curb.put(u,.732,.135,1.73,.209,.079,0x3472ae);
      curb.put(u-.853,.733,.189,.036,.204,.021,0x878f86);
      wall(...curb.at(u,0),.35,2.48);
      shrub(...curb.at(u,-.61),1.25,.57);
    }
    for(let k=0;k<7;k++)shrub(...curb.at(-12.34-k*1.112,-.394),1.136,.194);
    for(const [x,z] of [[645.339,-254.86],[644.079,-271.71]]){
      if(!clear(x,z,.407,.401))continue;
      disk(x,2.878,z,.069,5.557,0xbbbdb8);
      box(x,2.593,z,.061,.83,.51,0xefeee6,0,mat,false);
      for(const h of [2.409,2.651,2.779])box(x+.038,h,z,.019,.059,.403,0x4b5d78);
      beam([x,5.586,z],[x+1.46,5.918,z],.079,0xc6cbc6);
      box(x+1.388,5.918,z,.792,.122,.353,0xafaead,0,mat,false);
      box(x+1.388,5.849,z,.724,.046,.322,0xf2eac7,0,glow,false);
      wall(x,z,.182,.182);
    }
    path(645.512,-270.56,646.61,-245.89,.22,0x9d9b8d,.152,.173);
    for(let j=0;j<19;j++){
      const z=-269.55+1.227*j;
      box(645.51+(z+270)*.046,.153,z,.218,.011,.025,gray,.046,mat,false);
    }
  }
  function approach(){
    // 18:58–19:34. Weathering and blue-gray coping follow the two bends.
    for(const [x,z,X,Z] of [[746,-191,773,-194],[780,-194,800,-190]]){
      const length=hypot(X-x,Z-z),n=Math.round(length/3.2);
      const f=frame((x+X)*.5,(z+Z)*.5,Math.atan2(z-Z,X-x));
      for(let j=0;j<n;j++){
        const u=length*((j+.5)/n-.5);
        instance('tile',...f.pt(u,1.466,.386),length/n,2.449,1,pick([0xd6d4cc,0xf1efe4,0xdad6ca]),0,f.a,0,aged,false);
        f.put(u,1.973,.398,.33,.136,.064,0x554f44);
        f.put(u-length/n*.5,1.348,.404,.219,2.64,.239,0x5b574d);
        f.put(u,2.887,.275,length/n+.006,.163,.622,0x868981);
        for(let k=0;k<3;k++)f.put(u,3.027+.116*k,.198,length/n,.054,.145,0xa2a39e);
        for(let k=0;k<6;k++)f.put(u-1.326+.492*k,3.376,.168,.032,1.101,.035,0x3b4241);
        f.put(u,3.893,.168,length/n,.064,.105,charcoal);
      }
      band(...f.at(-length*.5,1.715),...f.at(length*.5,1.715),2.607,.158,slab,0xc7bfaf);
      for(let i=0;i<5;i++)patch(...f.at((i-2)*length*.183,1.376),.58,.36,.163);
    }
    for(const [x,z,X,Z,w] of [[740,-187.88,769,-186.95,4.64],[769,-186.95,780.29,-186.7,4.64],
        [780.29,-186.7,799.51,-181.21,4.64],[799.51,-181.21,812.14,-166.38,4.64]]){
      const l=hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z);
      const f=frame((x+X)*.5,(z+Z)*.5,a);
      band(x,z,X,Z,w,.146,slab,0xf5f1e8);
      for(const s of sides){
        f.put(s*2.244,.151,0,.079,.009,l,0xbfa362);
        f.put(s*2.435,.128,0,.204,.097,l,0x81796d);
      }
      for(let i=-l*.5+1.2;i<l*.5-1.3;i+=6.66){
        f.put(1.98,.149,i,.324,.012,.796,0x464741);
        for(let j=-4;j<=4;j++)f.put(1.977,.158,i+.084*j,.321,.014,.031,0x80817e);
      }
    }
    const p=frame(795.93,-182.22,-.278);
    p.put(0,.151,0,3.318,.029,1.902,0x8d8983);
    for(const s of sides)p.put(0,.173,s*.927,3.34,.021,.041,0x676a65);
    for(let j=-4;j<=4;j++)p.put(.408*j,.172,0,.049,.037,1.876,0x676964);
    // The short temporary gate, red open frame and blue header sit on the
    // edge of the construction yard. No supports in the moving-car lane.
    const q=frame(797.743,-175.885,-.276);
    for(const u of [-1.923,.603,2.948]){
      const [x,z]=q.at(u,0);
      if(!clear(x,z,2.332,.674))continue;
      q.put(u,1.393,0,2.411,2.512,.134,0x9eacb6);
      q.put(u,2.679,0,2.551,.131,.19,0x3a7188);
      q.put(u,.222,0,2.421,.338,.284,0x6f6960);
      for(let i=-5;i<=5;i++)q.put(u+i*.211,1.519,-.074,.024,2.177,.036,0x797f84);
      wall(x,z,2.365,.723);
    }
    for(const [x,z] of [[775.78,-192.13],[783.4,-191.54],[797.5,-187.98]])if(clear(x,z,.33,.33)){
      blueLamp(x,z,.185);wall(x,z,.185,.185);
    }
  }
  function laundry(){
    // 19:37–20:09. Turn right at the end of the main fascia. This is face
    // 3 (u grows to the south-east), including the baked doors and stairs.
    const f=side(55,3);
    const {put,pt,at}=f;
    band(...at(-23.66,6.841),...at(22.26,6.841),6.664,.126,slab,0xf6f3ea);
    band(...at(-23.49,10.556),...at(15.36,10.556),.78,.163,brick);
    band(...at(-26.8,2.167),...at(-20.076,2.167),3.621,.184,brick);
    for(const u of [-20.236,-9.173,-3.76,2.49,10.442,18.88]){
      put(u,2.446,1.651,.61,4.807,1.352,terra,true);
      put(u,.291,1.677,.717,.487,1.422,0x997568);
    }
    for(const s of sides){
      const u=-14.714+4.632*s;
      put(u,.379,2.868,.861,.718,1.472,terra);
      put(u,.749,2.868,.889,.101,1.519,0xc58c79);
    }
    for(const [u,w] of [[-14.72,12.16],[6.35,7.76]]){
      put(u,7.918,2.385,w,.105,3.191,0xddd3b5,true);
      for(let k=-5;k<=5;k++){
        const a=u+w*k/10;
        put(a,7.986,2.43,.046,.06,3.201,charcoal);
        if(k%2===0)beam(pt(a,7.915,3.752),pt(a,8.791,1.239),.05,gray);
      }
      for(let k=-2;k<=2;k++)put(u,7.982,2.425+k*.745,w,.06,.033,charcoal);
    }
    for(let j=-13;j<=13;j++)put(-14.72+j*.42,5.894,3.949,.066,1.022,.095,0x2b2e2c);
    put(-14.72,6.399,3.952,12.07,.08,.111,charcoal);
    // Projecting service plate, full-depth clothes rack and folded fabrics.
    put(-18.349,4.39,2.648,.131,1.19,.739,0xeee8d5,true);
    for(const [txt,y] of [['洗衣',4.651],['洗鞋',4.263]]){
      sign(txt,...pt(-18.425,y,2.627),.584,.277,'#ae3233','Microsoft YaHei',f.a-PI/2);
    }
    put(-18.579,1.556,2.76,.211,1.456,.856,0x8e282d);
    for(let j=0;j<7;j++)put(-18.699,1.071+j*.17,2.786,.042,.097,j%2?.547:.687,0xe6b75c);
    for(let j=0;j<3;j++){
      const a=-13.909+j*2.109;
      for(const s of sides){
        put(a+s*.932,1.487,2.008,.041,1.987,.052,gray);
        put(a+s*.932,.597,2.002,.072,.074,.55,charcoal);
      }
      put(a,2.419,2.008,1.933,.051,.054,silver);
      for(let i=0;i<7;i++){
        const u=a+(i-3)*.247,t=rand(.541,.947);
        const col=pick([0x7c7268,0x814442,0xcabeae,0x77938a,0xe3e0d6,0x84687e]);
        put(u,2.401-t*.5,2.028,.23,t,.038,col);
        put(u+.049,2.372-t*.5,2.056,.034,t*.98,.018,0xb4a692);
        put(u,.718,2.041,.201,.261,.303,col);
      }
    }
    for(const [u,v] of [[-8.681,3.541],[.917,3.74],[13.28,3.37],[15.31,3.78]]){
      const [x,z]=at(u,v);
      if(!clear(x,z,1.586,1.644))continue;
      ebike(x,z,f.a+.41,pick([0x343431,0x277198,0x95816b]));
      wall(x,z,1.277,1.268);
    }
    for(const u of [-19.95,-5.63,4.66,7.708,10.238,15.911,20.13]){
      const [x,z]=at(u,4.079);
      if(!clear(x,z,.612,.613))continue;
      disk(x,.222,z,.223,.172,stone);
      instance('ball',x,.441,z,.481,.481,.481,stone,0,0,0,mat,true);
      wall(x,z,.475,.475);
    }
    // Vegetation and damp boundary beyond the last entrance.
    for(let k=0;k<9;k++)shrub(...at(15.211+.832*k,2.643),1.193,.149);
    for(const u of [-8.38,10.629]){
      const [x,z]=at(u,2.672);
      if(!clear(x,z,.89,.91))continue;
      put(u,.334,2.672,.931,.683,.817,terra);
      shrub(x,z,1.141,.666,true);
      wall(x,z,.973,.932);
    }
    // Park at the outer curb. At least 4.6 m stays open in front of the
    // stone bollards, with both cars still claimable using the normal key.
    for(const [u,v,col] of [[12.72,20.141,0xdad9d4],[20.269,21.888,0x747d83]]){
      const [x,z]=at(u,v);
      if(!clear(x,z,4.66,5.194))continue;
      put(u,.039,v-.917,4.974,.109,7.269,0x857f73);
      for(const s of sides)put(u+s*1.38,.099,v,.061,.012,4.884,cream);
      streetCar(x,z,f.a+PI,col);
    }
    for(const [u,v] of [[-6.71,14.026],[6.271,17.561],[21.692,22.506]]){
      const [x,z]=at(u,v);
      if(clear(x,z,2.76,2.96))tree(x,z,12.52,0,false,true,true);
    }
  }
  function bridgeExit(){
    // 29:00–29:15. Keep the sloping stone apron and deck contact exactly as
    // before. Replace only the straight paved strip and the approach junction.
    band(566.017,-334.34,566.393,-326.36,2.658,.18,slab,0xbfbbb6);
    band(566.31,-326.44,570.57,-322.049,2.517,.182,slab,0xbdb9b2);
    band(566.31,-326.35,560.32,-322.09,1.674,.175,slab,0xc3bbb3);
    band(560.32,-322.09,556.61,-320.22,1.674,.173,slab,0xc3bbb3);
    band(570.57,-322.049,579.88,-320.49,2.168,.176,slab,0xbdb9b2);
    path(566.013,-334.3,564.931,-334.242,.093,0x878476,.184,.039);
    const f=frame(566.164,-330.36,.045);
    for(let j=-3;j<=3;j++){
      const v=j*1.078;
      path(...f.at(-1.312,v),...f.at(1.312,v+.112),.026,0x5c5850,.185,.015);
      path(...f.at(j%2?.114:-1.304,v+.036),...f.at(j%2?1.302:.114,v+1.127),.024,0x615c55,.186,.021);
    }
    for(const [x,z] of [[567.9,-330.43],[568.12,-326.898],[563.89,-329.39]])cubeLamp(x,z);
    const [x,z]=[[564.114,-331.8],[564.223,-330.1],[564.159,-328.4]].find(([u,v])=>clear(u,v,.783,2.36))||[];
    if(x){
      box(x,.557,z,.517,.169,2.228,0x958e83,.021,mat,true);
      for(const d of sides)box(x,.269,z+.854*d,.434,.496,.216,0x807d74,.021,mat,true);
      wall(x,z,.554,2.261);
    }
    // The video shows exposed soil, intertwined roots and dense dark hedges,
    // with no curb or built pond edge on the landward side of the path.
    for(const [u,v,w,d] of [[562.154,-332.221,1.694,1.781],[562.563,-329.96,1.376,1.318],
      [570.627,-329.17,2.956,1.619],[571.757,-331.013,3.034,1.221],[571.02,-332.821,2.92,.856]]){
      patch(u,v,w,d,.119);
    }
    for(let i=0;i<14;i++)for(let j=0;j<2;j++){
      const u=559.73+.937*j+.36*sin(i*2.349),v=-333.22+i*.874;
      shrub(u,v,j===0?2.351:1.392,.081);
    }
    for(let i=0;i<11;i++){
      const a=i*2.4;
      beam([571.69,.491,-330.64],[571.69+1.311*cos(a),.089,-330.64+1.101*sin(a)],.105,0x665540);
    }
    for(let i=0;i<6;i++)shrub(568.74+i*.963,-331.86-.322*i,1.289,.079);
  }
  function academy(){
    // 32:10–32:30. Front face centred on x=351, not at the centroid of the
    // rotated outline. Avoid the arched nameplate, windows and both handrails.
    for(const s of sides){
      for(let i=0;i<4;i++){
        const x=351+s*(8.99+4.92*i);
        box(x,11.499,-398.14,.724,22.979,.233,cream,0,mat,true);
      }
      for(let j=0;j<6;j++){
        const y=2.43+3.69*j;
        for(let i=0;i<3;i++){
          const x=351+s*(11.45+4.92*i);
          box(x,y-.862,-398.594,4.234,.204,.179,0xb1766a,0,mat,false);
          box(x,y-.717,-398.599,4.237,.105,.21,0xe1d4c7,0,mat,false);
          for(let k=-4;k<=4;k++)box(x+k*.412,y-.987,-398.583,.035,.526,.074,0x7a7470,0,mat,false);
        }
        box(351+s*8.236,y-.75,-399.721,.95,.266,.238,0x905749,0,mat,false);
      }
      for(let i=0;i<6;i++){
        const x=351+s*(10.857+i*1.62);
        if(clear(x,-395.763,1.38,1.208))shrub(x,-395.763,1.474,.145);
      }
      for(let k=0;k<6;k++){
        const x=351+s*(17.87+k*.781);
        if(!clear(x,-397.14,.725,1.828))continue;
        ebike(x,-397.14,1.537+rand(-.127,.091),pick([0x215977,0x303b3b,0xc5b693]));
        wall(x,-397.14,.676,1.665);
      }
    }
    // Low illuminated ribbon under the curved eaves. Its small message is
    // illegible in the recording and is deliberately left unreadable.
    box(351,3.569,-397.572,6.904,.546,.244,0x67425c,0,mat,true);
    box(351,3.57,-397.436,6.711,.455,.044,0xc979aa,0,glow,false);
    for(let j=0;j<17;j++)box(348.188+j*.351,3.544,-397.403,.252,.19,.033,0x9b6180,0,mat,false);
    const z=x=>-380.79-(x-332)*.0276;
    for(const [a,b] of [[321,346.131],[359.69,379.39],[381.94,400.13]]){
      band(a,z(a),b,z(b),2.377,.187,brick,0xf1ebd4);
      band(a,z(a)-2.223,b,z(b)-2.223,1.862,.142,slab,0x938269);
      for(let x=a+1.55;x<b-1.6;x+=4.23){
        const Z=z(x)-2.132;
        patch(x,Z,.957,.724,.163);
        if(clear(x,Z,.94,.976))shrub(x,Z,1.182,.172,true);
      }
      for(const s of sides)path(a,z(a)+s*1.234,b,z(b)+s*1.234,.136,0x867f73,.209,.069);
    }
    for(const x of [359.643,376.074,385.447]){
      const Z=z(x)-2.009;
      if(!clear(x,Z,.43,.44))continue;
      disk(x,1.455,Z,.061,2.783,0x989991);
      box(x,2.649,Z,1.063,.761,.079,0x938f87,.031,mat,false);
      box(x,2.649,Z-.046,1.018,.714,.025,0x356f87,.031,mat,false);
      wall(x,Z,1.061,.144);
    }
  }
  function westCorner(){
    // 39:29–39:58. The line of blue e-bikes is on the left when walking
    // west. The trimmed balls and turf are opposite, beyond the sidewalk.
    band(-99.12,-386.14,-70.63,-386.01,2.888,.192,brick,0xf0dfd8);
    for(const s of sides)path(-99.12,-386.14+s*1.487,-70.63,-386.01+s*1.487,.209,stone,.193,.057);
    for(let i=0;i<5;i++)path(-98.4+i*5.963,-387.491,-98.4+i*5.963,-384.694,.143,0x827c74,.194,.014);
    path(-99.12,-389.62,-70.63,-389.49,3.687,0x61753c,.158,.236);
    for(let j=0;j<26;j++){
      if(j%9===2||j%9===6)continue;
      const x=-98.33+j*.963,z=-383.657+rand(-.179,.156);
      if(!clear(x,z,.743,1.787))continue;
      const a=(j%5?1:-1)*PI/2+rand(-.24,.279);
      ebike(x,z,a,j%4?0x258dbd:0x326389);
      const f=frame(x,z,a);
      f.put(.042,.637,0,.388,.385,.194,0x177fae);
      for(const s of sides)f.put(.048,.646,s*.112,.189,.119,.038,cream);
      if(j%3===1){
        f.put(.695,.679,0,.39,.264,.405,0x2984a4);
        f.put(.677,.818,0,.326,.024,.353,charcoal);
      }
      wall(x,z,.742,1.644);
    }
    for(let i=0;i<7;i++){
      const x=-98.644+i*3.672,z=-389.316;
      patch(x,z,1.132,.813,.166);
      if(clear(x,z,1.291,1.261))shrub(x,z,1.448,.146,true);
    }
    for(const x of [-99.37,-92.322]){
      const z=-388.104;
      if(!clear(x,z,.465,.464))continue;
      disk(x,1.663,z,.055,3.262,silver);
      box(x,2.718,z,.064,1.286,.856,0x446988,0,mat,false);
      for(let k=0;k<3;k++)box(x+.042,2.942-k*.244,z,.041,.073,.703,cream,0,mat,false);
      wall(x,z,.186,.189);
    }
  }
  try{coffee();eastStair();approach();laundry();bridgeExit();academy();westCorner()}
  finally{seed=saved}
}


;

'use strict';
// 01 / 02 / 06. Keep the script independent of the scene seed and reserve all
// established camera positions. The three UV signs use local video fragments.
function westSeventh(){
  const saved=seed;seed=7022123;
  const stone=0xada79c, sand=0xc6bba8, green=0x376c56, milk=0xe6e4da, coal=0x34393b,
    steel=0x969c9e,red=0xb3665b, peach=0xd18f87, blue=0x415c75,trim=0xb6bfbc;
  const protect=fieldFrames.map(([, ,x,z])=>[x,z]);
  for(const {pose:[x,,z]} of fieldViews)protect.push([x,z]);
  for(const {x,z} of stations)protect.push([x,z]);
  for(const [x,z] of Object.values(extraFrames5))protect.push([x,z]);
  const roots=[];
  for(const {type,material,items} of groups.values()){
    if(type==='cone'&&material===bark)for(const [m] of items){
      const p=m.elements;
      if(p[13]-.5*p[5]<.18&&p[5]>2.5)roots.push([p[12]-.5*p[4],p[14]-.5*p[6]]);
    }
  }
  function clear(x,z,w,d,margin=.65){
    const W=w*.5+.035,D=d*.5+.035;
    return !protect.some(([u,v])=>abs(u-x)<W+margin&&abs(v-z)<D+margin)&&
      !roots.some(([u,v])=>abs(x-u)<W+.31&&abs(z-v)<D+.31)&&
      !solids.some(([a,b,c,e])=>a<x+W&&c>x-W&&b<z+D&&e>z-D)&&
      !inHouse(x,z,.12)&&!sides.some(s=>sides.some(t=>inHouse(x+s*W,z+t*D,.10)))&&
      !onWater(x,z)&&!againstFence(x,z);
  }
  function frame(x,z,a=0){
    const c=cos(a),s=sin(a);
    const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    function b(u,h,v,w,y,d,col,m=mat,shadow=false){
      const [X,Z]=at(u,v);
      box(X,h,Z,w,y,d,col,a,m,shadow);
    }
    b.xyz=(u,h,v)=>{const [x,z]=at(u,v);return [x,h,z]};
    b.at=at;b.angle=a;
    b.beam=(p,q,r,color=steel)=>beam(b.xyz(...p),b.xyz(...q),r,color);
    b.sign=(text,u,h,v,w,y,color='#fdf6eb')=>sign(text,...b.xyz(u,h,v),w,y,color,'Microsoft YaHei',a);
    b.wall=(u,v,w,d)=>{
      const pts=[at(u-w*.5,v-d*.5),at(u+w*.5,v-d*.5),at(u+w*.5,v+d*.5),at(u-w*.5,v+d*.5)];
      if(abs(c)<1e-6||abs(s)<1e-6)solids.push(bounds(pts));else wallIndex.push([...bounds(pts),pts]);
    };
    return b;
  }
  function pane(b,u,y,v,w,h,n=2,tone=0x435864){
    b(u,y,v,w,h,.154,tone,glass);
    b(u,y-h*.5,v+.058,w+.15,.104,.296,trim);
    for(let k=0;k<=n;k++)b(u+(k/n-.5)*w,y,v+.084,.047,h,.083,steel);
    b(u,y+.28*h,v+.112,w,.041,.067,steel);
  }
  function lowPalm(x,z,h){
    if(!clear(x,z,.56,.56))return;
    disk(x,h*.504,z,.115,h,0x73725d);
    wall(x,z,.195,.195);
    for(let j=0;j<12;j++){
      const a=j*2.399,l=rand(1.03,1.56);
      const p=t=>[x+cos(a)*l*t,h+t*(j%2?1.3:1.72)-1.84*t*t,z+sin(a)*l*t];
      for(let i=0;i<4;i++){
        beam(p(i/4),p((i+1)/4),.047,0x546535);
        const [u,y,v]=p((i+.5)/4);
        instance('tile',u,y,v,.7,.86,1,pick([0x49632c,0x507b39,0x617033]),
           -1.41+.42*i,PI/2-a,.27,sprays[0],false);
      }
    }
  }
  function shrub(x,y,z,w,h,c){
    instance('rock',x,y,z,w,h,w*.93,c,.061,rand(-PI,PI),0,mat,false);
    for(let k=0;k<3;k++){
      const a=k*2.43;
      instance('tile',x+.26*w*sin(a),y+h*.155,z+.26*w*cos(a),w*.95,w*.71,1,
        c,-.71,a,.11,sprays[0],false);
    }
  }

  // 01 01:29–01:45. Blue awning bank, paving and the last-mile cart behind
  // the eastern curb. The through lane and the sidewalk remain open.
  function parcel(){
    const b=frame(-92.45,-505.05,-PI/2);
    b(0,.062,2.04,9.774,.126,4.27,0xa89e8a);
    for(let j=0;j<=15;j++)b(-4.8+j*.64,.129,2.04,.018,.009,4.274,0x746d61);
    b(.21,1.388,.379,6.011,2.714,.705,0xa6a59e);
    b(.21,2.912,1.267,6.385,.196,2.67,0x255878,mat,true);
    b(.21,2.799,2.575,6.423,.405,.137,0x305b84);
    b(.21,2.564,2.57,6.423,.082,.142,trim);
    b.sign('校园快递',.21,2.84,2.65,2.73,.277);
    for(const s of sides)b(.25+2.943*s,1.481,2.383,.082,2.826,.084,coal);
    for(let i=-5;i<=5;i++){
      const u=.21+i*.514;
      b(u,1.297,.812,.495,2.161,.199,i===1?0x314453:0x395e8e);
      if(i===1){b(u,1.524,.935,.367,.33,.071,0x86c0cd);continue}
      for(let j=0;j<6;j++){
        b(u,.358+j*.326,.913,.49,.023,.022,0x233853);
        b(u+.142,.504+j*.326,.93,.103,.034,.022,milk);
      }
    }
    b.wall(.21,.482,6.01,.982);
    for(const s of sides)b.wall(.25+2.943*s,2.383,.092,.092);
    // Short courier tricycle, twin tail-wheel tires, cargo box, fork and red trim.
    for(const z of [-505.27,-503.15,-509.43,-515.8,-519.35]){
      if(!clear(-101.96,z,1.07,2.54))continue;
      const t=frame(-101.96,z);
      t(0,.346,.337,.864,.149,1.527,coal);
      t(0,.97,.483,.948,1.111,1.208,0xdadbd1);
      for(const y of [.53,1.217,1.486])t(0,y,.49,.973,.063,1.249,0xa03230);
      for(const s of sides){
        t(.455*s,.323,.59,.057,.139,1.025,coal);
        instance('bicycleWheel',...t.xyz(.421*s,.363,.67),1,1,1,0x222322,0,PI/2,0,mat,false);
        t(.292*s,.546,1.128,.164,.074,.04,0xd84936);
      }
      instance('bicycleWheel',...t.xyz(0,.36,-1),.988,.988,1,coal,0,PI/2,0,mat,false);
      t(0,.661,-.411,.443,.112,.291,coal);
      t.beam([0,.383,-1],[0,1.031,-.874],.092,red);
      t.beam([-.31,1.021,-.879],[.31,1.021,-.879],.05,coal);
      t.wall(0,0,1.078,2.51);
      break;
    }
    for(const z of [-521.28,-511.85,-510.97,-499.85]){
      if(!clear(-97.45,z,1.86,.86))continue;
      ebike(-97.45,z,rand(-.16,.16),pick([0x396960,0x277298,coal]));
      wall(-97.45,z,1.824,.751);
    }
  }
  // 01 02:00–02:19. Extend the pink corner treatment to the western end,
  // in the direction of the turn from the locker lane.
  function yong(){
    const b=frame(-76.453,-601);
    b(-.054,5.066,.528,4.701,9.988,1.079,0x955146);
    for(const s of sides){
      b(1.941*s,5.269,1.143,.586,9.566,.501,0x763e39);
      b(2.171*s,5.283,1.176,.358,9.678,.618,red);
      for(let j=0;j<5;j++)b(1.789*s,3.472+j*1.263,1.437,.371,.098,.343,sand);
    }
    b(0,7.716,1.126,2.147,2.292,.146,0xac6d5a);
    instance('box',...b.xyz(0,7.714,1.223),1.292,1.292,.113,0x423e39,0,0,PI/4,mat,false);
    b(0,2.07,1.134,3.177,1.089,.138,0x819d50);
    b(0,1.472,1.156,3.377,.141,.26,stone);
    for(let j=0;j<3;j++){
      b(-1.027+j*.99,2.066,1.208,.937,1.03,.065,pick([0x71964b,0x477c53,0xa3ac67]));
      for(let k=0;k<4;k++)b(-1.03+j*.99,1.881+k*.117,1.247,.654,.027,.028,0xe7d9b8);
    }
    // The projecting piers share the old bank of base AC units.
    b.wall(0,.563,4.72,1.214);
    for(const k of sides)b.wall(2.013*k,1.231,.68,.521);
    // Ventilation equipment on the two separate roof plates. The shallow
    // plinths start at the roof membranes, leaving the parapets visible.
    for(const [z,h] of [[-610.26,9.85],[-630,9.68]]){
      for(let i=-2;i<=2;i++){
        const x=-57+i*8.19;
        box(x,h+.238,z+3.22,4.445,.314,2.061,0xa8a397);
        for(const k of sides){
          const xx=x+k*1.142;
          box(xx,h+.805,z+3.22,1.691,.846,1.627,0xbfbeb3);
          disk(xx,h+1.218,z+3.22,.621,.107,0x565a59);
          for(let n=-2;n<=2;n++)box(xx,h+1.28,z+3.22+.192*n,1.229-.125*abs(n),.056,.055,steel);
          for(let n=0;n<3;n++)box(xx,h+.611+.163*n,z+4.069,1.432,.059,.107,0x727474);
        }
        box(x,h+.39,z+.14,.547,.336,4.41,trim);
      }
      box(-57,h+.4,z-2.05,33.418,.397,.577,steel);
      for(let j=-3;j<=3;j++)box(-57+j*5.421,h+.251,z-2,.731,.313,.767,stone);
    }
    path(-86.62,-600.26,-86.62,-620.69,4.185,0x868681,.083);
    path(-88.693,-620.65,-79.64,-620.65,4.184,0x868681,.088);
    for(let i=0;i<4;i++){
      const z=-603.89-i*4.448;
      lowPalm(-90.042,z,6.41+i*.329);
      for(let j=-1;j<=1;j++)shrub(-90.2,.397,z+1.224*j,1.482,.744,0x49743b);
    }
    for(const x of [-73.2,-69.9,-66.6,-47.25,-43.95,-40.65]){
      if(clear(x,-594.106,2.72,.776,.48)){
        box(x,.286,-594.106,2.677,.48,.643,0x686a63);
        for(let k=-1;k<=1;k++)shrub(x+k*.745,.595,-594.106,.965,.539,0x447340);
        wall(x,-594.106,2.628,.629);
      }
    }
    // Opposite palm avenue and narrow brick walk in the east-facing return.
    path(-84,-592.422,-37,-592.777,1.819,0xaa8072,.154);
    for(let i=0;i<40;i++){
      const x=-83.55+i*1.17;
      path(x,-593.268-.009*i,x,-591.568-.009*i,.026,0x846b5d,.16,.011);
    }
    for(let j=0;j<6;j++){
      const x=-77.493+j*7.188,z=-590.669;
      lowPalm(x,z,7.851+rand(-.39,.38));
    }
  }

  // 01 02:37. Candidate dormitory end. No building number is readable.
  function dorm(){
    const b=frame(-110.95,-517.2,PI/2),pink=0xc77a73;
    b(-4.557,1.588,.355,4.123,3.141,.177,pink);
    b(-4.557,.326,.45,4.124,.472,.057,0x35373a);
    b(-4.634,1.919,.465,2.571,1.314,.073,0x53636a,glass);
    b(-4.044,1.919,.51,1.155,1.296,.025,0x99a39e);
    for(let j=0;j<=15;j++)b(-5.89+j*.169,1.919,.541,.025,1.313,.033,0x999692);
    for(const y of [1.255,1.748,2.222,2.579])b(-4.619,y,.538,2.622,.041,.049,0xa8a39a);
    b(-4.55,1.81,.59,.067,2.607,.091,0xb66360);
    b(-6.123,1.706,.576,.084,3.067,.092,pink);
    for(const h of [.376,.453,.881,2.542])b(-6.124,h,.598,.118,.059,.136,h<.6?milk:0x9e5651);
    b(-2.813,2.04,.478,.624,.864,.093,0xeee8e2);
    decal('notice',b,-2.813,2.04,.534,.612,.85);
    // Hinged A-frames, reconstructed text only. No order codes or account details.
    for(const [u,h,c,left] of [[-4.76,.983,0x289394,true],[-3.38,1.233,0xe1b43d,false]]){
      for(const s of sides){
        b.beam([u+.314*s,.17,.548],[u+.314*s,h,.79],.043,steel);
        b.beam([u+.314*s,.17,.948],[u+.314*s,h,.79],.04,steel);
        b(u+.312*s,.176,.947,.081,.081,.065,coal);
      }
      b(u,h-.043,.778,.678,.047,.068,coal);
      b(u,.161+h*.488,.849,.633,h*.761,.033,c);
      b(u,.119+h*.338,.877,.58,.286,.028,left?0xf2b191:0xf7ce5f);
      b.sign(left?'食堂外卖':'享优惠',u,.175+h*.68,.877,.571,.126);
      b.sign(left?'送到楼下':'寝室楼下',u,.146+h*.321,.909,.427,.092,left?'#912d32':'#725422');
      b(u,.183+h*.17,.892,.599,.054,.04,left?0xae4142:0xf9ecb3);
    }
    // Utility line and blue shut-off, visible at the edge of the salmon wall.
    b.beam([-8.213,.527,.517],[-6.387,.527,.517],.102,0x969891);
    b(-7.174,.524,.531,.479,.282,.261,0x295388);
    b(-7.174,.768,.531,.097,.423,.098,0x275783);
    b(-7.174,.946,.534,.396,.043,.093,0x285282);
    b.wall(-4.565,.3,4.101,.61);
    b.wall(-7.149,.4,1.58,.547);
  }

  // 01 07:34–07:44. The low return and white upper block occupy the gap
  // behind the corner stone, well outside the hotel gate and driveway.
  function hotel(){
    function wing(x,z,w,d,n){
      const h=n*3.453;
      block(x,z,w,h,d,0xdedfd7);
      box(x,h+.177,z,w+.064,.372,d+.064,0xd3d1c8);
      box(x,h+.387,z,w-.578,.069,d-.578,0x9b9b92);
      for(const side of sides)for(const [X,Z,W,a] of [[x,z+side*d/2,w,side>0?0:PI],[x+side*w/2,z,d,side*PI/2]]){
        const b=frame(X,Z,a),count=Math.max(3,Math.round(W/3.08));
        for(let j=0;j<n;j++){
          const y=1.974+3.453*j;
          for(let k=0;k<count;k++){
            const u=(k-(count-1)/2)*(W-1.189)/count;
            pane(b,u,y,.052,1.73,1.813,2,(j+k)%5?0x43494a:0x929a9b);
            b(u,y+.973,.132,2.028,.148,.476,trim);
            if(j%2&&k===count-1){
              b(u+.3,y-1.226,.167,.715,.469,.411,0xcecbc3);
              b(u+.243,y-1.248,.398,.461,.371,.034,0x767b78);
            }
          }
          if(j%2===0||n<5)b(0,y+1.401,.056,W,.332,.125,0xa7b5c5);
        }
        b(-.446*W,.5*h,.212,.116,h,.153,0xb7b9b5);
        b(0,h+.53,.036,W+.162,.336,.221,0xe2e1dc);
      }
      for(const s of sides)box(x+s*(w*.5-.198),h+.481,z,.191,.483,d,stone);
      box(x+.21*w,h+1.179,z,w*.271,1.666,d*.34,0xc7c4bc);
    }
    wing(209.969,30.929,16.83,13.825,7);
    wing(202.196,19.552,11.616,8.989,3);
    box(186,.177,7.028,12.827,.11,3.949,0x75924e,0,mat,false);
    for(let i=0;i<14;i++){
      box(179.49,.215,5.18+i*.426,.126,.226,.403,i%2?0x494844:0xe7b436);
    }
    for(let j=0;j<10;j++)shrub(181.405+j*1.02,.52,8.188,1.139,.766,0x497034);
    for(let k=0;k<3;k++)shrub(179.41,1.229+k*.621,10.894,2.231-.52*k,1.147,0x36572b);
    for(const x of [182.855,186.7,190.28])lowPalm(x,12.8,2.336);
    if(clear(178.677,7.736,.4,.4)){
      for(let i=0;i<7;i++)disk(178.677,.237+.237*i,7.736,.089,.239,i%2?milk:0xa83a34);
      wall(178.677,7.736,.189,.189);
    }
  }

  // 01 09:23–09:32. A walk-in northern extension. No invisible doors:
  // open the centre pair and give only the fixed glass a collider.
  function lobby(){
    const b=frame(481.205,-97.936,PI),depth=4.361;
    b(0,.08,depth/2,10.981,.177,depth+.01,0xc4c1b4);
    for(let i=-6;i<=6;i++)b(i*.837,.173,depth/2,.015,.008,depth,0x939995);
    for(let i=0;i<6;i++)b(0,.173,i*.856,10.67,.008,.014,0x9c9c97);
    b(0,3.68,.062,10.993,7.331,.317,0xe1e1d7);
    b.wall(0,.063,10.981,.342);
    for(const s of sides){
      b(s*5.374,3.677,2.176,.289,7.326,4.545,0xe4e1d6);
      b.wall(s*5.374,2.176,.301,4.545);
      b(s*4.67,3.68,depth,1.422,7.368,.245,milk);
      b.wall(s*4.67,depth,1.427,.266);
      b(s*2.731,1.683,depth,2.48,3.035,.05,0xbfcac6,clearGlass);
      b.wall(s*2.731,depth,2.508,.121);
      for(const k of [1.49,2.743,3.952]){
        b(k*s,3.556,depth,.063,6.846,.137,0x5e5551);
        for(const y of [.457,2.724,4.033,6.458])b(s*k,y,depth,.148,.055,.203,steel);
      }
      // Bright stripe across the fixed leaves; leave the gap fully clear.
      b(s*2.732,1.185,depth,2.48,.082,.066,0x6a988b);
      b(s*1.49,1.65,depth-.084,.052,.89,.063,steel);
      b(s*1.49,1.65,depth+.082,.052,.89,.063,steel);
    }
    b(0,5.284,depth,7.888,3.518,.053,0xbec8c2,clearGlass);
    for(const s of sides)b(.436*s,5.266,depth,.087,3.386,.136,0x686363);
    b(0,3.32,depth,8.421,.514,.446,milk);
    b(0,7.019,depth,8.478,.592,.628,steel);
    b(0,7.324,2.204,11.18,.243,4.734,0xcecec5,mat,true);
    b(0,7.463,2.208,10.958,.061,4.438,stone);
    markAirspace(475.609,-102.52,486.796,-97.765,7.51);
    b(0,3.101,depth-.232,.485,.106,.031,0x195346);
    b(0,3.097,depth-.254,.324,.042,.028,0xdaf1d9,glow);
    for(let i=-3;i<=3;i++)b(1.132*i,7.117,2.117,.122,.273,4.296,milk);
    for(const z of [1.811,3.535])b(0,7.16,z,8.191,.062,.194,0xfffde4,glow);
    // Close the rear face around the elevator doors and connect the steel jambs.
    for(const u of [-3.321,-.269]){
      b(u,1.619,.271,1.969,2.849,.143,0x42433e);
      for(const s of sides){
        b(u+.391*s,1.486,.353,.764,2.577,.044,0x90958e);
        b(u+.645*s,1.508,.382,.047,2.593,.023,0xb9bdb7);
      }
      b(u,2.871,.361,.331,.126,.037,0x353a37);
      b(u,2.87,.393,.056,.061,.032,0xd39050,glow);
    }
    b(-1.819,1.956,.312,.739,.866,.068,0x3b4368);
    b(-1.776,1.241,.323,.122,.366,.074,steel);
    for(let i=0;i<5;i++)b(-1.816,2.215-.115*i,.352,.528,.029,.017,milk);
    b.wall(-1.757,.268,5.123,.293);
    b(3.366,1.55,.255,1.473,2.762,.081,0x767c74);
    b(3.881,1.287,.351,.053,.226,.06,steel);
    b.wall(3.366,.226,1.503,.296);
    b(4.681,.609,2.621,.529,.094,1.704,coal);
    for(const z of [2.009,3.229])b(4.681,.361,z,.407,.492,.068,steel);
    b.wall(4.68,2.621,.531,1.704);
  }
  // Project only the four sign faces. Each quadrilateral was measured in
  // a native frame and restricted to its face; no QR or personal information.
  function decal(key,b,u,y,v,w,h){
    const text={breakfast:'早 点',bowls:'汤 粉 面',notice:'公告',lower:'校园小食'}[key];
    const signMap=texture(384,120,g=>{
      g.fillStyle=key==='notice'?'#f5efde':'#914536';g.fillRect(0,0,384,120);
      g.fillStyle=key==='notice'?'#384e46':'#fff0cc';g.font='bold 65px sans-serif';
      g.textAlign='center';g.textBaseline='middle';g.fillText(text,192,62);
    });
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:signMap}));
    obj.position.set(...b.xyz(u,y,v));obj.rotation.y=b.angle;obj.userData.readable=85*85;
    scene.add(obj);streetSigns.push(obj);
  }
  function pond(){
    // Extend the bed to the east shoulder of the high bridge. Reuse the
    // existing cupped, notched lotus geometry, keeping both decks clear.
    const old=[...groups.values()].find(g=>g.type==='lotus');
    if(!old)return;
    for(const [x,z,rx,rz,n] of [[554.5,-353.63,5.8,8.81,422],[556,-364.34,6.45,3.347,135],
        [563.48,-348.48,3.436,4.47,112],[581.438,-358.96,8.67,6.17,211],[588.911,-367.337,8.114,4.477,136]]){
      for(let j=0;j<n;j++){
        const a=j*2.4,d=sqrt((j+.12)/n),u=x+cos(a)*rx*d+rand(-.29,.29),v=z+sin(a)*rz*d+rand(-.29,.29);
        if(u<549.5||!onWater(u,v)||onBoardwalk(u,v,1.486))continue;
        const w=rand(.589,.982),y=rand(.171,.396)+.061*sin(a*.6);
        instance('lotus',u,y,v,w,w,.91*w,pick([0x628648,0x7ea956,0x709852,0x5d7c44,0x5c8145]),rand(-.21,.22),a,rand(-.37,.37),old.material,false);
        if(j%15===0){
          disk(u,.357,v,.013,.763,0x57793f);
          instance('ball',u,.783,v,.113,.175,.108,j%3?0xb67385:0xc6b88b,.11,a,-.16,mat,false);
        }
      }
    }
  }

  function track(){
    // Paired low judges' booths on the bleacher ends, light-blue bench lips
    // and white rails. Keep the supporting stairs open at both ends.
    for(const s of sides){
      const c=frame(41.09,-490+s*36.683,PI/2);
      c(0,1.634,0,3.271,3.151,2.544,0x884f47);
      c(0,4.631,0,3.352,2.866,2.519,0x9c564c);
      c(0,6.118,0,3.542,.187,2.804,stone);
      pane(c,0,4.75,1.29,2.654,1.61,3);
      c.wall(0,.01,3.392,2.565);
      for(let j=0;j<7;j++){
        const x=46.28-j*.763,y=.357+.396*j;
        box(x+.263,y+.094,-490+s*47.16,.061,.126,21.46,0x82a8c6);
        box(x-.291,y+.207,-490+s*47.16,.077,.287,21.428,0x6084aa);
      }
      for(let j=0;j<13;j++)disk(41.229,3.404,-490+s*(36.412+j*1.783),.039,1.273,steel);
      for(const y of [3.441,3.941])box(41.229,y,-490+s*47.113,.077,.059,21.411,milk);
      // End line goal nets.
      for(let j=-9;j<=9;j++){
        const x=95+j*.397;
        beam([x,2.443,-490+s*52.08],[x,.19,-490+s*54.01],.016,trim);
      }
      for(let j=0;j<8;j++)box(95,2.373-j*.292,-490+s*(52.148+j*.25),7.146,.017,.016,trim,0,mat,false);
    }
    for(let j=0;j<9;j++){
      const x=133.06+j*1.065;
      path(x,-450.53,x+1.012,-450.53,.081,0xd9bd9f,.138,.018);
      path(x,-448.79-j*.162,x+.821,-448.79-j*.162,.049,0xe0b88f,.14,.016);
    }
    // Recover the worn track apron and alternating mowing strips by the grass.
    for(let j=0;j<11;j++){
      box(94.994,.135,-537.204+9.441*j,69.376,.009,9.437,j%2?0x526d34:0x597039,0,mat,false);
    }
    for(const s of sides)for(let i=0;i<4;i++){
      const x=95+s*(36.214+i*.422);
      box(x,.131,-489.89,.412,.013,90.921,0xa05146,0,mat,false);
    }
    // The existing two rows of low-rise blocks own their footprints. Start
    // behind the second row; skip occupied sites without disturbing the seed.
    for(const [index,[z,h]] of [[-437,93],[-518,137],[-603,109],[-639,111],[-723,118],[-757,114]].entries()){
      const x=[-326,-349,-372,-395,-418,-441,-464,-487,-510,-533].find(u=>reserveSite(u,z,19,26,4));
      if(x===undefined)continue;
      outsideBlock(x,z,19,26,h,index===1?0x767e80:0x9e978e,false,index+3);
      if(index===1){
        disk(x,h+2.89,z,12.561,.907,steel);
        disk(x,h+3.654,z,9.453,.713,0x747672);
        for(let j=0;j<12;j++)box(x,h-4-j*9.013,z,19.41,.563,26.713,steel,0,mat,false);
      }else for(const d of sides)box(x,h+1.779,z+d*7.311,10.6,3.2,7.711,0x9d8e85);
    }
  }

  function avenue(){
    // 02 06:53. Use exposed turf strips to link the mature trees and
    // sidewalk while keeping the existing pedestrian axis unobstructed.
    Site17.mode=2;
    const b=frame(9.885,-367.635,PI+.034918);
    for(const s of sides){
      b(s*3.59,3.849,.963,.388,7.263,.493,0x803d35);
      for(const y of [1.987,5.648])b(s*1.434,y,.724,.085,2.904,.145,0x8f4439);
      b(s*3.853,.462,1.78,.243,.833,2.335,0x8e5c4d);
      b(s*3.853,.894,1.78,.264,.063,2.353,sand);
      b.wall(s*3.853,1.731,.24,2.318);
      b(s*8.479,.154,1.277,8.941,.228,.711,0x758947);
      const middle=s>0?11.53:6.804;
      for(const [lo,hi] of [[4.006,middle-.791],[middle+.791,12.961]]){
        const u=s*(hi+lo)*.5,d=hi-lo;
        b(u,.221,1.649,d,.406,.12,0x928f85);
        b(u,.441,1.636,d,.057,.178,trim);
        b.wall(u,1.649,d,.134);
      }
      b(s*middle,.254,1.464,1.594,.156,1.177,0x6e614b);
      b(s*middle,.216,2.076,1.631,.287,.108,stone);
      for(const k of sides)b(s*middle+.76*k,.31,1.501,.1,.166,1.227,stone);
      b.wall(s*middle,1.481,1.593,1.204);
      for(let j=0;j<5;j++){
        const u=s*(4.591+1.686*j);
        if(abs(abs(u)-middle)>.95)shrub(...b.xyz(u,.554,1.239),.754,.476,0x618348);
      }
    }
    b(0,7.519,2.371,8.016,.786,.152,0x933c40);
    b(0,7.034,2.229,8.133,.17,.484,0x6b302e);
    b(0,4.011,1.533,7.351,.403,.111,0x804344);
    for(let j=0;j<104;j++){
      const x=-16.543+j*.473;
      if(abs(x-9.877)<4.52)continue;
      path(x,-371.478,x,-369.55,.013,0x7b594c,.168,.009);
    }
    for(let j=0;j<6;j++){
      const z=-371.409+j*.346;
      path(-16.621,z,5.797,z,.013,0x906d60,.168,.009);
      path(14.04,z,32.158,z,.013,0x906d60,.168,.009);
    }
    for(const x of [3.28,16.493])lowPalm(x,-369.256,2.749);
    for(const x of [-13.736,-9.558,-5.511,.465,21.32,27.809]){
      if(!clear(x,-368.656,1.927,.734))continue;
      ebike(x,-368.656,.353,0x3e4451);wall(x,-368.656,1.878,.753);
    }
    Site17.mode=0;
  }
  function easternCorner(){
    const a=.0691,bed=frame(649.148,-246.12,PI/2+a);
    for(let j=0;j<6;j++){
      const u=1.369-j*1.311,h=.789+.059*j;
      bed(u,h/2,0,1.31,h,.414,0x9b9485);
      bed(u,h,.017,1.33,.082,.484,0xc0bbab);
      bed(u,h+.492,.147,.055,.991,.056,steel);
      bed(u-.01,h+.981,.145,1.382,.046,.061,trim);
      for(let k=-2;k<=2;k++)bed(u+.228*k,h+.481,.144,.024,.947,.029,trim);
      bed.wall(u,.009,1.327,.403);
    }
    for(let k=0;k<9;k++){
      const z=-247.19+.716*k;
      disk(649.011+(z+247.19)*.07,.193,z,.035,.33,0x6b7052);
    }
    const x=652.24,z=-250.8;
    if(clear(x,z,2.13,4.844,.521)){
      path(652.062,-253.146,652.418,-248.363,2.204,0x717374,.114,.115);
      streetCar(x,z,PI+a,0xe86598);
    }
    const rope=[];
    for(const [X,Z] of [[652.744,-246.633],[652.929,-244.567]]){

      if(!clear(X,Z,.415,.414,.45))continue;
      box(X,.155,Z,.413,.083,.41,coal);
      for(let k=0;k<4;k++)disk(X,.233+.137*k,Z,.167-.031*k,.138,k%2?milk:0x334c81);
      wall(X,Z,.361,.361);
      rope.push([X,Z]);
    }
    if(rope.length===2&&clear(652.835,-245.6,.203,1.459,.36)){
      const along=t=>[652.744+.185*t,.699-.284*t*(1-t),-246.633+2.066*t];
      for(let i=0;i<10;i++)beam(along(i*.1),along((i+1)*.1),.022,i%2?milk:0xb03735);
      wall(652.835,-245.6,.21,1.718);
    }
  }

  function food(){
    const b=frame(-143,-364,PI);
    decal('breakfast',b,0,3.257,.314,4.024,1.219);
    decal('bowls',b,6.6,3.257,.314,4.024,1.219);
    decal('lower',b,6.6,.911,.341,3.974,1.052);
    for(const s of sides){
      b(s*.173,1.442,.306,.053,.721,.061,0x995736);
      b(s*1.319,2.094,.241,.531,.2,.039,0xb94834);
      b.sign('早餐',s*1.319,2.094,.267,.359,.127);
    }
    b.sign('回收',3.03,1.488,1.282,.278,.116,'#eff1db');
    b(3.035,1.487,1.266,.326,.17,.026,0x304689);
    b(3.042,1.332,1.217,.038,.31,.055,steel);
    for(const u of [-2.109,2.107,4.664,8.097]){
      b(u,4.043,2.226,.034,.369,.051,coal);
      b(u,3.889,2.228,.264,.163,.141,coal);
      b(u,3.886,2.305,.197,.107,.022,0xf0edd3,glow);
    }
    for(const u of [-.406,2.102])ring(-143-u,.175,u<0?-367.414:-368.649,.342,.024,0x535659,.342,0,TAU,24);
  }
  try{parcel();yong();dorm();hotel();lobby();pond();track();avenue();easternCorner();food()}
  finally{seed=saved}
}

;

'use strict';
// One closed, arc-length parameterised path per street loop. Moving vehicles
// never enter the static wall graph. Their live footprint is tested separately.
const Traffic7=(()=>{
  const cars=[],templates=[],roads=[],stats={brakes:0,yields:0,retired:0};
  let built=false,clock=0;
  const hull=(a,b,pad=.13)=>{
    const x=b.x-a.x,z=b.z-a.z;
    if(abs(x)>5.6+pad||abs(z)>5.6+pad)return false;
    const c=abs(cos(a.h-b.h)),s=abs(sin(a.h-b.h));
    const w=1.083*(1+c)+2.338*s+pad,d=2.338*(1+c)+1.083*s+pad;
    for(const h of [a.h,b.h]){
      const C=cos(h),S=sin(h);
      if(abs(x*C+z*S)>w||abs(x*S-z*C)>d)return false;
    }
    return true;
  };
  function touches(c,x,z,gap){
    return abs(c.x-x)<3+gap&&abs(c.z-z)<3+gap&&Garage.distance2(c.x,c.z,c.h,x,z)<gap*gap;
  }
  function contact(x,z,gap=.58,ignore=null){
    for(const c of cars)if(c!==ignore&&touches(c,x,z,gap))return c;
    return null;
  }
  function open(x,z,bike=false,h=0){
    if(contact(x,z))return false;
    if(!bike)return true;
    const dx=.67*sin(h),dz=.67*cos(h);
    return !contact(x+dx,z-dz,.53)&&!contact(x-dx,z+dz,.53);
  }
  function free(c,skip=null){
    for(const q of cars)if(q!==skip&&c!==q&&hull(c,q))return false;
    return true;
  }
  function near(x,z){return contact(x,z,2.35)!==null}
  function clearForSpawn(p,skip){
    if(!free(p,skip)||touches(p,hero.x,hero.z,7))return false;
    for(const a of pedestrians)if(touches(p,a.px,a.pz,1.5))return false;
    for(const c of Garage.moved)if(hull(p,c,.32))return false;
    return true;
  }
  function setAt(c,d){
    c.s=(d+c.road.length)%c.road.length;c.road.position(c.s,c);
  }
  // Used only at a new map arrival, before the first frame at the new view.
  function arrival(x,z){
    if(hero.alt>2.6)return;
    for(const c of cars)if(touches(c,x,z,.58)){
      for(let j=0;j<40;j++){
        const d=c.s-(32+j*7.33),p=c.road.position(d);
        if(clearForSpawn(p,c)&&!touches(p,x,z,12)){
          setAt(c,d);c.v=0;c.hold=0;break
        }
      }
    }
  }
  function take(c){
    const i=cars.indexOf(c);
    if(i<0)return false;
    cars.splice(i,1);stats.retired++;
    c.transit=false;c.parts=templates[c.paint].slice();
    return true;
  }
  function init(){
    if(built)return;
    built=true;
    const oldSeed=seed;seed=17706;
    for(const col of [0x324e67,0xe5e0d8,0x995448,0xa0a6a8,0x38393e,0xc8d3d4,0xe5e2d8]){
      const prototype=streetCar(0,0,0,col,true);
      templates.push(prototype.parts);
    }
    seed=oldSeed;
    roads.push(...roads7.map(circuit7));
    for(let i=0;i<roads.length;i++){
      const road=roads[i],n=road.count;
      for(let j=0;j<n;j++){
        const id=cars.length,paint=(id*5+floor(id/6))%templates.length;
        const c={road,id,paint,transit:true,wait:0,hold:0,spin:0,dist:0,next:{},bias:.94+.08*sin(15.1*id),v:0};
        const start=(j+(i===0?.16:.34)+.093*sin(id*4.1))*road.length/n;
        for(let k=0;k<50;k++){
          setAt(c,start+k*1.15);
          if(clearForSpawn(c,null)){
            c.v=min(c.limit*.8,5.6);cars.push(c);break
          }
        }
      }
    }
    drawCars=fleet(scene,cars.length);
  }
  let drawCars;
  function render(){if(drawCars)drawCars(cars)}
  function fleet(host,capacity,scale=null){
    const batches=[];
    // One draw per geometry/material pair even with dozens of running cars.
    const map=new Map();
    for(const [i,{mesh,m,type}]of templates[0].entries()){
      const material=mesh.material,key=type+'/'+material.id;
      if(!map.has(key))map.set(key,{type,material,parts:[]});
      const e=m.elements,axle=['tire','rim'].includes(type)||type==='box'&&abs(e[13]-.337)<.003&&abs(e[14])>1.37;
      const wheel=axle?(e[14]>0?2:0)+(e[12]>0?1:0):-1;
      map.get(key).parts.push({i,wheel});
    }
    for(const {type,material,parts} of map.values()){
      const node=new T.InstancedMesh(geos[type],material,capacity*parts.length);
      node.name='车流 · '+type;node.count=0;node.frustumCulled=false;node.receiveShadow=true;
      node.instanceMatrix.setUsage(T.DynamicDrawUsage);host.add(node);
      batches.push({node,parts,type});
    }
    const lamp=new T.InstancedMesh(geos.box,new T.MeshBasicMaterial(),capacity*4);
    lamp.count=0;lamp.frustumCulled=false;lamp.name='车流 · 灯组';host.add(lamp);const light=lamp;
  const X=new T.Matrix4(),Y=new T.Matrix4(),local=new T.Matrix4(),pivot=new T.Matrix4(),wheelPose=Array.from({length:4},()=>new T.Matrix4());
  const stopLux=new T.Color(0xff4327),dim=new T.Color(0x9b2420),front=new T.Color(0xffefbe);
  return function(cars){
    if(!built)return;
    for(const b of batches)b.node.count=0;
    light.count=0;
    const eye=camera.position;
    for(const c of cars){
      const r=(eye.x-c.x)**2+(eye.z-c.z)**2+eye.y**2;
      if(r>370**2)continue;
      const y=host===scene?max(.066,campusFloor(c.x,c.z)):.055;
      X.makeRotationY(PI-c.h).setPosition(c.x,y,c.z);
        if(scale)X.scale(scale);
      if(r<105**2)for(let k=0;k<4;k++){
        const u=k%2?.89:-.89,v=k>1?1.433:-1.42;
        const p=wheelPose[k].makeRotationY(k>1?-c.wheel:0).multiply(Y.makeRotationX(c.spin));
        p.setPosition(u,.335,v).multiply(pivot.makeTranslation(-u,-.335,-v)).premultiply(X);
      }
      for(const {node,parts,type} of batches){
        const shell=type==='shell'||type==='glazed'||type==='roof';
        if(!shell&&type!=='tile'&&r>105**2)continue;
        for(const {i,wheel} of parts){
          const {m,tone}=templates[c.paint][i],index=node.count++;
          node.setMatrixAt(index,Y.multiplyMatrices(wheel<0?X:wheelPose[wheel],m));
          node.setColorAt(index,tone);
        }
      }
      for(const sign of sides){
        if(c.brake||evening===2){
          local.makeScale(.409,.097,.04).setPosition(.60*sign,.80,-2.313);
          light.setMatrixAt(light.count,Y.multiplyMatrices(X,local));light.setColorAt(light.count++,c.brake?stopLux:dim);
        }
        if(evening===2){
          local.makeScale(.373,.11,.077).setPosition(.609*sign,.693,2.253);
          light.setMatrixAt(light.count,Y.multiplyMatrices(X,local));light.setColorAt(light.count++,front);
        }
      }
    }
    for(const {node} of batches){
      node.visible=node.count>0;
      if(node.visible){node.instanceMatrix.needsUpdate=true;node.instanceColor.needsUpdate=true}
    }
    light.visible=light.count>0;
    if(light.visible){light.instanceMatrix.needsUpdate=true;light.instanceColor.needsUpdate=true}
  }
  }
  function updateCar(c,dt){
    const x=c.x,z=c.z,S=sin(c.h),C=cos(c.h),v=c.v;
    let target=c.limit*c.bias,reason='',hard=false;
    // Speeds are in metres/second. Brake early for a moving pedestrian.
    // A swept hull test below is independent of this anticipation step.
    function yieldTo(px,pz,across,along,pace,why){
      const dx=px-x,dz=pz-z;
      if(abs(dx)>26||abs(dz)>26)return;
      const lateral=abs(dx*C+dz*S),ahead=dx*S-dz*C;
      // An occupied stop must first be vacated. The physical player is always protected.
      if(ahead<.08||lateral>across||(why==='arrival'&&ahead<3.25))return;
      const gap=ahead-along,cap=sqrt(max(0,pace*pace+7.4*(gap-.85)));
      if(cap<target){target=cap;reason=why}
    }
    const landing=flightState.transition?.to===0,player=landing?flightState.transition.route?.ground||hero:hero;
    const grounded=started&&!watching&&(hero.alt<2.4||landing);
    if(grounded&&!Garage.active){
      // Leave the pedestrian crossing open at the U-turn. Queue on
      // the approach, never in the bend or in front of a shop entrance.
      if(c.road===roads[0]&&S<-.91&&z< -377.6&&x> -147.25&&x< -114&&
         abs(player.x+153)<29&&abs(player.z+375.94)<2.33){
        const cap=sqrt(7.4*max(0,x+145.8));
        if(cap<target){target=cap;reason='crosswalk'}
      }
      const dx=player.x-x,dz=player.z-z;
      if(abs(dx)<24&&abs(dz)<24){
        const t=clamp((dx*S-dz*C-2.5)/max(1,v),0,.75);
        if(CampusNav.active){
          const goal=CampusNav.active.points.at(-1);
          if(abs(goal.x-player.x)+abs(goal.z-player.z)<23)yieldTo(goal.x,goal.z,2.3,3.94,0,'arrival');
        }
        yieldTo(player.x,player.z,ride.active?2.6:2.02,ride.active?4.13:3.35,0,'player');
        yieldTo(player.x+motion.velocity.x*t,player.z+motion.velocity.z*t,2.02,3.42,0,'player');
        // A car that has been hailed stays parked until the person moves away.
        if(!CampusNav.active&&!ride.active&&touches(c,player.x,player.z,1.97)&&v<2.6){target=0;reason='door'}
      }
    }
    // Two approaches meet inside the west-gate loop. Reserve the box
    // before the stop line so a waiting car doesn't block the crossing.
    if(c.road===roads[0]&&x> -136&&x< -112.1&&z< -370&&S>.94&&cars.some(q=>q.road===c.road&&q.x> -111&&q.x< -103&&q.z< -350&&q.z> -377.9&&cos(q.h)>.1)){
      target=min(target,sqrt(7.8*max(0,-115.55-x)));reason='junction';
    }
    if(c.road===roads[0]&&x> -108&&x< -104&&z< -348&&z> -367.1&&C>.9&&cars.some(q=>q.road===c.road&&q.x>= -112.1&&q.x< -99&&q.z< -370&&sin(q.h)>.94)){
      target=min(target,sqrt(7.8*max(0,z+364.25)));reason='junction';
    }
    for(const q of cars){
      if(q===c||abs(q.x-x)>26||abs(q.z-z)>26)continue;
      if(q.road===c.road&&(q.s-c.s+q.road.length)%q.road.length>30)continue;
      const pace=q.v*max(0,cos(q.h-c.h));
      yieldTo(q.x,q.z,2.39,5.36,pace,'traffic');
      if(q.road===c.road&&(q.s-c.s+q.road.length)%q.road.length<5.84){target=0;reason='queue'}
    }
    for(const q of Garage.moved)yieldTo(q.x,q.z,2.53,5.12,0,'manual');
    for(const p of pedestrians){
      if(abs(p.px-x)>22||abs(p.pz-z)>22)continue;
      const t=clamp(((p.px-x)*S-(p.pz-z)*C-2.4)/max(v,1),0,1.2)*p.dir*p.speed;
      yieldTo(p.px,p.pz,1.93,3.31,0,'crossing');
      yieldTo(p.px+p.tx*t,p.pz+p.tz*t,1.94,3.37,0,'crossing');
    }
    c.v=v+clamp(target-v,-dt*6.8,dt*2.45);
    const ds=(v+c.v)*.5*dt,future=c.road.position(c.s+ds,c.next);
    if(grounded&&!Garage.active){
      if(touches(future,player.x,player.z,ride.active?1.27:.75)){hard=true;reason='player'}
    }
    for(const p of pedestrians){
      if(touches(future,p.px,p.pz,.7)){hard=true;reason='crossing';break}
    }
    for(const q of Garage.moved)if(hull(q,future,.21)){hard=true;reason='manual';break}
    if(!free(future,c)){hard=true;reason='traffic'}
    if(hard)c.v=0;
    else {c.s=(c.s+ds)%c.road.length;Object.assign(c,future);c.dist+=ds;c.spin=(c.spin+ds/.335)%TAU}
    if(c.v<.04)c.wait+=dt;else c.wait=0;
    const braking=c.v<v-.04||c.v<.06;
    if(braking&&!c.brake){stats.brakes++;if(reason==='player'||reason==='crossing')stats.yields++}
    c.brake=braking;c.reason=reason;
  }
  function tick(dt){
    if(!built||!dt)return;
    // No physics step exceeds 0.04 s. At top speed that is <0.46 m.
    for(let left=dt;left>1e-9;left-=.04){
      const h=min(.04,left);clock+=h;
      for(const c of cars)updateCar(c,h);
    }
  }
  return {init,tick,render,fleet,contact,open,free,hull,arrival,near,take,templates,cars,roads,stats,get time(){return clock}};
})();

;

const touring7=/*SHIPAI:touring7*/null;
Object.assign(extraFrames5,/*SHIPAI:extraRoutes*/null);
Object.assign(corrected6,{"29":"旧门内院","37":"华师大厦林荫侧门","67":"砺儒楼玻璃转角","94":"东十九外侧钢板路","149":"沁园弯道","155":"沁园东翼","158":"生活街工程板","159":"洗衣店转角","180":"荷塘桥头石坡","188":"书院内院","203":"北门红砖路","221":"宿舍快递柜","223":"雍园西侧","224":"球场旁宿舍 · 楼号待核","234":"酒店转角黑石","237":"训练馆北门厅","240":"折桥望荷塘","245":"西区田径场看台","264":"玉兰路红门廊","284":"蓝网转弯路","287":"美食坊入口"});


;

'use strict';
// Front courts of lots 001–049. Units are metres, u increases along the drive,
// d points away from the road on either side. Keep the middle path unobstructed.
function south8(q,a) {
  const id=q.index+1;
  if(id>49)return;
  // Buildings change side as rotated widths are remeasured. Mirror every
  // forecourt with its mesh, including offset doorways and sloping front faces.
  const surveyed=[-1,1,-1,1,-1,1,-1,1,-1,1,-1,1,-1,1,1,1,1,-1,1,-1,1,-1,1,-1,1,1,-1,1,-1,1,1,1,-1,1,-1,1,-1,1,-1,1,-1,-1,1,-1,1,-1,-1,1,-1];
  const mirror=q.side*surveyed[id-1];
  const both=[-1,1];
  const box=(u,y,d,w,h,l,c)=>a.box(mirror*u,y,d,w,h,l,c);
  const post=(u,d,h,r=.14,c=0x395963)=>a.cyl(mirror*u,.046+h/2,d,r,h,r,c);
  const tile=(u,d,w,l,c,h=.084)=>box(u,h-.019,d,w,.038,l,c);
  const tree=(u,d,h=9,k='broad')=>a.tree(mirror*u,d,h,k);
  const bed=(u,d,w,l=1.48,h=.57)=>a.hedge(mirror*u,d,w,l,h);
  const brick=0xb37b62,stone=0xb6b3a6,cream=0xe2dfce,teal=0x32676a,metal=0x434e51;
  function path(u,d,w,l,paver=stone,gap=2.5){
    tile(u,d,w,l,paver);
    const n=Math.max(1,Math.floor(w/gap));
    for(let i=1;i<n;i++)tile(u-w/2+w*i/n,d,.035,l,0x7b776a,.09);
    for(let i=1,m=Math.floor(l/gap);i<m;i++)tile(u,d-l/2+l*i/m,w,.035,0x7b776a,.091);
    for(const s of both)tile(u+s*(w/2-.28),d,.12,l,cream,.094);
  }
  function bench(u,d,w=2.18,tone=0x986543){
    for(const s of both)box(u+s*w*.37,.272,d,.18,.47,.54,0x767268);
    for(const t of [-1,0,1])box(u,.535,d+.184*t,w,.091,.169,tone);
  }
  function shelter(u,d,w,l,tone,h=2.6,beam=metal){
    const n=Math.ceil(w/4.9);
    for(let i=0;i<=n;i++){
      const x=u+(i/n-.5)*(w-.45);
      for(const s of both)box(x,h/2+.05,d+s*(l*.5-.26),.13,h,.13,beam);
      box(x,h+.035,d,.14,.114,l,beam);
    }
    box(u,h+.139,d,w,.136,l,tone);
    box(u,h+.057,d-l/2,w,.15,.11,beam);
    for(let i=0;i<w-.36;i+=1.21)box(u-w/2+.25+i,h+.216,d,.046,.046,l,cream);
  }
  function baluster(u,d,w,y=.85,color=metal){
    const n=Math.ceil(w/2.7);
    for(let i=0;i<=n;i++)post(u+(i/n-.5)*w,d,y,.094,color);
    for(const k of [.44,.99])box(u,.042+y*k,d,w,.073,.08,color);
  }
  function bollard(u,d,s=.65){
    post(u,d,s,.27,0x8d8f86);
    a.cyl(mirror*u,s+.035,d,.347,.194,.347,0xb6b9b5);
    a.cyl(mirror*u,s-.137,d,.279,.096,.279,0xe5ca83);
  }
  function bicycleStands(u,d,n){
    tile(u,d,n*.73+.28,1.7,0x888c87);
    for(let j=0;j<n;j++){
      const x=u+(j-(n-1)/2)*.73;
      for(const s of both)post(x+.19*s,d,.57,.048,0x97a09e);
      box(x,.622,d,.426,.056,.053,0xbdc4c2);
    }
    box(u,.15,d,n*.73,.122,.08,metal);
  }
  function cabinet(u,d,w=4.9,tone=0x245c92){
    const n=Math.floor(w/.48);
    box(u,.17,d,w+.27,.238,.9,0x777a75);
    box(u,1.20,d,w,1.9,.69,0x253e4b);
    for(let i=0;i<n;i++){
      const x=u+w*((i+.5)/n-.5);
      for(let j=0;j<5;j++)box(x,.46+j*.371,d-.354,w/n-.021,.347,.038,tone);
      box(x+w/n*.34,1.2,d-.384,.03,1.83,.024,0x7392a1);
    }
    box(u,1.24,d-.396,.28,.47,.062,0x192c32);
    box(u,1.28,d-.43,.222,.228,.024,0x9db7bb);
    box(u,2.184,d,w+.232,.127,1.04,cream);
  }
  function courtLight(u,d,h=8.46){
    post(u,d,h,.184,0x6d776f);
    box(u,h,d,1.53,.121,.132,metal);
    for(const j of [-1,0,1]){
      box(u+j*.486,h+.205,d,.441,.351,.297,metal);
      box(u+j*.486,h+.205,d+.158,.394,.299,.034,0xefebd0);
    }
  }
  // Front-face offsets follow the sampled lower-storey wall of the mesh.
  // Lobby additions are independent structures with columns down to the plinth.
  function lobby(u,d,w,tone,roof=cream,h=3.51){
    const depth=2.08;
    tile(u,d-.72,w+.54,3.3,0x898578,.115);
    box(u,1.56,d-.24,w-.66,3.03,.59,0x385258);
    for(const k of [-2,-1,0,1,2])box(u+k*(w-.68)/4,1.57,d-.559,.086,3.061,.07,0x8c8f87);
    box(u,2.49,d-.565,w-.65,.09,.078,0x8c8f87);
    for(const s of both){
      box(u+s*(w*.5-.22),h*.5,d-.99,.4,h,1.93,tone);
      box(u+s*.12,1.31,d-.644,.042,.61,.066,0xd4ad6a);
    }
    box(u,h-.318,d-1.56,w,.56,.59,tone);
    box(u,h,d-.769,w+.29,.188,depth+.45,roof);
  }
  function pier(x,d,n,col,w=.37){
    const h=n*3.49+.15;
    box(x,h*.5,d-.16,w,h,.87,col);
    box(x,.49,d-.22,w+.18,.892,1.01,0x888479);
  }
  function screen(x,d,n,col){
    // A three-sided return around a services riser, tucked into the wall.
    const h=n*3.49;
    for(const s of both)box(x+.76*s,h*.5,d-.236,.14,h,.92,col);
    box(x,h*.5,d-.427,1.512,h,.25,0x555d5a);
    for(let i=0;i<n;i++){
      const y=i*3.49+.293;
      box(x,y,d-.36,1.644,.174,.91,col);
      for(let j=0;j<6;j++)box(x,y+.371+.522*j,d-.6,1.481,.268,.14,col);
    }
  }
  function dorm(k){
    // West III, IV, I and II share a stripe pattern but not the same ground floor.
    const tone=[0x905643,0xc4b9a0,0x805b4a,0x506872][k];
    box(0,3.263,17.411,5.38,.172,2.07,0xd8d3c0);
    for(const s of both){
      box(s*2.364,1.629,16.72,.26,3.208,.263,tone);
      box(s*2.364,.371,16.72,.339,.649,.337,0x7e776d);
    }
    path(0,14.46,5.48,4.65,k%2?0x989087:0xc39a7c,1.79);
    for(const x of [-1,1])bollard(x*2.24,13.46);
    // 088–089 show the low street elevations with closely spaced window
    // units, common vertical drainage and individual condenser shelves.
    const outer=[16.77,18.14,15.49,14.97][k],upper=[4,3,5,3][k];
    for(const t of both){
      const x=t*outer;
      box(x,9.75,19.102,.102,19.46,.34,0xd7c3ae);
      for(let j=0;j<upper;j++){
        const y=1.256+j*3.264;
        const ux=x-t*(k===1||k===3?1.28:.87);
        box(ux,y-.364,18.87,1.14,.117,.826,0xccc3aa);
        box(ux,y,18.89,.974,.653,.74,0xe5e2d4);
        box(ux,y,18.508,.599,.509,.036,0xa8a89b);
        for(const z of [-1,0,1])box(ux,y+z*.15,18.485,.534,.045,.022,metal);
      }
      if(k===0||k===3){
        const w=k===0?12.64:9.61;
        box(t*(4.16+w/2),3.396,18.05,w,.155,2.45,cream);
        box(t*(4.16+w/2),3.266,16.86,w,.173,.17,0xb6b2a7);
      }
      if(k===2)box(t*1.642,9.79,18.735,.179,19.54,.69,cream);
    }
    if(k===0){
      bed(11.4,14.35,14.26,2.21);
      for(const x of [7.5,12.3,17.2])tree(x,14.35,8.1+x*.12,'banyan');
      shelter(-11.6,16.078,11.73,2.57,0xb8c4c5);bicycleStands(-11.6,15.58,14);
    }else if(k===1){
      for(const x of [-16,-9,9,16]){
        bed(x,14.03,4.58,1.8,.39);tree(x,14.03,10.4,'broad');
      }
      bicycleStands(13.1,16.58,12);bench(-12.3,16.53,3.14);
    }else if(k===2){
      for(const x of [-16,-10,14])tree(x,14.38,10.9,'banyan');
      cabinet(-9.84,17.42,7.15);shelter(-9.84,16.79,8.08,2.17,0x556169);
      bed(11.78,16.035,10.4,1.34,.58);
    }else{
      for(const x of [-13,13])tree(x,13.6,9.8,'broad');
      bed(-11.6,16.13,12.59,1.63);
      bicycleStands(9,14.57,7);
      baluster(-10.38,14.79,10.05,.736,0x365a55);
    }
  }
  switch(id){
  case 1:
    path(0,17.43,11.57,11.13,0x9a9690);
    for(const s of both){
      tile(s*3.48,17.26,.146,10.39,0xecd57d,.101);
      for(let k=0;k<4;k++)bollard(s*3.79,13.35+2.56*k,.623);
      tree(s*13.54,21.23,12.25,'banyan');
    }
    for(const z of [14,17.82,21.64])tile(0,z,6.93,.102,0xf0d46b,.099);
    bed(-10.8,14.79,6.7,2.08);bench(-9.43,16.68);
    break;
  case 2:
    path(1.7,17.67,56.94,8.83,0xc6b596,3.48);
    for(const x of [-20.2,-6.4,15.2,25.7]){
      a.cyl(mirror*x,.109,18.45,.723,.023,.723,0x5a5c5a);
      a.cyl(mirror*x,.124,18.45,.601,.018,.601,0x404342);
    }
    for(const x of [-28.7,30.5])tree(x,15.66,11.6,'banyan');
    for(const x of [-21,21.5])bicycleStands(x,14.37,11);
    for(const x of [-7.4,10.5])baluster(x,14.39,5.48,.63,0x486b71);
    break;
  case 3:
    path(1.2,14.86,29.7,5.14,0xc6bdb0,1.43);
    for(const s of both){
      for(let j=0;j<6;j++)bollard(s*(6+j*2.22),13.51,.415);
      bed(s*22.48,13.76,9.91,1.94,.49);tree(s*24,13.76,13.5,'banyan');
    }
    break;
  case 4:
    for(const x of [-17.01,-11.8,12.91,17.82]){
      bed(x,14.22,3.91,2.03,.42);tree(x,14.22,12.4,'palm');
    }
    for(const s of both)for(let i=0;i<3;i++)bollard(s*(4.95+i*1.81),15.31,.37);
    path(0,15.24,8.41,5.78,0xbba893,1.43);
    break;
  case 5:
    for(const x of [-23.71,-13.74,12.93,20.76]){
      bed(x,14.34,5.62,1.69,.422);tree(x,14.34,11.21,'banyan');
    }
    for(const x of [-18.46,15.97])baluster(x,16,8.76,.637,0xabab9d);
    path(3.84,14.37,7.87,4.04,0x9a968d,1.28);
    break;
  case 6:
    for(const s of both){
      const u=4.75+s*19.62;
      bed(u,16.07,15.61,1.72,.524);
      for(const j of [-1,0,1])tree(u+5.64*j,16.12,12.95,'palm');
      for(let j=0;j<4;j++)bollard(4.75+s*(3.48+j*1.72),14.11,.445);
    }
    path(4.75,15.36,13.05,5.24,0x938e85);
    bicycleStands(-16.7,13.71,7);
    break;
  case 7:case 8:case 11:case 12:dorm([7,8,11,12].indexOf(id));break;
  case 9:case 10:
    for(const s of both){
      bed(s*14.47,14.48,18.67,1.86,.43);
      for(const j of [-1,0,1])tree(s*14.48+j*6.91,14.48,id===9?10.41:8.35,id===9?'banyan':'broad');
      if(id===9)bench(s*14.34,12.73,4.1);else bicycleStands(s*14.42,12.82,9);
    }
    if(id===9)path(0,14.36,6.9,4.16,brick,1.34);
    else for(const s of both)courtLight(s*24.91,14.63);
    break;
  case 13:
    for(let i=-5;i<=5;i++){
      const x=i*21.35,d=17.84-x*.012;
      for(const k of [-1,1])pier(x+k*5.2,d,2,0x996353,.39);
      box(x,7.48,d-.22,11.03,.271,1.024,0x47715b);
      if(i%2===0)lobby(x,d,6.61,0x875744,0x537664,3.53);
      else {bed(x,14.26,13.2,2.21,.526);tree(x,14.26,11.84,'banyan')}
    }
    break;
  case 14:
    for(const x of [-21,-16.26,-11,10.92,16,21.4])tree(x,14.1,11.6,'broad');
    for(const s of both){
      bed(s*15.11,16.99,17.45,1.5,.63);
      bench(s*8.73,13.74,2.34);
    }
    break;
  case 15:
    for(const x of [-23.82,-16.9,-10.03,14.54,20.59,26]){
      bed(x,14.04,4.53,1.89,.564);tree(x,14.04,11.88,'palm');
    }
    path(3.92,14.44,11.28,4.52,brick,1.134);
    break;
  case 16:
    lobby(6.24,19.62,5.56,0x985148,0xf1d8ba,3.19);
    for(const x of [-17.48,-3.08,10.83,20.14])box(x,16.16,19.892,.247,32.24,1.641,cream);
    bed(-8.39,15.04,22.98,2.23);tree(-14.77,15.03,11.28,'broad');tree(-5.94,15.03,9.66,'flower');
    shelter(17.21,16.45,10.44,2.82,0x507365);bicycleStands(17.21,16.37,11);
    break;
  case 17:case 19:
    for(const s of both){
      const u=s*(id===17?21.62:16);
      if(id===17)courtLight(s*37.91,14.56);
      shelter(u,14.25,9.22,2.57,id===17?0x59766c:0x38809a);
      bench(u,14.6,7.7);
      for(const t of [-1,1])tree(u+t*7.19,14.17,id===19?10.25:8.43,'broad');
    }
    if(id===19){bed(-6.45,14.73,3.33,1.46);bench(7.16,14.54);}
    else path(0,14.37,15.66,4.5,brick,2.43);
    break;
  case 18:
    path(10.27,20.6,5.11,16.61,0xb8775e,1.34);
    for(const x of [-26,-17,-8,4,18,27,34]){
      bed(x,14.14,6.42,2.68,.53);tree(x,14.14,10.61,'banyan');
    }
    for(const x of [-28,-12,25])bench(x,16.31,3.12);
    break;
  case 20:
    // The low rear wall belongs to the narrow east bleacher. Preserve it
    // and add the trackside strip instead of treating it as the main stand.
    for(let j=0;j<11;j++){
      const x=-17.48+j*7.5;
      box(x,1.95,16.345,.213,3.81,.352,0xb8b3a7);
      box(x+3.75,3.71,16.32,7.508,.17,.35,0x5c745d);
      if(j%2===0&&j!==2)bed(x+3.8,15.46,5.35,1.127,.8);
    }
    for(const s of both){
      for(const j of [18,34,51,68])tree(s*j,13.88,10.54,'broad');
      shelter(s*58,14.18,11.84,2.85,0x345264);
      tile(s*58,14.18,12.44,3.24,0x507ba3);
      bicycleStands(s*58,14.33,13);
      for(const k of [10,42,77])courtLight(s*k,14.03,11.65);
    }
    path(0,14.38,12.89,4.04,brick,1.2);
    break;
  case 21:
    for(const s of both){
      baluster(s*24.47,15.53,35.05,1.12,0x63939b);
      for(const k of [12.4,25.1,38.5])tree(s*k,13.64,9.67,'palm');
    }
    path(0,14.1,8.51,4.07,0x8facae,1.58);
    break;
  case 22:
    path(0,14.39,49.86,4.17,0xb46a4e,1.9);
    for(const s of both){
      for(const k of [7.65,16,23.61]){
        bed(s*k,14.72,3.51,1.82,.46);
        tree(s*k,14.72,10.9,'banyan');
      }
      bench(s*11.76,13.21,3.14);
    }
    break;
  case 23:
    lobby(-6.77,22.51,8.37,0x7e3b3c,0xbfc2bd,3.66);
    path(-6.77,16.46,9.07,7.8,0xbebbb4);
    for(const x of [-20,-15,6,13.21,20]){
      bed(x,16.47,4.3,2.16,.62);tree(x,16.47,10.14,'broad');
    }
    break;
  case 24:
    for(const x of [-28.72,-17.79,17.79,28.72]){
      bed(x,14.64,8.57,2.23,.734);
      tree(x,14.64,13.56,'banyan');
    }
    for(const s of both)for(let j=0;j<4;j++)bollard(s*(4.96+j*1.96),13.11);
    path(0,14.29,7.21,4.15,0xa8a198,1.83);
    break;
  case 25:
    for(const x of [-19.21,-11.83,-4.47,2.97,10.29,17.8])pier(x,21.71+.187*x,7,0xeadfc9,.53);
    lobby(-.75,21.57,6.26,0x846451,0xe7dbbf,3.59);
    for(const s of both){
      bed(s*13.43,14.39,13.05,2.77,.39);
      tree(s*13.4,14.4,11.53,'banyan');
    }
    path(-.75,15.82,6.54,7.03,stone,1.38);
    break;
  case 26:
    screen(-15.5,17.94,7,0xbcac98);screen(16.12,19.63,7,0xbcac98);
    lobby(7.28,19.21,6.84,0x626f74,0xdecec1,3.64);
    shelter(-8.6,15.92,9.82,2.91,0x466655);
    bicycleStands(-8.6,15.8,11);
    bed(16.65,14.9,8.17,2.12);tree(16.67,14.9,9.8,'flower');
    break;
  case 27:
    path(0,18.24,12.76,11.96,0xb8927e,2.29);
    for(const s of both){
      bed(s*16.32,14.91,14.4,3.01,.41);
      for(const x of [10.79,21.46])tree(s*x,14.91,12.63,'palm');
      bicycleStands(s*25.41,14.33,5);
    }
    break;
  case 28:
    path(0,14.06,19.69,4.09,0xb88f7f,1.92);
    for(const s of both){
      bed(s*12.26,14.21,3.53,2.16,.37);
      tree(s*12.26,14.21,10.72,'palm');
    }
    break;
  case 29:
    path(0,16.32,29.86,8.06,0xb89d8c,2.86);
    for(const s of both){
      tile(s*37.97,18.69,37.42,9.37,0x748858);
      for(const i of [23,33,44,54]){
        bed(s*i,18.89,6.82,2.51,.643);
        tree(s*i,18.89,i===23?14.69:11.52,i===23?'palm':'banyan');
      }
      for(const i of [26,39,52])bench(s*i,13.44,3.13);
    }
    break;
  case 30:
    for(const s of both){
      tile(s*10.16,32.21,9.84,35.1,0x6c8846);
      for(const z of [20.75,31.72,43.3])tree(s*11.02,z,12.51,'banyan');
      for(const z of [19.21,27.85,36.47])bed(s*6.42,z,1.04,7.83,.51);
      bench(s*7.69,41.36,2.48);
    }
    path(0,14.26,5.52,4.09,0xbb9887,1.21);
    break;
  case 31:
    path(-22.7,16.67,6.73,8.61,0xbba797,1.6);
    bed(9.82,15.2,19.65,3.11,.4);
    for(const x of [4.21,13.73,24.77])tree(x,15.4,10.93,'broad');
    bicycleStands(-15.39,16.38,7);
    break;
  case 32:
    for(const s of both){
      const x=s*18.52;
      tile(x,14.68,19.8,4.511,0x6b8646);bed(x,15.44,8.56,1.14,.45);
      tree(x+s*6.99,14.31,10.81,'broad');
    }
    path(-1.21,14.79,9.69,5.25,0xbab6a9,1.58);
    break;
  case 33:
    for(const x of [-22,-16,-10,4,10,16,22])pier(x,21.89-.194*x,5,0xebe6d8,.416);
    lobby(-3.51,22.52,8.19,0xcdb9a0,0xdcdacb);
    shelter(-19.17,16.59,15.06,2.68,0xa98d71);
    bicycleStands(-19.17,16.59,16);
    path(-3.51,16.23,8.92,7.81,brick,1.41);
    for(const x of [8.32,15.33,22.78])tree(x,13.77,10.45,'broad');
    break;
  case 34:
    for(const s of both){
      bed(s*16.81,16.62,13.46,3.28,.71);
      for(const i of [12.47,20.68])tree(s*i,16.62,11.51,'palm');
      for(let k=0;k<9;k++)box(s*(10.77+k*1.49),.211,14.84,1.48,.31,.225,k%2?0xe1b445:0x353736);
    }
    path(0,16.88,13.13,8.58,0x9b958d);
    break;
  case 35:
    // The drive opening was split from the hotel. The two borders carry on
    // behind the pillars rather than ending at the edge of the pedestrian strip.
    for(const s of both){
      for(const z of [16.57,24.79,32.01]){
        bed(s*9.6,z,5.93,6.56,.61);
        tree(s*10.05,z,10.61,z<22?'palm':'broad');
      }
      for(let k=0;k<9;k++)box(s*6.19,.17,14.66+k*1.47,.32,.25,1.464,k%2?0xe4b944:metal);
      box(s*5.54,.89,14.17,.389,1.71,.385,0xe5b942);
      box(s*5.54,1.82,14.17,.43,.318,.406,metal);
    }
    tile(0,14.16,10.32,4.25,0x6c706d);
    for(let j=-4;j<=4;j++)tile(j,14.16,.453,2.59,cream,.096);
    break;
  case 36:
    for(const x of [-16.16,-5.43,5.38,16.21])pier(x,17.52-.014*x,6,0xaba592,.46);
    screen(-10.34,17.69,6,0xc5baa7);
    lobby(.13,17.49,6.61,0xe5ded0,0x74898e);
    bed(12.32,14.1,13.27,2.31,.472);
    for(const x of [-15.48,8.63,16.11])tree(x,14.09,9.77,'broad');
    break;
  case 37:
    tile(16.41,15.97,25.74,5.5,0x728756);
    bed(17.55,16.62,17.31,1.51,.585);
    for(const x of [-28.52,-16.35,13.52,25.67])tree(x,14.73,11.73,'banyan');
    bicycleStands(-11.53,14.27,8);
    path(.16,15.12,8.48,5.71,0x979795);
    break;
  case 38:
    screen(-6.4,17.88,7,0xbb9178);pier(2.45,18.33,7,0xe2cfac,.4);
    lobby(-1.39,18.21,5.43,0x8b5443,0xd7baa1);
    shelter(10.911,17.33,8.68,2.89,0x5c7860);bicycleStands(10.91,17.26,10);
    for(const x of [-13.3,8.77])tree(x,13.93,10.72,'flower');
    break;
  case 39:
    for(const x of [-16.07,-10.46,-4.43,4.72,10.67,16.05]){
      bed(x,14.08,4.15,1.67,.486);
      tree(x,14.08,12.46+(x>0 ? .68 : 0),'palm');
    }
    break;
  case 40:
    for(const s of both){
      bed(s*23.62,14.22,22.54,2.177,.526);
      for(const x of [15.52,24.6,32.42])tree(s*x,14.23,10.27,x>31?'palm':'broad');
    }
    path(0,14.21,7.68,4.19,0x97948c,1.43);
    for(const s of both)for(let j=0;j<3;j++)bollard(s*(4.74+1.697*j),13.43,.51);
    break;
  case 41:
    for(const s of both){
      const x=s*8.96;
      tile(x,20.41,5.6,16.25,0x484e4e);
      for(const t of both)tile(x+t*2.47,20.41,.118,16.25,0xe8e7d8,.096);
      tile(s*13.69,20.41,3.46,16.25,0x718546);
      for(const z of [15.17,23.35])tree(s*13.86,z,11.61,'banyan');
    }
    for(let j=0;j<12;j++){
      box(-5.13,.399,14.63+j*1.164,1.07,.75,1.141,j%2?0x847c70:0x746d61);
      box(-5.13,.801,14.63+j*1.164,1.157,.113,1.158,0xaba394);
    }
    break;
  case 42:
    tile(0,14.39,11.43,4.4,0x555953);
    for(const s of both){
      tile(s*11.24,23.41,7.48,20.06,0x698247);
      bed(s*8.52,22.48,1.508,12.39,.55);
      for(const z of [15.92,23.59,31.09])tree(s*12.27,z,11.57,z===23.59?'palm':'banyan');
      tile(s*5.41,14.39,.161,4.4,cream,.11);
    }
    break;
  case 43:
    for(const x of [-12.69,-5.1,6.32,13.91])pier(x,17.53+.017*x,6,0xb48470,.414);
    lobby(-.6,17.53,7.21,0x98564b,0x545c60);
    for(const x of [-11.29,9.51]){
      bed(x,14.29,6.29,1.821,.556);
      tree(x,14.29,10.16,'banyan');
    }
    break;
  case 44:
    for(const s of both){
      bed(s*9.17,25.99,3.21,21.56,.77);
      for(const z of [16.52,24.55,32.93,41.44])tree(s*12.05,z,10.65,'banyan');
      baluster(s*10.92,13.95,7.64,.87,teal);
      for(const k of [0,1])bollard(s*(3.32+1.07*k),14.03,.6);
    }
    path(0,14.39,5.19,4.09,0x888d8d);
    break;
  case 45:
    for(const s of both){
      bed(s*39,15.03,54.48,1.83,.464);
      for(const i of [19,33,47,61])tree(s*i,14.79,10.39,'banyan');
      for(const i of [11,36,57])bench(s*i,13.28,3.76);
    }
    path(0,14.18,12.62,4.11,0xab9074);
    break;
  case 46:
    for(const x of [-27.7,-12.38,18.36,30.81]){
      bed(x,14.72,9.53,2.41,.62);tree(x,14.72,10.32,'broad');
    }
    path(3.16,14.69,10.77,4.62,0xaca999,1.39);
    break;
  case 47:
    path(0,14.94,15.49,5.41,0x999893,1.65);
    for(const s of both){
      bed(s*18.52,14.32,14.45,2.19,.56);
      for(const j of [-4.1,4.1])tree(s*18.52+j,14.28,12.36,'banyan');
    }
    break;
  case 48:
    for(const s of both){
      path(s*22.1,17.99,17.03,11.61,0xa6604d,1.76);
      for(const z of [15.35,22.21,28.36]){
        bed(s*19.39,z,2.7,5.91,.53);
        tree(s*19.39,z,10.92,'banyan');
      }
      bench(s*26.66,20.31,4.02);
    }
    path(1.13,14.22,16.1,4.15,stone,1.45);
    break;
  case 49:
    path(0,15.19,10.49,5.97,0x858786,1.95);
    for(const s of both){
      bed(s*15.1,15.44,12.31,2.31,.558);tree(s*17.21,15.4,11.48,'broad');
      for(let j=0;j<3;j++)bollard(s*(3.61+j*1.05),14.44,.55);
      for(let j=0;j<3;j++)tile(s*(9.23+3.74*j),19.53,.08,5.04,cream,.107);
    }
    break;
  }
}


;

'use strict';
// One-based catalogue IDs. u follows the avenue; d is the unsigned setback.
// Local façade dimensions are from district_aerial.py, not the lot's padded width.
function center8(q,a){
  const id=q.index+1;
  if(!((id>=50&&id<=93)||(id>=129&&id<=147)))return;
  const F=q.front,D=q.span.x;
  const b=(...v)=>a.box(...v),c=(...v)=>a.cyl(...v),t=(...v)=>a.tree(...v),hedge=(...v)=>a.hedge(...v);
  const light=0xd1cec1,dark=0x45504f,stone=0xaaa59c,tile=0xc5bfb2,brick=0x986256,grass=0x789954;
  const both=f=>{f(-1);f(1)};
  function bed(u,d,w,v,col=grass){
    b(u,.071,d,w,.065,v,col);
  }
  function path(u,d,w,v,col=tile){
    b(u,.085,d,w,.07,v,col);
    for(let k=1;k<v/1.08;k++)b(u,.123,d-v*.5+k*1.08,w,.006,.023,0x78756f);
  }
  function seat(u,d){
    both(s=>b(u+s*.845,.27,d,.29,.49,.52,0xa49c88));
    for(let k=0;k<4;k++)b(u,.53,d-.242+k*.16,2.23,.091,.142,0x875435);
  }
  function lamp(u,d){
    b(u,.155,d,.32,.254,.32,dark);
    b(u,.47,d,.195,.47,.195,0x454741);
    b(u,.845,d,.177,.28,.172,0xf5dfaa);
    b(u,1.02,d,.257,.095,.257,dark);
  }
  function flowerBed(u,d,w,v,kind=0){
    b(u,.238,d,w,.4,v,stone);
    b(u,.452,d,w+.09,.11,v+.11,light);
    b(u,.558,d,w-.14,.183,v-.14,0x405e28);
    const cols=kind?[0xc86f72,0xe7c2a5,0x982b4b]:[0xe5cc62,0xe59041,0xada143];
    const n=Math.floor(w/.33);
    for(let i=0;i<n;i++){
      const z=d+.26*v*Math.sin(4.1*i),x=u-w*.45+(i+.5)*w*.9/n;
      c(x,.664,z,.255,.19,.23,cols[(i+id)%3]);
    }
  }
  function panel(u,d,w,txt,col){
    both(s=>b(u+s*w*.38,1.2,d,.115,2.32,.13,dark));
    b(u,1.72,d-.087,w,1.24,.133,col);b(u,2.405,d,w+.27,.12,.587,dark);
    a.sign(u,2.057,d-.17,w-.15,.45,txt,col,0xffffff);
    for(let j=0;j<5;j++)b(u+w*(j-2)*.181,1.49,d-.169,w*.145,.52,.023,j%2?0xbad3d3:0xd7dcd5);
  }
  function garden(u,d,w,v,species='broad',h=9.6){
    bed(u,d,w,v);t(u,d,h,species);hedge(u,d+v*.37,w*.86,Math.min(1.1,v*.21),.53);
  }
  if(id===50){
    bed(-14,F-1.06,44,2.98,0x80994a);
    for(let i=-36;i<=-4;i+=8)t(i,F-1.07,11.9+.068*i,i%3?'banyan':'palm');
    path(18.5,F-2.9,40,1.83,0xad6c60);
    panel(-9.2,F-2.1,3.86,'计算机学院',0x325878);
    for(let i=0;i<6;i++)b(-33+i*5.02,.204,F-2.417,4.5,.272,.226,stone);
    both(s=>lamp(20+s*5.8,F-2.15));
  }else if(id===51){
    both(s=>{
      bed(s*34,F+1.73,26,10.1);
      for(let i=0;i<4;i++)t(s*(24+i*6.54),F+1.63,11.72+(i%2),'palm');
      hedge(s*34,F-2.496,24,1,.705);
      flowerBed(s*15.3,F-1.84,4.74,1.37,1);
      lamp(s*11.6,F-2.31);lamp(s*43.37,F-3.57);
    });
    path(-2.2,F-2.75,18.5,5.05);
  }else if(id===52){
    both(s=>{
      garden(s*14.38,F+.43,11.5,4.3,'banyan',13.01);
      t(s*7.61,F+.435,6.44,'palm');
      flowerBed(s*6.82,F-1.2,2.08,1.06);
      path(s*20.67,F-1.37,1.67,4.14,0xaf765e);
    });
    path(-.64,F-1.54,8.22,4.44,0xb89883);
  }else if(id===53){
    both(s=>{
      garden(s*18.76,F-.52,12.12,4.15,'broad',12.9);
      t(s*12.9,F-.62,13.66,'banyan');
      hedge(s*17.2,F-2.94,11.22,1.14,.65);
      for(let j=0;j<3;j++)c(s*(4.9+j*1.75),.32,F-2.19,.51,.55,.51,0x999994);
    });
    path(0,F-2,6.4,3.61);
  }else if(id===54){
    // The stairs start well behind the road-facing edge of the grouped mesh.
    both(s=>{
      bed(s*20,F+8,19.6,22.4,0x778d48);
      for(let k=0;k<3;k++){
        t(s*22.48,F+1.1+7*k,k===1?12:10.7,'broad');
        hedge(s*18.39,F+1.1+7*k,2.2,6.85,.69);
      }
      for(let j=0;j<7;j++)flowerBed(s*8.53,F-.52+j*3.21,1.03,2.8,1);
      for(let j=0;j<4;j++)lamp(s*10.75,F-.52+j*5.95);
      path(s*13.36,F+8,2.48,21.78,0xc7bbb0);
    });
    path(0,F+8.29,15,23.19,0xbcb7ad);
  }else if(id===55){
    bed(14,F+.98,20.14,7.15);
    hedge(13.2,F-2.21,17.81,.64,.39);
    t(23.23,F+.84,11.6,'banyan');
    t(-19.22,F+2.71,11.12,'broad');
    path(0,F+1.16,6.45,9.2,0xb4725c);
    lamp(5.3,F-1.7);flowerBed(-11.13,F-.24,5.8,1.57,1);
  }else if(id===56||id===57){
    const n=id===56?3:2;
    both(s=>{
      for(let j=0;j<n;j++){
        const u=s*(10.4+6.7*j);
        garden(u,F-1,4.45,2.59,j%2?'broad':'banyan',10.7+1.35*j);
      }
      lamp(s*6.6,F-2.8);
    });
    if(id===56){
      path(0,F-1.97,11.7,3.96,0xb87d6a);
      both(s=>seat(7.96*s,F-1.15));
    }else{
      // Stand-alone entrance canopy. The irregular footprint retreats along u.
      both(s=>b(s*2.4,1.69,F-.32,.343,3.3,.35,light));
      b(0,3.39,F-.32,5.65,.19,2.37,0x6b7779);
      path(0,F-1.91,4.27,4.05);
      panel(6.74,F-.55,3.13,'公告栏',0x825044);
    }
  }else if(id===58){
    both(s=>{
      for(let j=0;j<7;j++)t(s*13.57,F+5.9+8.25*j,12.18+.64*(j%2),'palm');
      hedge(s*10.88,F+28,1.54,49.87,.74);
      for(let j=0;j<4;j++)lamp(s*8.39,F+4.39+10*j);
    });
    path(0,F-1.99,12,3.94,0xb4b1a8);
  }else if(id===59){
    path(0,F-1.01,47.8,3.13,0xb7b4b0);
    for(let k=-3;k<=3;k++){
      const u=k*7;
      t(u,F+10.6,10.5+.25*k,'palm');
      if(Math.abs(k)>0)lamp(u,F+.92);
    }
    both(s=>hedge(19*s,F+1.82,8.9,1,.64));
  }else if(id===60){
    bed(0,F+6.04,31.13,18.23);
    both(s=>{
      t(s*9.8,F+6.44,12.87,'banyan');
      t(s*5.27,F+10.21,11.49,'broad');
      hedge(s*8.37,F+2.3,9.34,1.27,.73);
      flowerBed(s*5.7,F-1.41,2.18,1.38);
    });
  }else if(id===61){
    both(s=>{
      for(let i=0;i<5;i++)t(s*(26+1.74*i),F+3.1+10.6*i,12.88+i%3,'palm');
      hedge(s*13,F-1.55,12.78,1.47,.79);
      t(s*23.9,F+1.03,13.33,'banyan');
      seat(s*7.39,F-1.18);
    });
    path(0,F-1.66,9.3,3.82);
  }else if(id===62){
    bed(0,F+15.02,38.3,36.32,0x78974e);
    both(s=>{
      for(let j=0;j<5;j++)t(s*(8+2.38*j),F+1.73+7*j,12.81+.65*(j%2),'banyan');
      hedge(s*6.9,F+12,1.07,24.4,.68);
      seat(s*5.27,F+5.8);
    });
    path(0,F+16.77,4.31,40.5,0xb1ada3);
  }else if(id===63){
    bed(0,F+9.72,31.7,25.58);
    both(s=>{
      for(let j=0;j<4;j++)t(s*(7.4+j*2.16),F+14.47-j*4.7,13+j*.48,'palm');
      hedge(9.53*s,F+6.7,2.71,11.28,.86);
      lamp(s*3.81,F-.37);
    });
    path(0,F-1.7,5.9,3.66);
  }else if(id===64){
    bed(-24.19,F-4.8,26,8.7,0x869b4e);
    for(let j=0;j<5;j++)t(-34.79+j*5.28,F-4.3,6.42+.45*(j%2),'broad');
    // Road edge inspection grid kept off the through lane.
    bed(12.31,F-4.1,27,7.1,0x807b75);
    for(let k=0;k<=12;k++)b(-1.17+k*2.24,.115,F-4.1,.095,.012,7,0xdba646);
    for(let j=0;j<5;j++)b(12.25,.127,F-7.57+j*1.73,26.92,.012,.11,0xe5ac42);
    for(let j=0;j<6;j++){
      const u=27.6+j*2.48;
      c(u,.517,F-3.8,.22,.92,.22,0x9e3224);
      b(u,.804,F-3.8,.52,.134,.15,0xa23526);
      c(u,1.017,F-3.8,.26,.12,.26,0xd4b4a6);
    }
  }else if(id===65||id===66){
    bed(0,F+10.62,30.7,27.65);
    both(s=>{
      for(let j=0;j<5;j++){
        const u=(id===65?12.7+.18*j:10.26+Math.abs(2-j)*1.57)*s;
        if(id===66||j!==1)t(u,F+2.1+j*5.18,9.54+(j%3)*1.46,j%2?'banyan':'broad');
      }
      hedge(s*4.76,F-.64,3.56,1.31,.64);
      if(id===66)seat(s*7.28,F+3.2);
    });
    path(0,F-1.88,id===65?2.1:2.8,4.07,id===65?stone:0xb39783);
    if(id===65)for(let i=0;i<5;i++)lamp(3.83,F+1.12+4.3*i);
  }else if(id===67){
    for(let j=0;j<2;j++){
      const s=j?1:-1;
      garden(s*33,F+.6,10.85,4.52,j?'flower':'banyan',11.4);
      hedge(s*26,F-.68,5.04,1.91,.61);
    }
    path(-.5,F-1.82,43,3.7,0xb79e8b);
    panel(-17,F+.47,3.4,'陶园',0x785340);
    both(s=>lamp(s*9.46,F-.26));
  }else if(id===68){
    bed(0,F+9.4,31.73,23.67);
    t(0,F+9.013,16.87,'banyan');
    both(s=>{
      for(let j=0;j<3;j++)t(s*(11.14+j*.86),F+2.3+j*7.02,10.21+.74*j,'broad');
      hedge(s*8.56,F-.267,6.91,1.58,.61);
    });
    path(0,F-1.71,4,3.6,0xb89f7f);
  }else if(id===69||id===70){
    const width=q.width-2.5,depth=D+6.4,d=F-2.15+depth/2;
    // The two independent bridge models sit above a shallow pool in the exhibition.
    if(id===69)Lake10.display(q,width,depth,d);
    else b(0,.098,d,width,.08,depth,0x467068);
    both(s=>{
      b(0,.178,d+s*depth*.5,width+.16,.279,.25,0x918a79);
      b(width*.5*s,.178,d,.29,.279,depth,0x928979);
      t((width*.5-1.46)*s,F+D+5.75,12.56,'banyan');
      hedge(s*width*.28,F+D+4.9,9.17,1,.77);
    });
    for(let k=0;k<(id===69?1:4);k++)for(let i=0;i<11;i++){
      const u=(.423-i*.086)*width+Math.sin(i+2*k)*.715;
      const z=id===69?F-1.08:F+.25+k*3.92+Math.sin(i*2.61+k)*1.418;
      if(id===70&&((u< -9&&z>F+8.1)||(u<2&&z>F+13.55)))continue;
      for(let j=0;j<11;j++){
        const angle=j*2.4, r=.26*Math.sqrt(j),x=u+Math.cos(angle)*r*2,
          v=z+Math.sin(angle)*r*.89;
        c(x,.174+j*.0071,v,.61+(j%4)*.08,.075,.622,[0x678a3d,0x4e772f,0x829b52,0x49703f][j%4]);
        if((j===2||j===7)&&((i+k)%3!==0)){
          c(x,.367,v,.035,.412,.035,0x92a65f);c(x,.589,v,.185,.205,.194,j===2?0xeea4b5:0xe8d1be);
        }
      }
    }
  }else{
    home();
  }
  function home(){
    const central=id<94, south=id>=129&&id<=143;
    // Profiles encode entry treatment, stair cladding, tree species, and courtyard.
    // Numbers identify model lots only. Unconfirmed block numbers never enter a sign.
    const styles={
      71:'1020',72:'3112',73:'2201',74:'0323',75:'1431',
      76:'0302',77:'2313',78:'3200',79:'1112',80:'2021',81:'3413',
      82:'2133',83:'1420',84:'0012',85:'3211',86:'2302',87:'0131',
      88:'3320',89:'1201',90:'0412',91:'2033',92:'0111',93:'3022',
      129:'2001',130:'0213',131:'1320',132:'2432',133:'3100',
      134:'1213',135:'2301',136:'0122',137:'3421',138:'1010',
      139:'0332',140:'2110',141:'0223',142:'3002',143:'1433',
      144:'1113',145:'2002',146:'0320',147:'3411'
    };
    const [style,palette,treeType,gardenType]=styles[id].split('').map(Number);
    const trim=[0x567785,0x7e5046,0xa26d57,0x54716c,0x787878][palette];
    const wall=[0xa7b2b1,0xc39886,0xc4ab92,0x9caba6,0xbcb7aa][palette];
    const species=['banyan','broad','flower','palm'][treeType];
    const w=central?q.span.z-4:south?q.span.z-.39:q.span.z;
    const H=q.span.y;
    const levels=central?Math.round((H-2.755)/3.07):south?Math.round((H-2.362)/3.04):5;
    const facade=F+(central?5.82:south?2.31:0);
    const edge=F+(central?4.97:1.044);
    const left=(id%2===0?-1:1),entrance=central?0:south?-q.side*w*.174:id===147?-.82*q.side:left*1.18;
    const door=central?2.72:south?2.63:3.08;
    const gate=facade-(central?.49:south?.23:1.84);
    const ew=style===0?4.32:style===1?5.4:style===2?4.74:6.06;
    if(central||south){
      // Glazed entry between real slab edges. The existing southern canopy is retained.
      const h=levels*(central?3.07:3.04);
      if(central){
        b(entrance,h*.5,facade-.52,2.81,h,.99,wall);
        for(let j=1;j<levels;j++){
          b(entrance,j*3.07+1.54,facade-1.028,1.73,1.97,.09,0x475868);
          b(entrance,j*3.07+1.54,facade-1.094,.094,1.98,.079,light);
          b(entrance,j*3.07+1.22,facade-1.094,1.73,.079,.094,light);
          if(style%2===1)b(entrance,j*3.07+.46,facade-1.19,2.96,.133,.42,trim);
        }
        both(s=>b(s*(w*.5-.56),h*.5,facade-.09,.133,h,.31,trim));
      }
      const doorZ=central?facade-1.1:F+.93;
      const thickness=central?.66:1.56;
      b(entrance,1.39,doorZ+thickness*.5-.09,3.01,2.69,thickness,wall);
      b(entrance,1.34,doorZ-.139,2.07,2.47,.139,0x313d40);
      both(s=>{
        b(entrance+s*.514,1.61,doorZ-.218,.894,1.58,.095,0x688188);
        b(entrance+s*.116,1.2,doorZ-.28,.047,.523,.07,0xc3bdaf);
      });
      b(entrance,.131,doorZ-.48,3.51,.19,1.03,stone);
      // Alternating grille, screened balcony and outdoor condensers.
      const bays=central?4:Math.max(3,Math.round(w/4.439)),pitch=w/bays;
      const serial=central?id:parseInt(q.name.slice(-2),10);
      for(let i=1;i<levels;i++){
        const y=(central?1.93:1.729)+i*(central?3.07:3.04);
        for(let j=0;j<bays;j++){
          const x=-q.side*(j+.5-bays*.5)*pitch;
          const type=(serial*7+i*5+j*4+(i+j)%3)%11;
          if(south&&(j+serial)%3===0){
            if((i+j+id)%2===0)airUnit(x,y-.32,facade-.064);
            else b(x,y+.96,facade-.214,pitch*.78,.115,.59,trim);
            continue;
          }
          const width=central?w*.163:pitch-.454;
          const base=y-(central?.346:.396),height=type<4?1.36:.7;
          b(x,base+height,edge,width,.066,.09,type<4?trim:dark);
          if(type<4)b(x,base+height+.063,edge+.367,width+.12,.105,1.02,trim);
          if(type===0||type===3)b(x,base+height*.5,edge+.145,width,1.304,.088,0x778f94);
          const n=type<4?6:4;
          for(let j=0;j<=n;j++)b(x+width*(j/n-.5),base+height*.5,edge,.047,height+.065,.058,0xd2d0c1);
          if(type===4||type===6)airUnit(x+width*.312,base-.38,edge+.065);
          if(type===5||type===9){
            b(x,base+.076,edge-.097,1.44,.246,.337,0x896557);
            for(let k=-1;k<=1;k++)c(x+k*.46,base+.307,edge-.111,.462,.353,.36,k?0x63833b:0x9a9960);
          }
        }
      }
    }
    if(!central&&!south){
      // 35, 56 and 57 have a continuous front edge. The two wings of 58
      // are offset, with a recessed central bay between them.
      const recess=id===147?2.42:.24, cols=id===144?8:id===147?2:4;
      const entranceZ=F+recess;
      b(entrance,1.58,entranceZ-recess*.5-.07,3.17,3.15,recess+.79,wall);
      b(entrance,1.34,F-.542,2.34,2.58,.18,dark);
      both(s=>{
        b(entrance+s*.56,1.598,F-.655,.98,1.74,.109,0x758f9a);
        b(entrance+s*.121,1.29,F-.714,.075,.57,.08,light);
      });
      b(entrance,.158,F-.807,3.72,.215,1.04,stone);
      for(let j=0;j<cols;j++){
        const rx=(j+.5-cols/2)*w/cols;
        const x=id===147?(j===0?-7.72:7.04)*q.side:rx;
        const depth=F+(id===147&&j===1?.66:.135);
        // Bracketed eaves and short grilled window groups, each supported by
        // a full-depth sill, allowing sections of the original ribbon to show.
        b(x-1.96,10.79,depth+.21,.129,21.47,.48,0x8a8e87);
        for(let k=1;k<=5;k++){
          const y=1.17+3.49*k;
          if((k+j+id)%3===0){airUnit(x-.35,y-.4,depth+.189);continue}
          const L=id===147?3.92:4.34;
          b(x,y,depth+.05,L,.131,1.15,stone);
          b(x,y+.884,depth-.424,L,.089,.064,trim);
          for(let m=-3;m<=3;m++)b(x+m*L/6.19,y+.419,depth-.424,.046,.887,.067,light);
          if((j+k)%2===0)b(x,y+1.86,depth+.037,L,.132,1.11,trim);
        }
      }
    }
    // Each roof is carried on posts, including detached entries to irregular blocks.
    const canopy=central?gate-1.63:south?F+.61:F-1.12;
    const length=central?3.56:south?2.74:2.81;
    const post=canopy-length*.5+.48;
    both(s=>{
      const x=entrance+s*(ew*.5-.38);
      b(x,door*.5,post,.264,door,.283,wall);b(x,.342,post,.421,.656,.422,stone);
      if(!central&&!south)b(x,door*.5,canopy+.94,.243,door,.246,wall);
    });
    b(entrance,door+.066,canopy,ew,.176,length,trim);
    if(style===0)b(entrance,door+.23,canopy,ew-.3,.17,length-.24,light);
    if(style===1)both(s=>b(entrance+s*(ew*.5-.32),door+.317,canopy,.36,.457,length,wall));
    if(style===2)for(let i=0;i<6;i++)b(entrance+ew*(i/6-.42),door+.209,canopy,.08,.15,length,light);
    if(style===3)for(let j=0;j<3;j++)b(entrance,door+.2+j*.182,canopy+j*.17,ew-j*.47,.187,length-j*.38,wall);
    const end=post+.39;
    if(end>12.63)path(entrance,(end+12.25)*.5,3.09,end-12.25,style===1?0xac7665:tile);
    // The gate can shift towards one stair. Keep an uninterrupted approach to it.
    for(const s of [-1,1]){
      const u=s*(w*.38),dist=F+(central?1.26:-1.68);
      if(Math.abs(entrance-u)<ew*.5+1.9)continue;
      const width=Math.min(6.29,w*.19);
      if(s===left)garden(u,dist,width,central?4.9:2.72,species,8.5+treeType*.73+id%3);
      else if(gardenType===0){flowerBed(u,dist,width,1.11,palette%2);lamp(u-1.43*s,dist-1.48)}
      else if(gardenType===1){seat(u,dist);hedge(u,dist+.97,width,.72,.71)}
      else if(gardenType===2){garden(u,dist,width,2.89,'broad',11.4)}
      else{
        // Shaded neighbourhood notice board and mailbox cabinet.
        panel(u,dist,Math.min(2.46,width),'公告栏',trim);
        b(u+s*1.87,.896,dist,1.026,1.704,.388,wall);
        for(let j=0;j<4;j++)for(let k=0;k<2;k++)
          b(u+s*1.87+(k-.5)*.448,.49+j*.321,dist-.207,.347,.052,.057,dark);
      }
    }
    if(!central&&!south){
      const n=id===144?4:2;
      for(let k=0;k<n;k++){
        const u=w*((k+.5)/n-.5)*.79;
        hedge(u,F-.77,w/n*.42,.83,.49);
        if(id===144)t(u,F-1.71,k%2?10.6:12.14,'broad');
      }
    }
    function airUnit(x,y,d){
      b(x,y,d-.167,.795,.511,.438,0xd2ccbb);
      b(x,y,d-.396,.51,.381,.037,0x606868);
      for(let j=-1;j<=1;j++)b(x,y+.089*j,d-.421,.502,.024,.031,light);
    }
  }
}


;

'use strict';
// One-based exhibition numbers. u here points along the original frontage,
// independent of whether the avenue places this lot on the left or right.
function east8(q,a){
  const n=q.index+1;
  if(n<94||n>179||n>128&&n<148)return;
  const F=q.front,S=q.side,W=q.span.z,H=q.span.y;
  const chalk=0xd3ccbc,iron=0x454d4c,stone=0x918b80,bark=0x836147,
    brick=0xa26050,pine=0x396959,sky=0x43687d,clay=0x96564a,steel=0xa8aca5;
  const b=(u,y,d,w,h,l,c)=>a.box(S*u,y,d,w,h,l,c);
  const cyl=(u,y,d,w,h,l,c)=>a.cyl(S*u,y,d,w,h,l,c);
  const tree=(u,d,h,k='banyan')=>a.tree(S*u,d,h,k);
  const bed=(u,d,w,l=.95,h=.57)=>a.hedge(S*u,d,w,l,h);
  // All small freestanding assemblies are rooted in the setback apron.
  function planter(u,d,w,z=1.5){
    b(u,.17,d,w,.29,z,stone);b(u,.33,d,w+.09,.095,z+.1,chalk);
    bed(u,d,w-.21,z-.21,.78);
  }
  function guard(u,d,w,c=iron){
    const bays=Math.ceil(w/1.55);
    for(const h of [.39,.98])b(u,h,d,w,.07,.072,c);
    for(let j=0;j<=bays;j++)b(u-w*.5+w*j/bays,.535,d,.092,1,.092,c);
  }
  function posts(u,d,count,step,c=iron){
    for(let j=0;j<count;j++){
      const x=u+(j-(count-1)/2)*step;
      cyl(x,.414,d,.18,.77,.18,c);
      for(const y of [.506,.695])cyl(x,y,d,.192,.081,.192,0xe6c880);
    }
  }
  function bench(u,d,w=2.41){
    for(const s of [-1,1])b(u+s*w*.36,.26,d,.18,.45,.49,0x6b6d68);
    for(let j=0;j<4;j++)b(u,.511,d+(j-1.5)*.144,w,.073,.13,bark);
  }
  function cabinet(u,d,c){
    b(u,1.052,d,1.53,2.04,.68,0xe2e1d7);
    b(u,2.112,d,1.75,.105,.92,c);
    for(let j=0;j<4;j++)for(let k=0;k<5;k++){
      const x=u+(j-1.5)*.346,y=.317+k*.38;
      b(x,y,d-.348,.32,.355,.035,0xb8beb5);
      b(x,y+.044,d-.369,.193,.116,.014,0x384448);
    }
    b(u+.612,1.184,d-.402,.2,1.46,.085,c);
  }
  function board(u,d,w,h,c,label){
    for(const s of [-1,1])b(u+s*w*.412,1,d,.081,1.947,.097,iron);
    b(u,1.582,d,w,h,.13,c);b(u,1.59+h/2,d,w+.21,.105,.48,c);
    if(label)a.sign(S*u,1.582,d-.079,w-.18,h-.15,label,c,0xfff3ca);
    else for(let j=0;j<3;j++)b(u+w*(j-1)*.305,1.56,d-.082,w*.254,h*.68,.054,j===0?0xe7d5ba:0xc6d6d4);
  }
  function canopy(u,d,w,z,c){
    for(const s of [-1,1]){
      b(u+s*(w*.5-.22),1.39,d-z*.352,.117,2.73,.116,iron);
      b(u+s*(w*.5-.22),1.39,d+z*.352,.117,2.73,.116,iron);
    }
    b(u,2.804,d,w,.117,z,c);b(u,2.757,d-z*.5,w,.185,.08,c);
    for(let j=0;j<5;j++)b(u+(j-2)*w*.24,2.886,d,.066,.069,z,steel);
    guard(u,d+.286*z,w-.447,iron);
  }
  function path(u,d,w,len,c=0xbb9d86){
    b(u,.062,d,w,.029,len,c);
    for(let j=1;j<Math.ceil(len/1.5);j++)b(u,.078,d-len*.5+1.5*j,w,.009,.027,0x897867);
  }
  // A recessed entrance has a boxed return. The jambs and lintel extend
  // beyond the local measured wall plane, not merely to the slab edge.
  function door(u,d,w,c,returnDepth=1.15){
    const y=3.14,z=returnDepth;
    b(u,y*.5+.03,d+z*.5,w,y,z,c);
    b(u,1.487,d-.056,w-.52,2.838,.143,iron);
    const pane=(w-.675)*.5;
    for(const s of [-1,1]){
      b(u+s*(pane+.057)/2,1.53,d-.138,pane,2.52,.061,0x294451);
      b(u+s*.142,1.2,d-.183,.05,.58,.059,0xb1a688);
      b(u+s*(w*.5-.13),1.52,d-.11,.259,2.972,.322,chalk);
    }
    b(u,2.43,d-.181,w-.559,.079,.033,steel);
    b(u,3.175,d-.414,w+.86,.177,1.91,c);
    b(u,3.097,d-1.373,w+.86,.107,.065,steel);
    b(u,.117,d-.563,w+.503,.155,1.176,stone);
  }
  function spout(u,d,h){
    cyl(u,h*.5+.035,d,.12,h,.12,steel);
    for(let y=.53;y<h;y+=3.49)b(u,y,d+.174,.153,.084,.535,iron);
  }
  // Shape, roof rhythm and bay positions are set per lot. Individual
  // residential addresses cannot be resolved by the aerial material.
  if(n>=148){
    // stair core, relative width, balcony form, side planting, accent, wall inset
    const profiles=[
      [-.068,.122,'rail','banyan',0x944f43,.22],
      [ .044,.150,'glass','broad',0x667672,1.63],
      [-.039,.137,'strip','palm',0xb7775e,1.87],
      [ .077,.112,'grid','flower',0x626f78,1.35],
      [-.054,.152,'rail','broad',0x42675e,1.38],
      [ .026,.139,'glass','banyan',0x98634f,1.87],
      [-.022,.159,'grid','palm',0x7e6457,1.6],
      [ .089,.116,'strip','flower',0x6d745b,.23],
      [-.061,.138,'glass','broad',0x6d726b,1.6],
      [ .067,.106,'rail','banyan',0x8f5c4f,1.76],
      [-.106,.113,'strip','palm',0x845c50,.22],
      [ .024,.131,'grid','broad',0x7f7962,.22],
      [-.065,.096,'rail','flower',0x9b5847,.23],
      [ .09,.127,'glass','banyan',0x566c77,.22],
      [-.048,.151,'strip','broad',0x724c44,1.7],
      [ .049,.13,'grid','palm',0x627168,1.37],
      [-.016,.14,'rail','flower',0xa4624a,1.37],
      [ .1,.156,'glass','broad',0x7c6048,.22],
      [-.053,.13,'grid','banyan',0x59636f,.22],
      [ .024,.168,'rail','flower',0x8b5c53,.22],
      [-.084,.155,'strip','palm',0x91725b,.22],
      [ .013,.12,'glass','broad',0x4f716e,1.92],
      [-.099,.154,'rail','banyan',0x7f6252,.22],
      [ .085,.122,'grid','flower',0x7a7157,.22],
      [ .013,.159,'strip','broad',0x786253,.22],
      [-.086,.161,'glass','palm',0x8b5a49,.22],
      [ .025,.135,'strip','banyan',0x4c7470,.22],
      [-.018,.17,'rail','flower',0x9d674b,.22],
      [-.081,.137,'grid','broad',0x755743,.22],
      [-.042,.158,'strip','palm',0x5d7583,.22],
      [ .012,.141,'glass','flower',0x855945,.22],
      [-.049,.15,'rail','banyan',0x6a746d,.22]
    ];
    const [ratio,bay,type,oldSpecies,accent,recess]=profiles[n-148];
    // North row, lane, short pairs and garden courts have different access cores.
    const garden=n>=173,short=W<32&&!garden;
    const lane=[148,149,150,151,156,157].includes(n);
    const species=lane||garden?'banyan':oldSpecies==='palm'||oldSpecies==='flower'?'broad':oldSpecies;
    const c=garden?0xd1ccc2:lane?0xb7a79a:short?0xbbb6a9:0xd0c8b8;
    const u=W*ratio,w=W*bay,floorCount=Math.round((H-.94)/3.49),eave=H-.79;
    const first=F-.475,gate=first-.16;
    const bayCenter=n>=173?.285:n>=165&&n!==169?.261:.274;
    const awning=n===164?0x52856e:n===169?sky:0xbeb9b0;
    const dz=-(type==='strip'?.728:type==='grid'?.884:1.128);
    const bw=W*(garden?.281:type==='strip'?.302:type==='grid'?.176:type==='rail'?.238:.19);
    // Keep the new return rails and condensers on the actual eighth-pass piers.
    a.housingEast9={type,bayCenter,bw,dz};
    b(u,eave*.5+.013,first+(recess+.67)/2,w,eave,recess+.67,c);
    for(const s of [-1,1])b(u+s*(w*.5-.076),eave*.5,first-.068,.174,eave,.269,chalk);
    const roof=type==='strip'?1.62:type==='glass'?.53:type==='grid'?1.07:.77;
    b(u,eave+roof*.49,F+.844,w,roof+.063,2.951,c);
    b(u,eave+roof+.07,F+.84,w+.417,.141,3.33,chalk);
    door(u,gate,Math.min(4.17,w-.193),accent,.81);
    for(let j=1;j<floorCount;j++){
      const level=.236+j*3.49;
      if(lane||garden||short){
        // Small paired stair lights replace uninterrupted blue office glazing.
        const off=garden?.19:short?.155:.211,breadth=garden?.26:short?.182:.29;
        for(const s of [-1,1]){
          const y=level+(garden?1.705:short?1.392:1.485+s*.403);
          b(u+s*w*off,y,first-.056,w*breadth,garden?1.12:1.51,.144,0x485960);
          b(u+s*w*off,y-(garden?.58:.762),first-.141,w*breadth+.18,.117,.297,chalk);
        }
        if(garden)b(u,level,first-.152,w+.39,.188,.434,chalk);
        continue;
      }
      b(u,level+1.497,first-.052,w*.61,2.57,.154,0x33484f);
      if(type==='strip'||type==='grid'){
        for(let k=0;k<(type==='grid'?6:3);k++)b(u,level+.55+k*(type==='grid'?.37:.92),first-.17,w*.671,.147,.16,chalk);
      }else{
        for(const s of [-1,1])b(u+s*w*.112,level+1.497,first-.16,.079,2.57,.107,steel);
        b(u,level+1.368,first-.157,w*.632,.127,.125,steel);
      }
    }
    // Paired stacks of balconies, projecting sun rooms, or ventilated bays.
    for(const s of [-1,1]){
      const x=s*W*bayCenter,z=F+dz;
      const back=F+(n>=173?2.09:1.15);
      b(x,.424,(z+back)*.5,bw,.81,back-z,0x847c73);
      for(const t of [-1,1])b(x+t*(bw/2-.082),eave*.5,z+.15,.18,eave,.303,chalk);
      for(let j=1;j<floorCount;j++){
        const level=.236+j*3.49;
        b(x,level,(z+back)*.5,bw+.24,.191,back-z+.21,chalk);
        if(type==='glass'&&(!garden||s===1)&&(!lane||j>=3)){
          b(x,level+1.602,(z+back)*.5,bw-.25,3,back-z-.129,0x637a7e);
          for(let k=-1;k<=1;k++)b(x+k*bw*.226,level+1.674,z+.014,.072,3.234,.127,steel);
          b(x,level+.456,z+.016,bw-.183,.759,.154,j%2?chalk:c);
        }else{
          b(x,level+.48,z+.127,bw-.19,type==='strip'?.863:.782,.194,type==='grid'?c:0xb9b4a7);
          b(x,level+1.122,z+.128,bw,.075,.072,iron);
          for(const k of [-1,0,1])b(x+k*bw*.278,level+.973,z+.125,.061,.303,.062,iron);
          if(type==='grid'&&!garden)for(let k=-2;k<=2;k++)b(x+k*bw*.17,level+2.119,z+.14,.063,2.5,.086,0x677775);
          if(!garden&&(j+s+n)%3===0){
            b(x,level+1,z+.192,1.087,.284,.365,bark);
            b(x,level+1.253,z+.194,1.153,.285,.426,0x47633c);
          }
        }
      }
      b(x,eave,(z+back)*.5,bw+.24,.2,back-z+.277,awning);
    }
    if(type==='grid'||type==='strip')spout(u-w*.5+.036,first-.247,eave);
    const sign=ratio<0?1:-1;
    tree(sign*W*.398,13.44,7.9+n%4,species);
    if(n%2)planter(-sign*W*.304,13.29,Math.min(W*.226,7.8),1.393);
    else {bed(-sign*W*.328,13.33,Math.min(W*.238,7.15),1.31,.75);bench(-sign*W*.181,13.264,2.201);}
    if(n%3===0)board(sign*W*.191,13.851,2.426,1.124,awning);
    else if(n%3===1)posts(sign*W*.24,13.53,3,1.27,iron);
    else if(n%3===2)bed(sign*W*.26,13.912,W*.153,1.382,.58);
    return;
  }
  if(n===94){
    // Street camera 114 shows a canopied stair, delivery box and dense shade.
    tree(-13.9,13.53,12.92);tree(-7.2,14.15,10.62,'broad');
    planter(-10.56,13.52,3.75);
    bed(15.2,14.12,3.7,1.28,.63);
    guard(-4.55,14.16,3.26,steel);
    path(1.62,14.85,6.14,4.324,0xb6afa3);
    return;
  }
  if(n>=95&&n<=97){
    const t=n-95,c=[0x8a644e,0x6e7773,0x66514a][t];
    const u=[-5.906,0,5.906][t];
    const top=21.63;
    for(let k=0;k<7;k++)b((k-3)*5.975,top*.5,F-.517,.27,top,1.51,chalk);
    for(let j=0;j<6;j++){
      const y=.259+j*3.595;
      b(0,y,F-.37,36.23,.161,1.84,0xb6ae9f);
      b(0,y+1.04,F-1.194,36.23,.082,.097,steel);
      b(0,y+.361,F-1.186,36.23,.655,.107,c);
      for(let k=-9;k<=9;k++)b(k*1.99,y+.853,F-1.194,.058,.48,.061,steel);
      for(let jx=0;jx<3;jx++){
        const x=(((t+j*2+jx*3)%9)-4)*3.51;
        if(!j&&Math.abs(x-u)<2.9)continue;
        b(x,y+1.778,F-.725,.748,1.068,.084,[0x8aa4b7,0xc0b0a1,0xc6bda7,0x846b65][(jx+j+t)%4]);
        b(x,y+2.31,F-.34,.082,.094,1.033,steel);
        b(x,y+2.94,F-.096,.055,1.303,.066,steel);
      }
    }
    b(0,top,F-.292,36.51,.248,1.987,chalk);
    door(u,F-1.409,3.85,c,2.202);
    if(t===0){cabinet(12.46,13.876,0x7b4541);tree(-13.84,13.51,10.17);}
    if(t===1){guard(-10,13.36,10.4);planter(9.245,13.71,6.215);tree(15.34,13.66,9.18,'broad');}
    if(t===2){canopy(-9,13.93,7.884,1.843,pine);tree(13.55,13.52,9.93,'palm');}
    return;
  }
  // Low-rise wings have no individually verified sign. Measured local wall
  // depths keep the projecting ground floor attached even on skewed plots.
  const wings={
    98:[-4,.54,7.06,0x5e6f75,'broad'],99:[3,.25,4.22,0x4b695b,'flower'],
    101:[-8,.25,6.51,0x735447,'broad'],102:[4.51,2.44,5.61,0x84684f,'banyan'],
    104:[2,.24,4.23,0x695650,'broad'],105:[-4,.42,5.94,0x4e626b,'banyan'],
    106:[7,.23,4.13,0x7e654e,'palm'],114:[-6.15,1.05,5.032,0x4a685f,'broad'],
    116:[3,.811,6.34,0x5a7574,'banyan'],117:[-3,.69,7.12,0x975b48,'palm'],
    118:[-3.96,1.44,3.671,0x766452,'broad'],120:[5.72,2.52,6.63,0x795345,'flower'],
    125:[9,1.83,5.223,0xb47664,'palm'],126:[-1,2.43,5.895,0x865d50,'flower'],
    127:[1.906,.22,6.83,0xa16558,'broad'],128:[-7,6.973,4.96,0x65747c,'banyan']
  };
  if(wings[n]){
    const [u,z,w,c,kind]=wings[n],d=F+z;
    const bays=n===117?6:n===118?4:n>=125?5:n===102?6:3;
    const h=Math.min(H-1,3.49*bays);
    const x=F+z-(n===118?1.49:.602);
    door(u,x,w,c,n===118?3.6:1.383);
    // Ventilated wall beside the lobby, distinct lintel heights and returns.
    const sign=u>0?-1:1,axis=u+sign*(w*.5+.854);
    const zspan=n>=125||n===118||n===120?3.7:1.712;
    b(axis,h*.5+.018,x+zspan*.5,1.381,h,zspan,c);
    for(let y=4.13;y<h-.5;y+=3.49){
      b(axis,y+.29,x-.062,1.041,1.732,.15,0x293d43);
      for(let j=-1;j<=1;j++)b(axis,y+.28+j*.427,x-.175,1.115,.069,.135,steel);
    }
    if([98,99,101,104,105,106,116].includes(n))spout(axis+.661,x-.09,h);
    if(n===117){
      // The paired stacks sit under the existing roof line.
      for(const s of [-1,1]){
        const x=F-2.06;
        const mid=s*17.5;
        b(mid,.168,x+1.7,9.274,.28,3.38,0x8d8074);
        for(let j=0;j<18;j++){
          const y=.34+j*3.49;
          b(mid,y,x+1.7,9.38,.152,3.42,0xd1b8a1);
          b(mid,y+.48,x,9.29,.901,.134,0x9a6251);
          b(mid,y+1.044,x,9.4,.082,.131,steel);
          for(const k of [-1,0,1])b(mid+k*4.541,y+1.744,x+.165,.23,3.493,.36,c);
        }
        b(mid,63.159,x+1.76,9.72,.25,3.622,chalk);
        planter(mid,18.229,8.9,1.808);tree(mid+s*7.26,17.888,11.456,kind);
      }
      path(-3,18.58,7.62,11.6,0xb59a85);
      return;
    }
    if(n>=125){
      // School courtyard. Open central approach, white railings over the
      // salmon-coloured plinth and a separate planting bed on each wing.
      const hue=n===128?0xd1cec0:0xe3d9ca;
      for(const s of [-1,1]){
        const v=s*W*.295;
        b(v,.294,13.15,W*.228,.51,.336,c);guard(v,13.15,W*.228,hue);
        bed(v,14.21,W*.225,1.43,.65);
        tree(s*W*.448,13.78,9.48,kind);
        if(n===127||n===126)tree(s*W*.199,16.26,7.785,'palm');
      }
      path(u,12.88+(x-12.88)/2,w+.58,x-12.88,0xafa599);
      if(n===128)canopy(12.572,16.4,7.254,2.618,0x5484a3);
      if(n===125)bench(-5.381,14.39);
      if(n===126)board(-5.601,13.992,2.925,1.162,0x7d6156);
      return;
    }
    tree(-W*.409,13.646,8.627+n%4,kind);
    tree(W*.411,13.827,9.816,n===102?'banyan':'broad');
    if(n===102||n===101||n===98){
      canopy(u<0?W*.28:-W*.27,13.849,9.617,2.082,n===98?steel:n===101?sky:pine);
      bed(u<0?-W*.255:W*.253,13.486,W*.206,1.682,.756);
    }else if([99,104,106,114].includes(n)){
      planter(sign*W*.254,13.569,W*.159);
      if(n===104)cabinet(-10.43,13.96,pine);
      else bench(-sign*W*.241,13.481);
    }else{
      guard(-sign*W*.267,13.528,W*.186,c);
      bed(sign*W*.247,13.653,W*.171,1.297,.686);
      if(n===120)bench(-13.88,15.804,2.728);
    }
    return;
  }
  if(n===100){
    path(0,14.84,11.3,4.003,0xaaa69d);
    for(const s of [-1,1]){
      planter(s*12.2,15.432,8.29,2.621);
      tree(s*19.42,15.438,11.683,'banyan');
      tree(s*25.403,17.314,8.267,'broad');
      guard(s*5.021,13.25,2.271,steel);
    }
  }
  if(n===103){
    path(0,15.57,11.6,5.92,0x8e8c82);
    for(const s of [-1,1]){
      b(s*8.74,.101,15.44,6.181,.111,3.36,0x848581);
      for(let j=-3;j<=3;j++)b(s*8.74+j*.889,.164,15.44,.058,.011,3.332,chalk);
      tree(s*13.89,15.369,10.85);
      posts(s*7.78,13.187,4,1.471,sky);
    }
  }
  if(n===107){
    // Retain the site's existing barriers. No fabricated public opening.
    board(0,14.784,5.34,1.469,0x1e4a58,'施工中');
    for(const s of [-1,1]){
      for(let j=0;j<12;j++)b(s*(3.54+j*1.784),.276,15.331,1.78,.419,.319,j%2?0xd8a949:0x393933);
      posts(s*4.801,13.74,3,1.721);
      tree(s*20.274,13.649,8.593,'broad');
    }
  }
  if(n===108){
    for(const j of [-2,-1,1,2]){
      const u=j*22.021;
      tree(u,14.133,j===1?10.52:8.857,Math.abs(j)===2?'palm':'broad');
      bed(u+2.2,14.127,3.671,1.723,.614);
      const d=F+4.26;
      b(u,.073,d,12.491,.064,2.413,0xb5a08e);
      for(let k=-6;k<=6;k++)b(u+k*.96,.109,d,.063,.015,2.402,0xeae5d3);
      guard(u,d+1.174,12.133,steel);
    }
    planter(9.216,14.243,6.218);board(-7.95,14.098,2.991,1.318,sky);
  }
  if(n===109){
    for(const s of [-1,1]){
      path(s*22.863,15.277,28.354,4.739,0x9e6653);
      tree(s*12.651,14.623,9.862,'banyan');
      tree(s*27.216,14.572,8.625,'flower');
      bed(s*19.716,14.47,10.67,1.731,.548);
      bed(s*35.261,14.821,8.621,1.829,.64);
      posts(s*5.274,14.68,2,1.274,sky);
    }
  }
  if(n===110){
    for(const s of [-1,1]){
      tree(s*10.1,13.93,8.267,'palm');
      planter(s*6.119,13.931,4.58,1.814);
    }
    path(0,15.062,5.486,4.651,0xb4917d);
  }
  if(n===111){
    path(0,15.034,25,4.229,0xa76c55);
    for(const s of [-1,1]){
      tree(s*10.827,14.722,11.463,'banyan');
      bed(s*11.836,14.72,6.736,1.633,.708);
      posts(s*6.601,13.462,2,1.83,sky);
    }
  }
  if(n===112){
    for(const s of [-1,1]){
      tree(s*13.659,14.827,9.724,'flower');
      planter(s*9.461,14.831,4.57,1.964);
      bench(s*17.322,14.393);
    }
    path(0,14.63,9.327,3.96,0xa6a59a);
    board(-5.79,14.956,2.479,1.362,0x326454);
  }
  if(n===113){
    for(const j of [-2,-1,1,2]){
      const u=8.435*j;
      planter(u,14.215,6.948,2.16);
      if(Math.abs(j)===2)tree(u,16.918,10.434,'broad');
    }
    path(-1.784,18.673,6.706,11.595,0xb5ac9f);
    board(4.864,16.212,2.29,1.671,0x215680);
  }
  if(n===115){
    // Source mesh 246 includes the surrounding rail, while the ponds
    // themselves are polygons in atlas.plan.water in the original scene.
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const u=716+24*i+11.7-733.586,d=F+.6696+23*j+11.21;
      b(u,.092,d,23.394,.06,22.406,[0x6b6c57,0x73685a,0x5b655c,0x69614f][2*i+j]);
      for(let k=0;k<9;k++){
        const offset=8.646*Math.sin(k*2.416+j*3);
        b(u+offset,.125,d-9.63+k*2.401,1.036+.63*Math.cos(k*4),.008,.068,0x918b75);
      }
    }
    b(6.139,.157,F+23.379,.552,.228,45.985,0x5c5244);
    b(6.139,.172,F+23.379,47.773,.228,.535,0x5c5244);
    tree(-27.33,14.56,10.4,'banyan');tree(28.44,14.56,8.462,'broad');
    bed(-16.57,14.2,12.54);bed(15.27,14.2,16.75);
  }
  if(n===119){
    for(let i=-3;i<=3;i++){
      const u=i*11.193;
      if(i===0)continue;
      tree(u,14.537,8.615+(i+3)%3,'broad');
      bed(u,14.537,7.892,1.845,.776);
    }
    path(0,16.523,7.654,7.578,0xb1aa99);
    for(const s of [-1,1])bench(s*7.92,16.934);
  }
  if(n===121){
    const d=F+4.076;
    path(0,d,77.881,14.114,0xbcae9d);
    for(let j=-4;j<=4;j++)b(j*9.209,.08,d,.316,.012,14.101,0x9e6356);
    for(const s of [-1,1]){
      tree(s*14.426,15.998,11.319);
      tree(s*35.041,18.934,9.674,'flower');
      tree(s*26.417,20.833,10.129,'broad');
      planter(s*25.531,17.166,11.402,2.612);
      planter(s*10.994,20.093,7.806,2.572);
      bench(s*19.641,20.612);
      canopy(s*32.48,d+2.24,8.476,2.805,s<0?sky:0xb96438);
      posts(s*5.194,15.023,3,1.731);
    }
    board(-11.924,22.672,3.151,1.563,0x577680);
  }
  if(n===122){
    path(0,19.14,7.884,12.027,0xaaa296);
    for(let j=-2;j<=2;j++)if(j){
      const u=j*13.15;
      tree(u,17.381,10.247+(j+2)%3,'banyan');
      planter(u,17.368,8.563,2.42);
      bench(u,20.259);
      bed(u*.882,22.975,9.2,1.907,.761);
    }
    for(const s of [-1,1])posts(s*4.35,14.439,2,2.287,sky);
  }
  if(n===123||n===124){
    // Gate elevations unavailable. Keep the model's existing markers.
    for(const s of [-1,1]){
      const u=s*10.826;
      tree(u,16.006,n===123?9.627:10.538,n===123?'palm':'broad');
      guard(u,18.412,7.155,n===123?pine:iron);
      bed(u,17.367,7.145,1.2,.856);
      posts(s*4.339,15.741,2,1.495);
    }
    path(0,16.828,6.624,7.841,0x878781);
  }
}


;

'use strict';
// Static details for the 34 lots audited against clips in 逐栋核实/campus9.
// Front profiles use the facing of the existing mesh, not the travel direction.
function campus9(q,a){
  const n=q.index+1, flip=q.side*([9,11,18,33].includes(n)?-1:1);
  const b=(x,y,d,w,h,l,c)=>a.box(x*flip,y,d,w,h,l,c);
  const tree=(x,d,h,k='broad')=>a.tree(x*flip,d,h,k);
  const bed=(x,d,w,l,h)=>a.hedge(x*flip,d,w,l,h);
  const signs=[-1,1], ivory=0xe3e1d5, grey=0x848985, metal=0x405359, clay=0xac6657;
  // Column start is the front edge. Measured wall gradients are handled
  // bay by bay so a straight box never sticks out of a skewed side wall.
  function pier(x,d,w,h,l,c){b(x,h/2+.026,d+l/2,w,h,l,c)}
  function bays(x1,x2,d1,d2,N,levels,col,lip=ivory,depth=.6,base=3.49){
    const W=(x2-x1)/N,skew=Math.abs(d2-d1)/N;
    const h=levels*base+.12;
    for(let i=0;i<=N;i++){
      const x=x1+W*i,D=d1+(d2-d1)*i/N;
      pier(x,D-depth,.35,h,depth+.43,col);
      if(i===N)break;
      const z=D+(d2-d1)/(2*N)-depth+.07-skew/2;
      for(let j=1;j<=levels;j++){
        b(x+W/2,j*base,z+(depth+skew+.29)/2,W+.075,j===levels?.34:.226,depth+skew+.29,lip);
      }
    }
  }
  function rack(x,d,count,tint=ivory){
    pier(x+.69,d-.26,.105,count*3.49,.47,grey);
    for(let i=0;i<count;i++){
      const y=1.56+3.49*i;
      b(x,y-.36,d-.12,1.57,.13,1.12,grey);
      b(x,y,d-.34,1.03,.67,.59,tint);
      b(x-.09,y,d-.65,.566,.453,.046,grey);
      for(const k of [-1,0,1])b(x-.09,y+k*.13,d-.684,.537,.04,.035,metal);
    }
  }
  function ledge(x,d,w,h,c,rail){
    pier(x,d-.33,w,h,.66,c);
    b(x,h+.071,d,w+.15,.12,.79,ivory);
    if(!rail)return;
    const N=Math.ceil(w/2);
    for(let t=0;t<=N;t++)b(x+w*(t/N-.5),h+.48,d,.08,.82,.08,metal);
    for(const y of [.46,.908])b(x,h+y,d,w+.08,.066,.076,grey);
  }
  function awning(x,d,w,depth,h,c){
    for(const s of signs)pier(x+s*(w/2-.27),d+.16,.19,h,.19,metal);
    b(x,h,d+depth/2,w,.18,depth,c);
    b(x,h-.14,d+.06,w,.21,.14,ivory);
  }
  switch(n){
    case 9:case 10:{
      // 01, 70–82 s. Keep the fence entrance unobstructed.
      const x=(n===9?-1:1)*3.83;
      for(const s of signs)pier(x+s*.92,15.61,.086,2.55,.107,0x24577d);
      b(x,1.43,15.64,1.96,1.64,.11,0x31475e);
      b(x,1.27,15.57,1.78,1.084,.059,ivory);
      for(let j=0;j<4;j++)b(x,1.56-j*.16,15.534,1.45,.037,.026,j===0?0xa14440:grey);
      b(x,2.235,15.66,2.09,.512,.153,0x9f303d);
      if(n===9)a.sign(x*flip,2.235,15.561,1.98,.46,'奋发向前',0x9f303d,0xfdf5e7);
      for(const s of signs){
        const X=s*2.499;
        pier(X,15.941,.143,3.24,.171,0x2f6184);
        b(X+s*1.07,3.194,16.021,2.24,.125,.15,0x2f6184);
      }
      if(n===10)for(const s of signs)bed(s*15.04,15.864,18.97,.594,.588);
      break;
    }
    case 11:
      // The locker is visible on the route, but its exact dorm number is not.
      for(const s of signs){
        const X=s*9.63;
        pier(X,18.731,.147,19.64,.53,0xb19b86);
        for(let i=0;i<6;i++)b(X,1.63+i*3.26,18.871,.34,.136,.704,metal);
      }
      awning(11.78,15.946,9.81,3.411,3.173,0x71838a);
      break;
    case 12:{
      // Clip 04 at 5–7 s shows the open scissor stair at the far end.
      // Two separate flights, joined to the inner galleries on all levels.
      for(const s of signs)pier(s*5.44,64.76,.307,19.77,3.486,0xcac5b2);
      for(let k=0;k<=5;k++){
        const y=.105+k*3.263;
        for(const s of signs)b(s*6.2,y,66.45,2.47,.19,3.44,0xcec5b5);
        if(k===5)break;
        for(const s of signs){
          const D=66.46+s*.787;
          for(let j=0;j<18;j++){
            const x=s*(j-8.5)*.588;
            b(x,y+(j+.42)*3.263/18,D,.61,.233,1.521,0xb4ac9c);
            if(j%3===1)b(x,y+(j+.42)*3.263/18+.416,D+.662,.079,.926,.08,metal);
            if(j%3===1)b(x,y+(j+.42)*3.263/18+.91,D+.662,1.794,.128,.088,grey);
          }
          for(let j=0;j<7;j++){
            const d=30.6+4.46*j;
            if(k===0)pier(s*7.68,d-.068,.111,16.28,.136,grey);
            b(s*7.277,y+2.66,d,1.476,.082,.091,metal);
            b(s*6.615,y+2.12,d,.089,1.105,1.079,[0xb3b9b2,0x5c6b7e,0xc4b2a0,0x735350][(k+j+s+1)%4]);
          }
        }
      }
      for(const s of signs)b(s*5.45,19.61,66.49,2.76,.336,3.61,ivory);
      b(0,19.63,66.49,11.38,.32,3.51,ivory);
      break;
    }
    case 14:
      for(const s of signs){
        rack(s*19.284,18.862,8);
        tree(s*6.32,15.59,11.2,'palm');
      }
      break;
    case 16:
      for(const x of [-15.1,-1.54,13.33])rack(x,19.582,9,0xeee2d4);
      break;
    case 18:
      for(const s of signs){
        const x=10.26+s*5.46;
        ledge(x,18.64,5.21,.437,0xa5735d,false);
        bed(x,19.666,5.321,1.399,.748);
      }
      break;
    case 23:
      for(const s of signs){
        const x=s*18.82;
        pier(x,21.94,1.26,51.23,1.97,0x873f49);
        for(let j=1;j<=15;j++)b(x,j*3.4,22.5,1.41,.236,1.36,ivory);
      }
      break;
    case 25:
      tree(-5.27,14.1,11.8,'palm');tree(4.86,14.26,10.66,'palm');
      ledge(13.5,16.64,13.236,.455,0xbab299,false);
      break;
    case 26:
      bays(-13.98,-1.28,18.25,18.887,3,6,ivory,0xd8c6ad,.673);
      break;
    case 33:
      bays(4,22,21.135,17.64,3,2,0xc4a381,0xcbb79c,1.081);
      break;
    case 36:
      bays(5.38,16.21,17.51,17.349,2,2,ivory,ivory,1.17);
      rack(-17.11,17.756,4);
      break;
    case 38:
      rack(-4.859,18.05,5);tree(14.33,14.12,11.51,'palm');
      break;
    case 43:
      awning(9.364,15.427,10.224,2.657,2.952,0x9d5544);
      tree(-5.404,14.522,11.52,'banyan');
      break;
    case 95:case 96:case 97:{
      const [x,d,w,h]=n===95?[6.48,14.99,12.914,1.139]:n===96?[-10.4,14.63,11.074,1.377]:[11.891,14.923,6.633,.837];
      ledge(x,d,w,h,0x716f64,true);
      for(let j=0;j<Math.floor(w/1.04);j++)b(x-w/2+.54+j*1.04,h*.528,d-.344,.837,.417,.071,j%2?0x89877c:0xada797);
      for(let j=0;j<5;j++)b(x-w/2+.87+1.13*j,.172,d-.36,.765,.151,.093,0x777468);
      const side=n===97?-1:1;
      rack(side*16.186,15.92,5);
      break;
    }
    case 98:
      bays(4.32,26.58,16.945,16.721,5,4,0xcbc4b4,ivory,.621);
      break;
    case 99:
      bays(-13.58,-3.189,17.293,17.293,2,5,0x716f68,0xc8c3b9,.886);
      awning(3,14.363,6.286,3.132,3.568,0x728e94);
      break;
    case 101:
      bays(2.39,30.11,17.839,17.829,5,6,ivory,0xddd7c7,1.02);
      rack(-23.19,17.91,5);
      break;
    case 102:
      ledge(-26.412,15.743,20.458,.916,0x837e74,true);
      bays(13.262,35.28,16.728,16.728,4,4,0xd8d5ca,ivory,.546);
      break;
    case 104:
      bays(-18.384,-4.556,17.843,17.843,3,6,0xb8ad98,ivory,1.26);
      rack(12.753,17.912,6);break;
    case 105:
      tree(7.547,14.236,11.58,'banyan');
      ledge(-15.9,15.408,10.621,.326,0xb08e73,false);
      break;
    case 106:
      bed(-7.39,15.474,18.778,1.564,.547);
      tree(-9.57,15.46,9.64,'palm');tree(-4.51,15.47,10.56,'palm');
      break;
    case 110:
      for(const s of signs)tree(s*14.071,19.11,11.17,'banyan');
      break;
    case 114:
      rack(-10.56,17.5,5);rack(6.348,19.91,5);
      ledge(7.73,16.76,13.118,1.02,0xa6a192,false);tree(2.475,15.479,9.771,'flower');break;
    case 116:
      awning(-11.94,15.437,13.029,2.482,2.889,0x5f9089);
      tree(14.736,15.56,9.824,'flower');break;
    case 117:{
      // 107, 273 s and 160722, 1164–1280 s: a two-storey podium,
      // colored canopies and a pale open frame crown. No tenant names.
      for(const s of signs){
        const X=s*17.52;
        for(const k of [-1,0,1]){
          const x=X+k*4.54;
          pier(x,22.118,.29,66.942,3.894,0xba8977);
          b(x,66.934,24.672,.385,.338,5.295,ivory);
        }
        for(const d of [22.197,26.918])b(X,66.946,d,9.624,.365,.389,ivory);
        rack(s*26.551,25.12-s*.371,18,0xc7c8be);
      }
      for(const [x,w,c] of [[-22.41,19.24,0x345e99],[-1.28,22.915,0xc05a32],[20.904,21.418,0x3a6294]]){
        const d=21.421;
        pier(x,d,w,6.391,4.996,0xb97967);
        for(let j=0;j<5;j++){
          const u=x+(j-2)*w*.199;
          b(u,1.489,d-.052,w*.186,2.81,.191,0x324955);
          b(u,4.986,d-.052,w*.17,1.974,.196,0x65757a);
          b(u,4.986,d-.163,.103,1.984,.147,ivory);
        }
        b(x,3.386,d-.681,w,.892,1.71,c);
        b(x,6.41,d+.24,w+.083,.276,1.434,0xd2b9a5);
      }
      break;
    }
    case 118:
      tree(5.432,17.148,11.449,'banyan');
      bed(5.4,18.61,10.74,2.574,.789);
      break;
    case 120:
      for(const x of [-19,-11,13.3,17.5]){
        const d=x<0?18.11:15.408;
        bed(x,d,3.22,.92,1.268);
      }
      for(const x of [-17.882,17.696])tree(x,14.73,10.36,'flower');
      break;
    case 125:
      bays(-12.331,4.53,23.01,19.032,4,5,ivory,0xe3d6cb,1.027);
      bays(14.218,25.556,17.808,16.831,3,5,ivory,0xdfc6b5,.748);
      break;
    case 126:
      bays(-23.83,-14.15,23.062,23.017,2,5,ivory,ivory,1.618);
      bays(-12.482,-6.07,20.729,21.519,2,5,ivory,0xb77467,.977);
      break;
    case 127:
      bays(-20.761,-4.481,18.591,17.612,4,5,ivory,ivory,1.197);
      bays(8.825,39.491,18.274,22.3,7,5,ivory,0xe1d7bf,.866);
      awning(1.908,14.655,9.586,3.359,3.76,0xeae5cf);
      break;
    case 128:
      awning(10.17,19.81,21.284,5.383,3.38,0x5287a7);
      for(let j=0;j<6;j++)b(1.172+j*3.475,3.509,22.504,.988,.099,5.382,ivory);
      break;
  }
}



;

'use strict';
// Local outward distance d grows away from the avenue. Preserve the source
// orientation when mirroring lots. Row numbers describe models, not door signs.
function center9(q,a){
  const id=q.index+1,mid=id>=71&&id<=93,south=id>=129&&id<=143;
  if(!mid&&!south&&id!==57&&id!==66&&(id<144||id>147))return;
  const F=q.front,S=q.side,b=a.box,c=a.cyl;
  const pale=0xd8d6c9,rim=0x928777,glass=0x42545b,clay=0x9c7265,grey=0x6e7072;
  const both=f=>{f(-1);f(1)};
  if(id===57){
    // The camera never rounds the college. Keep the street paving as the cue.
    // The slab ends before the oblique wall at d≈F+2.26. Carry it back.
    b(0,3.36,F+1.826,5.61,.19,2.02,0x6b7779);
    both(t=>{
      b(12.45*t,.089,F-3.6,20.61,.082,1.02,0xa45f4f);
      b(12.45*t,.094,F-4.16,20.61,.104,.126,pale);
      for(let k=0;k<26;k++)b(t*(2.57+.79*k),.132,F-3.6,.017,.008,1.02,0x764b44);
      a.hedge(20.97*t,F-.78,4.5,1.12,.81);
    });
    return;
  }
  if(id===66){
    // 142939 at 727 s. The source already contains the four upturned eaves.
    b(0,.098,F+1.01,2.72,.078,2.21,0xae9581);
    both(t=>{
      b(t*8.16,.098,F+5.6,8.91,.078,1.56,0xa58c78);
      for(let k=1;k<6;k++)b(t*(4+1.5*k),.14,F+5.6,.028,.009,1.56,0x80766d);
      for(const [u,z,h] of [[4.95,2.2,1.22],[7.4,8.15,1.49],[2.82,10.6,1.08]]){
        c(t*u,.42,F+z,.12,.78,.12,0x74563c);
        c(t*u,.75,F+z,1.07,.37,1.07,0x425c30);
        c(t*u,.87,F+z,1.34,h-.63,1.34,0x58783c);
        c(t*u,1+(h-.63)*.5,F+z,.88,.32,.88,0x64853b);
      }
    });
    return;
  }
  if(!mid&&!south){
    // 107 at 229–233 s. Fit only the continuous part of each irregular roof.
    const y=q.span.y-.22;
    for(const [x,d,w,l,col] of ({
      144:[[-20,4,38,7,grey],[20,4,38,7,grey]],
      145:[[0,2.91,37,4.8,clay]],
      146:[[0,2.49,38,3.99,clay],[-9.5,6.78,14.6,4.55,clay],[10,6.8,13.5,4.6,clay]],
      147:[[-7.7,5,8,8.91,0x766f69],[7.04,5.3,7.04,8,0x766f69]]
    })[id]){
      b(x,y+.079,F+d,w,.178,l,col);
      if(id!==147){
        for(const t of [-1,1]){
          const u=x+t*w*.26;
          b(u,y+.66,F+d,2.97,1.11,2.34,pale);
          b(u,y+1.238,F+d,3.3,.131,2.72,col);
        }
      }
    }
    if(id===144){
      for(const u of [-30,-10,10,30]){
        b(u,10.6,F+.22,2.06,21.18,.69,0xbfb7a3);
        for(let k=0;k<6;k++)b(u,1.98+3.49*k,F-.141,1.18,1.51,.12,glass);
      }
    }else{
      // Leave the central recess of 58 open.
      both(t=>{
        const x=t*(id===147?7.46:11.2);
        a.hedge(x,F-3.18,id===147?6.2:10.4,1.05,id===145?.82:1.19);
      });
    }
    return;
  }
  const w=q.span.z-(mid?4:.39),e=q.span.y-(mid?2.3725:2.022);
  const step=mid?3.07:3.04,n=Math.round((e-.35)/step);
  // Canopies rest on posts on the roof deck, clear of the stair heads.
  function roofShade(x,d,len,depth,h,col){
    const y=e+.22;
    both(t=>both(v=>b(x+t*(len*.5-.34),y+h*.5,d+v*(depth*.5-.31),.123,h,.123,grey)));
    b(x,y+h,d,len,.146,depth,col);
    for(let j=1;j<len/1.4;j++)b(x-len*.5+1.4*j,y+h+.08,d,.041,.054,depth,0xb8b8af);
  }
  // The galvanized frames follow the projecting balconies. Modify only the
  // selected stack; leave other bays open so their eighth-round rails show.
  function screen(x,depth,width,k,col){
    const y=(mid?1.584:1.333)+k*step;
    b(x,y+.678,depth,width,1.44,.102,glass);
    b(x,y,depth-.038,width,.146,.164,col);
    b(x,y+1.388,depth-.038,width,.102,.164,pale);
    for(let m=-2;m<=2;m++)b(x+m*width*.245,y+.681,depth-.072,.074,1.437,.084,pale);
    b(x,y+1.027,depth-.081,width,.063,.079,pale);
  }
  if(mid){
    // 107 at 245–253 s. From the lake inland the east blocks change from
    // rose to blue roof bands, while the old west blocks have smaller windows.
    // [end lights, enclosed stacks (bit field), roof shelter, band finish]
    const red=0xb78174,blue=0x6597a2,buff=0xc0ad8d;
    const [lights,stacks,shade,tone]=({
      71:[1,9,0,buff],72:[1,6,0,buff],73:[1,8,0,buff],74:[1,3,0,buff],75:[1,5,0,buff],
      76:[1,13,0,buff],77:[1,7,0,buff],78:[1,12,0,buff],79:[1,10,0,grey],80:[1,2,0,grey],81:[1,1,0,grey],
      82:[1,5,2,red],83:[2,10,-1,blue],84:[2,1,1,blue],85:[2,4,-1,blue],86:[1,12,0,grey],87:[1,9,0,grey],
      88:[1,2,0,red],89:[2,6,1,red],90:[2,12,-1,red],91:[2,3,1,red],92:[1,8,0,grey],93:[1,12,0,grey]
    })[id];
    both(t=>{
      const x=t*(w*.5+.088);
      // Cover the single continuous teal end strip with a light pier and
      // correctly spaced narrow openings interrupting the otherwise blind end.
      b(x,e*.5,F+11.516,.157,e,2.86,0xd3cbbd);
      for(let i=0;i<n;i++){
        const y=1.93+i*step;
        for(let k=0;k<lights;k++){
          const d=F+11.516+(k-(lights-1)*.5)*.929;
          b(x+t*.089,y,d,.074,.95,.59,glass);
          b(x+t*.118,y-.495,d,.19,.087,.73,pale);
        }
      }
      b(x,e-.22,F+11.516,.281,1.31,11.34,tone);
      b(0,e-.163,F+11.516+t*5.93,w+.56,1.12,.269,tone);
      if(id<=78)b(t*w*.24,.709,F+3.78,w*.373,1.32,.197,0xd5d1c4);
    });
    if(shade)roofShade(S*Math.sign(shade)*w*.22,F+8.08,shade===2?12.6:7.02,3.64,1.94,shade<0?0xb1c5cc:pale);
    if(id===88){
      b(0,e+.29,F+11.516,w-.52,.169,11.12,0x655e59);
      for(const t of [-1,0,1])b(t*w*.248,e+.404,F+8.12,.162,.177,4.69,0x534d49);
    }
    for(let j=0;j<4;j++){
      const x=-S*(j-1.5)*w*.25;
      if(stacks&(1<<j)){
        for(let k=0;k<n;k++){
          if(k>0&&((k+j)%4===1||id>=79&&k%2===1))continue;
          screen(x,F+4.856,w*.165,k,tone);
          b(x,k*step+1.183,F+4.995,w*.17,.79,.33,tone);
        }
      }
    }
    return;
  }
  // Southern rows are anchored by the car park, east fence, and tennis court.
  // [roof deck, canopy relative position and span, enclosed front bays]
  const [roof,canopy,len,closed]=({
    129:[grey,-.15,9.5,[1,7]],130:[clay,0,0,[2,5]],131:[grey,0,0,[4,7]],132:[grey,0,0,[1]],
    133:[clay,.11,8.1,[1,3]],134:[clay,0,0,[4,6]],135:[grey,0,0,[3,6]],136:[grey,0,0,[0,2]],
    137:[clay,0,0,[0,6]],138:[clay,0,0,[0,5]],139:[clay,0,0,[3,6]],
    140:[grey,0,0,[0,3,6]],141:[grey,-.06,10.1,[1,5,8]],142:[grey,0,0,[2,7]],143:[clay,0,0,[1,6]]
  })[id];
  b(0,e+.276,F+7.482,w-.29,.104,10.18,roof);
  if(len)roofShade(-S*canopy*w,F+5.79,len,5.4,1.85,id===141?0x514942:pale);
  if(id===131||id===135||id===139)b(-S*w*.239,e+.34,F+7.482,w*.4,.069,10.18,0x9f7666);
  both(t=>{
    b(t*(w*.5+.071),e*.5,F+7.482,.172,e,10.22,0xd5d5cb);
    b(t*(w*.5+.098),.46,F+7.482,.183,.89,10.23,0x908981);
  });
  const bays=Math.max(3,Math.round(w/4.439)),pitch=w/bays;
  const unit=parseInt(q.name.slice(-2),10);
  for(const j of closed){
    if((j+unit)%3===0)continue;
    const x=-S*(j+.5-bays*.5)*pitch;
    for(let k=1;k<n;k++){
      if(k%3===0&&id<140)continue;
      screen(x,F+.914,pitch-.467,k,id>=140?0xb79587:pale);
      b(x,k*step+.983,F+1.083,pitch-.329,.762,.274,id>=140?0xbc998d:0xd7d1c1);
    }
  }
  // Thin sky-blue covers seen in the alley, carried against the slab.
  if(id===137||id===138||id===139){
    const x=S*w*.336;
    b(x,2.719,F+1.18,6.67,.152,2.46,0x729ab1);
    both(t=>b(x+t*2.92,1.38,F+.12,.148,2.72,.142,grey));
  }
}


;

'use strict';
// 107 at 03:46 / 03:49 / 03:52. Numbers are exhibition slots, not addresses.
// Ratios are approximate extents in the original footprint, +u towards the west.
function east9(q,a){
  const n=q.index+1;
  if(n<148||n>179)return;
  const F=q.front,S=q.side,W=q.span.z,H=q.span.y;
  const b=(u,y,d,w,h,l,c)=>a.box(S*u,y,F+d,w,h,l,c);
  const ivory=0xdcd9cd,white=0xe9e8df,steel=0x646c69,slate=0x686664,
    grey=0x88847e,green=0x458777,blue=0x5b93ae,peach=0xcfae98;
  const court=n>=173,deep=[152,153,154,162,163,164,169].includes(n);
  const west=[148,149,150,151,156,157].includes(n);
  const short=!court&&W<32;
  const floors=Math.round((H-.94)/3.49);
  // Existing OSM mesh has a recessed slab at H-.195. The cross-bar is
  // deliberately inside the narrowest continuous part of each footprint.
  const center=court?5.85:deep?6.46:west&&n!==148?6.12:4.56;
  const span=court?W-3.68:W-1.86;
  const depth=court?6.83:6.03;
  const deck=court?[grey,grey,slate,white,ivory,grey,ivory][n-173]:slate;
  b(0,H-.086,center,span,.236,depth,deck);
  b(0,H-.13,(center+1.53)*.5,W*.312,.212,center-1.53,deck);
  if(court){
    // These seven blocks have two deep wings around a recessed neck.
    b(0,H-.075,12.08,10.27,.24,15.58,deck);
    b(0,H-.063,18.28,W-2.9,.244,6.56,deck);
    for(const s of [-1,1])b(s*(W/2-1.49),H+.174,18.28,.16,.348,6.56,ivory);
  }
  function shade(u0,ratio,z,d,tone,high){
    const u=u0*W,w=ratio*W;
    for(const side of [-1,1])for(const edge of [-1,1]){
      b(u+side*(w/2-.31),H+high*.5,z+edge*(d/2-.3),.116,high+.09,.116,steel);
    }
    b(u,H+high,z,w,.172,d,tone);
    b(u,H+high-.118,z-d/2,w,.225,.097,ivory);
    // Ribbed sheeting visible from the upper oblique camera.
    const ribs=Math.max(2,Math.round(w/2.03));
    for(let j=1;j<ribs;j++)b(u+w*(j/ribs-.5),H+high+.115,z,.060,.092,d,ivory);
  }
  function stair(u0,z,w,d,h,c=ivory){
    const u=u0*W;
    b(u,H+h*.5-.068,z,w,h+.17,d,c);
    b(u,H+h+.035,z,w+.46,.162,d+.49,slate);
    b(u,H+h*.46,z-d*.5,w*.377,h*.86,.103,steel);
  }
  function halfRoof(u,z,ratio,d,c){
    b(u*W,H+.117,z,ratio*W,.207,d,c);
    b(u*W,H+.221,z-d/2,ratio*W,.259,.16,ivory);
  }
  // Only high-contrast anchors traceable over more than one frame receive
  // coloured sheets. On obscured strips retain the ordinary concrete cap.
  switch(n){
    case 148:stair(.079,5.6,3.82,3.22,1.75);break;
    case 149:halfRoof(.194,6,.383,5.77,grey);break;
    case 150:shade(.275,.414,6.03,6.94,white,1.84);shade(-.258,.454,6.03,7.21,white,1.66);break;
    case 151:shade(.324,.316,6.17,6.77,white,1.68);halfRoof(-.226,6.21,.47,6.09,grey);break;
    case 152:halfRoof(.245,6.16,.466,8.61,peach);stair(.251,6.52,5.05,4.02,2.85,0xbda694);
             shade(.251,.151,6.48,4.53,white,3.04);break;
    case 153:stair(-.107,8.51,3.88,2.94,1.44);break;
    case 154:halfRoof(.125,6,.241,5.15,grey);break;
    case 155:stair(.24,6.44,3.45,2.61,1.39);break;
    case 156:halfRoof(-.235,6.34,.465,5.72,grey);break;
    case 157:stair(.18,7,3.26,2.65,1.4);break;
    case 158:stair(-.341,5.81,3.59,2.84,1.63);break;
    case 159:halfRoof(.27,4.6,.299,5.22,grey);break;
    case 160:stair(.275,5.65,4.27,3.81,1.57);break;
    case 161:stair(.043,5.25,3.56,3.25,1.34);break;
    case 162:stair(.29,7.51,4.08,3.64,1.51);break;
    case 163:halfRoof(.326,6.18,.308,7.16,peach);break;
    case 164:shade(.054,.25,5.17,5.68,green,1.86);halfRoof(-.266,6,.263,6.24,ivory);break;
    case 165:halfRoof(.21,4.61,.371,5.62,grey);break;
    case 166:stair(-.225,5.95,3.33,2.65,1.23);break;
    case 167:halfRoof(-.27,4.6,.362,5.01,grey);break;
    case 168:shade(.12,.285,4.74,4.33,white,1.43);break;
    case 169:halfRoof(.313,6.35,.33,7.98,peach);stair(-.313,7.39,3.97,3.88,1.78);break;
    case 170:stair(-.243,5.16,3.42,2.55,1.7);break;
    case 171:halfRoof(-.165,4.6,.316,5.43,ivory);break;
    case 172:stair(.028,6.64,3.22,2.42,1.6);break;
    case 173:stair(.24,16.75,4.03,3.33,2.28);break;
    case 174:stair(-.127,16.88,4.03,3.63,2.42);break;
    case 175:stair(.16,8,4,3.35,1.79);stair(-.143,16.77,3.94,3.55,1.77);break;
    case 176:halfRoof(-.165,18.23,.41,6.18,white);stair(.238,16.93,3.22,2.32,1.69);break;
    case 177:halfRoof(-.189,5.67,.405,6.09,grey);stair(.195,17.02,4.22,3.41,1.73);break;
    case 178:shade(.179,.337,5.95,6.83,blue,1.59);stair(-.224,16.65,4.04,3.5,2.21);break;
    case 179:shade(.215,.342,17.45,6.93,green,1.68);stair(-.185,15.69,4.17,3.64,1.73);break;
  }
  // Deep-front blocks have pale gable walls instead of a full-width glass
  // strip on every end. Use narrow west stair windows on the two-tone block.
  if(deep){
    b(W/2-.33,H*.5,6.73,1.02,H,7.89,ivory);
    b(W/2-.28,H+.031,6.73,1.13,.211,8.12,white);
    if(n===152)for(let j=1;j<floors;j++){
      b(W/2+.206,.83+j*3.49,7.51,.108,1.405,1.21,0x455555);
      b(W/2+.25,1.01+j*3.49,7.51,.072,.09,1.237,steel);
    }
  }
  // Paired, inset service units from 01, 11:45–12:00. They stay on
  // the original balcony piers, clear of the street and the door.
  if(!a.housingEast9)return;
  const {type,bayCenter:u0,bw,dz}=a.housingEast9;
  const sym=west||n===152||n===178?1:-1;
  for(const s of [sym,-sym]){
    const u=s*W*u0;
    if(court){
      // Projecting wrap-around balcony lips, with a short return. Keep the
      // gap to the back wing open, as seen at the edge of the lawn.
      const edge=s*(W/2-.635),start=u-s*bw*.48;
      for(let j=1;j<floors;j++){
        const y=.236+j*3.49;
        b((edge+start)/2,y,dz-.264,Math.abs(edge-start)+.24,.165,.83,ivory);
        b(edge,y,1.557,.73,.165,3.68-2*dz,ivory);
        b((edge+start)/2,y+.512,dz-.549,Math.abs(edge-start)+.17,.911,.172,j%2===0?0x928d82:0xb3afa7);
        b(edge,y+.519,1.629,.154,.923,3.74-2*dz,grey);
        b((edge+start)/2,y+1.01,dz-.548,Math.abs(edge-start)+.19,.102,.205,steel);
      }
    }
    for(let j=1;j<floors;j++){
      const y=.236+j*3.49;
      if(s===sym&&(j!==2||floors<6)){
        const x=u+s*(bw*.5-.234),z=dz-.211;
        b(x,y+2.63,z,1.022,.694,.702,0xe3ddcc);
        b(x,y+2.624,z-.344,.654,.502,.081,0x67716d);
        b(x,y+2.269,z,1.12,.09,.795,steel);
      }
      if((west||short)&&s!==sym&&j<=(west?3:2)&&type!=='grid'){
        const rail=dz-.084;
        for(let k=0;k<=6;k++)b(u+bw*(k-3)*.156,y+1.799,rail,.051,3.46,.094,steel);
        for(const off of [1.32,2.47])b(u,y+off,rail,bw,.062,.109,steel);
      }
    }
  }
  // Low wall on the west tree-lined lane, never across the entrance.
  if(west){
    const u=-.337*W;
    b(u,.568,-1.586,W*.268,1.075,.276,ivory);
    b(u,1.109,-1.586,W*.273,.117,.386,grey);
    for(const s of [-1,1])b(u+s*W*.129,.647,-1.586,.393,1.249,.415,ivory);
  }
}


;

'use strict';
// Only the approach is established for these gates. Leave the original piers
// in place. Distances, colours and details of the security desk are illustrative.
function gates9(q,a){
  const n=q.index+1;
  if(n!==123&&n!==124)return;
  const north=n===124,b=a.box,S=q.side;
  const path=(u,d,w,l)=>b(u,.085,d,w,.038,l,0x77787a);
  const paint=(u,d,w,l,c=0xdedbcc)=>b(u,.109,d,w,.008,l,c);
  // Continue the old apron through the fence to a tree-lined verge lane.
  path(0,26.9,6.46,16);
  for(const s of sides){
    paint(s*3.03,26.91,.085,15.95);
    for(let j=0;j<5;j++)paint(s*.056,20+3*j,.049,1.32,0xd9bf82);
    const h=north?1.25:1.58;
    b(s*10.84,.31,21,12.13,.46,.42,0x978e81);
    b(s*10.84,.56,21,12.22,.085,.49,0xccc1b0);
    for(let j=0;j<=40;j++){
      const u=s*(4.94+.292*j);
      if(j%10===0){
        b(u,1.13,21,.4,2.09,.39,0xc3beb1);b(u,2.212,21,.51,.1,.52,0xe5ded1);
      }else b(u,.56+h/2,21,.042,h,.038,0x434e4c);
    }
    for(const y of [.74,.49+h])b(s*10.84,y,21,11.95,.073,.069,0x364342);
    a.hedge(s*11.76,22.35,10,1.33,1.14);
    for(const k of [0,1,2])a.tree(s*(8.5+k*3.4),24.2+(k%2)*4.78,9.3+k*1.56,north?'banyan':'broad');
    for(let j=0;j<6;j++){
      const u=s*3.51,d=23.2+1.81*j;
      b(u,.35,d,.16,.55,.16,0x485354);
      b(u,.511,d,.181,.083,.18,0xf3dcab);
    }
  }
  const u=(north?1:-1)*S*5.58;
  // Side desk and shade outside the clear span. Keep the overhead span open.
  b(u,.19,24.07,2.91,.22,3.56,0x8a8981);
  b(u,.74,24.07,2.32,1.05,2.96,0xb9b7ac);
  b(u,1.81,24.07,2.26,1.24,2.92,0x456067);
  for(const t of [-1,0,1]){
    for(const j of [-1,1]){
      b(u+t*1.15,1.81,24.07+j*1.46,.083,1.31,.08,0xd0cdc4);
      b(u+j*1.15,1.81,24.07+t*1.46,.081,1.31,.08,0xd0cdc4);
    }
  }
  b(u,2.51,24.07,2.88,.23,3.62,0x526466);
  b(u,2.69,24.07,3.16,.14,3.94,0xb4ada4);
  // The north road forks, the southeast continues along the perimeter.
  path(north?0:-S*6.9,37.82,north?35.8:20.6,6.65);
  for(let j=-4;j<5;j++)if(north||j>=0)paint(-S*j*3.82,37.85,2.12,.079);
  for(let j=0;j<7;j++)paint(-2.61+j*.87,31.85,.487,1.96);
  if(north){
    for(let j=-3;j<=3;j++)a.tree(j*4.8,43.94,11.02+(j%3)*1.1,'broad');
    // A sheltered pickup rack beside the residential gate.
    const x=-S*7.04;
    for(const t of [-1,1])b(x+t*1.61,1.17,16.01,.09,2.16,.11,0x615d58);
    for(const y of [.57,1.09,1.65])b(x,y,16.01,3.37,.082,.81,0xa08d73);
    b(x,2.3,16.01,3.68,.12,1.01,0x536862);
    for(let j=0;j<5;j++)b(x-1.27+j*.642,(j%2?.76:1.28),16.01,.28,.295,.26,j%2?0xdbcbb3:0xecdcb0);
  }else{
    for(let j=0;j<4;j++)a.tree(S*4.65,31.1+j*3.84,9.48+j*.81,'broad');
    for(const j of [-1,1])b(S*4.04,.75,36+j*3.08,.134,1.47,.16,0x53534f);
    for(const y of [.76,1.26])b(S*4.04,y,36,.117,.133,6.24,0x9c9b92);
  }
}

;

'use strict';
// Rotating the corners of an existing world AABB had pushed diagonal
// buildings tens of metres away. Fit their actual vertices in street space.
function lotBounds8(g,angle,box){
  const p=g.attributes.position.array,C=cos(angle),S=sin(angle);
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=p[i]*C+p[i+2]*S,z=p[i+2]*C-p[i]*S;
    if(x<l)l=x;if(x>r)r=x;if(z<b)b=z;if(z>t)t=z;
  }
  box.expandByPoint(new V(l,g.boundingBox.min.y,b));
  box.expandByPoint(new V(r,g.boundingBox.max.y,t));
}
// A small grid in coordinates (street x, longitudinal s). The player can
// walk both sidewalks and the forecourts. Cells also shorten the camera boom.
function streetMap8(){
  const unit=5,cols=540,rows=new Map(),fronts=[new Float32Array(36000),new Float32Array(36000)];
  function row(j,allocate){
    let data=rows.get(j);
    if(allocate&&!data){data=new Uint8Array(cols);rows.set(j,data)}
    return data;
  }
  let centre=null;
  function pair(s){centre=s}
  function rectangle(x,s,w,d){
    write(x,s,w,d);
    if(centre!==null)write(-x,2*centre-s,w,d);
  }
  function write(x,s,w,d){
    const a=max(0,floor((x-w/2)*unit)+270),b=min(cols,Math.ceil((x+w/2)*unit)+270);
    if(a>=b)return;
    for(let j=floor((s-d/2)*unit),last=Math.ceil((s+d/2)*unit);j<last;j++)row(j,true).fill(1,a,b);
  }
  function record(q,local){
    const C=cos(local.rotation.y),S=sin(local.rotation.y),X=local.position.x,Z=local.position.z;
    const id=q.index+1;
    const reach=[30,40,58,60,63,65,66,68].includes(id)?49:min(45,q.front+max(3,min(16,q.span.x*.37)));
    for(const row of fronts)row.fill(reach,max(0,floor(2*q.mid-q.width)),min(row.length,Math.ceil(2*q.mid+q.width)));
    if(id===69||id===70)rectangle(q.side*(q.front+q.span.x*.5+1),q.mid,q.span.x+6.35,q.width-2.5);
    if(id===115)rectangle(q.side*(q.front+23.38),q.mid+q.side*6.114,47.1,48.6);
    if(id===107)rectangle(q.side*23.26,q.mid,15.65,q.width-1);
    // Opaque walls, window frames, veranda columns and raised slabs.
    for(const [o] of q.parts){
      const p=o.geometry.attributes.position.array;
      for(let k=0;k<p.length;k+=9){
        if(min(p[k+1],p[k+4],p[k+7])>2.1||max(p[k+1],p[k+4],p[k+7])<.315)continue;
        const x1=X+C*p[k]+S*p[k+2],x2=X+C*p[k+3]+S*p[k+5],x3=X+C*p[k+6]+S*p[k+8];
        if(min(abs(x1),abs(x2),abs(x3))>reach+.61)continue;
        const z1=Z+C*p[k+2]-S*p[k],z2=Z+C*p[k+5]-S*p[k+3],z3=Z+C*p[k+8]-S*p[k+6];
        const l=min(x1,x2,x3),r=max(x1,x2,x3),b=min(z1,z2,z3),t=max(z1,z2,z3);
        rectangle((l+r)/2,q.mid-(b+t)/2,max(.055,r-l),max(.055,t-b));
      }
    }
  }
  function blocked(x,z,r=.34){
    const s=-z,edge=fronts[x>0?1:0][floor(s*2)]||15.1;
    if(abs(x)>edge-r)return true;
    if(abs(x)<5.8)return false;
    const a=floor((x-r)*unit)+270,b=floor((x+r)*unit)+270;
    for(let j=floor((s-r)*unit);j<=floor((s+r)*unit);j++){
      const data=row(j,false);
      if(data)for(let i=a;i<=b;i++)if(data[i])return true;
    }
    return false;
  }
  return {pair,record,rectangle,blocked};
}
// Merge the original leaf sprays into a small set of crown geometries.
// Trunks stay vertical at the kerb, with branches only above head height.
function canopy8(){
  const mats=sprays.map(m=>{
    const leaf=m.clone();leaf.vertexColors=true;windMaterial(leaf,true);return leaf
  });
  const keep=seed;seed=90728;
  for(const kind of ['broad','banyan','flower']){
    const pink=kind==='flower',broad=kind==='banyan',key='crown8_'+kind;
    const p=[],n=[],uv=[],tones=[],order=[],axis=new V(),dir=new V(),tmp=new T.Object3D();
    const c=new T.Color();
    for(let j=0;j<11;j++){
      const t=j/11,a=j*2.4,r=(.289-.216*t)*(broad?1.31:1),u=r*cos(a),v=r*sin(a);
      for(let k=0;k<6;k++){
        const phi=k*2.4+a,w=rand(.225,.382),h=w*rand(.72,1.07);
        const x=u+.19*w*cos(phi),z=v+.19*w*sin(phi);
        tmp.position.set(x,.566+t*.327+rand(-.07,.089),z);
        tmp.rotation.set(rand(-1.3,1.07),phi,rand(-.62,.62),'YXZ');
        tmp.scale.set(w,h,1);tmp.updateMatrix();
        c.set(pick(pink?[0xeb7c98,0xe4a4af,0xfea6c0,0xc86882,0x599245]:[0x354f25,0x526f2e,0x6b903c,0x88a444,0x436a36,0x839d4f]));
        const face=dir.set(0,0,1).applyQuaternion(tmp.quaternion),idx=p.length/3;
        for(let m=0;m<4;m++){
          const s=m%2,t=m<2?0:1;
          axis.set(s-.5,t-.5,0).applyMatrix4(tmp.matrix);
          p.push(axis.x,axis.y,axis.z);n.push(face.x,face.y,face.z);
          uv.push(s,t);tones.push(c.r,c.g,c.b);
        }
        order.push(idx,idx+1,idx+2,idx+2,idx+1,idx+3);
      }
    }
    const g=new T.BufferGeometry();
    for(const [name,arr,sz] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',tones,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,sz));
    g.setIndex(order);g.computeBoundingSphere();geos[key]=g;
  }
  // A curved palm frond with paired leaflets, in metres relative to height.
  const p=[],tones=[],c=new T.Color();
  function tri(a,b,d){
    p.push(...a,...b,...d);
    for(let i=0;i<3;i++)tones.push(c.r,c.g,c.b);
  }
  for(let k=0;k<17;k++){
    const a=k*2.399963,cs=cos(a),sn=sin(a),r=rand(.276,.402),lift=rand(.171,.479);
    const pt=(u,side=0,sag=0)=>[cs*r*u-sn*side,.821+lift*u-.402*u*u-sag,sn*r*u+cs*side];
    c.set(pick([0x435b23,0x5c752a,0x304c1b,0x79933e,0x648832]));
    for(let j=0;j<19;j++){
      const t=j/19,L=sin(PI*(t*.88+.04))*.102;
      const root=pt(t);
      tri(root,pt(t,.006),pt(t+.08));
      for(const s of sides){
        const mid=pt(t+.065,L*s*.67,L*.31),tip=pt(t+.147,L*s,L*.88);
        tri(root,mid,pt(t+.072));tri(pt(t+.072),mid,tip);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  g.computeVertexNormals();geos.palm8=g;
  const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});windMaterial(leaf,true);mats.push(leaf);
  seed=keep;return mats;
}
function avenueDesign8(map,blockBatch){
  const signCache=new Map(),paths=[],swatches=new Map(),crowns=canopy8();
  const tiled=(a,b)=>{
    const m=texture(512,512,(ctx,w,h)=>{
      ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
      for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
        ctx.fillStyle=b;ctx.fillRect(i*64+32*(j%2),j*32,63,31);
        ctx.fillStyle='rgba(70,49,39,'+rand(0,.144)+')';ctx.fillRect(i*64+32*(j%2),j*32,63,31);
      }
      for(let i=0;i<4200;i++){
        ctx.fillStyle=i%2?'#ffffff25':'#28170d23';ctx.fillRect(rand(0,w),rand(0,h),2,2);
      }
    });
    m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(1.15,26);
    return new T.MeshLambertMaterial({map:m});
  };
  paths.push(tiled('#938778','#c5b6a5'),tiled('#896b5b','#c9987d'),tiled('#7d7d74','#b0b1a5'));
  const colors=[0xe6d5be,0xd1b39d,0xb7c8bf,0xd2b285,0xe3dfd2,0xc8c0ac,0xcbb7a4,0xcf967d];
  function facade(src,idx){
    const n=idx+1;
    if(src!==vertex||!(n>=71&&n<=93||n>=129))return src;
    // Tint neutral render and plinths in the repeated housing meshes only.
    const code=(idx*7+floor(idx/4)+floor(idx/11))%colors.length;
    if(!swatches.has(code)){
      const v=vertex.clone(),col=new T.Color(colors[code]);
      v.customProgramCacheKey=()=>vertex.customProgramCacheKey()+'housing8';
      v.onBeforeCompile=s=>{
        vertex.onBeforeCompile(s);
        s.uniforms.wallTone={value:col};
        s.fragmentShader='uniform vec3 wallTone;\n'+s.fragmentShader.replace('int kind=int(f+.49);',`
        int kind=int(f+.49);
        if(kind!=2&&kind!=9&&kind!=10&&kind!=21&&abs(wn.y)<.75){
          float ink=smoothstep(.185,.59,dot(diffuseColor.rgb,vec3(.32,.58,.1)));
          float lintel=1.-smoothstep(.025,.09,abs(fract(wp.y/3.15)-.04));
          vec3 mineral=wallTone*(.93+.06*sin(wp.y*.52));
          diffuseColor.rgb=mix(diffuseColor.rgb,mineral,ink*.68);
          diffuseColor.rgb*=1.-ink*lintel*.09;
        }`);
      };
      swatches.set(code,v);
    }
    return swatches.get(code);
  }
  function kit(q,batch){
    const {side,mid}=q,{piece:b,add}=batch,tmp=new T.Object3D();
    const r=(u,d,w,l)=>map.rectangle(side*d,mid+u,l,w);
    function form(u,y,d,w,h,l,c,type){
      if(!Number.isFinite(u+y+d+w+h+l)||min(w,h,l)<=0)throw Error('沿街构件尺寸 '+(q.index+1));
      b(side*d,y,-u,l,h,w,c,mat,type);
      if(y+h/2>.32&&y-h/2<2.11)r(u,d,w,l);
    }
    const box=(...args)=>form(...args,'box'),cyl=(...args)=>form(...args,'cyl');
    function sign(u,y,d,w,h,txt,bg=0x215454,fg=0xfff5cc){
      const key=[txt,bg,fg,Math.round(w/h*4)].join('|');
      if(!signCache.has(key)){
        const W=clamp(Math.round(w/h*88),120,768);
        const rgb=c=>typeof c==='string'?c:'#'+new T.Color(c).getHexString();
        const t=texture(W,96,ctx=>{
          ctx.fillStyle=rgb(bg);ctx.fillRect(0,0,W,96);
          ctx.fillStyle=rgb(fg);ctx.font='bold 63px Microsoft YaHei, sans-serif';
          ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(txt),W/2,47,W*.92);
        });
        signCache.set(key,new T.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0x55504b}));
      }
      b(side*d,y,-u,w,h,1,0xffffff,signCache.get(key),'tile',-side*PI/2);
    }
    function leafCard(u,y,d,w,h,c,petal=false){
      tmp.rotation.set(rand(-.86,.86),rand(0,TAU),rand(-.5,.5),'YXZ');
      tmp.scale.set(w,h,1);tmp.position.set(side*d,y,-u);tmp.updateMatrix();
      add('tile',sprays[+petal],tmp.matrix.clone(),c);
    }
    function tree(u,d,h,kind='broad'){
      const palm=kind==='palm',pink=kind==='flower';
      const a=rand(0,TAU),x=side*d,start=d<11.25?.164:.071;
      if(palm&&d<=53){
        const dia=h*.039;
        b(x,start+.413*h,-u,dia,.826*h,dia,0x8a7351,bark,'cyl');
        b(x,start+.716,-u,dia*1.08,1.438,dia*1.08,0xeee6d2,mat,'cyl');
        b(x,start,-u,h,h,h,0xffffff,crowns[2],'palm8',a);
        r(u,d,dia,dia);return;
      }
      if(d>53){
        const key=palm?'tree_palmDetailedTall':'tree_plateau';
        const w=palm?h*.77:h*.99;
        b(x,start,-u,w,h,w,0xd7e6b9,leafMass,key,a);
        r(u,d,h*.077,h*.077);
        return;
      }
      const w=h*(d<7.1?.893:kind==='banyan'?1.013:.969),dia=h*rand(.037,.052);
      r(u,d,dia*1.21,dia*1.21);
      b(x,start+h*.306,-u,dia,.612*h,dia,0x856143,bark,'cyl');
      b(x,start+.54,-u,dia*1.055,1.08,dia*1.055,0xeae6d7,mat,'cyl');
      const dir=new V();
      for(let j=0;j<9;j++){
        const theta=j*2.4+a,step=j/9,R=w*(.274-.17*step)*(kind==='banyan'?1.14:.98);
        const bottom=h*(.346+.25*step),top=h*(.583+.29*step),thick=dia*(.46-.173*step);
        const dx=cos(theta)*R,dz=sin(theta)*R;
        dir.set(dx,top-bottom,dz);
        tmp.position.set(x+dx*.5,start+(top+bottom)*.5,-u+dz*.5);
        tmp.scale.set(thick,dir.length(),thick);tmp.quaternion.setFromUnitVectors(up,dir.normalize());tmp.updateMatrix();
        add('cone',bark,tmp.matrix.clone(),0x765c46);
        if(j%2===0)b(x+dx*.76,start+top,-u+dz*.76,w*.236,h*.184,w*.217,
            pink?0x91475c:0x435d2b,mat,'puff',theta);
      }
      const key='crown8_'+(pink?'flower':kind==='banyan'?'banyan':'broad');
      b(x,start,-u,w,h,w,pick([0xe6eee0,0xf5fed5,0xffebcf,0xf9fff6]),crowns[+pink],key,a);
    }
    function hedge(u,d,w,dep,h){
      const n=clamp(Math.ceil(w/.74),2,44),start=d<11.25?.169:.108;
      const color=pick([0x627838,0x49652a,0x49723b,0x76803b]);
      b(side*d,start+h*.35,-u,dep*.85,h*.7,w,color,mat);
      r(u,d,w,dep);
      for(let j=0;j<n;j++){
        const v=u-w/2+w*(j+.5)/n;
        b(side*d,start+.64*h,-v,dep,h*.78,w/n*1.57,pick(shrubs),mat,'puff',rand(-.36,.36));
        leafCard(v,start+h*.88,d,w/n*1.55,h*1.29,pick(foliage));
      }
    }
    return {box,cyl,tree,sign,hedge,r,leafCard};
  }
  function plot(q,local,batch){
    const keep=seed;seed=337123+q.index*203;
    const a=kit(q,batch),id=q.index+1;
    map.record(q,local);
    if(id<50)south8(q,a);
    else if(id<=93||id>=129&&id<=147)center8(q,a);
    else east8(q,a);
    campus9(q,a);
    center9(q,a);
    east9(q,a);
    gates9(q,a);
    // Mixed canopy between plots and a second layer behind the roofline.
    for(const t of sides){
      const u=t*(q.width*.5+1.43);
      for(let j=0;j<4;j++)a.tree(u+rand(-1,1),16+j*8.3,rand(7.8,13.44),j===2?'palm':'banyan');
    }
    const far=q.front+q.span.x+8;
    for(let j=-q.width/2+4;j<q.width/2;j+=rand(9.8,15.2))a.tree(j,far,rand(9.1,15.2),'broad');
    seed=keep;
  }
  function section(world,start,lots,asphalt){
    const group=new T.Group();group.position.z=-start;world.add(group);
    const batch=blockBatch(group),b=batch.piece;
    const keep=seed;seed=141432+start*197;
    const block=floor(start/128);
    b(0,-.18,-64,1100,.26,128.1,0x748959);
    b(0,.001,-64,12,.094,128,0x75777a,asphalt);
    const crossing=(block+3)%2===1;
    for(const side of sides){
      const near=lots.filter(q=>abs(q.mid-start-64)<84);
      const door=u=>near.some(q=>abs(q.mid-start-u-2.05)<5.48);
      const q={side,mid:start,index:-1},a=kit(q,batch);
      const {box,cyl,tree,sign,hedge}=a;
      const x=d=>side*d;
      b(x(.101),.057,-64,.083,.008,128,0xe4bf75);
      b(x(5.66),.056,-64,.118,.007,128,0xf5f2e4);
      const style=abs(floor(block/3))%3;
      b(x(8.58),.068,-64,5.23,.19,128,0xffffff,paths[style]);
      b(x(6.03),.108,-64,.16,.172,128,0xd7d3c7);
      b(x(12.5),.026,-64,2.66,.198,128,style===0?0xcabca8:0xc8ac95);
      for(let k=0;k<4;k++)b(x(8.56+k*.082),.17,-64,.047,.013,128,0xe4b960);
      for(let j=0;j<16;j++){
        const u=j*8+2.1;
        if(!crossing||abs(u-62)>5.9)b(x(2.927),.055,-u,.108,.009,3.51,0xf0eee1);
        b(x(5.87),.058,-u,.19,.012,.65,0x373d3a);
        for(let i=0;i<5;i++)b(x(5.87),.068,-u+.11*i-.22,.18,.009,.033,0x8a887f);
      }
      if(crossing){
        for(let k=0;k<7;k++)b(x(.5+k*.79),.065,-62,.427,.014,3.9,0xf5f3e8);
        b(x(2.91),.065,-62+side*6.1,5.34,.013,.3,0xf6f4eb);
      }
      // Keep two continuous walking lanes clear from 7.4 m through 9.8 m.
      for(let j=0;j<4;j++){
        let u=j*32+6+(side>0?8:0);if(near.some(q=>abs(q.mid-start-u-4.4)<1.6))u+=3.3;
        const steel=style===2?0x326a78:0x1878a3;
        cyl(u,3.45,6.62,.139,6.59,.139,steel);cyl(u,.792,6.62,.239,1.268,.239,0x285678);
        cyl(u,5.87,6.62,.17,1.86,.17,0xc1c1ba);
        box(u,6.67,5.89,.122,.16,1.65,0xbac3c1);
        box(u,6.57,4.8,.436,.15,1.38,0x596c74);
        b(x(4.8),6.478,-u,1.19,.065,.37,0xffecb6,glow);
        if((block+j)%4===0){
          box(u+.47,4.164,6.69,.83,1.79,.056,0x195657);
          sign(u+.47,4.25,6.64,.821,1.6,'拾光',0x1c635a,0xffdeb2);
          box(u+.47,3.33,6.67,.84,.121,.062,0xdeb171);
        }
      }
      for(let j=0;j<10;j++){
        let u=6.4+j*12.8;
        if(door(u)||crossing&&abs(u-62)<7)continue;
        const type=abs(block*5+j*3+(side>0?1:0))%11;
        if(type===0||type===1){
          // Slatted benches, two posts and bins.
          for(const s of sides)box(u+s*.827,.413,10.56,.12,.51,.63,0x49595c);
          for(let k=0;k<4;k++)box(u,.647,10.285+.166*k,2.34,.088,.139,0x9c623d);
          for(let k=0;k<3;k++)box(u,.804+.143*k,10.862,2.31,.118,.061,0xb3774e);
          for(const s of sides)box(u+s*.827,.908,10.919,.068,.645,.056,0x425558);
          for(const s of sides){
            box(u+2.5+s*.253,.63,10.58,.482,.94,.64,s>0?0x37685d:0x4d788e);
            box(u+2.5+s*.253,1.027,10.249,.334,.12,.055,0x233335);
          }
          box(u+2.5,1.165,10.58,1.16,.106,.75,0x354a4e);
        }else if(type===3){
          // Bike racks use the original campus torus geometry.
          const f=pick([0x2695c3,0xf2ab32,0x38bfc6]);
          for(let k=-1;k<2;k++){
            const t=u+k*2;
            for(const v of [-.525,.525]){
              b(x(10.64),.434,-t-v,1,1,1,0x272c30,mat,'bicycleWheel',PI/2);
              b(x(10.64),.435,-t-v,.097,.18,.18,f,mat,'cyl');
              box(t+v,.646,10.64,.06,.438,.059,f);
            }
            box(t,.658,10.64,1.14,.169,.16,f);box(t-.228,.836,10.64,.083,.36,.064,f);
            box(t-.22,1.016,10.64,.334,.09,.24,0x323639);box(t+.522,.877,10.64,.065,.656,.082,f);
            box(t+.522,1.194,10.64,.046,.067,.576,0x36434a);
            box(t+.68,.923,10.64,.307,.197,.35,0x425761);
          }
        }else{
          b(x(10.826),.212,-u,1.29,.156,6.44,0x9e9e8a);
          hedge(u,10.81,6.17,1.13,.69);
          if(type===5||type===8)for(let k=0;k<15;k++){
            const v=u+rand(-2.89,2.89);
            a.leafCard(v,.95,10.83+rand(-.4,.4),.66,.7,pick([0xfba7ba,0xffeeae,0xe6636a]),true);
          }
        }
        const du=u+(side>0?-3.91:3.91);
        if(!door(du)&&!(crossing&&abs(du-62)<4)){
          box(du,.24,10.92,1.55,.202,1.48,0xbab4a3);
          box(du,.349,10.92,1.28,.042,1.21,0x5a4938);
          tree(du,10.92,rand(7.84,10.73),type===7||type===2?'palm':type===8?'flower':style===2?'banyan':'broad');
        }
        if(!door(u+3.92*side)&&type!==1&&!(crossing&&abs(u+3.92*side-62)<3.8)){
          if(abs(u+3.92*side-(side>0?14:6)-32*Math.round((u+3.92*side-(side>0?14:6))/32))>2.4)tree(u+3.92*side,6.76,rand(6.46,9.04),type===9?'flower':type%3===0?'palm':'broad');
        }
      }
      // A distant tree and roof line replaces the unbroken empty horizon.
      for(let k=0;k<7;k++){
        const u=k*18.5+rand(0,7),h=rand(9.5,19.8);
        tree(u,rand(69,99),h,k%2?'broad':'banyan');
        if(k%2)continue;
        const key=pick(['building-c','building-j','building-skyscraper-c']);
        b(x(rand(143,183)),0,-u,rand(21,38),rand(21,52),rand(22,37),0xbabeb9,outsideMaterial,key);
      }
    }
    batch.commit();seed=keep;return group;
  }
  function termini(world,d,atEnd){
    const holder=new T.Group();world.add(holder);holder.position.z=-d;
    const batch=blockBatch(holder),b=batch.piece;
    const prev=seed;seed=atEnd?9722:256;
    for(const side of sides){
      const a=kit({index:-1,side,mid:d},batch);
      const {box,tree,hedge}=a;
      // Garden forecourt and open colonnade at the two ends of the tour.
      const center=atEnd?1.7:1.3;
      box(center,.01,21,atEnd?34:32,.119,17.98,0xb7b19c);
      for(const s of sides){
        const u=center+s*10.92;
        box(u,.204,15.75,7.75,.307,5.38,0xb6ac99);
        for(let k=0;k<2;k++)hedge(u,14.03+k*3.02,7.49,1.36,.95);
        for(let k=-1;k<2;k++)tree(u+2.7*k,15.66,k?6.31:8.94,k?'flower':'broad');
      }
      for(let i=-2;i<=2;i++){
        for(const x of [15,19])box(center+i*2.91,1.69,x,.218,3.36,.222,0x795847);
        box(center+i*2.91,3.57,17,.246,.346,5.64,0x785341);
      }
      for(const x of [14.96,19])box(center,3.308,x,13.84,.24,.237,0x574638);
      for(let i=-8;i<=8;i++)box(center,3.816,17+i*.307,14.04,.244,.176,0xa76c41);
      for(const t of sides){
        box(center+t*3.38,.347,18.36,4.72,.526,.68,0x9b9486);
        for(let j=0;j<3;j++)box(center+t*3.38,.647,18.14+.21*j,5.01,.111,.18,0x945c3b);
      }
      for(let i=0;i<15;i++)tree(center-15+i*2.42,rand(22,30),rand(8,15),i%3?'broad':'flower');
      if(atEnd){
        for(let i=0;i<21;i++){
          const u=21+i*8;
          tree(u,15+rand(0,5),rand(8.4,13.5),i%3?'flower':'banyan');
          tree(u+rand(0,4),26+rand(0,9),rand(10,17),'broad');
          hedge(u,13.48,6.6,1.54,1.13);
        }
        box(16.1,3.43,6.56,.245,6.59,.27,0x266272);
        box(16.1,.99,6.56,.36,1.701,.395,0x284752);
      }
    }
    if(atEnd){
      b(0,6.58,-16.06,13.71,.332,.333,0x436666);
      b(0,6.55,-15.7,9.02,1.626,.205,0xe1d3b2);
      const art=texture(1024,182,(g,w,h)=>{
        g.fillStyle='#17433e';g.fillRect(0,0,w,h);
        g.lineWidth=3;g.strokeStyle='#e7c97e';g.strokeRect(12,12,w-24,h-24);
        g.textAlign='center';g.fillStyle='#fff3cd';g.font='bold 73px Microsoft YaHei';g.fillText('一路通　·　沿街漫游终点',512,93);
        g.font='32px Microsoft YaHei';g.fillStyle='#e1d5b0';g.fillText('石 牌 拾 光　　　　　全 程  179  组',512,148);
      });
      const paint=new T.MeshLambertMaterial({map:art,emissiveMap:art,emissive:0x605949});
      b(0,6.55,-15.58,8.92,1.532,1,0xffffff,paint,'tile');
    }
    batch.commit();seed=prev;return holder;
  }
  return {plot,section,facade,termini};
}

;

'use strict';
// Centre lane is reserved for the tour car. Other traffic circulates beyond
// the fog at both ends. All distances are in metres, s is distance up-street.
// Compact car in metric street space. Scale the mirrors, wheel centres and tyre radius too.
const tourScale9=new T.Vector3(.89,.91,.91),tourRadius9=.335*tourScale9.y;
const tourHalf9={x:1.13*tourScale9.x,z:2.335*tourScale9.z};
function avenueLife8(world,limit){
  const base=-465,length=limit+930,cars=[],walkers=[];
  let id=0;
  const saved=seed;seed=401040;
  function stream(x,dir,pace,spacing,pedestrian){
    const n=Math.round(length/spacing),lane=[],phase=rand(.04,.95);
    for(let j=0;j<n;j++){
      const s=base+(j+phase+rand(-.17,.17))*length/n;
      const p={x,s,z:-s,h:dir>0?0:PI,dir,pace,v:pace,id:id++,spin:0,wheel:0,
        paint:floor(rand(0,Traffic7.templates.length)),cycle:rand(0,TAU),size:rand(.9,1.05),brake:false};
      lane.push(p);(pedestrian?walkers:cars).push(p);
    }
    for(let j=0;j<n;j++){const c=lane[j];c.ahead=lane[(j+n+dir)%n];c.ahead.behind=c}
  }
  stream(-4.34,-1,8.45,118,false);stream(-1.62,-1,10.47,151,false);
  stream(4.43,1,9.68,108,false);
  for(const side of sides){
    stream(side*7.87,side,1.41,44,true);
    stream(side*9.35,-side,1.19,39,true);
  }
  const drawCars=Traffic7.fleet(world,cars.length,tourScale9);
  const rigCount=48,rigs=[],nodes=new Map();
  // Reuse the campus walker rig, but upload all poses in a few draws.
  const cloth=new T.MeshLambertMaterial();
  for(let j=0;j<rigCount;j++){
    const r=streetStudent8();r.parts=[];
    r.root.traverse(obj=>{
      if(!obj.isMesh)return;
      const g=obj.geometry;
      if(!nodes.has(g)){
        const node=new T.InstancedMesh(g,obj.material===blob?blob:cloth,rigCount*24);
        node.name='街上同学';node.frustumCulled=false;node.count=0;node.receiveShadow=true;
        node.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(node);nodes.set(g,node);
      }
      r.parts.push([obj,nodes.get(g)]);
    });
    rigs.push(r);
  }
  seed=saved;
  const wrap=s=>s>base+length?s-length:s<base?s+length:s;
  const stats={waiting:0,seconds:0,personSteps:0,carSteps:0,braked:0};
  function motion(p,dt,onFoot,human){
    if(p.held)return;
    const old=p.v,leader=p.ahead;
    let gap=(leader.s-p.s)*p.dir;
    if(gap<0)gap+=length;
    const separation=human?1.17:6.8;
    let free=max(0,gap-separation);
    if(p.stopAt!=null)free=min(free,max(0,(p.stopAt-p.s)*p.dir));
    if(onFoot&&abs(onFoot.x-p.x)<(human?.87:tourHalf9.x+.465)){
      const d=(-onFoot.z-p.s)*p.dir;
      // Stop before the crossing line. Once the front has already
      // passed the pedestrian, finish passing instead of parking sideways
      // across their path. A fixed gap keeps following traffic clear.
      if(d>=(human?.775:tourHalf9.z+.36)&&d<38){
        free=min(free,max(0,d-(human?.9:tourHalf9.z+.97)));
        if(!human&&d<12)stats.waiting++;
      }
    }
    const target=min(p.pace,sqrt((human?4.2:8.5)*free));
    p.v=min(free/dt,old+clamp(target-old,-dt*(human?3.4:8.3),dt*(human?1.9:2.9)));
    const ds=dt*p.v;
    if(!human){
      const brake=p.v<.09||p.v<old-.001;
      if(brake&&!p.brake)stats.braked++;
      p.brake=brake;p.spin=(p.spin+ds/tourRadius9)%TAU;
    }else p.cycle=(p.cycle+ds*4.52)%TAU;
    p.s=wrap(p.s+p.dir*ds);p.z=-p.s;
  }
  function tick(dt,walker){
    if(dt<=0)return;
    stats.seconds+=dt;
    for(const c of cars)motion(c,dt,walker,false);
    for(const p of walkers)motion(p,dt,walker,true);
    stats.personSteps+=walkers.length;stats.carSteps+=cars.length;
  }
  // Keep the same car, wheel pose and neighbours when the player takes the wheel.
  function drive(c,ds){
    const next=ds>=0?c.ahead:c.behind, sign=ds>=0?1:-1;
    const gap=((next.s-c.s)*c.dir*sign+length)%length;
    const step=sign*min(abs(ds),max(0,gap-6.8)),old=c.s;
    c.s=clamp(old+step*c.dir,0,limit);c.z=-c.s;
    const done=(c.s-old)*c.dir;
    c.spin=(c.spin+done/tourRadius9)%TAU;
    return done;
  }
  function blocked(x,z,r=.4){
    if(abs(x)<6.2){
      for(const c of cars)if(abs(c.x-x)<tourHalf9.x+r&&abs(c.z-z)<tourHalf9.z+r)return true;
    }
    if(abs(x)>6.5&&abs(x)<11)for(const p of walkers)
      if(abs(p.z-z)<r+.415&&abs(p.x-x)<r+.415)return true;
    return false;
  }
  function draw(){
    drawCars(cars);
    for(const node of nodes.values())node.count=0;
    let j=0;
    for(const p of walkers){
      if(abs(camera.position.z-p.z)>150||j>=rigs.length)continue;
      const {root,legs,arms,parts}=rigs[j++];
      root.position.set(p.x,.18+.009*cos(2*p.cycle),p.z);
      root.rotation.y=PI-p.h;root.scale.setScalar(p.size);
      const m=clamp(p.v/1.15);
      for(let i=0;i<2;i++){
        const b=p.cycle+PI*i;
        legs[i][0].rotation.x=m*(.391*sin(b)-.134);
        legs[i][1].rotation.x=.056+m*(.06+.616*max(0,cos(b)));
        arms[i].rotation.x=m*(-.342*sin(b)+.08);
      }
      root.updateMatrixWorld(true);
      for(const [mesh,node] of parts){
        node.setMatrixAt(node.count,mesh.matrixWorld);
        node.setColorAt(node.count++,mesh.material.color);
      }
    }
    for(const node of nodes.values()){
      node.visible=!!node.count;
      if(node.visible){node.instanceMatrix.needsUpdate=true;node.instanceColor.needsUpdate=true}
    }
  }
  return {drive,tick,blocked,draw,cars,walkers,stats};
}

;

'use strict';
// A second presentation of the existing campus geometry. The real-world map,
// walking graph and parking state remain local to the exploration scene.
const Avenue7=(()=>{
  const world=new T.Scene(),lots=[],chunks=[],floorMap=new Map();
  let active=false,ready=false,cruiseOn=true,travel=0,limit=0,velocity=0,rot=0,aim=0,
    hold=0,tilt=-.205,high=false,car,saved,last=-1,pinned=null;
  const archive=[],map=streetMap8();
  const walk={active:false,x:0,z:0,yaw:0,pitch:-.10,step:0,speed:0,lift:0,velocity:new V(),snap:true,first:false};
  const home={x:1.416,s:0,dir:1,id:-1,paint:0};
  let driven=home,driveX=home.x,direction=1,waiting=null;
  const colors=['深蓝','米白','砖红','银灰','炭灰','浅蓝','象牙白'];
  const terminal=()=>direction>0?travel>=limit-.001:travel<=.001;
  function cancelCall(){
    if(waiting)waiting.stopAt=null;
    waiting=null;
  }
  function take(p){
    cancelCall();
    if(driven!==p){
      if(driven!==home){driven.held=false;driven.v=0;driven.brake=true}
      driven=p;driveX=p.x;direction=p.dir;
      if(p!==home){p.held=true;p.v=0;p.brake=true}
    }
    travel=p.s;
  }
  function preferNext(next,gap){
    return next&&(next===waiting||gap>3.8||gap>1.7&&hypot(walk.x-next.x,walk.z+next.s)+.14<gap);
  }
  function other(){
    if(!walk.active)return null;
    let best=null,score=Infinity;
    const evaluate=p=>{
      if(p===driven||p.s<0||p.s>limit)return;
      const dx=abs(p.x-walk.x),dz=abs(p.s+walk.z);
      if(dx>2.94||dz>3.62||hypot(max(0,dx-1),max(0,dz-1.46))>2.28)return;
      const d=hypot(dx,dz)-(p===waiting?1:0);
      if(d<score){best=p;score=d}
    };
    evaluate(home);
    for(const c of life.cars)evaluate(c);
    return best;
  }
  function enterCar(p){
    const rolling=p!==driven&&p!==home?max(0,p.v):0;
    stopFoot();take(p);pause();velocity=rolling;rot=aim=hold=0;last=-1;pinned=null;draw();
  }
  function hail(){
    if(!walk.active)return;
    const next=other();
    if(next){enterCar(next);return}
    if(waiting){cancelCall();refresh();return}
    // Stop an approaching car alongside the player. Do not summon it
    // into another lane, through the parked car or on top of a pedestrian.
    let best=Infinity;
    for(const c of life.cars){
      if(c.held)continue;
      if(c.x===driven.x&&(travel-c.s)*c.dir>=0&&(travel+walk.z)*c.dir<6.8)continue;
      const d=(-walk.z-c.s)*c.dir;
      if(d<0)continue;
      const cost=abs(walk.x-c.x)+d/(c.pace*16)+(abs(walk.x-c.x)<1.48?2.9:0);
      if(cost<best){best=cost;waiting=c}
    }
    if(waiting)waiting.stopAt=clamp(-walk.z,0,limit);
    refresh();
  }
  let life,layout,lookX=0,lookY=0,stickId=null,stepDt=0;
  function register(i,mesh){
    chunks[i]=mesh;
    // The first box of these four blocks belongs to a shared cross-campus path.
    if([409,413,416,419].includes(i)){
      const g=new T.BufferGeometry();
      for(const [k,a] of Object.entries(mesh.geometry.attributes)){
        const start=36*a.itemSize;
        g.setAttribute(k,new T.BufferAttribute(a.array.slice(start),a.itemSize,a.normalized));
      }
      g.computeBoundingSphere();chunks[i]=new T.Mesh(g,mesh.material);
    }
  }
  function collect(){
    for(const {type,material,items} of groups.values()){
      if(type!=='box'&&type!=='cyl'&&type!=='tile'||material===blob||sprays.includes(material))continue;
      // Retain architectural detail already batched at the original buildings.
      // Reuse immutable matrices. Do not copy vehicles or the road network.
      for(const item of items){
        const m=item[0],e=m.elements;
        if(item.car||material===glow||e[13]<.82||e[13]>73||abs(e[1])+abs(e[9])>.003||abs(e[5])>14||
          max(hypot(e[0],e[2]),hypot(e[8],e[10]))>27)continue;
        if(type==='cyl'&&abs(e[5])>2.7)continue;
        if(type==='tile'&&(!material.map||material.transparent))continue;
        const key=floor(e[12]/24)*2048+floor(e[14]/24);
        if(!floorMap.has(key))floorMap.set(key,[]);
        floorMap.get(key).push([m,item[1],type,material]);
      }
    }
  }
  const pavement=new T.MeshLambertMaterial(),blacktop=new T.MeshLambertMaterial();
  function blockBatch(parent){
    const batches=new Map(),tmp=new T.Object3D();
    function add(type,material,m,color){
      const key=type+'/'+material.id;
      if(!batches.has(key))batches.set(key,{type,material,matrices:[],colors:[]});
      const b=batches.get(key);b.matrices.push(m);b.colors.push(color);
    }
    function piece(x,y,z,w,h,d,color,mat=pavement,type='box',angle=0){
      tmp.position.set(x,y,z);tmp.rotation.set(0,angle,0);tmp.scale.set(w,h,d);tmp.updateMatrix();
      add(type,mat,tmp.matrix.clone(),color);
    }
    function commit(){
      const tint=new T.Color();
      for(const {type,material,matrices,colors} of batches.values()){
        const obj=new T.InstancedMesh(geos[type],material,matrices.length);
        matrices.forEach((m,i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,tint.set(colors[i]))});
        obj.castShadow=!type.startsWith('crown8')&&material!==blacktop&&material!==glow&&!sprays.includes(material)&&type!=='puff';
        obj.userData.reach=sprays.includes(material)?92:type==='tile'?110:type==='puff'?147:type.startsWith('crown8')?186:Infinity;
        obj.receiveShadow=true;
        obj.computeBoundingSphere();parent.add(obj);
      }
    }
    return {piece,add,commit};
  }
  // Rotate the other frontage about the station centre so lettering stays legible.
  // The two sides are static. Reuse the very same geometry and instance buffers.
  function opposite(src){
    let dst;
    if(src.isInstancedMesh){
      dst=new T.InstancedMesh(src.geometry,src.material,0);
      T.Mesh.prototype.copy.call(dst,src,false);
      dst.count=src.count;dst.instanceMatrix=src.instanceMatrix;dst.instanceColor=src.instanceColor;
      dst.boundingSphere=src.boundingSphere;dst.boundingBox=src.boundingBox;
    }else dst=src.clone(false);
    for(const part of src.children)dst.add(opposite(part));
    return dst;
  }
  function build(){
    if(ready)return;
    const tex=maps.asphalt_02.clone();tex.repeat.set(2.8,29);tex.needsUpdate=true;
    blacktop.map=tex;layout=avenueDesign8(map,blockBatch);
    const covered=new Set(),bands=new Map(detailChunks.map(q=>[q.mesh,q.counts]));
    const progress=[26,26]; // Preserve the original local orientation of each authored lot.
    let cursor=26;
    for(const [index,rec] of touring7.entries()){
      const side=progress[0]<=progress[1]?-1:1,k=side<0?0:1;
      const yRot=-side*PI/2-rec.facing,turn=new T.Matrix4().makeRotationY(yRot);
      const group=new T.Group(),local=new T.Group(),box=new T.Box3(),original=new T.Box3(),parts=[];
      for(const id of rec.ids){
        const src=chunks[id];if(!src)throw Error('缺少陈列网格 '+id);
        const g=src.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        original.union(g.boundingBox);lotBounds8(g,yRot,box);
        const copy=new T.Mesh(g,layout.facade(src.material,index));
        copy.castShadow=src.material===vertex||src.name.startsWith('14 · 情人桥');copy.receiveShadow=true;copy.name=src.name;
        local.add(copy);parts.push([copy,bands.get(src)]);
      }
      const span=box.getSize(new V()),center=box.getCenter(new V());
      // The new scrolls fit inside the old 4.5 m end margins. Keep all 179 station mileages.
      const width=index===68?49.42486767388929:max(36,span.z+9),mid=cursor+width*.5;
      map.pair(mid);
      const front=16.4+min(8,max(0,span.y-18)*.16);
      group.position.z=-mid;group.add(local);world.add(group);
      local.rotation.y=yRot;local.position.set(side*(front+span.x*.5)-center.x,0,-center.z);
      const {min:l,max:r}=original;
      const {piece:b,commit,add:blockDetail}=blockBatch(group),supp=blockBatch(local);
      const near=(x,y,z)=>abs(turn.elements[0]*x+turn.elements[8]*z-center.x)<span.x*.5+.23&&
       abs(turn.elements[2]*x+turn.elements[10]*z-center.z)<span.z*.5+.23&&x>=l.x-.3&&x<=r.x+.3&&z>=l.z-.3&&z<=r.z+.3&&y<=r.y+.3;
      for(let u=floor((l.x-.3)/24);u<=floor((r.x+.3)/24);u++)for(let v=floor((l.z-.3)/24);v<=floor((r.z+.3)/24);v++){
        for(const item of floorMap.get(u*2048+v)||[]){
          const [m,c,type,material]=item,e=m.elements;
          if(covered.has(item)||!near(e[12],e[13],e[14]))continue;
          const radiusX=.5*(abs(turn.elements[0]*e[0]+turn.elements[8]*e[2])+abs(turn.elements[0]*e[8]+turn.elements[8]*e[10]));
          const depth=side*(local.position.x+turn.elements[0]*e[12]+turn.elements[8]*e[14]);
          if(depth-radiusX<front-1.8||e[13]>2.6&&e[5]<.19&&max(abs(e[0]),abs(e[10]))<1.8)continue;
          if(e[13]-abs(e[5])*.5<2.08&&e[13]+abs(e[5])*.5>.31){
            const radZ=.5*(abs(turn.elements[2]*e[0]+turn.elements[10]*e[2])+abs(turn.elements[2]*e[8]+turn.elements[10]*e[10]));
            map.rectangle(side*depth,mid-local.position.z-turn.elements[2]*e[12]-turn.elements[10]*e[14],radiusX*2,radZ*2);
          }
          covered.add(item);supp.add(type,material,m,c);
        }
      }
      supp.commit();
      for(const obj of streetSigns){
        if(covered.has(obj)||!near(...obj.position.toArray()))continue;
        const copy=obj.clone();copy.visible=true;local.add(copy);covered.add(obj);
      }
      const field=/田径场/.test(rec.name);
      b(side*((front+17.4+span.x)*.5),-.018,0,span.x+front-12.2,.148,width-.045,field?0x928768:0xb1ab9e);
      if(field){
        b(side*(front+span.x*.5),.066,0,span.x*.79,.032,width*.87,0xa8624b);
        b(side*(front+span.x*.5),.089,0,span.x*.65,.02,width*.73,0x6c854a);
      }
      if(rec.name.includes('东十九')){
        b(side*15.53,1.51,0,.21,3.04,width-1,0x466571);
        for(let z=-width/2+1;z<width/2;z+=3)b(side*15.39,1.51,z,.102,3.08,.12,0xb4c5c1);
      }
      for(const t of [-1,1]){
        b(side*13.07,.078,t*(width/2-2),3.88,.18,3.72,0xc9b7a3);
        for(let j=0;j<3;j++)b(side*(14+j*.722),.41,t*(width/2-.796),1.54,.95,1.43,0x56723c,pavement,'ball');
      }
      const title=rec.name.replace('东十九施工区原楼体','东十九 · 施工中');
      const q={...rec,name:title,index,side,mid,width,group,parts,span,front};
      layout.plot(q,local,{piece:b,commit,add:blockDetail});
      commit();map.pair(null);
      q.twin=opposite(group);q.twin.rotation.y=PI;world.add(q.twin);
      lots.push(q);cursor+=width+6;
      progress[k]+=width+6;
    }
    limit=cursor+18;
    for(let i=-256;i<limit+384;i+=128)archive.push(layout.section(world,i,lots,blacktop));
    archive.push(layout.termini(world,0,false),layout.termini(world,limit,true));
    life=avenueLife8(world,limit);
    car={parts:Traffic7.templates[0].slice(),x:0,z:0,h:0};
    Garage.unpack(car,world);car.root.rotation.y=PI;car.root.scale.copy(tourScale9);
    $('tourList').replaceChildren(...lots.map(q=>new Option(q.area+' · '+q.name,q.index)));
    $('tourSeek').max=Math.ceil(limit);
    ready=true;
  }
  function closeTo(side,d){
    let closest=null,err=1e6;
    for(const q of lots){

      const e=abs(q.mid-d);
      if(e<err){closest=q;err=e}
    }
    return closest;
  }
  function refresh(){
    const focus=walk.active?-walk.z:travel+17*direction;
    const p=hold===Infinity&&pinned?pinned:closeTo(0,focus);
    if(last!==p.index){
      last=p.index;
      $('tourList').value=String(p.index);
      $('tourNumber').textContent=String(p.index+1).padStart(3,'0')+' / '+lots.length;
    }
    for(const s of [-1,1]){
      const q=p,id=s*direction<0?'tourLeft':'tourRight';
      const label=(s*direction<0?'‹  ':'')+q.name+(s*direction>0?'  ›':'');
      if($(id).textContent!==label)$(id).textContent=label;
    }
    const onFoot=walk.active,gap=distanceCar();
    $('tour').classList.toggle('foot',onFoot);
    const next=onFoot?other():null;
    const preferred=preferNext(next,gap);
    $('tourExit').textContent=onFoot?(preferred?(next===home?'回蓝车':'上街车'):gap<=3.8?'上车':'回到车旁'):'下车';
    $('tourHail').textContent=next?(next===home?'换回蓝车':'换乘街车'):waiting?'取消招手':'招手停车';
    $('tourCall').textContent=next?'可换乘 · '+colors[next.paint]+'车 '+(next.dir>0?'去终点':'回起点'):waiting?
      colors[waiting.paint]+'车 · '+(abs(waiting.stopAt-waiting.s)<.15?'已停靠，请走近':'距停靠点 '+Math.ceil(abs(waiting.stopAt-waiting.s))+' m'):'靠近任意车按 F';
    $('tourRide').textContent=driven===home?'一路通 · 双侧同楼':colors[driven.paint]+'街车 · '+(direction>0?'开往终点':'开往起点');
    $('tourAuto').textContent=terminal()?'再来一遍':cruiseOn?'暂停巡航':'开始巡航';
    $('tourAuto').setAttribute('aria-pressed',String(cruiseOn));
    $('tourMode').textContent=['常速','加速','急速'][Number(fastMode)];
    $('tourLight').textContent=['白天','黄昏','夜晚'][chosenTime];
    $('tourHeight').textContent=onFoot?(walk.first?'跟随':'第一人称'):high?'低视角':'俯看';
    $('tourDist').value=((onFoot?-walk.z:travel)/1000).toFixed(2)+' / '+(limit/1000).toFixed(2)+' km';
    $('tourKph').value=onFoot?'距车 '+Math.round(gap)+' m':Math.round(abs(velocity)*3.6)+' km/h';
    $('tourSeek').value=onFoot?-walk.z:travel;
    $('tourSeek').style.setProperty('--done',((onFoot?-walk.z:travel)/limit*100)+'%');
  }
  const distanceCar=()=>hypot(walk.x-driveX,walk.z+travel);
  function body(x,z,r=.36){return abs(x-home.x)<tourHalf9.x+r&&abs(z+home.s)<tourHalf9.z+r}
  function closed(x,z,r=.36){
    return z>0||z< -limit||body(x,z,r)||map.blocked(x,z,r)||life.blocked(x,z,r);
  }
  function ground(x){return abs(x)<6?.059:abs(x)<11.35?.174:abs(x)<13.82?.139:.078}
  function footView(){
    const {x,z,yaw,pitch,first}=walk,scale=Wardrobe.size;
    const y=ground(x),h=first?y+1.66*scale:y+1.0*scale+.36;
    const C=cos(yaw),S=sin(yaw);
    const parking=first?0:clamp((6.6-distanceCar())/3.7);
    // On leaving the car, look along the door, keeping the car between
    // the camera and the opposite lane, clear of the player's body.
    const side=Math.sign(x-driveX)||1;
    const camX=j=>{
      let xx=x-S*j;
      if(parking&&abs(z+travel)<3.1&&abs(x-driveX)>1.35&&side*(xx-driveX)<1.36)xx=driveX+side*1.36;
      return xx;
    };
    let arm=first?0:4.26;
    if(!first)for(let j=.21;j<arm;j+=.099){
      const xx=camX(j),zz=z+C*j;
      if(map.blocked(xx,zz,.19)||body(xx,zz,.18)||life.blocked(xx,zz,.24)){arm=max(0,j-.205);break}
    }
    const tx=camX(arm),tz=z+C*arm,ty=h+arm*(.19-Math.tan(pitch))+.57*parking;
    const slope=Math.tan(pitch)-(first?0:.112);
    const adjust=tx-(x-S*arm);
    pose([tx,ty,tz,tx+S*7-adjust*1.27,ty+7*slope-.84*parking,tz-C*7,fits(67)]);
    Student.update(stepDt,!first&&arm>.8,y,0,walk);walk.snap=false;
  }
  function draw(){
    const pos=walk.active?-walk.z:travel;
    for(const q of lots){
      const d=abs(q.mid-pos)-q.width*.5;
      q.twin.visible=q.group.visible=d<382&&(walk.active||(q.mid-pos)*direction+q.width*.5> -(abs(rot)>1.04?136:40));
      if(q.group.visible){
        for(const [mesh,counts] of q.parts)if(counts)mesh.geometry.setDrawRange(0,counts[d>209?0:d>101?1:d>55?2:3]);
        for(const half of [q.group,q.twin])for(const obj of half.children)if(obj.isInstancedMesh)obj.visible=d<min(240,obj.userData.reach);
      }
    }
    for(const b of archive){
      const d=abs(b.position.z+pos-64)-64;
      b.visible=d<408;
      if(b.visible)for(const obj of b.children)obj.visible=d<obj.userData.reach;
    }
    car.root.position.set(home.x,.055,-home.s);
    if(walk.active)footView();
    else{
      Student.hide();
      const fov=(camera.aspect<.9?84:73)+clamp(abs(velocity)/25)*6;
      const sideLook=clamp(abs(rot));
      const y=high?24:4.2+sideLook*1.1,back=high?19:10,base=high?-.59:tilt+sideLook*.195+(hold===Infinity&&pinned?clamp((pinned.span.y-11)*.015,-.045,.275):0);
      const sideLimit=high?4.6:3.38-2.19*sideLook;
      const camX=clamp(driveX-direction*back*sin(rot),-sideLimit,sideLimit),camZ=-travel+direction*back*cos(rot);
      pose([camX,y,camZ,camX+direction*sin(rot)*(back+9),y+(back+9)*Math.tan(base),camZ-direction*cos(rot)*(back+9),fov]);
    }
    life.draw();windClock.value=playingTime;
    sky.position.copy(camera.position);skyVars.uTime.value=playingTime;
    shadows();world.fog.color.copy(scene.fog.color);
    Lake10.reflectDisplay(world,lots[68]);
    renderFinish(world);refresh();
  }
  function stopFoot(){
    cancelCall();walk.active=false;
    walk.velocity.set(0,0,0);walk.speed=0;walk.lift=0;
    keys.clear();lookX=lookY=0;stickId=null;$('tourThumb').style.transform='';
    Student.hide();$('tour').classList.remove('foot');
  }
  function dismount(){
    pause();stopFoot();
    // Prefer the door facing the chosen lot. Adjacent lanes leave a
    // protected gap beside the car even while a busier stream is passing.
    let spot=null;
    const door=driven===home?((hold===Infinity?aim:rot)<-.24?-1:1):driveX< -3?-1:1;
    for(const d of [door,-door]){
      for(const off of [0,.69,-.69,1.32,-1.32]){
        const x=driveX+d*1.425,z=-travel+off;
        if(!closed(x,z,.36)&&!life.blocked(x,z,.38)){spot={x,z};break}
      }
      if(spot)break;
    }
    if(!spot){refresh();return}
    const yaw=(direction<0?PI:0)+(abs(rot)>.24?.71*rot:.016*door);
    Object.assign(walk,spot,{active:true,yaw,pitch:-.073,first:false,snap:true,step:0});
    rot=aim=hold=0;pinned=null;last=-1;
    stepDt=0;draw();
  }
  function board(){
    if(!walk.active){dismount();return}
    const next=other(),gap=distanceCar();
    if(preferNext(next,gap)){enterCar(next);return}
    if(gap>3.8){dismount();return}
    enterCar(driven);
  }
  function height(){
    if(walk.active){walk.first=!walk.first;walk.snap=true}else high=!high;
  }
  function walkStep(dt){
    const key=k=>+keys.has(k);
    walk.yaw+=dt*(key('ArrowRight')-key('ArrowLeft'))*2.16;
    const f=clamp(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-lookY,-1,1);
    const side=clamp(key('KeyD')-key('KeyA')+lookX,-1,1);
    const dir=walk.yaw,s=(fastMode===2?15.3:fastTravel()?10.2:5.1)/max(1,hypot(f,side));
    const u=s*(sin(dir)*f+cos(dir)*side),v=s*(-cos(dir)*f+sin(dir)*side);
    const a=walk.velocity;
    a.x=T.MathUtils.damp(a.x,u,20,dt);a.z=T.MathUtils.damp(a.z,v,20,dt);
    const x=walk.x,z=walk.z;
    const n=max(1,Math.ceil(dt*hypot(a.x,a.z)/.075));
    for(let i=0;i<n;i++){
      const X=walk.x+dt*a.x/n,Z=walk.z+dt*a.z/n;
      if(!closed(X,walk.z))walk.x=X;else a.x=0;
      if(!closed(walk.x,Z))walk.z=Z;else a.z=0;
    }
    const d=hypot(x-walk.x,z-walk.z);
    walk.speed=d/max(dt,.000001);walk.step+=d*TAU/(fastTravel()?1.72:1.31);
  }
  function pause(){
    cruiseOn=false;velocity=0;if(driven!==home){driven.v=0;driven.brake=true}car.lamps.color.set(0xff3d28);
  }
  function toggle(){
    if(terminal()){home.s=0;take(home);rot=aim=0;hold=0}
    if(cruiseOn)pause();else cruiseOn=true;
    refresh();
  }
  function seek(d){
    if(walk.active)stopFoot();
    home.s=clamp(d,0,limit);take(home);pause();aim=rot=0;hold=0;pinned=null;last=-1;shadowCenter.x=1e6;draw();
  }
  function landmark(q,side=q.side){
    seek(q.mid-5.45);aim=side*(q.front>21?1.225:1.156);hold=Infinity;pinned=q;last=q.index;
    $('tourList').value=String(q.index);$('tourNumber').textContent=String(q.index+1).padStart(3,'0')+' / '+lots.length;
  }
  function driveStep(dt){
    const key=k=>+keys.has(k);
    const f=key('KeyW')||key('ArrowUp'),r=key('KeyS')||key('ArrowDown');
    const turn=(key('KeyD')||key('ArrowRight'))-(key('KeyA')||key('ArrowLeft'));
    if(r||f){cruiseOn=false;if(hold===Infinity)hold=0}
    if(turn){aim=1.13*turn;hold=.32}
    if(keys.has('Space')){pause();return}
    if(hold===Infinity&&cruiseOn)hold=.3;
    if((hold-=dt)<0){aim=0;pinned=null}
    rot=T.MathUtils.damp(rot,aim,6.4,dt);
    const gear=driveGear(),target=r?-10:f||cruiseOn?gear.limit:0;
    const rate=target*velocity<0||!target?max(32,1.25*abs(velocity)):r?19:gear.accel;
    velocity+=clamp(target-velocity,-dt*rate,dt*rate);
    if(driven===home){
      const old=travel;
      home.s=travel=clamp(travel+velocity*dt,0,limit);
      for(const m of car.axles)m.rotation.x+=(travel-old)/tourRadius9;
    }else{
      const moved=life.drive(driven,velocity*dt);
      travel=driven.s;
      if(abs(moved-velocity*dt)>.00001)velocity=moved/dt;
      driven.v=velocity;driven.brake=!velocity||velocity>target||velocity<target-.1&&driven.ahead.v<velocity+.1;
    }
    if(travel>=limit&&velocity*direction>0||travel<=0&&velocity*direction<0)pause();
    car.lamps.color.set(driven!==home||!velocity||velocity>target?0xff3d28:0xb31321);
  }
  function simulate(dt){
    stepDt=dt;
    for(let t=dt;t>1e-7;t-=.033){
      const h=min(t,.033);life.tick(h,walk.active?walk:null);
      if(walk.active){
        walkStep(h);
        if(waiting&&abs(waiting.stopAt+walk.z)>16)cancelCall();
      }else driveStep(h);
    }
  }
  function tick(dt){simulate(dt);draw()}
  function enter(){
    if(active||watching||activePage)return;
    if(document.pointerLockElement)document.exitPointerLock();
    if(Garage.active&&!Garage.park())return;
    camera.near=finishVars.near17.value=.23;camera.updateProjectionMatrix();
    CampusNav.stop();releaseMotion();Shore11.update(true);build();
    world.add(Student.model);stopFoot();
    saved={started,fastMode};active=true;started=true;fastMode=false;last=-1;cruiseOn=true;
    home.s=0;take(home);pinned=null;travel=velocity=aim=rot=hold=0;tilt=-.205;high=false;
    $('toast').hidden=true;$('start').hidden=$('play').hidden=true;$('tour').hidden=false;
    world.fog=new T.FogExp2(scene.fog.color,.0036);world.add(sky,ambient,sun,sun.target);shadowCenter.x=1e6;
    size();draw();
  }
  function leave(){
    if(!active)return;
    stopFoot();take(home);active=false;releaseMotion();scene.add(Student.model);scene.add(sky,ambient,sun,sun.target);shadowCenter.x=1e6;
    $('tour').hidden=true;$('toast').hidden=true;
    started=saved.started;fastMode=saved.fastMode;
    $('start').hidden=started;$('play').hidden=!started;
    if(started){syncMotion();WalkCam.snap=true;drawPlayer()}else heading();
  }
  function press(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'||e.code==='KeyG'){if(!e.repeat)leave();return}
    if(e.target.tagName==='SELECT'&&['ArrowDown','ArrowUp','Space','Enter'].includes(e.code))return;
    if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
    keys.add(e.code);if(e.repeat)return;
    if(e.code==='Space')pause();
    if(e.code==='KeyF')board();
    if(e.code==='KeyE')hail();
    if(e.code==='KeyR')walk.active?dismount():toggle();
    if(e.code==='KeyX')fastMode=(Number(fastMode)+1)%3;
    if(e.code==='KeyT')sunToggle();
    if(e.code==='KeyV')height();
  }
  function bind(){
    $('tourStart').onclick=enter;
    $('tourLeave').onclick=leave;$('tourAuto').onclick=toggle;
    $('tourList').onchange=e=>{landmark(lots[+e.target.value]);e.target.blur()};
    $('tourSeek').oninput=e=>seek(+e.target.value);
    $('tourMode').onclick=()=>fastMode=(Number(fastMode)+1)%3;
    $('tourLight').onclick=sunToggle;$('tourHeight').onclick=height;
    $('tourExit').onclick=board;$('tourHail').onclick=hail;
    for(const [id,s]of [['tourLeft',-1],['tourRight',1]])$(id).onclick=()=>{
      if(walk.active){walk.yaw=s*direction*PI/2;walk.pitch=.093;return}
      if(hold>0&&aim*s>0){hold=aim=0;return}
      const q=hold===Infinity&&pinned?pinned:closeTo(0,travel+17*direction);
      if(cruiseOn||abs(velocity)>.01){pinned=null;aim=s*1.14;hold=2.45;return}
      pinned=q;aim=s*(q.front>21?1.225:1.156);hold=Infinity;
    };
    const joy=$('tourStick');
    joy.onpointerdown=e=>{
      if(!walk.active||stickId!==null)return;
      e.preventDefault();stickId=e.pointerId;joy.setPointerCapture(stickId);joy.onpointermove(e);
    };
    joy.onpointermove=e=>{
      if(stickId!==e.pointerId)return;
      const r=joy.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
      const m=max(hypot(dx,dy),r.width*.32);
      lookX=dx/m;lookY=dy/m;
      $('tourThumb').style.transform='translate('+lookX*30+'px,'+lookY*30+'px)';
    };
    joy.onlostpointercapture=joy.onpointercancel=joy.onpointerup=e=>{
      if(e.pointerId!==stickId)return;stickId=null;lookX=lookY=0;$('tourThumb').style.transform='';
    };
    window.addEventListener('blur',()=>{lookX=lookY=0;stickId=null;$('tourThumb').style.transform=''});
    for(const [id,key]of [['tourGas','KeyW'],['tourBack','KeyS']]){
      const b=$(id);
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key)};
      b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(key);
    }
  }
  function look(dx,dy){if(walk.active){walk.yaw+=dx;walk.pitch=clamp(walk.pitch+dy,-.77,1.24);return}aim=clamp(aim+dx,-1.48,1.48);tilt=clamp(tilt+dy,-.46,.15);hold=cruiseOn?1.78:Infinity}
  return {register,collect,enter,leave,press,bind,look,tick,seek,landmark,draw,simulate,lots,walk,board,hail,closed,get driven(){return driven},get waiting(){return waiting},get life(){return life},get map(){return map},
    get active(){return active},get travel(){return travel},get speed(){return velocity},get limit(){return limit}};
})();

;

'use strict';
function lakeBanks10(water){

  // Curved lance-shaped leaves with a folded midrib. One shared mesh per planting type.
  function reeds(parent,sites,narrow=false){
    const pts=[],rgb=[],idx=[];
    const blades=9,steps=narrow?2:4;
    for(let j=0;j<blades;j++){
      const a=j*2.39996,dx=cos(a),dz=sin(a),h=rand(.61,1.18),arc=rand(.16,.93);
      const spread=rand(.01,.18),width=narrow?.019:rand(.073,.129);
      const tint=new T.Color(pick(narrow?[0x87a342,0x607a2d,0xb2ab59]:[0x829539,0x637c35,0xa4aa42,0x526d2e,0x859841,0x97893d]));
      const base=pts.length/3;
      for(let k=0;k<=steps;k++){
        const t=k/steps,r=spread+arc*(.17*t+.54*t*t),y=h*t*(1.-arc*.53*t*t*t);
        const w=width*(.03+.97*pow(max(0,sin(PI*pow(t,1.42))),.83));
        for(const side of [-1,0,1]){
          const u=w*side,c=side===0?1.17:side>0?.96:.76;
          pts.push(dx*r-dz*u,y+(side?0:w*.31),r*dz+u*dx);
          const b=c*(.31+.81*t);
          rgb.push(tint.r*b,tint.g*b,tint.b*b);
        }
        if(k)for(let f=0;f<2;f++){
          const i=base+3*k+f;idx.push(i-3,i-2,i,i-2,i+1,i);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.customProgramCacheKey=()=> 'lake-wind';
    mat.onBeforeCompile=s=>{
      s.uniforms.clock10=windClock;
      s.vertexShader='uniform float clock10;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 anchor=instanceMatrix[3].xz;
        float sway=sin(dot(anchor,vec2(.67,.32))+clock10*1.52)+.38*sin(clock10*2.36+position.z*5.+anchor.x*3.11);
        transformed.xz+=vec2(.053,.019)*sway*position.y*position.y;
      `);
    };
    const mesh=new T.InstancedMesh(g,mat,sites.length),v=new T.Object3D();
    // Unbiased prefix for distant views.
    for(let i=sites.length-1;i>0;i--){const j=floor(rand(0,i+1));[sites[i],sites[j]]=[sites[j],sites[i]]}
    sites.forEach(([x,y,z,r],i)=>{
      v.position.set(x,y,z);v.rotation.y=rand(0,TAU);v.scale.set(r,r*rand(.72,1.26),r);v.updateMatrix();
      mesh.setMatrixAt(i,v.matrix);
    });
    if(parent===scene){
      const n=sites.length;
      mesh.onBeforeRender=(_renderer,_scene,cam)=>{
        const d=cam.position.distanceTo(mesh.boundingSphere.center)*clamp(cam.fov/60,.33,1.2);
        const budget=cam===mirror?.15:lightRestart?.62:1;
        mesh.count=Math.round(n*budget*clamp((131-d)/77,.06,1));
      };
    }
    mesh.name='水岸 · '+(narrow?'细叶莎草':'挺水阔叶');mesh.receiveShadow=true;mesh.computeBoundingSphere();parent.add(mesh);
  }
  function plantBanks(poly){
    const keep=seed;seed=108005;
    const broad=[],fine=[];
    // 108 shows a dense foreground on one bank. Leave the centre and the arch clear as in 005.
    for(const [u,v,w,d,n,h] of [
      [527,-335,10,3.7,275,1.27],[538.4,-339,4.5,2.2,86,.91],
      [536.6,-367.99,6.1,2.4,103,1.14],[517,-380.25,8,3,122,.84],
      [554,-343,4.6,2.7,145,1.23],[554,-367,4.8,2.6,116,1.32],
      [494,-319,7.2,3.75,132,1.09],[483,-326,2.7,1.35,34,.63]]){
      for(let j=0;j<n;j++){
        const a=j*2.4,r=sqrt(rand()),x=u+w*r*cos(a),z=v+d*r*sin(a);
        if(!inside(x,z,poly)||abs(x-546)<4.1||onBoardwalk(x,z,2))continue;
        broad.push([x,.029,z,h*rand(.58,1.12)*(1.1-.25*r)]);
      }
    }
    // Replace isolated oversized flat green patches with rooted planting islands.
    for(let j=0;j<18;j++){
      const x=454+j*4.74,z=-375+7.2*sin(j*.251);
      if(!inside(x,z,poly))continue;
      for(let k=0;k<48;k++){
        const a=k*2.4,r=sqrt(rand()),u=x+2.38*r*cos(a),v=z+1.51*r*sin(a);
        if(inside(u,v,poly))broad.push([u,.023,v,rand(.48,1.01)]);
      }
    }
    const rocks=[];
    for(let i=1;i<poly.length;i++){
      const [x,z]=poly[i-1],[X,Z]=poly[i],len=hypot(X-x,Z-z);
      const dx=(X-x)/len,dz=(Z-z)/len,s=inside((x+X)*.5-dz*.32,(z+Z)*.5+dx*.32,poly)?1:-1;
      for(let u=.15;u<len;u+=rand(.3,.68)){
        const a=x+dx*u,b=z+dz*u;
        if(a<469||a>574||abs(a-546)<3.32||onBoardwalk(a,b,2.1))continue;
        const t=rand(.25,.48)*s;
        rocks.push([a-dz*t,.106,b+dx*t,rand(.63,1.47),rand(.28,.69)]);
        const tuft=.5+.5*sin(.91*u+.27*a);
        for(let k=0;k<2;k++){
          const p=rand(.36,1.09)*s,m=rand(-.34,.34);
          fine.push([a-dz*p+dx*m,.056,b+dx*p+dz*m,rand(.29,.75)*(.65+.55*tuft)]);
        }
      }
    }
    const rim=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),new T.MeshLambertMaterial({flatShading:true}),rocks.length);
    const v=new T.Object3D();
    rocks.forEach(([x,y,z,r,h],i)=>{
      v.position.set(x,y,z);v.rotation.set(rand(-.29,.29),rand(0,PI),rand(-.3,.3));v.scale.set(r,h,r*.75);v.updateMatrix();
      rim.setMatrixAt(i,v.matrix);rim.setColorAt(i,new T.Color(pick([0x766553,0x776e55,0x908574,0x675e4b,0x827862])));
    });
    rim.receiveShadow=true;rim.name='近岸碎石';scene.add(rim);
    // Low cover and weathered seams against the outside of the post shoes.
    for(const s of [-1,1])for(const end of [-1,1])for(let j=0;j<64;j++){
      const z=-354+end*rand(17.1,22.7),x=546+s*rand(3.07,3.81);
      if(!onWater(x,z))fine.push([x,.012,z,rand(.21,.49)]);
    }
    reeds(scene,broad);reeds(scene,fine,true);
    seed=keep;
  }
  function display(q,width,depth,d){
    const saved=seed;seed=690010;
    const exhibit=water(null);
    const mesh=new T.Mesh(new T.PlaneGeometry(depth-.21,width-.21),exhibit);
    mesh.rotation.x=-PI/2;mesh.position.set(q.side*d,.139,0);mesh.name='069 · 展池';q.group.add(mesh);
    const border=[];
    for(const s of [-1,1])for(let j=0;j<56;j++){
      const u=width/2-rand(.69,3.81),v=d+rand(-depth*.4,depth*.41);
      border.push([q.side*v,.063,s*u,rand(.47,1.1)]);
    }
    reeds(q.group,border);seed=saved;
  }
  function reflectDisplay(world,q){
    if(!q?.group.visible||abs(camera.position.z+q.mid)>158)return;
    waterVars.anim.value=playingTime;renderer.getDrawingBufferSize(waterVars.screenRes.value);
    const pair=[q.group,q.twin].map(g=>g.getObjectByName('069 · 展池'));
    // For the shallow pool only draw the sky, lighting and this stand. Exclude the opaque platform.
    const hide=[];
    for(const obj of world.children)if(obj.visible&&obj!==q.group&&obj!==q.twin&&obj!==sky&&!obj.isLight)hide.push(obj);
    for(const group of [q.group,q.twin])for(const obj of group.children)
      if(obj.visible&&(pair.includes(obj)||obj.isInstancedMesh&&obj.name!=='水岸 · 挺水阔叶'))hide.push(obj);
    for(const o of hide)o.visible=false;
    const pending=renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate=false;
    try{mirrorPass(world,.139)}
    finally{renderer.shadowMap.needsUpdate=pending;for(const o of hide)o.visible=true}
    lakeStamp=-10;
  }
  function mirrorPass(world,y){
    const old=renderer.getRenderTarget();
    mirror.copy(camera);mirror.position.y=2*y-camera.position.y;
    const dir=camera.getWorldDirection(new V());dir.y*=-1;mirror.up.set(0,-1,0);
    mirror.lookAt(dir.add(mirror.position));sky.position.copy(mirror.position);
    try{renderer.setRenderTarget(lakeTarget);Shore11.drawMirror13(world)}
    finally{renderer.setRenderTarget(old);sky.position.copy(camera.position)}
  }

  return {plantBanks,display,reflectDisplay,mirrorPass};
}


;

'use strict';
// 069. Original coordinates are baked into the arch even in the rotated exhibition copies.
const Lake10=(()=>{
  function granite(){
    const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    m.customProgramCacheKey=()=> 'stone-arch-10';
    m.onBeforeCompile=s=>{
      s.uniforms.rockMap={value:maps.concrete_wall_007};
      s.vertexShader='varying vec3 block,faceDir;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        block=position-vec3(546.,0.,-354.);faceDir=normal;`);
      s.fragmentShader=`
        varying vec3 block,faceDir;
        uniform sampler2D rockMap;
        float fleck(vec2 k){vec3 a=fract(k.xyx*vec3(.13,.17,.113));a+=dot(a,a.yxz+31.);return fract((a.x+a.y)*a.z);}
        float mortar(vec2 grid, vec2 w){
          vec2 d=abs(fract(grid+.5)-.5), aa=max(fwidth(grid)*.66,.0001);
          vec2 lines=(1.-smoothstep(w-aa,w+aa,d))*min(vec2(1.),w*2./aa);
          return max(lines.x,lines.y);
        }
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 an=abs(faceDir);
        float x=abs(block.x),z=abs(block.z),y=block.y;
        float dy=y-3.26+.0077*z*z;
        vec2 uv=an.y>.74?block.xz:an.x>an.z?block.zy:block.xy;
        float fine=texture2D(rockMap,uv*.84).g, dust=texture2D(rockMap,uv*.233).r;
        float age=texture2D(rockMap,uv*vec2(.097,.193)).r;
        float veins=.55*fine+.28*dust+.17*age;
        vec3 limestone=vec3(.93,.911,.853);
        float tone=clamp(diffuseColor.r*2.8,.15,1.);
        vec3 base=limestone*(.34+.32*tone);
        if(x<2.508 && dy>-.018 && an.y>.75){
          vec2 g=vec2(block.x/1.006,block.z*2.);
          g.x+=.5*mod(floor(g.y),2.);
          float offset=fleck(floor(g));
          float joint=mortar(g,vec2(.005,.011));
          float bevel=mortar(g,vec2(.014,.025));
          base=vec3(.367,.355,.325)*(.71+.24*offset+.2*bevel-.89*joint);
          base*=1.-.53*smoothstep(2.08,2.61,x+.31*(age-.29));
        }else if(dy<-.25){
          float band=step(2.925,x);
          float vault=(1.-smoothstep(2.43,2.93,x));
          vec2 g=vec2(block.z*1.19,y*2.72);
          g.x+=.5*mod(floor(g.y),2.);
          float stone=.44+.088*fleck(floor(g))-.23*mortar(g,vec2(.009,.019));
          base=limestone*mix(stone,.568+.094*tone,band);
          base*=1.-.53*vault;
          base*=.72+.28*smoothstep(.26,.63,-dy);
          float splash=1.-smoothstep(.115,.49,y+.27*(age-.5));
          base*=mix(vec3(1.),vec3(.34,.389,.257),splash);
        }else{
          if(dy<-.035)base*=.68;
          float dirt=1.-smoothstep(.07,.32,dy+.13*(age-.51));
          base*=1.-.42*dirt;
          float drip=texture2D(rockMap,vec2((block.z+block.x)*1.56,y*.31)).r;
          base*=1.-(.27+.14*drip)*smoothstep(.58,.79,drip)*smoothstep(.15,1.16,dy);
          base*=.92+.12*age;
          base*=1.-.18*(1.-smoothstep(.0,.067,abs(dy-.581)));
          if(an.y>.8)base*=.94;
        }
        diffuseColor.rgb=base*clamp(.57+.78*veins+.37*(fine-dust),.46,1.21);
      `);
    };
    return m;
  }
  // A locally sampled distance field avoids per-pixel polygon walks. R = bank, G = bridge shade.
  function shoreline(poly){
    const n=512,a=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++){
      const x=424+(i%n+.5)*.375,z=-404+(floor(i/n)+.5)*.25;
      let best=64;
      for(let k=1;k<poly.length;k++){
        const [u,v]=poly[k-1],dx=poly[k][0]-u,dz=poly[k][1]-v;
        const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz));
        best=min(best,(x-u-dx*t)**2+(z-v-dz*t)**2);
      }
      a[4*i]=Math.round(255*sqrt(best)/8);
      a[4*i+1]=Math.round(255*clamp((4.8-abs(x-546.55))/2)*clamp((21-abs(z+354))/1.2));
      a[4*i+3]=255;
    }
    const tex=new T.DataTexture(a,n,n);tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
    return tex;
  }
  // Tileable noise with mipmaps. Each pair of channels drives a different wind scale.
  function ripples(){
    const n=256,a=new Uint8Array(n*n*4);
    let bits=691310;
    for(let i=0;i<a.length;i++){bits=(Math.imul(bits,1664525)+1013904223)>>>0;a[i]=bits>>>24}
    const tex=new T.DataTexture(a,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  let surface,noise;
  const history13={value:false},projection13={value:new T.Matrix4()};
  function useHistory(enabled){
    history13.value=enabled;
    if(enabled)projection13.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  }
  function water(poly){
    noise??=ripples();
    return new T.ShaderMaterial({
      uniforms:{...waterVars,history13,projection13,bank:{value:poly?shoreline(poly):noise},night:skyVars.uNight,windNoise:{value:noise},sunDir:skyVars.uSun},
      vertexShader:poly?`
        varying vec3 wp;
        varying vec4 old13;
        uniform mat4 projection13;
        void main(){
          wp=(modelMatrix*vec4(position,1.)).xyz;
          // Counter-rotate an old reflection without anchoring it to the screen.
          // Reuse only the existing short, small-translation cache window.
          old13=projection13*vec4((wp-cameraPosition)*vec3(1.,-1.,1.),0.);
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`:river.vertexShader,
      fragmentShader:`
        varying vec3 wp;
        ${poly?'varying vec4 old13;uniform bool history13;':''}
        uniform sampler2D mirrorMap,bank,windNoise;
        uniform vec2 screenRes;
        uniform vec3 sunDir;
        uniform float anim,dusk,night;
        void main(){
          vec3 viewer=cameraPosition-wp;
          float dist=length(viewer);
          vec3 view=normalize(viewer);
          vec2 p=wp.xz;
          vec2 edge=${poly?'texture2D(bank,(p-vec2(424.,-404.))/vec2(192.,128.)).rg':'vec2(smoothstep(14.4,17.,abs(p.x)),0.)'};
          vec2 uv=gl_FragCoord.xy/screenRes;
          vec2 a=mat2(.89,.46,-.46,.89)*p;
          vec2 b=mat2(.77,-.64,.64,.77)*p;
          vec2 wind=vec2(.032,.007)*anim;
          vec2 r0=texture2D(windNoise,a*vec2(.007,.018)+wind*.132).rg-.5;
          vec2 r1=texture2D(windNoise,b*vec2(.022,.049)-wind*.57).ba-.5;
          vec2 r2=texture2D(windNoise,a*vec2(.053,.104)+wind).rg-.5;
          float gust=texture2D(windNoise,p*.00053+wind*.021).a;
          vec2 wave=(.54*r0+1.38*r1+1.12*r2)*(.54+.64*gust);
          vec2 warp=vec2(.0026,.010)*wave*(1.-.55*smoothstep(12.,83.,dist));
          vec2 target13=vec2(1.-uv.x,uv.y);
          ${poly?'if(history13)target13=.5+.5*old13.xy/max(.0001,old13.w);':''}
          vec2 coord=clamp(target13+warp,.002,.998);
          vec3 refl=texture2D(mirrorMap,coord).rgb;
          ${poly?'':'refl=mix(refl,vec3(.11,.16,.12)*mix(1.,.1,night),smoothstep(65.,112.,dist));'}
          float grazing=1.-clamp(view.y,0.,1.);
          float fresnel=.13+.59*pow(grazing,3.8);
          vec3 body=mix(vec3(.056,.096,.048),vec3(.165,.191,.058),.45+.55*gust);
          float deep=smoothstep(0.,.84,edge.x);
          body=mix(vec3(.132,.133,.049),body,deep);
          body=mix(body,vec3(.068,.074,.039),dusk)*mix(1.,.104,night);
          float shadow=(.42+.58*smoothstep(.0,.235,edge.x))*(1.-.79*edge.y);
          vec3 result=mix(body*shadow,refl*vec3(.90,.969,.835),fresnel);
          vec3 n=normalize(vec3(wave.x*.088,1.,wave.y*.083));
          vec3 H=normalize(sunDir+view);
          float spark=pow(max(dot(n,H),0.),290.);
          result*=1.+.065*wave.y;
          result+=shadow*(1.-night)*vec3(1.,.87,.59)*spark*.88;
          gl_FragColor=vec4(result,1.);
        }`
    });
  }
  const {plantBanks,display,reflectDisplay,mirrorPass}=lakeBanks10(water);
  function lotus(){
    const blade=new T.MeshLambertMaterial({side:T.DoubleSide});
    blade.customProgramCacheKey=()=> 'veined-leaf-10';
    blade.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 leafPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nleafPos=position.xz*2.;');
      s.fragmentShader='varying vec2 leafPos;\n'+s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float r=length(leafPos), a=atan(leafPos.y,leafPos.x+.0001);
        float rays=abs(sin(a*9.+.34*sin(5.*r)));
        float veins=(1.-smoothstep(.0,.13+fwidth(rays),rays))*smoothstep(.07,.39,r);
        diffuseColor.rgb*=.62+.29*r+.25*veins+.061*sin(a*31.+13.*r);
        diffuseColor.rgb+=vec3(.124,.134,.047)*(1.-smoothstep(.03,.13,r));
        totalEmissiveRadiance+=diffuseColor.rgb*.16;
      `);
    };
    const pts=[],colors=[],indices=[];
    for(let j=0;j<14;j++){
      const angle=j*2.4,dx=cos(angle),dz=sin(angle),wide=j<8;
      for(let k=0;k<=4;k++){
        const t=k/4,h=(wide?.16:.239)*t,dist=.016+(wide?.194:.106)*t*t;
        const w=(wide?.069:.054)*pow(sin(t*PI),.68);
        for(const side of [-1,0,1]){
          const r=dist+(side?.014:0)*sin(t*PI);
          pts.push(r*dx+w*side*dz,h,r*dz-w*side*dx);
          colors.push(.823+.15*t,.64-.43*t,.54-.27*t);
        }
        if(k)for(let l=0;l<2;l++){
          const i=j*15+k*3+l;indices.push(i-3,i-2,i,i-2,i+1,i);
        }
      }
    }
    const flower=new T.BufferGeometry();flower.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    flower.setAttribute('color',new T.Float32BufferAttribute(colors,3));flower.setIndex(indices);flower.computeVertexNormals();
    geos.flower10=flower;
    const petals=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x39111e});
    const lip=[],ix=[];
    for(let i=0;i<=24;i++){
      const a=i*(TAU-.19)/24;
      for(let k=0;k<=3;k++){
        const r=k/3,h=r*r*(.085+.031*sin(5*a)+.023*sin(8*a))-.045;
        lip.push(.5*r*cos(a),h,.5*r*sin(a));
        if(i&&k){const j=i*4+k;ix.push(j-5,j-4,j,j-5,j,j-1)}
      }
    }
    const pad=new T.BufferGeometry();pad.setAttribute('position',new T.Float32BufferAttribute(lip,3));
    pad.setIndex(ix);pad.computeVertexNormals();geos.pad10=pad;
    return {blade,petals};
  }
  function build(){
    const stone=granite();
    for(const obj of scene.children)if(obj.name.startsWith('14 · 情人桥'))obj.material=stone;
    const i=geo.water.findIndex(poly=>inside(546,-354,poly));
    if(i<0)throw Error('情人桥水域缺失');
    surface=pools.children[i];surface.material=water(geo.water[i]);
    plantBanks(geo.water[i]);
  }
  return {build,lotus,display,reflectDisplay,mirrorPass,useHistory};
})();


;

const forkData12=/*SHIPAI:forkData12*/null;

;

'use strict';
// The exact same world-space texture covers the parent trunk and its forks.
// No per-cylinder UV seams. Rain streaks and whitewash are anchored at ground level.
function junctions12(trees,batches,grove,stats){
  const wood=new T.MeshLambertMaterial();
  wood.customProgramCacheKey=()=> 'living-bark-12';
  wood.onBeforeCompile=s=>{
    s.uniforms.bark12={value:maps.bark_brown_01};
    s.uniforms.lichen12={value:maps.concrete_wall_007};
    s.vertexShader='varying vec3 pt12,n12;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pt12=position;n12=normal;
    `);
    s.fragmentShader='varying vec3 pt12,n12; uniform sampler2D bark12,lichen12;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      vec3 a=pow(abs(normalize(n12)),vec3(3.));
      a/=max(.0001,a.x+a.y+a.z);
      vec3 p=pt12*vec3(.72,.24,.72);
      vec2 q=vec2(pt12.x-pt12.z*.82,pt12.y);
      float lichen=texture2D(lichen12,q*.61).g;
      p.xz+=.028*(lichen-.5)+.011*sin(5.*p.y+pt12.xz);
      vec3 bark=texture2D(bark12,p.zy).rgb*a.x+texture2D(bark12,p.xz).rgb*a.y+texture2D(bark12,p.xy).rgb*a.z;
      float lichenDetail=texture2D(lichen12,vec2(q.x*2.6,q.y*.82)).r;
      float grain=texture2D(bark12,q*vec2(1.69,.33)).g;
      vec3 base=(vec3(.032,.023,.017)+bark*vec3(.192,.168,.143))*(.65+.93*grain);
      base=mix(base,vec3(.267,.272,.204),smoothstep(.52,.66,lichenDetail*.57+lichen*.43)*.5);
      float level=pt12.y+.086*(lichen-.49)+.044*(grain-.49);
      vec3 wash=vec3(.629,.613,.569)*(.49+.61*grain+.39*lichenDetail);
      base=mix(base,wash,1.-smoothstep(1.065,1.087,level));
      diffuseColor.rgb=base*(.57+.43*smoothstep(.04,.43,level));
    `);
  };
  const ids=new Set(),trunks=[];
  let triangles=0;
  function decode(src,signed){
    const b=Uint8Array.from(atob(src),c=>c.charCodeAt(0));
    return signed?new Int16Array(b.buffer):new Uint16Array(b.buffer);
  }
  for(const [id,x,z,p,f] of forkData12){
    const tree=trees[id];
    if(!tree||hypot(tree.x-x,tree.z-z)>.001)throw Error('湖岸树位已变，请复建树干 '+id);
    const vertices=decode(p,true),faces=decode(f,false),pts=new Float32Array(vertices.length);
    for(let i=0;i<vertices.length;i+=3){
      pts[i]=x+vertices[i]*.001;pts[i+1]=vertices[i+1]*.001;pts[i+2]=z+vertices[i+2]*.001;
    }
    // Preserve the original topology. Each trunk now has a true culling volume.
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pts,3));
    geo.setIndex(new T.BufferAttribute(faces,1));geo.computeVertexNormals();
    geo.computeBoundingBox();geo.computeBoundingSphere();
    const m=new T.Mesh(geo,wood);m.name='连体树叉';m.receiveShadow=m.castShadow=true;
    m.matrixAutoUpdate=false;trunks.push(m);triangles+=faces.length/3;
    ids.add(id);
  }
  // Give each branch a permanent centre. LOD can remove outer sprays, but never this core.
  const branch=[],edits=[],offset=new V(),dir=new V(),dummy=new T.Object3D();
  function stem(a,b,r){
    dir.subVectors(b,a);
    dummy.position.lerpVectors(a,b,.5);
    dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());
    dummy.scale.set(r,dir.length()+.056,r);dummy.updateMatrix();branch.push(dummy.matrix.clone());
  }
  let moved=0,removed=0,tracked=0,tied14=0;
  for(const t of trees){
    const root=new V(t.x,0,t.z);
    const n=t.limbs.length;
    t.anchors=[];
    for(let j=0;j<n;j++){
      const [f,b]=t.limbs[j];
      const fork=new V(...f),tip=new V(...b);
      const f0=(.27+.19*j/n)/.58;
      const start=root.clone().add(new V(t.dx*f0,t.h*.58*f0,t.dz*f0));
      // Maintain the first fork in all LODs. Simple trees originally had no upper stems.
      if(!ids.has(t.id)&&t.simple&&j%2)stem(start,fork,t.r*.48);

      const hub=tip.clone().lerp(fork,t.simple?.11:.04);
      if(t.simple)stem(fork,hub,.105);
      t.anchors.push(hub);
    }
  }
  for(const {mesh,parts} of batches){
    const original=mesh.instanceMatrix.array,entries=[];
    for(const [i,{kind,tree:t,limb:j,mat:m}] of parts){
      const alt=m.clone(),e=alt.elements;
      if(kind==='leaf'&&j>=0){
        const hub=t.anchors[j],s=t.simple?.49:.72;
        offset.set(e[12],e[13],e[14]).sub(hub);
        offset.x*=s;offset.z*=s;offset.y*=t.simple?.44:.63;
        // Overhead crowns need less vertical separation than side limbs. A
        // foreshortened last shoot should never float above its branch.
        if(j>=t.limbs.length-3&&offset.y>0)offset.y*=.24;
        const limit=min(t.h*.116,hypot(e[4],e[5],e[6])*.286);
        offset.clampLength(0,limit).add(hub);
        if(abs(e[12]-624.915)<.02&&abs(e[14]+375.743)<.02)stats.rightTip=[t.id,j,offset.distanceTo(hub),limit];
        alt.setPosition(offset);
        // A shallower Z relief also marks the atlas as the inner foliage of a
        // surveyed tip. No colour data or matrices outside the lake are altered.
        alt.scale(t.simple?new V(.75,.70,.86):new V(.93,.92,.86));
        moved++;
      }else if(kind==='wood'&&j>=0){
        const a=new V(e[12]-e[4]*.5,e[13]-e[5]*.5,e[14]-e[6]*.5);
        const lower=abs(a.y-t.h*(.27+.19*j/t.limbs.length))<.002;
        if(t.id===48){alt.makeTranslation(0,-3000,0);removed++}
        else if(lower&&!ids.has(t.id)){
          const f=a.y/(t.h*.58),b=new V(...t.limbs[j][0]);
          a.set(t.x+t.dx*f,a.y,t.z+t.dz*f);
          const r=hypot(e[0],e[1],e[2]);dir.subVectors(b,a);
          dummy.position.lerpVectors(a,b,.5);dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());
          dummy.scale.set(r,dir.length()+.042,r);dummy.updateMatrix();alt.copy(dummy.matrix);
        }else if(lower&&ids.has(t.id)){alt.makeTranslation(0,-3000,0);removed++}
        else if(!lower){
          // The old satellite twig still aimed at the outer atlas position.
          // Bring its terminal inside the relocated leaf mass as well.
          const end=new V(e[12]+e[4]*.5,e[13]+e[5]*.5,e[14]+e[6]*.5);
          const hub=t.anchors[j];
          if(end.distanceToSquared(new V(...t.limbs[j][1]))<.00001)continue;
          end.sub(hub).multiplyScalar(.42).clampLength(0,t.h*.045).add(hub);
          const w=hypot(e[0],e[1],e[2]);dir.subVectors(end,a);
          dummy.position.lerpVectors(a,end,.5);dummy.quaternion.setFromUnitVectors(up,dir.clone().normalize());
          dummy.scale.set(w,dir.length(),w);dummy.updateMatrix();alt.copy(dummy.matrix);tied14++;
        }else continue;
      }else if(ids.has(t.id)&&(kind==='paint'||kind==='wood')){
        alt.makeTranslation(0,-3000,0);removed++;
      }else continue;
      entries.push([i*16,original.slice(i*16,i*16+16),new Float32Array(e)]);
      tracked++;
    }
    if(entries.length)edits.push([mesh,entries]);
  }
  function instances(g,m,list,name){
    const obj=new T.InstancedMesh(g,m,list.length),color=new T.Color(0x4b7038);
    list.forEach((matrix,i)=>{obj.setMatrixAt(i,matrix);if(m===grove.crown)obj.setColorAt(i,color)});
    obj.name=name;obj.receiveShadow=true;obj.computeBoundingSphere();return obj;
  }
  const supports=instances(new T.CylinderGeometry(.13,.49,1,3,1,true),new T.MeshLambertMaterial({color:0x514536}),branch,'树冠支枝');

  function switchAtLake(enabled){
    for(const [mesh,entries] of edits){
      const attr=mesh.instanceMatrix;
      for(const r of entries)attr.array.set(r[enabled?2:1],r[0]);
      attr.needsUpdate=true;
    }
  }
  Object.assign(stats,{trees:trees.length,unions:ids.size,triangles,limbs:trees.reduce((n,t)=>n+t.limbs.length,0),moved,removed,tracked,tied14,supports:branch.length,core:0});
  return {trunks,supports,switchAtLake,canopy:canopy14(trees,stats)};
}


;

'use strict';
// Save the authored tree topology before the instance baker groups by material and LOD.
const Branch12=(()=>{
  const trees=[],batches=[],stats={};
  let current=null;
  function start(x,z,h,dx,dz,r,simple,style){
    if(style!==0||x<418||x>678||z< -427||z> -282)return;
    current={id:trees.length,x,z,h,dx,dz,r,simple,limbs:[],items:[]};
    trees.push(current);
  }
  function fork(ax,ay,az,u,y,v){
    if(current)current.limbs.push([[ax,ay,az],[u,y,v]]);
  }
  function tag(item,type,material){
    if(!current)return;
    const kind=material===bark?'wood':material===sprays[0]?'leaf':type==='cyl'?'paint':null;
    if(!kind)return;
    const t={kind,tree:current,limb:current.limbs.length-1,mat:item[0]};
    item.treePart=t;current.items.push(t);
  }
  function bake(mesh,items){
    if(!items.some(i=>i.treePart))return;
    const parts=[];
    for(let i=0;i<items.length;i++)if(items[i].treePart)parts.push([i,items[i].treePart]);
    batches.push({mesh,parts});
  }
  function data(){
    return trees.map(({id,x,z,h,dx,dz,r,simple,limbs})=>({id,x,z,h,dx,dz,r,simple,limbs}));
  }
  const build=grove=>junctions12(trees,batches,grove,stats);
  const fullStem=(x,z)=>trees[48]&&hypot(x-trees[48].x,z-trees[48].z)<.05;
  const contains=(x,z)=>trees.some(t=>abs(x-t.x)<.05&&abs(z-t.z)<.05);
  return {start,fork,tag,bake,build,fullStem,contains,end(){current=null},data,stats};
})();


;

'use strict';
// The same three-dimensional bud is observed from every direction. No view
// facing rotation. Terminal positions and the sky/sun estimates come from canopy14.
function heart15(buds,stats,campus=false){
  let seed=120151;
  function rand15(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const verts=[],color=[],bladeUV=[],idx=[],reduced=[],lobes=[];
  const tips=[],shoots=[];
  function vertex(p,tone,shine,x=0,y=-1){
    bladeUV.push(x,y);
    verts.push(p.x,p.y,p.z);color.push(tone,shine);return verts.length/3-1;
  }
  function twig(a,b,width){
    const u=b.clone().sub(a).normalize(),x=new V(-u.z,0,u.x).normalize();
    const y=new V().crossVectors(u,x);
    const start=verts.length/3;
    for(let i=0;i<3;i++){
      const v=x.clone().multiplyScalar(cos(TAU*i/3)).addScaledVector(y,sin(TAU*i/3));
      vertex(a.clone().addScaledVector(v,width),-.8,0);
      vertex(b.clone().addScaledVector(v,width*.36),-.58,0);
      const j=start+2*i,k=start+(i+1)%3*2;
      idx.push(j,k,k+1,j,k+1,j+1);
      reduced.push(j,k,k+1);
    }
  }
  function leaf(base,direction,scale){
    const side=new V(-direction.z,0,direction.x).normalize();
    side.applyAxisAngle(direction,(rand15()-.5)*2.1);
    const blade=direction.clone().multiplyScalar(scale);
    const w=scale*(.175+.091*rand15()),half=base.clone().addScaledVector(blade,.51);
    const c=.56+.8*rand15(),turn=rand15()-.5;
    const k=vertex(base,.56*c,0,0,0);
    vertex(half.clone().addScaledVector(side,w*.86).addScaledVector(blade,-.193),c*.76,.08+turn*.3,1,.317);
    vertex(half.clone().addScaledVector(up,w*.37),c*1.31,.55,0,.51);
    vertex(half.clone().addScaledVector(side,-w*.83).addScaledVector(blade,-.138),c*.91,.11-turn*.3,-1,.372);
    vertex(base.clone().add(blade).addScaledVector(up,-.164*scale),c*1.16,.29,0,1);
    vertex(half.clone().addScaledVector(side,w*.91).addScaledVector(blade,.122).addScaledVector(up,-.041*scale),c*.96,.12+turn*.2,1,.632);
    vertex(half.clone().addScaledVector(side,-w).addScaledVector(blade,.154).addScaledVector(up,-.035*scale),c*1.08,.23-turn*.2,-1,.664);
    idx.push(k,k+1,k+2,k,k+2,k+3,k+1,k+5,k+2,k+3,k+2,k+6,k+5,k+4,k+2,k+2,k+4,k+6);
    reduced.push(k,k+1,k+3,k+1,k+5,k+3,k+3,k+5,k+6,k+5,k+4,k+6);
  }
  // Low-frequency axes are shared by the wood, the real leaves and their
  // more distant volume. Each petiole starts on the centreline of a shoot.
  for(let j=0;j<19;j++){
    const begin=idx.length;
    const phi=j*2.399963+.32*rand15(),y=(j*7%19)/10-.85;
    const dir=new V(cos(phi),y*1.73,sin(phi)).normalize();
    const axis=new V(-sin(phi),0,cos(phi)).applyAxisAngle(dir,1.237*j),side=new V().crossVectors(dir,axis);
    const tip=dir.clone().multiplyScalar(.69+rand15()*.24);
    twig(new V(),tip,.0127);
    for(let k=0;k<6;k++){
      const start=tip.clone().multiplyScalar(.183+k*.155);
      const angle=k*2.399963+phi;
      const delta=dir.clone().multiplyScalar(.092+.09*rand15())
        .addScaledVector(axis,.238*cos(angle)).addScaledVector(side,.26*sin(angle));
      const end=start.clone().add(delta);
      tips.push(end);twig(start,end,.0053);
      const shoot=delta.clone().normalize(),cross=new V(-shoot.z,0,shoot.x).normalize();
      const lift=new V().crossVectors(cross,shoot);
      for(let n=0;n<10;n++){
        const t=.17+.092*n;
        const a=n*2.4+angle;
        const u=shoot.clone().multiplyScalar(.57+.43*rand15())
          .addScaledVector(cross,.89*cos(a)).addScaledVector(lift,.72*sin(a)).addScaledVector(up,.13);
        leaf(start.clone().addScaledVector(delta,t),u.normalize(),.108+.074*rand15());
      }
    }
    shoots.push({begin,end:idx.length,cross:axis,dir,side});
  }
  const near=new T.BufferGeometry();
  near.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  near.setAttribute('shade15',new T.Float32BufferAttribute(color,2));
  near.setAttribute('blade15',new T.Float32BufferAttribute(bladeUV,2));
  near.setIndex(idx);near.computeBoundingSphere();
  // Reproject the actual branch mesh once. Only the distant LOD uses the
  // resulting leaf coverage. Each branch bends along and across its own axis.
  const uv=[],panels=[];
  const atlas=texture(1024,1024,ctx=>{
    for(let j=0;j<12;j++){
      const {begin,end,cross,dir,side}=shoots[j],faces=[];
      ctx.save();ctx.translate(j%4*256+128,floor(j/4)*256+241);
      ctx.beginPath();ctx.rect(-125,-238,250,250);ctx.clip();
      for(let i=begin;i<end;i+=3){
        const pts=[];let depth=0,light=0;
        for(let a=0;a<3;a++){
          const k=idx[i+a],v=new V().fromArray(verts,k*3);
          pts.push([v.dot(cross)*246,-v.dot(dir)*178]);
          depth+=v.dot(side);light+=color[k*2];
        }
        faces.push({pts,depth,light});
      }
      // Project lateral forks within the same fine twig, keeping the tip
      // porous. Never project the complete tree, a trunk or the background.
      const snapshot=faces.slice();
      for(let m=0;m<3;m++){
        const a=m===0?-.52:m===1?.61:.07,w=.64+.07*m,offset=m===2?-86:-39;
        for(const f of snapshot){
          const pts=f.pts.map(([u,v])=>[w*(u*cos(a)-v*sin(a)),offset+w*(v*cos(a)+u*sin(a))]);
          faces.push({pts,depth:f.depth-.4,light:f.light*(m===2?1.14:.84)});
        }
      }
      faces.sort((a,b)=>a.depth-b.depth);
      for(const {pts,depth,light} of faces){
        const c=floor(clamp(.244+.192*light+.11*depth,.19,.99)*255);
        ctx.fillStyle=ctx.strokeStyle='rgb('+c+','+c+','+c+')';
        ctx.lineWidth=.54;ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();ctx.fill();ctx.stroke();
      }
      ctx.restore();
    }
  });
  atlas.anisotropy=1;
  for(const [j,{dir,cross,side}] of shoots.slice(0,12).entries()){
    const start=lobes.length/3;
    const t=j%16;
    for(let l=0;l<3;l++)for(let k=-1;k<=1;k++){
      const h=(l*.5*256-52)/202;
      const p=dir.clone().multiplyScalar(h).addScaledVector(cross,k*.685)
        .addScaledVector(side,-.186*k*k+.191*sin(j*4.7)*l*(2-l));
      lobes.push(p.x,p.y,p.z);
      uv.push((t%4+.5+k*.497)/4,(3-floor(t/4)+.003+l*.497)/4);
      if(l&&k!==-1){
        const key=start+l*3+k+1;
        panels.push(key-4,key-3,key-1,key-1,key-3,key);
      }
    }
  }
  const far=new T.BufferGeometry();
  far.setAttribute('position',new T.Float32BufferAttribute(lobes,3));
  far.setAttribute('uv',new T.Float32BufferAttribute(uv,2));far.setIndex(panels);far.computeBoundingSphere();
  const lens={value:1};
  function shader(detail,macro=false){
    return new T.ShaderMaterial({
      side:T.DoubleSide,fog:true,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock15:windClock,sun15:skyVars.uSun,
        dusk15:skyVars.uDusk,night15:skyVars.uNight,lens15:lens,...(detail?{}:{branch15:{value:atlas}})},
      vertexShader:`
        ${macro?'attribute vec2 blade15; varying vec2 vein15;':''}
        uniform float clock15,dusk15,night15,lens15;
        uniform vec3 sun15;
        varying vec3 shade;
        ${detail?'attribute vec2 shade15;':'varying vec2 patch15;'}
        #include <fog_pars_vertex>
        void main(){
          ${macro?'vein15=blade15;':''}
          vec3 centre=instanceMatrix[3].xyz;
          float d=distance(cameraPosition,centre)*lens15;
          vec3 p=mat3(instanceMatrix)*position;
          float phase=dot(centre.xz,vec2(.597,.45))-clock15*1.4;
          float tip=dot(position,position);
          vec3 radial=p*inversesqrt(.0001+dot(p,p));
          p.xz+=vec2(.055,.023)*sin(phase+.72*position.y)*tip;
          float fraction=${detail?'1.-smoothstep(10.,15.,d)':'smoothstep(7.,12.5,d)'};
          ${detail?'':'if(uv.y<.5)fraction*=1.-smoothstep(43.,55.,d);'}
          ${campus?'fraction*=1.-smoothstep(43.,64.,distance(cameraPosition,centre));':''}
          vec3 wp=centre+p*fraction;
          vec4 mvPosition=viewMatrix*vec4(wp,1.);
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          float skylight=instanceColor.x;
          float sun=mix(instanceColor.y,skylight,dusk15);
          float front=dot(radial,sun15);
          float sky=.42+.58*skylight;
          float raw=smoothstep(-.54,1.,front)*(.24+.76*sun);
          vec3 pigment=mix(vec3(.056,.146,.041),vec3(.151,.223,.036),instanceColor.z);
          float depth=.46+.54*smoothstep(.03,.82,tip);
          float gain=.134+.18*sky+.132*radial.y+.72*raw;
          shade=pigment*max(.105,gain)*depth;
          shade*=mix(vec3(.77,.89,.87),vec3(1.45,1.34,.84),raw);
          ${detail?`
            float scatter=pow(max(0.,dot(normalize(cameraPosition-wp),-sun15)),4.);
            shade=shade15.x<0.?vec3(.039,.026,.015)*(-shade15.x)*(.47+.48*raw):
                shade*(shade15.x+shade15.y*raw*.46)+pigment*scatter*depth*.183;
          `:`
            patch15=uv;
          `}
          shade*=mix(vec3(1.),vec3(1.,.615,.508),dusk15);
          shade*=mix(vec3(1.),vec3(.153,.259,.56),night15);
        }`,
      fragmentShader:`
        varying vec3 shade;
        ${macro?'varying vec2 vein15;':''}
        ${detail?'':'uniform sampler2D branch15; varying vec2 patch15;'}
        #include <fog_pars_fragment>
        void main(){
          vec3 c=shade;
          ${detail?'':`
            vec4 leaf=texture2D(branch15,patch15,-.32);
            if(leaf.a<.325)discard;
            c*=.39+leaf.g*1.62;
          `}
          ${macro?`
            if(vein15.y>=0.){
              float v=vein15.y,s=abs(vein15.x);
              float w=max(.001,fwidth(s));
              float rib=(1.-smoothstep(.016,.04+w,s))*min(1.,.093/w);
              float branch=abs(fract(7.5*v-1.26*s+.5)-.5);
              float tiny=(1.-smoothstep(.015,.123,branch))*(1.-smoothstep(.035,.162,w));
              c*=.967+.093*tiny-.174*s*s;
              c+=vec3(.064,.061,.018)*rib*(1.-.69*v);
            }
          `:''}
          gl_FragColor=vec4(c,1.);
          #include <fog_fragment>
        }`
    });
  }
  function lod15(src,limit){
    const g=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(src.attributes))g.setAttribute(name,attr);
    if(typeof limit==='number'){g.setIndex(src.index);g.setDrawRange(0,limit)}
    else g.setIndex(limit);
    g.boundingSphere=src.boundingSphere;return g;
  }
  const mats=[shader(false),shader(true,true),shader(true)];
  const groups=[far,near,lod15(near,reduced),lod15(far,8*8*3)].map((g,i)=>{
    const o=new T.InstancedMesh(g,mats[i===3?0:i],buds.length);
    o.name=i===1||i===2?'林冠内枝与折叶':'远树曲枝';o.frustumCulled=false;
    o.renderOrder=(i===1||i===2)?-3:0;
    o.setColorAt(0,new T.Color());
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage);
    return o;
  });
  function emit(o,b){
    o.instanceMatrix.array.set(b.matrix,o.count*16);
    o.instanceColor.array.set(b.tone,o.count*3);o.count++;
  }
  function update(frustum,eye,scale){
    lens.value=clamp(scale,.74,1);
    for(const o of groups)o.count=0;
    for(const b of buds){
      if(!frustum.intersectsSphere(b.sphere))continue;
      const d2=b.p.distanceToSquared(eye)*lens.value*lens.value;
      if(d2<15*15)emit(groups[d2<8*8&&(!campus||groups[1].count<30)?1:2],b);
      if(d2>7*7)emit(groups[d2<55*55?0:3],b);
    }
    for(const o of groups){
      o.visible=o.count>0;if(!o.visible)continue;
      for(const attr of [o.instanceMatrix,o.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,o.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  Object.assign(stats,{inner15:buds.length,mediumTriangles15:reduced.length/3,blades15:tips.length*10,nearTriangles15:idx.length/3,curvedTriangles15:panels.length/3});
  return {groups,update};
}


;

'use strict';
// Distant canopy. A branch end is the common origin of a set of radial shoots.
// Actual blades have depth and fixed orientation in world space, with no alpha map.
function canopy14(trees,stats){
  let state=181477;
  const R=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  const verts=[],lit=[],ends=[],indices=[],tiers=[];
  let stop=0;
  function point(p,b){
    verts.push(p.x,p.y,p.z);lit.push(b);ends.push(stop);
    return verts.length/3-1;
  }
  for(let j=0;j<14;j++){
    stop=j<4?1000:j<9?75:39;
    const theta=j*2.399963+.21*R(),ay=(j*5%14)/7.4-.72;
    const u=new V(cos(theta),ay,sin(theta)).normalize();
    const stem=u.clone().multiplyScalar(.59+.23*R());
    const cross=new V(-sin(theta),0,cos(theta)),rise=new V().crossVectors(cross,u);
    const base=new V();
    const k=point(base.clone().addScaledVector(cross,.017),.24);
    point(base.clone().addScaledVector(cross,-.017),.32);
    point(stem,.47);indices.push(k,k+1,k+2);
    for(let n=0;n<6;n++){
      const t=.46+.108*n,side=n%2?-1:1;
      const root=stem.clone().multiplyScalar(t);
      const dir=u.clone().multiplyScalar(.034+.089*R())
        .addScaledVector(cross,side*(.058+.084*R())).addScaledVector(rise,.145*R()-.06);
      const w=new V().crossVectors(dir,rise).normalize().applyAxisAngle(dir.clone().normalize(),R()*2.55-1.27);
      w.multiplyScalar(.022+R()*.025);
      const mid=root.clone().addScaledVector(dir,.54);
      const shade=(.43+.69*R())*(.59+.72*t);
      const i=point(root,.58*shade);
      point(mid.clone().add(w),shade*.73);
      point(root.clone().add(dir),shade*1.47);
      point(mid.clone().sub(w).addScaledVector(rise,.016),shade*1.06);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    if(j===3||j===8||j===13)tiers.push(indices.length);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('end14',new T.Float32BufferAttribute(ends,1));
  g.setAttribute('light14',new T.Float32BufferAttribute(lit,1));g.setIndex(indices);
  g.computeBoundingBox();g.computeBoundingSphere();
  const levels=tiers.map(n=>{const l=new T.BufferGeometry();l.setAttribute('position',g.attributes.position);
    l.setAttribute('end14',g.attributes.end14);l.setAttribute('light14',g.attributes.light14);l.setIndex(g.index);l.setDrawRange(0,n);
    l.boundingBox=g.boundingBox;l.boundingSphere=g.boundingSphere;return l});
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,
    uniforms:{lens14:{value:1},...T.UniformsUtils.clone(T.UniformsLib.fog),clock14:windClock,sun14:skyVars.uSun,
      dusk14:skyVars.uDusk,night14:skyVars.uNight},
    vertexShader:`
      uniform float clock14,dusk14,night14;uniform vec3 sun14;
      attribute float light14,end14;uniform float lens14;
      varying vec3 foliage14;
      #include <fog_pars_vertex>
      void main(){
        vec3 centre=instanceMatrix[3].xyz;
        float d=distance(cameraPosition,centre);
        float emerge=smoothstep(8.,27.,d)*(1.-smoothstep(end14-9.,end14,d*lens14));
        vec3 rel=mat3(instanceMatrix)*position;
        float phase=dot(centre.xz,vec2(.597,.45))-clock14*1.4;
        float tip=dot(position,position);
        rel.xz+=vec2(.062,.031)*tip*sin(phase+position.y);
        vec3 wp=centre+rel*emerge*(1.-smoothstep(146.,175.,d));
        vec4 mvPosition=viewMatrix*vec4(wp,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        vec3 radial=normalize(rel);
        float sky=instanceColor.x;
        float exposure=mix(instanceColor.y,sky,dusk14);
        float facing=dot(radial,sun14);
        float gloss=pow(max(0.,dot(radial,normalize(sun14+normalize(cameraPosition-wp)))),8.);
        float front=smoothstep(-.36,1.,facing)*exposure;
        float amount=(.16+.17*sky+.14*radial.y+.63*front+.25*gloss*exposure)*light14;
        vec3 green=mix(vec3(.071,.171,.052),vec3(.158,.247,.035),instanceColor.z);
        foliage14=green*max(.075,amount)*mix(vec3(.78,.88,.88),vec3(1.56,1.37,.76),front);
        foliage14*=mix(vec3(1.),vec3(.97,.625,.474),dusk14);
        foliage14*=mix(vec3(1.),vec3(.145,.25,.53),night14);
      }`,
    fragmentShader:`
      varying vec3 foliage14;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(foliage14,1.);
        #include <fog_fragment>
      }`
  });
  // Approximate sky obstruction and the direct shadow from neighbouring tips.
  // A 9 m grid limits the search. Compute once in the survey coordinates.
  const hash=(x,z)=>floor(x/9)*512+floor(z/9),grid=new Map(),buds=[];
  for(const t of trees){
    const hue=R();
    for(const [j,p] of t.anchors.entries()){
      const key=hash(p.x,p.z),r=t.h*(t.simple?.183:.156)*(.81+.29*R());
      if(!grid.has(key))grid.set(key,[]);
      const b={t,p,r,hue,j};grid.get(key).push(b);buds.push(b);
    }
  }
  const dir=new V(-.71,1.22,.67).normalize(),delta=new V(),v=new T.Object3D();
  for(const b of buds){
    const {p,r,t,hue,j}=b,key=hash(p.x,p.z);
    let cover=0,sun=0;
    for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
      const near=grid.get(key+i*512+k);if(!near)continue;
      for(const q of near){
        if(b===q)continue;
        delta.subVectors(q.p,p);
        const dist=delta.lengthSq(),height=delta.y,along=delta.dot(dir);
        if(dist>75)continue;
        const den=q.r*q.r+1.1;
        if(height>.2)cover+=max(0,1-(dist-height*height)/(den*3.4))*(1-height*.088);
        if(along>.36)sun+=max(0,1-(dist-along*along)/(den*1.78))*(1-along*.06);
      }
    }
    const light=1/(1+sun*1.26),sky=1/(1+cover*.66);
    v.position.copy(p);v.rotation.set((R()-.5)*.68,TAU*R(),(R()-.5)*.62,'YXZ');
    v.scale.set(r*(.94+.27*R()),r*(.83+.24*R()),r);v.updateMatrix();
    b.matrix=new Float32Array(v.matrix.elements);
    // A secondary leaf mass lies between the main terminal and its parent.
    if(j>=t.anchors.length-2){
      const shoulder=v.matrix.clone().scale(new V(.72,.79,.72));
      const point=p.clone().lerp(new V(...t.limbs[j][0]),.31);
      shoulder.setPosition(point);
      b.secondary={p:point,matrix:new Float32Array(shoulder.elements),sphere:new T.Sphere(point,r*1.27)};
    }
    b.tone=new Float32Array([sky,light,.81*hue+.19*R()]);
    b.sphere=new T.Sphere(p,r*1.53+.3);
  }
  // Compact the visible branch ends into three persistent buffers. The
  // camera sees only part of a tree belt at a time, particularly at 6°.
  const groups=levels.map(geo=>{
    const o=new T.InstancedMesh(geo,mat,buds.length);
    o.name='远岸枝叶';o.frustumCulled=false;
    o.setColorAt(0,new T.Color());
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.instanceColor.setUsage(T.DynamicDrawUsage);
    return o;
  });
  function update(frustum,eye,lens){
    mat.uniforms.lens14.value=lens;
    for(const o of groups)o.count=0;
    for(const b of buds){
      const d2=b.p.distanceToSquared(eye);
      if(d2<8*8||d2>175*175||!frustum.intersectsSphere(b.sphere))continue;
      const q=d2*lens*lens;
      const tier=q<39*39?2:q<75*75?1:0,o=groups[tier];
      o.instanceMatrix.array.set(b.matrix,o.count*16);
      o.instanceColor.array.set(b.tone,o.count*3);
      o.count++;
    }
    for(const o of groups){
      o.visible=o.count>0;
      if(!o.visible)continue;
      for(const attr of [o.instanceMatrix,o.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,o.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  Object.assign(stats,{buds14:buds.length,tiers14:groups.length,triangles14:tiers.map(n=>n/3)});
  const innerBuds=[];
  for(const b of buds){
    innerBuds.push(b);
    if(b.secondary){
      b.secondary.tone=new Float32Array([b.tone[0]*.64,b.tone[1]*.57,b.tone[2]]);
      innerBuds.push(b.secondary);
    }
  }
  return {groups,update,inner:heart15(innerBuds,stats)};
}


;

'use strict';
// An arched spray with clipped, uneven corners. The depth is scaled to each
// instance in the leaf shader. This geometry remains for understory and hanging leaves.
function cup13(){
  const p=[-.044,-.079,0],ix=[],uv=[.456,.421];
  for(const [x,y] of [[-.5,-.284],[-.236,-.5],[.28,-.5],[.5,-.25],[.5,.29],[.23,.5],[-.27,.5],[-.5,.275]]){
    ix.push(0,p.length/3,p.length===24?1:p.length/3+1);
    p.push(x,y,0);uv.push(x+.5,y+.5);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();return g;
}



;

'use strict';
// A small nursery for the lakeside trees. All coordinates use the original campus survey.
function grove11(){
  let bits=2026122011;
  const roll=(a=0,b=1)=>{bits=(Math.imul(bits,1664525)+1013904223)>>>0;return mix(a,b,bits/4294967296)};
  // Unequal terminals emerging from a twig, not random dots over a rectangular card.
  const foliageMap=texture(1024,1024,g=>{
    for(let q=0;q<4;q++){
      g.save();g.translate(256+512*(q%2),261+512*floor(q/2));
      const hanging=q===3;
      const tips=[];
      for(let k=0;k<(hanging?18:31);k++){
        const a=k*2.4,r=roll(.48,1.04),x=cos(a)*r*(hanging?152:176),y=hanging?roll(100,207):sin(a)*r*146-13;
        g.lineCap='round';g.strokeStyle='#594b29';g.lineWidth=roll(.85,1.84);
        g.beginPath();g.moveTo(0,hanging?-117:64);g.quadraticCurveTo(.42*x,hanging?-92:y*.62+25,x,y);g.stroke();
        for(let i=0;i<6;i++){
          const t=.23+i*.146,side=i%2?1:-1;
          const u=x*t,v=hanging?mix(-117,y,t):mix(64,y,t)+16*t*(1-t);
          const b=hanging?roll(1.24,1.89):a+side*roll(.37,1.23);
          const length=roll(23,56),dx=length*cos(b),dy=length*sin(b);
          tips.push([u,v,b,dx,dy,roll(.63,1.29)]);
        }
      }
      tips.sort((a,b)=>b[1]-a[1]);
      for(const [u,v,a,dx,dy,c] of tips){
        g.strokeStyle='#685d39';g.lineWidth=1.2;g.beginPath();g.moveTo(u,v);g.lineTo(u+dx,v+dy);g.stroke();
        for(let i=0;i<12;i++){
          const t=(i+1)/12,X=u+dx*t,Y=v+dy*t;
          const angle=a+(i%2?-1:1)*roll(.48,1.42);
          const l=roll(8.5,19)*(q===1?1.27:1),w=l*roll(.19,.42);
          const shade=clamp((.75-Y*.0012)*roll(.65,1.43)*c,.29,1.24);
          const hue=roll(.92,1.11);
          g.save();g.translate(X,Y);g.rotate(angle);
          g.fillStyle='rgb('+[185*shade*hue,213*shade,145*shade/hue].map(floor).join(',')+')';
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.39*l,-1.64*w,l,-w*.15);
          g.quadraticCurveTo(.58*l,1.74*w,0,0);g.fill();
          g.fillStyle='rgba(42,49,20,.31)';g.beginPath();g.moveTo(0,0);g.lineTo(l,-w*.15);
          g.quadraticCurveTo(.58*l,1.74*w,0,0);g.fill();g.restore();
        }
      }
      g.restore();
    }
  });
  foliageMap.anisotropy=1;
  const mirror15={value:false};
  const crown=new T.MeshLambertMaterial({side:T.DoubleSide,map:foliageMap,alphaTest:.36});
  const curled=cup13();
  crown.customProgramCacheKey=()=> 'lake-leaves-13';
  crown.onBeforeCompile=s=>{
    s.uniforms.mirror15=mirror15;s.uniforms.treeTime=windClock;s.uniforms.sunVec=skyVars.uSun;
    const shared='varying vec3 tint11; varying float density11;varying vec2 uv13;\n';
    s.vertexShader=shared+'uniform bool mirror15;uniform float treeTime; uniform vec3 sunVec;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 centre=instanceMatrix[3].xyz;
      float phase=dot(centre.xz,vec2(.597,.45));
      float rnd=fract(983.77*sin(dot(centre,vec3(8.27,3.04,1.63))));
      float span=length(instanceMatrix[1].xyz);
      float curtain=step(1.8,span/max(.05,length(instanceMatrix[0].xyz)));
      float tile=mix(floor(rnd*3.),3.,curtain);
      vMapUv=(vec2(mod(tile,2.),1.-floor(tile*.5))+.014+.972*uv)*.5;
      // Attenuate the rim viewed end-on, retain the dense bent centre.
      float distance14=distance(cameraPosition,centre);
      float near13=1.-smoothstep(20.,67.,distance14/clamp(projectionMatrix[1][1]*.46,1.,2.));
      vec3 axis=normalize(instanceMatrix[2].xyz);
      float edge=1.-smoothstep(.08,.49,abs(dot(normalize(cameraPosition-centre),axis)));
      float rim=smoothstep(.04,.27,dot(position.xy,position.xy));
      float curl=(.26+.29*rnd)*(1.-.8*curtain);
      transformed.z+=min(span,length(instanceMatrix[0].xyz))*curl*(.082-dot(position.xy,position.xy)*.92+position.x*(rnd-.5)*.34);
      float size13=smoothstep(1.76,4.22,span);
      transformed.xy*=1.-near13*(.061+.139*size13+.31*edge*rim)*(1.-curtain);
      transformed.z*=1.-.52*edge;
      // Set the original support sprays back from the three-dimensional rim.
      float backing14=1.-step(.92,length(instanceMatrix[2].xyz));
      float rim14=smoothstep(12.,31.,distance14)*backing14;
      transformed*=1.-rim14*(.19+.23*rnd);
      float tall=smoothstep(2.,10.,centre.y);
      float bend=sin(phase-treeTime*1.4)+.41*sin(phase*2.2-treeTime*2.6+position.x);
      transformed.x+=bend*(.007+.014*tall+.039*curtain)*(1.-position.y);
      transformed.y+=.011*bend;
      // The old cards are kept only in the water and shadow pass.
      if(backing14>.5&&!mirror15)transformed=vec3(0.);
      float mass=smoothstep(3.,15.,centre.y);
      float facing=dot(normalize(instanceMatrix[2].xyz),sunVec);
      float glow=.66+.96*mass+.29*facing+.31*position.y+.18*rim;
      glow+=.12*(1.-rim)*sin(phase*1.4);
      tint11=mix(vec3(.088,.229,.055),vec3(.376,.504,.095),rnd*rnd)*max(.32,glow);
      tint11*=1.-.17*rim14;
      tint11*=mix(.71,1.13,smoothstep(0.,.27,instanceColor.g));
      if(instanceColor.g<.068)tint11*=vec3(.46,.66,.91);
      density11=edge*(.85+.15*near13)*(1.-.8*curtain);uv13=position.xy;
    `);
    s.vertexShader=s.vertexShader.replace('void main() {',`
      void main() {
      if(!mirror15&&dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)<.8464){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }`);
    // Round out each cluster. Normals at the tip diverge from the central twig.
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=normalize(vec3(position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*1.46,1.));
    `);
    // Only leaf clusters use a hard visibility tap. Soft PCF stays on the deck and ground.
    const shadow=studioQuality?'':'#undef SHADOWMAP_TYPE_PCF_SOFT\n#undef SHADOWMAP_TYPE_PCF\n#define SHADOWMAP_TYPE_BASIC\n';
    s.fragmentShader=shadow+shared+s.fragmentShader.replace('#include <map_fragment>',`
      vec4 sample11=texture2D(map,vMapUv,-.55);
      float grazing13=.82+.18*smoothstep(.011,.104,dot(uv13,uv13));
      diffuseColor.a*=sample11.a*(1.-density11*grazing13);
    `).replace('#include <color_fragment>',`
      diffuseColor.rgb=tint11*sample11.rgb*vec3(1.12,.94,1.17);
      totalEmissiveRadiance+=diffuseColor.rgb*(.17+.09*smoothstep(0.,.4,tint11.g));
    `);
  };
  // Directional shade under tree crowns and worn earth at the trunk, evaluated once.
  const marks=[],roots=[],sprigs=[],stems=[];
  function stain(x,z,r,dark){marks.push([x,z,r,dark])}
  function stem(a,b,width,color){
    const y=new V(...a),z=new V(...b),delta=z.clone().sub(y),len=delta.length();
    stems.push([y.lerp(z,.5),new T.Quaternion().setFromUnitVectors(up,delta.normalize()),width,len,color]);
  }
  function spray(x,y,z,w,h,angle,lean,rollZ,tone){
    sprigs.push([x,y,z,w,h,angle,lean,rollZ,tone]);
  }
  function weep(x,z,h,side){
    const trunk=[x+.52*side,h*.58,z-.37];
    stem([x,-.19,z],trunk,.49,0x554539);stain(x,z,4,.66);
    for(let j=0;j<13;j++){
      const a=j*2.4,r=roll(.14,.38)*h;
      const u=x+r*cos(a),v=z+r*sin(a),y=h*(.73+.28*(1-r/(.41*h)))+roll(-.55,.36);
      const fork=[mix(x,u,.52),y-.61,mix(z,v,.52)];
      stem(trunk,fork,.21,0x4f4438);stem(fork,[u,y,v],.109,0x54473b);
      for(let k=0;k<9;k++){
        const t=a+2.4*k,X=u+1.21*cos(t),Z=v+1.21*sin(t);
        const dy=roll(-.24,.96),tilt=roll(-.93,1.02),bank=roll(-.6,.6);
        const length=roll(2.06,4.92),width=roll(.85,1.31),lean=roll(-.24,.16),angle=roll(-.17,.14);
        if(k<6)spray(X,y+dy,Z,2.76,2.18,t,tilt,bank,0x689337);
        if(k%4!==2)spray(X,y-length*.33,Z,width,length,t,lean,angle,0x688036);
      }
    }
  }
  // The narrow conifer visible in 005 and at 29:41, on the existing planted islet.
  function pine(x,z,h){
    stem([x,-.34,z],[x,h,z],.32,0x55493c);
    // Whorls with gaps and upturned secondary shoots, tapering to the leader.
    for(let i=0;i<25;i++){
      const t=i/24,y=h*(.184+.79*t),r=3.04*(1.-.93*t);
      for(let j=0;j<5;j++){
        const a=j*TAU/5+i*2.4,l=roll(.76,1.18),bank=roll(-.32,.32);
        const u=r*cos(a)*l,v=r*sin(a)*l;
        const lift=bank*1.12+.19+t*.52;
        stem([x,y,z],[x+u,y+lift,z+v],.079-.051*t,0x41392e);
        for(let k=0;k<4;k++){
          const q=.25+.234*k,b=a+(k%2?1:-1)*1.08;
          const wide=(.59+.49*(1.-t))*(1.+bank*.55);
          const dx=cos(b)*wide*.41,dz=sin(b)*wide*.41;
          const X=x+q*u,Y=y+lift*q,Z=z+q*v;
          const rise=.27+sin(3.77*i+2.9*j+k)*.17+t*.13;
          stem([X,Y,Z],[X+dx,Y+rise,Z+dz],.036,0x473c2c);
          spray(X+dx*.71,Y+rise*.67,Z+dz*.71,wide*.89,.68+rise,b+PI*.48,-.63+bank,.47*sin(j+i*6.9+k),0x28462c);
        }
      }
    }
    spray(x,h-.11,z,.42,1.12,1,-.1,.14,0x28462c);
  }
  function batch(geo,m,arr,setup,name){
    const obj=new T.InstancedMesh(geo,m,arr.length),v=new T.Object3D(),col=new T.Color();
    arr.forEach((a,i)=>{const tone=setup(v,a);v.updateMatrix();obj.setMatrixAt(i,v.matrix);obj.setColorAt(i,col.set(tone))});
    obj.name=name;obj.receiveShadow=true;obj.computeBoundingSphere();return obj;
  }
  function build(){
    // Existing roots only. Flight, collision, navigation and the random stream stay untouched.
    for(const o of scene.children){
      if(!o.isInstancedMesh||o.material!==bark)continue;
      const a=o.instanceMatrix.array;
      for(let j=0;j<a.length;j+=16){
        const x=a[j+12]-a[j+4]*.5,z=a[j+14]-a[j+6]*.5,h=a[j+5];
        if(a[j+13]-h*.5>.07||h<3.1||x<431||x>628||z< -405||z> -301)continue;
        stain(x,z,h*.67,.52);stain(x,z,1.76,.78);
        for(let k=0;k<13;k++){
          const phi=k*2.4+x;
          stain(x+h*.43+cos(phi)*h*.47,z-h*.394+sin(phi)*h*.45,h*(.14+.11*sin(k*1.61)**2),.18);
        }
        roots.push([x,z,h]);
        if(abs(x-546)<4.1||h<4)continue;
        for(let k=0;k<5;k++){
          const a=k*2.4+x,r=roll(1.23,2.67),y=roll(.71,1.03)*h;
          const from=[x+cos(a)*.17,y-.8,z+sin(a)*.17],tip=[x+r*cos(a),y+roll(.16,1.28),z+r*sin(a)];
          // Fork from the surveyed leaning trunk.
          const dx=o.instanceMatrix.array[j+4],dz=o.instanceMatrix.array[j+6];
          from[0]=x+dx*from[1]/h;from[2]=z+dz*from[1]/h;
          // The foreground tree already has both orders of branches in its continuous skin.
          const nearFork=Branch12.contains(x,z);
          if(!nearFork)stem(from,tip,.085,0x67594b);
          for(let t=0;t<3;t++){
            const lift=roll(.21,1.37),tilt=roll(-.85,.97),twist=roll(-.56,.52);
            if(!nearFork)spray(tip[0]+.76*cos(t*2.1),tip[1]+lift,tip[2]+.76*sin(t*2.1),2.65,2.09,a+t*1.79,tilt,twist,0x41672f);
          }
        }
      }
    }
    for(const [x,z] of [[553.5,-340.38],[557.4,-370.11],[530.7,-333.33],[514.6,-384.54]]){
      if(!roots.length)continue;
      const tree=roots.reduce((a,b)=>hypot(b[0]-x,b[1]-z)<hypot(a[0]-x,a[1]-z)?b:a);
      if(hypot(tree[0]-x,tree[1]-z)<9&&abs(tree[0]-546)>4.2)weep(tree[0],tree[1],min(10.1,tree[2]*1.21),Math.sign(546-tree[0]));
    }
    pine(454+8*4.74,-375+7.2*sin(8*.251),20.3);
    // Cover the former hedge cores with compact woody clumps. Retain the planted footprint.
    const c=new T.Color(),m=new T.Matrix4(),hedgeTone=new T.Color(0x374623),leafFall=[];
    for(const mesh of scene.children){
      if(!mesh.isInstancedMesh||mesh.geometry!==geos.box||mesh.material!==mat||!mesh.instanceColor)continue;
      for(let i=0;i<mesh.instanceMatrix.count;i++){
        mesh.getColorAt(i,c);
        if(abs(c.g-hedgeTone.g)>.00001||abs(c.r-hedgeTone.r)>.00001||abs(c.b-hedgeTone.b)>.00001)continue;
        mesh.getMatrixAt(i,m);
        const a=m.elements,x=a[12],z=a[14],h=a[13]*2.86,w=abs(a[0]),d=abs(a[10]);
        if(x<433||x>618||z< -399||z> -303)continue;
        stain(x,z,max(w,d)*.64,.58);
        for(let k=0;k<Math.ceil(5*w*d+5);k++){
          const u=roll(-.45,.45),v=roll(-.45,.45);
          const l=roll(.76,1.26)*h;
          spray(x+w*u,h*(.69-.25*(u*u+v*v)),z+d*v,l*1.85,l*1.43,k*2.4,roll(-.95,.94),roll(-1,1),0x559633);
        }
      }
    }
    for(const [x,z,h] of roots){
      if(onWater(x,z)||x<459||x>603||z< -397||z> -313)continue;
      for(let k=0;k<27;k++){
        const a=k*2.4,r=roll(.45,3.1),u=x+r*cos(a),v=z+r*sin(a);
        if(onWater(u,v)||abs(u-546)<3.1&&abs(v+354)<23)continue;
        const y=campusFloor(u,v);
        if(y>.23)continue;
        leafFall.push([u,(y<-.04?-.062:y)+.008+roll(0,.004),v,roll(.07,.17),roll(0,TAU),[0x97733c,0x988144,0x7d7037,0xab803e,0x896038][k%5]]);
      }
    }
    // Leafy cover on the low planted mounds beside the two approaches.
    const dark=new T.Color();
    for(const mesh of scene.children){
      if(!mesh.isInstancedMesh||mesh.geometry!==geos.rock||!mesh.instanceColor)continue;
      for(let i=0;i<mesh.instanceMatrix.count;i++){
        mesh.getMatrixAt(i,m);mesh.getColorAt(i,dark);
        const a=m.elements,x=a[12],z=a[14],y=a[13],w=hypot(a[0],a[1],a[2]);
        if(abs(x-546)>30||abs(z+354)>39||y>1.19||dark.g<dark.r*1.22||dark.g<dark.b*1.42||onWater(x,z)||w<.46)continue;
        for(let j=0;j<5;j++){
          const r=min(1.21,w*.83),u=x+cos(j*2.4)*r*.4,v=z+sin(j*2.4)*r*.4;
          spray(u,y+abs(a[5])*.14,v,r*1.34,r*1.03,roll(0,TAU),roll(-1.12,.43),roll(-.65,.65),0x65893e);
        }
      }
    }
    // The old flight-view crowns and hedge hearts were coloured dodecahedra.
    // Nest the core below the live outer foliage, including the side against the path.
    const shells=[];
    const belt=new Set([0x426436,0x526c36,0x4e773c,0x486640,0x678344,0x63813c]);
    const bush=new Set([0x526832,0x3c562b,0x6d823b,0x43602e,0x603741,0x683a46,0x593845]);
    for(const o of scene.children){
      if(!o.isInstancedMesh||o.geometry!==geos.rock||!o.instanceColor||o.material!==mat)continue;
      for(let i=0;i<o.instanceMatrix.count;i++){
        o.getColorAt(i,dark);
        const tone=dark.getHex(),tall=belt.has(tone)||
          (o.instanceMatrix.array[i*16+13]>4.5&&dark.g>1.25*dark.r&&dark.g>1.5*dark.b);
        if(!tall&&!bush.has(tone))continue;
        o.getMatrixAt(i,m);
        const a=m.elements,x=a[12],y=a[13],z=a[14],w=hypot(a[0],a[1],a[2]);
        if(x<425||x>657||z< -420||z> -289||tall!==(y>2.5))continue;
        const inner=m.clone().scale(tall?new V(.29,.32,.29):new V(.49,.62,.49));
        shells.push([o,i,m.clone(),inner]);
        if(!tall)continue;
        for(let j=0;j<6;j++){
          const theta=j*2.4+x,rad=w*.202;
          spray(x+cos(theta)*rad,y+(.16*sin(19*j+x))*w,z+sin(theta)*rad,w*.82,w*.73,
            PI*.5-theta,.63*sin(j+x),.24*cos(3*j+x),tone);
        }
      }
    }
    function nest(enabled){
      for(const [o,i,a,b] of shells){o.setMatrixAt(i,enabled?b:a);o.instanceMatrix.needsUpdate=true}
    }
    const blade=new T.BufferGeometry();
    blade.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5, .22,0,.12,0,.025,.49,-.22,0,.12,0,.08,0],3));
    blade.setIndex([0,4,1,1,4,2,2,4,3,3,4,0]);blade.computeVertexNormals();
    const litter=batch(blade,new T.MeshLambertMaterial({side:T.DoubleSide}),leafFall,
        (v,[x,y,z,r,a,c])=>{v.position.set(x,y,z);v.scale.setScalar(r);v.rotation.y=a;return c},'林下落叶');
    const twigs=batch(new T.CylinderGeometry(.12,.5,1,5,1,true),bark,stems,
      (v,[p,q,w,h,c])=>{v.position.copy(p);v.quaternion.copy(q);v.scale.set(w,h,w);return c},'湖岸枝梢');
    const leaves=batch(curled,crown,sprigs,(v,[x,y,z,w,h,a,b,c,t])=>{
      v.position.set(x,y,z);v.rotation.set(b,a,c,'YXZ');v.scale.set(w,h,1);return t},'湖边树带');
    const shadeMap=texture(1024,512,(ctx,w,h)=>{
      ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
      for(const [x,z,r,a] of marks){
        const u=(x-425)*4.5,v=(z+414)*4.5;
        const brush=ctx.createRadialGradient(u,v,0,u,v,r*4.5);
        brush.addColorStop(0,'rgba(26,16,6,'+a+')');brush.addColorStop(1,'rgba(26,16,6,0)');
        ctx.fillStyle=brush;ctx.fillRect(u-r*5,v-r*5,r*10,r*10);
      }
    });
    shadeMap.colorSpace=T.NoColorSpace;shadeMap.flipY=false;
    return {mirror15,crown,curled,twigs,leaves,shadeMap,roots,litter,nest};
  }
  return build();
}


;

'use strict';
// A recessed room behind a pane. Intersect the viewing ray with a back wall,
// floor/ceiling and reveals in metres. The grid belongs to the building.
const room15=`
  float randRoom15(vec2 key){
    vec3 p=fract(key.xyx*vec3(.1031,.1019,.0973));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.z)*p.y);
  }
  vec3 interior15(vec2 pos,vec2 dim,vec3 sight,vec2 key,float late15,float night15,float aa){
    float seed=randRoom15(key);
    float b=randRoom15(key+vec2(8.3,29.1));
    vec2 eye=clamp(pos/dim,.001,.999)*dim;
    vec2 ray=-sight.xy/max(.23,sight.z);
    vec2 side=step(vec2(0.),ray);
    vec2 travel=abs((side*dim-eye)/max(abs(ray),vec2(.001)));
    float back=1.97+1.35*b;
    float z=min(min(travel.x,travel.y),back);
    vec2 hit=eye+ray*z;
    float edge=min(min(hit.x,dim.x-hit.x),min(hit.y,dim.y-hit.y));
    float daylight=mix(1.,.61,late15)*(1.-.88*night15);
    float wall=1.-smoothstep(.0,max(.035,aa),back-z);
    float lamp=smoothstep(.61,.79,b)*late15*(.81+.19*night15);
    vec3 plaster=mix(vec3(.072,.097,.103),vec3(.172,.146,.112),seed);
    vec3 indirect=mix(plaster,vec3(.091,.135,.148),step(travel.y,travel.x)*.52);
    indirect*=.64+.34*wall-.29*smoothstep(.2,back,z);
    indirect*=.61+.4*smoothstep(.0,.32,min(abs(z-back),abs(travel.x-travel.y)));
    indirect*=.82+.18*smoothstep(.0,.43,edge);
    float sill=smoothstep(.02,.28,eye.y)*smoothstep(.04,.44,dim.y-eye.y);
    float slot=mix(.047,.33,randRoom15(key+14.3))*dim.x;
    float fold=1.-smoothstep(slot-aa,slot+aa,min(eye.x,dim.x-eye.x));
    float roller=smoothstep(.72,.89,seed)*smoothstep(dim.y*(.31+b*.52)-aa,dim.y*(.31+b*.52)+aa,eye.y);
    vec3 cloth=mix(vec3(.112,.155,.165),vec3(.39,.349,.275),b);
    float gathers=1.+.11*sin(eye.x*17.+b*13.)*(1.-smoothstep(.08,.24,aa));
    vec3 tint=mix(indirect,cloth*gathers,max(fold,roller)*(.31+.6*seed));
    return tint*daylight*(.48+.52*sill)+lamp*(.34+.56*sill)*vec3(.93,.536,.219)*(.46+.47*seed);
  }
`;

// Localised finishes for the eaves, small grilles, metalwork and PV frames.
function trim15(){
  const mat=new T.MeshLambertMaterial();
  mat.customProgramCacheKey=()=> 'lake-fixtures-15';
  mat.onBeforeCompile=s=>{
    s.uniforms.mineral15={value:maps.concrete_wall_007};
    const code='varying vec3 pl15,size15,wp15;\n';
    s.vertexShader=code+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pl15=position;wp15=(instanceMatrix*vec4(position,1.)).xyz;
      size15=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    `);
    s.fragmentShader=code+'uniform sampler2D mineral15;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=vec2(wp15.x-wp15.z*.46,wp15.y);
      float grit=texture2D(mineral15,st*vec2(.63,.338)).r;
      float patina=texture2D(mineral15,st*vec2(.138,.036)).g;
      diffuseColor.rgb*=.87+.46*(grit-.43)+.31*(patina-.41);
      if(size15.z>2.9&&size15.x>1.38&&size15.x<1.55&&wp15.y>25.){
        vec2 grid=(pl15.xz+.5)*vec2(6.,12.);
        vec2 e=abs(fract(grid+.5)-.5);
        vec2 lines=(1.-smoothstep(vec2(.011),.03+fwidth(grid),e))*min(vec2(1.),.048/max(vec2(.001),fwidth(grid)));
        diffuseColor.rgb+=vec3(.091,.105,.124)*max(lines.x,lines.y);
      }
      if(abs(size15.y-.508)<.01&&size15.z<.1){
        float r=length(pl15.xy);
        float grille=.35+.35*abs(sin(r*33.));
        diffuseColor.rgb*=mix(grille,1.,smoothstep(.38,.47,r));
      }
      if(pl15.y<-.48)diffuseColor.rgb*=.57;
    `);
  };
  return mat;
}


;

'use strict';
// The original buildings remain the collision model. Fit only their visible
// elevations, using district_aerial row 4-1 and district_supplement form 47.
function elevations14(batch) {
  const front=[],housing=[];
  const ivory=0xd8d5c9,grey=0x787e7e,rail=0x50565b,soffit=0x434449;
  const [a,b]=geo.forms[47].outer,theta=Math.atan2(a[1]-b[1],b[0]-a[0])+PI;
  function qin(x,y,z,w,h,d,tone,pitch=0){
    front.push([(a[0]+b[0])*.5+cos(theta)*x+sin(theta)*z,y,
      (a[1]+b[1])*.5-sin(theta)*x+cos(theta)*z,w,h,d,tone,theta,pitch]);
  }
  // Photo 108: the dark roof array sits clear of the eaves. Align with the
  // existing three runs of thirteen bays, keeping the tank and stair clear.
  for(const x of [-22,0,22]){
    for(let j=-6;j<=6;j++){
      const u=x+j*1.53;
      qin(u,25.84,-6.68,1.48,.107,2.99,0x293646,-.297);
      qin(u,26.30,-5.21,1.512,.086,.074,0x9c9d96);
      qin(u+.73,25.85,-6.65,.063,.133,3.06,0x858c8b,-.297);
      // Brace each tilted array and span the earlier isolated supports.
      qin(u,25.41,-6.56,.078,.105,2.41,0x889194,.63);
      qin(u,25.47,-7.54,1.51,.116,.133,grey);
      if(j%2===0){
        qin(u,24.63,-5.49,.107,3.18,.145,rail);
        qin(u,24.28,-7.73,.084,2.49,.117,rail);
      }
    }
    qin(x,25.58,-5.6,19.92,.14,.14,soffit);
  }
  for(let k=-2;k<=2;k++){
    const x=15.96*k;
    qin(x,22.397,2.6,11.615,.117,1.05,0x655656);
    qin(x,22.52,3.343,11.85,.077,.182,0x554d49);
    qin(x,23.287,2.28,11.78,.096,2.12,0xd2cbbd);
    qin(x,22.36,1.09,11.42,.23,.24,0x5b5551);
    for(let m=-9;m<=9;m++){
      qin(x+m*.594,22.4,2.18,.115,.298,2.23,0xb0a99e);
    }
    for(let j=-1;j<=1;j++){
      const u=x+j*3.72;
      for(let l=1;l<=3;l++){
        const y=10.08+l*3.32;
        qin(u,y+.61,1.493,3.59,.064,.131,rail);
        qin(u,y-.45,1.528,3.61,.11,.37,0x8b7971);
        qin(u,y+.406,1.595,3.59,.078,.166,ivory);
        // Fixed sliding panes behind the gallery. Opening widths vary by room.
        const shift=sin(x*17+l*4.5+j*37)*.32;
        qin(u+shift,y+1.306,.249,.064,1.85,.12,rail);
        qin(u,y+1.64,.241,2.893,.076,.14,0x6c7779);
        if(shift>.16)qin(u-1.13,y+1.41,.273,.417,1.38,.095,0x8c8973);
        for(let n=-2;n<=2;n++)qin(u+n*.62,y+.474,1.506,.055,.343,.067,grey);
        qin(u,y+2.03,1.208,3.15,.112,.249,soffit);
        qin(u+.79,y+1.29,.395,.089,1.62,.091,ivory);
      }
    }
    qin(x+6.23,16.21,1.566,.121,12.81,.132,grey);
    for(let n=0;n<4;n++)qin(x+6.23,10.66+n*3.32,1.573,.165,.125,.19,soffit);
    qin(x-5.56,16.17,1.717,.09,12.62,.11,0xc8c5b9);
  }
  const cx=633+1.43*sin(3),z=-420,L=42.7;
  const put=(x,y,v,w,h,d,c)=>housing.push([cx+x,y,z+v,w,h,d,c,0]);
  const H=6*3.07+.38;
  // Align mullions and drainage with the glass strips in the model. The
  // photograph supports the families of fittings, not each apartment.
  for(let j=-5;j<=5;j++){
    const u=j*L/11;
    put(u,H*.5+2,5.994,.136,H-4,.16,0x998e7c);
    for(let l=2;l<6;l++){
      const y=1.93+3.07*l;
      if(j<5){
        const m=u+.5*L/11;
        put(m,y,5.83,.09,1.691,.13,0x777c76);
        put(m,y+.39,5.84,3.047,.077,.109,ivory);
        put(m,y+.92,5.89,3.097,.175,.24,0x827663);
        put(m,y+.993,6.02,3.275,.112,.59,ivory);
      }
      if(sin(29.64*j+l*7.93)>.04){
        put(u,y-.32,6.072,.94,.66,.47,0xc7c3b3);
        put(u+.367,y-.28,6.325,.152,.452,.042,0xadab9f);
        put(u,y+.093,6.19,1.142,.107,.794,0xa6aaa6);
        put(u,y-.705,6.072,1.054,.11,.59,rail);
        put(u-.119,y-.32,6.322,.537,.508,.056,grey);
      }
    }
  }
  put(0,H+.731,5.772,L+.72,.131,.46,0xcac7bd);
  put(0,H+.283,5.944,L+.57,.094,.23,0x645c54);
  for(const side of [-1,1]){
    const x=side*L*.25;
    put(x,H+1.33,.896,3.58,.88,.127,rail);
    for(let i=0;i<4;i++)put(x,H+1.057+i*.182,.985,3.69,.069,.198,grey);
    put(x,H+2.395,-2.08,5.27,.16,6.144,ivory);
  }
  for(let j=-3;j<=3;j+=2){
    const u=j*L/8;
    for(let l=3;l<6;l++){
      const y=1.93+3.07*l;
      put(u,y+.086,6.485,L*.171,.083,.127,rail);
      if(sin(j*3.12+l*1.72)>.14)put(u,y+1.003,6.257,L*.169,.079,.944,0xb2bcc0);
      put(u,y-1.257,6.374,L*.174,.065,.15,0x8f897d);
      for(let i=-5;i<=5;i++)put(u+i*.641,y-.129,6.477,.06,.45,.094,grey);
      put(u,y-.373,6.452,L*.175,.096,.252,ivory);
    }
  }
  const surface=trim15();
  return [batch(front,geos.box,surface,'湖岸远景 · 连廊和屋面'),
    batch(housing,geos.box,surface,'湖岸远景 · 住宅外窗')];
}


;

'use strict';
// Local details inspired by 005 and the lakeside walk. Approximate finishes, no new lots.
function shoreDetails11(grove){
  const trim=[],tufts=[],footings=[];
  let seed11=1157;
  const R=()=>{seed11=(Math.imul(1664525,seed11)+1013904223)>>>0;return seed11/4294967296};
  const towerMask=new T.MeshLambertMaterial();
  towerMask.customProgramCacheKey=()=> 'lake-horizon-trim';
  towerMask.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{skyDay:skies.day,skyNight:skies.night,weather:skyVars.uDusk,uNight:skyVars.uNight});
    s.uniforms.weather14={value:maps.concrete_wall_007};
    const shared='varying vec3 pt14,pos13,dim13,dir13;varying float room13;\n';
    s.vertexShader=shared+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pos13=position;dir13=normal;pt14=(instanceMatrix*vec4(position,1.)).xyz;
      dim13=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
      room13=fract(dot(instanceMatrix[3].xyz,vec3(.849,.313,.294)));
    `);
    s.uniforms.dusk13=skyVars.uDusk;
    s.fragmentShader=room15+envCode+shared+'uniform sampler2D weather14;uniform float dusk13;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float face13=abs(dir13.x);
      vec2 plane13=vec2(mix(pos13.x,pos13.z,face13),pos13.y)+.5;
      vec2 m13=vec2(mix(dim13.x,dim13.z,face13),dim13.y);
      vec2 p13=plane13*m13;
      float aa13=max(.035,.58*max(fwidth(p13.x),fwidth(p13.y)));
      float side13=mix(dim13.z,dim13.x,face13);
      if(abs(dir13.y)<.1&&side13<.25&&m13.x>1.8&&abs(m13.y-2.61)<.01){
        float gap=m13.x/floor(m13.x/1.1+.52);
        float unit=floor(p13.x/gap);
        float f=fract(room13*19.7+unit*.389);
        float bar=1.-smoothstep(.044,.084+aa13,abs(fract(p13.x/gap+.5)-.5)*gap);
        vec3 toEye=normalize(cameraPosition-pt14);
        float cosine=max(.05,dot(toEye,dir13));
        float horizontal=dot(toEye.xz,vec2(dir13.z,-dir13.x));
        float pieces=max(1.,floor(m13.x/2.48+.33));
        float width=m13.x/pieces;
        vec2 key=vec2(floor(p13.x/width)+floor(room13*333.3),floor(pt14.y*.29+room13));
        vec3 inside=interior15(vec2(mod(p13.x,width),p13.y),vec2(width,m13.y),
          vec3(horizontal,toEye.y,cosine),key,dusk13,uNight,min(.29,aa13));
        float transom=1.-smoothstep(.025,.091+aa13,abs(p13.y-1.914));
        float open=step(.78,randRoom15(key+.9))*step(.48,f);
        float mullion=max(bar,transom)*(.56+.44*(1.-smoothstep(.22,.72,aa13)));
        float glass=1.-open*(1.-smoothstep(1.8,2.1,p13.y));
        vec3 skyenv=env(reflect(-toEye,dir13));
        float overhead=1.-.51*smoothstep(1.89,2.61,p13.y);
        float reflectance=(.048+.32*pow(1.-cosine,3.))*(.5+.58*f);
        diffuseColor.rgb=mix(vec3(.026,.039,.042),vec3(.204,.199,.173),mullion);
        totalEmissiveRadiance+=(1.-mullion)*overhead*(inside+glass*reflectance*skyenv*vec3(.73,.91,1.));
      }else if(abs(dir13.y)<.1&&abs(m13.y-.82)<.01&&side13<.2){
        float bars=1.-smoothstep(.034,.052+aa13,abs(fract(p13.x/.68)-.5)*.68);
        float barsAA=1.-smoothstep(.16,.41,aa13);
        float bottom=1.-smoothstep(.08,.28,plane13.y);
        diffuseColor.rgb*=.47+.49*mix(.21,bars,barsAA)+.28*step(.82,plane13.y)-.22*bottom;
      }else if(abs(m13.y-.68)<.02&&m13.x<1.){
        float fan15=length((plane13-vec2(.392,.51))*vec2(1.3,1.));
        diffuseColor.rgb*=.23+.66*smoothstep(.25,.44,fan15)+.31*(1.-smoothstep(.04,.16,fan15));
      }else{
        vec2 wall14=vec2(mix(pt14.x,pt14.z,face13),pt14.y);
        float streak=texture2D(weather14,wall14*vec2(.18,.028)).r;
        float sill=fract(pt14.y/3.385+.034);
        float ao=1.-smoothstep(.045,.23,sill);
        diffuseColor.rgb*=(.78+.22*room13+.36*(streak-.49))*(1.-.23*ao);
        if(m13.y>2.7&&m13.y<7.5&&m13.x>3.){
          float fascia=smoothstep(.79,.96,plane13.y);
          float vent=(1.-smoothstep(.27,.32,abs(plane13.x-.46)))*smoothstep(.23,.31,plane13.y)*(1.-smoothstep(.66,.75,plane13.y));
          float fin=step(.5,fract(p13.y*2.5));
          diffuseColor.rgb*=1.-.29*fascia-vent*(.54-.19*fin);
        }
        float leak=texture2D(weather14,wall14*vec2(.367,.053)).g;
        diffuseColor.rgb*=(.97-.21*smoothstep(.48,.76,leak)*(.84+.14*sill));
        if(dir13.y<-.5)diffuseColor.rgb*=.39;
      }
    `).replace('#include <fog_fragment>',`
      #ifdef USE_FOG
        float mist=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(.38,.47,.52),.34),mist*.152);
      #endif`);
  };
  const add=(x,y,z,w,h,d,c)=>trim.push([x,y,z,w,h,d,c,0]);
  for(const o of scene.children){
    if(!o.isInstancedMesh||o.material!==skylineMat||o.geometry!==geos.box)continue;
    const a=o.instanceMatrix.array;
    for(let i=0;i<a.length;i+=16){
      const x=a[i+12],z=a[i+14],H=a[i+5],w=a[i],d=a[i+10];
      if(H<67||w<12||d<11||x<849||z> -386||z< -855)continue;
      // 005: light grey vertical stacks on the left, brick-red twin services on the right.
      // No shifts to building centres or footprint sizes. Both elevations face the lake.
      const family=z< -690?0:x<1220?1:2,edge=[0xc9c7bc,0xb98b76,0xc2b4a1][family];
      const recess=[0x596268,0x724c48,0x686267][family],n=Math.round(H/3.37);
      const seedRoof=Math.sin(x*.47+z*.69),shift=.088*seedRoof;
      const piers=[[-.42,-.31,.064,.371],[-.462,-.126,.13,.46],[-.36,-.05,.184]][family];
      const crown=family===1?4.24:family===0?2.72:1.78;
      // Lake-facing west and south faces only. Keep trim inside existing depth allowances.
      for(const q of piers){
        const u=q+shift*.22,k=family===1?1.12:.72;
        add(x+u*w,H*.77,z+d*.5+.36,k,H*.46,.88,edge);
        add(x-w*.5-.37,H*.77,z+u*d,.88,H*.46,k,edge);
      }
      for(let k=Math.floor(n*.55);k<n;k++){
        const y=k*H/n,sill=family===0?.28:.46;
        const c=k%5===0?edge:recess;
        if(family!==2){
          const off=family===1?.276:-.14;
          add(x+off*w,y,z+d*.5+.66,w*.25,sill,1.49,c);
          add(x-w*.5-.59,y,z+off*d,1.42,sill,d*.304,c);
          if(family===1)add(x-.29*w,y,z+d*.5+.61,w*.246,.38,1.41,c);
        }else if(k%2===0)add(x,y,z,w+.97,.47,d+.95,recess);
        if(k%7===0)add(x,y+.11,z,w+1.06,.36,d+1.11,edge);
      }
      add(x,H+.37,z,w+1.15,.64,d+1.03,edge);
      const ends=family===1?[-.303,.292]:family===0?[.166+shift]:[-.26+shift];
      for(const q of ends){
        const height=crown+seedRoof*.6+(q>0?.47:0),u=x+w*q,v=z+d*q*.69;
        const W=w*(family===0?.51:.247),D=d*(family===1?.34:.45);
        add(u,H+.52+height*.5,v,W,height,D,recess);
        add(u,H+.59+height,v,W+.68,.34,D+.67,edge);
        for(let j=-2;j<3;j++)add(u+j*W*.18,H+.5+height*.5,v+D*.5,.35,height,.28,edge);
      }
      // Only the visible landmark blocks receive balconies deep enough to
      // change the silhouette. Other buildings use filtered material detail.
      const pale=abs(x-1018.515)<.2,brick=abs(x-1174.782)<.2;
      if(pale||brick){
        const wall=pale?0xb1aea9:0x916058,soffit=pale?0x5d6260:0x543e3a;
        const bays=brick?[-.396,-.024,.382]:[-.39,.144];
        for(const west of [true,false]){
          const L=west?d:w;
          const place=(u,y,v,a,b,c,t)=>west?add(x-w*.5-v,y,z+u,c,b,a,t):add(x+u,y,z+d*.5+v,a,b,c,t);
          // Continuous stair and service strips flank recessed window bays.
          for(const s of (brick?[-.229,.217]:[-.155,.326])){
            const m=s*L,W=brick?1.89:1.36;
            place(m,H*.788,.71,W,H*.424,1.53,brick?0x483c3c:0x535b60);
            for(const side of [-1,1])place(m+side*W*.58,H*.79,.87,.32,H*.427,1.94,wall);
            for(let k=floor(n*.61);k<n;k++){
              const y=k*H/n;
              place(m,y+.16,1.54,W,.45,.17,wall);
              if((k+floor(m))%3!==0)place(m,y+1.747,1.54,W*.53,1.45,.125,0x36454c);
              place(m,y+.94,1.67,W*.71,.16,.46,edge);
            }
            place(m,H+.81,.89,W+1.42,1.31,1.96,edge);
          }
          for(const [j,off] of bays.entries()){
            const half=L*(j===1?.092:.074),u=off*L;
            const depth=(brick?1.72:1.34)+.14*j;
            place(u,.777*H,.16,half*2,H*.45,.35,soffit);
            for(const side of [-1,1])place(u+side*half,.778*H,.51,.38,H*.45,1.28,wall);
            for(let k=floor(.59*n);k<n;k++){
              const v=k*H/n,noise=sin(k*37.793+j*5.92+u*.747+sin(k*1.531+u));
              const glass=noise<-.48?0x6e7b80:noise>.71?0x545860:0x37434a;
              place(u,v+1.61,.39,half*1.87,2.61,.19,glass);
              place(u,v+.74,depth-.12,half*2,.82,.16,noise>.16?wall:recess);
              if((k+j)%5!==0)place(u,v+1.18,depth-.1,half*2,.106,.24,edge);
              place(u,v+.16,depth*.5,2*half+.26,.24,depth+.16,edge);
              if(noise<-.57){
                // Enclosed balconies read as a second skin at long focal lengths.
                place(u,v+1.695,depth-.31,half*1.962,2.61,.148,0x78898c);
                place(u,v+2.39,depth-.193,half*2,.136,.157,edge);
              }
              if(noise>.21){
                const unit=u+half*(sin(u)>.0?.81:-.81);
                place(unit,v+1.62,depth*.88,.93,.68,.55,0xc4bfb1);
                place(unit,v+1.235,depth*.89,1.08,.113,.65,0x776962);
              }
              if(noise<-.19)place(u-half*.27,v+1.74,.56,.51,2.61,.44,wall);
            }
            place(u,H+.39,.72,2*half+.54,.59,depth*1.3,edge);
            place(u,H-.173,.87,2*half+.37,.212,depth,soffit);
            place(u+half+.368,H*.807,.94,.152,H*.385,.19,0x756f6a);
          }
        }
        // Recessed vent slits, raised parapets, lift overruns and a low roof rail.
        for(const side of [-1,1]){
          const X=x+w*side*.29,Z=z+d*.28*side;
          const top=brick?5.9+side*.39:3.39+side*.69;
          add(X,H+top*.5,Z,w*.238,top,d*.253,wall);
          add(X,H+top+.17,Z,w*.26,.34,d*.269,edge);
          for(let k=0;k<3;k++){
            add(X-w*.12,H+top-.66-.56*k,Z,.19,.31,d*.182,soffit);
            add(X,H+top-.66-.56*k,Z+d*.128,w*.187,.31,.19,soffit);
          }
          add(X+w*.085,H+top+1.22,Z,.16,2.27,.16,soffit);
          add(X,H+top+.488,Z,w*.219,.36,d*.236,wall);
          add(X,H+top+.77,Z,w*.204,.19,d*.224,recess);
          for(let j=-2;j<=2;j++){
            add(X-w*.128,H+top*.53,Z+d*j*.051,.28,top*.79,.223,edge);
            add(X+w*j*.047,H+top*.53,Z+d*.125,.185,top*.79,.246,edge);
          }
          add(x,H+1.23,z+d*.485*side,w,.89,.36,wall);
        }
      }
      if(family===0){
        add(x-w*.27,H+1.09,z,w*.24,1.32,d*.48,edge);
        add(x-w*.27,H+2.17,z,w*.19,.91,d*.37,recess);
      }
    }
  }
  function batch(items,g,m,name){
    const mesh=new T.InstancedMesh(g,m,items.length),v=new T.Object3D(),col=new T.Color();
    items.forEach(([x,y,z,w,h,d,c,theta,lean=0],i)=>{
      v.position.set(x,y,z);v.rotation.set(lean,theta,0,'YXZ');v.scale.set(w,h,d);v.updateMatrix();
      mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,col.set(c));
    });
    mesh.name=name;mesh.receiveShadow=true;mesh.computeBoundingSphere();return mesh;
  }
  // Flared root collars and tiny foliage. Always clear the deck, ramps and water.
  for(const [x,z,h] of grove.roots){
    if(x<448||x>614||z< -392||z> -306||onWater(x,z)||abs(x-546)<3.48&&abs(z+354)<24)continue;
    const radius=h*.043;
    for(let i=0;i<7;i++){
      const a=i*2.4+x,r=radius*(.4+R()*.52);
      footings.push([x+r*sin(a),.12,z+r*cos(a),radius*.91,.58+R()*.32,radius*1.39,0x584537,a,-.39-R()*.53]);
    }
    for(let j=0;j<35;j++){
      const a=j*2.4,zr=R()*2.4+.28,u=x+zr*cos(a),v=z+zr*sin(a);
      if(onWater(u,v)||campusFloor(u,v)>.036||abs(u-546)<2.8&&abs(v+354)<29)continue;
      const h=.17+R()*.22,l=.27+R()*.33;
      tufts.push([u,-.089,v,l,h,l,[0x657432,0x868d41,0x59692f,0x546529][j%4],a]);
    }
  }
  const points=[],index=[];
  for(let j=0;j<8;j++){
    const a=j*2.4,x=Math.sin(a),z=Math.cos(a),l=.04+R()*.26;
    const b=points.length/3;
    points.push(x*l+.035*z,0,z*l-.035*x,x*l-.035*z,0,z*l+.035*x,x*(l+.24),.61+R()*.51,z*(l+.24));
    index.push(b,b+1,b+2);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);g.computeVertexNormals();
  const grass=batch(tufts,g,new T.MeshLambertMaterial({side:T.DoubleSide}),'林下细草');
  const buttress=batch(footings,new T.CylinderGeometry(.13,.5,1,5,1,true),bark,'树根');
  const buildings=batch(trim,geos.box,towerMask,'湖岸眺望 · 远楼收边');
  return {grass,buttress,buildings,fronts14:elevations14(batch)};
}


;

'use strict';
// All resources are prepared by Shore11 on first entry, never by the exhibition.
function lakeLight16(blend,planting=null){
  // Bake a sky-visibility field and two soft penumbras from the existing forks.
  // Each channel stores remaining light. One texel covers 25 cm on the ground.
  const width=planting?1536:1024,height=planting?1024:640,bytes=new Uint8Array(width*height*4);
  const x0=planting?-284:402,z0=planting?-710:-432,res=planting?1:4;
  bytes.fill(255);
  function stamp(x,z,r,channel,weight){
    const u=(x-x0)*res-.5,v=(z-z0)*res-.5,rr=r*res;
    const first=max(0,Math.ceil(u-rr)),last=min(width-1,floor(u+rr));
    const den=1/(rr*rr);
    for(let i=max(0,Math.ceil(v-rr));i<=min(height-1,floor(v+rr));i++){
      let address=(i*width+first)*4+channel;
      const dz=(i-v)*(i-v);
      for(let j=first;j<=last;j++,address+=4){
        const t=1-((j-u)*(j-u)+dz)*den;
        if(t>0)bytes[address]=Math.round(bytes[address]*(1-weight*t*t));
      }
    }
  }
  for(const tree of planting||Branch12.data()){
    stamp(tree.x,tree.z,tree.h*.32,0,.53);
    for(const [,tip] of tree.limbs){
      const [x,y,z]=tip,r=tree.h*.205;
      stamp(x,z,r*1.55,0,.285);
      stamp(x+.71*y/1.22,z-.67*y/1.22,r*1.27,1,.52);
      stamp(x+y/.43,z-.28*y/.43,r*1.56,2,.43);
    }
  }
  const field=new T.DataTexture(bytes,width,height);
  field.generateMipmaps=true;field.minFilter=T.LinearMipmapLinearFilter;
  field.magFilter=T.LinearFilter;field.needsUpdate=true;
  const shared={coverage16:{value:field},zone16:blend,night16:skyVars.uNight,late16:skyVars.uDusk};
  const shadowCode=`
    uniform sampler2D coverage16;
    uniform float late16,night16,zone16;
    vec2 shade16(vec2 p){
      vec3 f=texture2D(coverage16,(p-vec2(${x0}.0,${z0}.0))/vec2(${(width/res).toFixed(4)},${(height/res).toFixed(4)})).rgb;
      return (1.-vec2(f.r,mix(f.g,f.b,late16)))*zone16;
    }
    vec3 under16(vec2 p,float grain){
      vec2 c=shade16(p);
      float shade=clamp(.43*c.x+c.y*(.68+grain*.27)*(1.-night16),0.,1.);
      return mix(vec3(1.),vec3(.46,.54,.65),shade*${planting?'.70':'1.'});
    }`;
  function ground(s){
    Object.assign(s.uniforms,shared);
    s.fragmentShader=shadowCode+'\n'+s.fragmentShader;
  }

  // Keep light objects shared with the existing day/night controller. Restore
  // them after the lake and its reflection have both consumed this frame.
  const lamp=new T.Color(),air=new T.Color(),up=new T.Color(),down=new T.Color();
  const key=[0xfff4e4,0xffbc7b,0xb8ceff].map(c=>new T.Color(c));
  const hemi=[0xdaebff,0xe8d5ea,0xc8dcff].map(c=>new T.Color(c));
  const bounce=[0xbcb9a0,0xa69bb1,0x8e95b4].map(c=>new T.Color(c));
  const haze=[0xbecedf,0xe7bda1,0x304767].map(c=>new T.Color(c));
  let pending=false,fog=0,sh=0,fill=0;
  function restore(){
    if(!pending)return;
    pending=false;sun.intensity=sh;ambient.intensity=fill;
    sun.color.copy(lamp);ambient.color.copy(up);ambient.groundColor.copy(down);
    scene.fog.color.copy(air);scene.fog.density=fog;
  }
  function light(){
    const k=evening===2?2:evening>.5?1:0,t=blend.value;
    sh=sun.intensity;fill=ambient.intensity;fog=scene.fog.density;
    lamp.copy(sun.color);up.copy(ambient.color);down.copy(ambient.groundColor);air.copy(scene.fog.color);
    pending=true;
    ambient.color.lerp(hemi[k],t);ambient.groundColor.lerp(bounce[k],t);
    sun.color.lerp(key[k],t);scene.fog.color.lerp(haze[k],t);
    scene.fog.density*=mix(1,k===0?.82:k===1?.88:.94,t);
    ambient.intensity*=mix(1,k===0?.75:k===1?.91:1.13,t);
    sun.intensity*=mix(1,k===0?1.36:k===1?1.18:1.12,t);
  }

  function stone(s){
    // Only change diffuse transport. The original arch profile and joints
    // still come from the same geometry and granite shader as the campus.
    Object.assign(s.uniforms,shared);
    s.fragmentShader='uniform float late16,night16,zone16;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float crown16=block.y-3.26+.0077*block.z*block.z;
      float underside=(1.-smoothstep(-.52,-.09,crown16))*(1.-smoothstep(2.07,2.94,abs(block.x)));
      vec3 daylight=vec3(.054,.067,.035)*(1.-late16);
      vec3 evening=vec3(.038,.021,.014)*(late16-night16);
      float bounce=1.-smoothstep(.3,3.54,block.y);
      outgoingLight+=zone16*diffuseColor.rgb*((daylight+evening)*(.53+.47*bounce)*(.42+1.81*underside)
          +night16*vec3(.024,.029,.043)*(.46+.54*max(faceDir.y,0.)));
      outgoingLight*=1.+zone16*.092*smoothstep(.11,.96,crown16)*(1.-night16);
      #include <opaque_fragment>`);
  }
  function finish(f){
    f.uniforms={...finishVars,night16:skyVars.uNight,zone16:blend};
    // Use the same colour/depth targets. Reuse the diagonal taps for highlight
    // roll-off and edge definition rather than running a second blur pass.
    let s=f.fragmentShader;
    if(!studioQuality)s=s.replace('i<12;i++','i<5;i++')
        .replace('(float(i)+.58)/12.', '(float(i)+.58)/5.').replace('sum*0.24','sum*.554');
    s=s.slice(0,s.indexOf('    void main(){'))+`
    uniform float night16,zone16;
    void main(){
      vec3 raw=texture2D(screen,v).rgb;
      vec3 pos=viewPoint(v);
      float z=-pos.z;
      float day=1.-late;
      float sunset=late-night16;
      vec2 q=texel*vec2(1.,-1.);
      vec3 nearAvg=.25*(texture2D(screen,v+texel).rgb+texture2D(screen,v-texel).rgb+
                         texture2D(screen,v+q).rgb+texture2D(screen,v-q).rgb);
      float luma=dot(raw,vec3(.23,.69,.08));
      float sky=step(1410.,z);
      // Air scatter in the first 200 m, separate from the skyline's baked haze.
      float distance16=smoothstep(28.,215.,z)*(1.-sky);
      vec3 col=raw*ambientContact(pos);
      col+=max(nearAvg-.65,0.)*(.07+.11*night16);
      float leaf=smoothstep(.007,.087,raw.g-max(raw.r,raw.b));
      float bright=smoothstep(.012,.28,luma);
      col*=mix(vec3(.958,1.012,1.104),vec3(1.117,1.098,1.049),bright)*day+
           vec3(1.054,1.002,1.069)*sunset+vec3(1.17,1.17,1.09)*night16;
      col*=mix(vec3(1.),mix(vec3(.964,.986,.917),vec3(1.27,1.156,.82),bright),leaf*day);
      col=mix(col,vec3(dot(col,vec3(.23,.69,.08))),(.059+.13*smoothstep(.154,.39,luma))*leaf+.062*distance16);
      vec3 mist=mix(vec3(.45,.555,.675),vec3(.72,.453,.31),late);
      col=mix(col,mist,(.040*day+.038*sunset)*distance16);
      // Cool open shade, warm sun, a soft shoulder for white granite.
      col=pow(max(col,vec3(0.)),vec3(.48+.019*day-.023*night16));
      col=col*(1.163+.053*day)-(.074+.025*day-.024*night16);
      vec3 knee=max(col-.825,0.);
      col-=knee*knee/(knee+.192);
      col+=clamp(.086*(raw-nearAvg),-.027,.027);
      col=vec3(.023,.029,.035)+col*(1.038-.042*col);
      vec2 p=v*2.-1.;
      col*=1.-(.052+film*.046)*dot(p,p)*.72;
      col+=.006*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
      gl_FragColor=vec4(col,1.);
    }`;
    f.fragmentShader=s;
    return f;
  }
  function sky16(m){
    m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
      float band=1.-smoothstep(.03,.64,max(0.,d.y));
      vec3 scatter=vec3(.731,.822,.93);
      c=mix(c,scatter,(1.-weather)*(.079+.254*band));
      c=mix(c,c*vec3(1.075,.968,.976),weather*(1.-uNight)*band);
      gl_FragColor=vec4(c,1.);`);
  }
  return {shared,shadowCode,ground,light,restore,finish,sky16,stone};
}


;

'use strict';
// Share Lake10's original surface geometry, bank distances, mirror and clock.
// This material is installed on the campus pond only while Shore11 is active.
function water16(surface,light,mirrorBuffer,area=null){
  const m=new T.ShaderMaterial({
    uniforms:{near17:finishVars.near17,...surface.uniforms,...light.shared,...(area?{bank:{value:area.map},bounds16:{value:area.bounds},pool16:{value:area.pool}}:{}),zMirror16:{value:mirrorBuffer.depthTexture}},
    vertexShader:'varying vec4 oldEye16;\n'+surface.vertexShader.replace('old13=projection13',`
      oldEye16=projection13*vec4(cameraPosition.x,.204-cameraPosition.y,cameraPosition.z,1.);
      old13=projection13`),
    fragmentShader:light.shadowCode+`
    varying vec3 wp;
    varying vec4 old13,oldEye16;
    uniform sampler2D zMirror16;
    uniform bool history13;
    uniform mat4 projectionMatrix;
    ${area?'uniform vec4 bounds16;uniform float pool16;uniform vec3 fogColor16;uniform float fogAmount16;':'const float pool16=0.;'}
    uniform sampler2D mirrorMap,bank,windNoise;
    uniform vec2 screenRes;
    uniform vec3 sunDir;
    uniform float anim,near17;
    void main(){
      vec3 eye=cameraPosition-wp;
      float d=length(eye);
      vec3 view=eye/max(d,.001);
      vec2 p=wp.xz;
      vec2 edge=texture2D(bank,${area?'(p-bounds16.xy)/bounds16.zw':'(p-vec2(424.,-404.))/vec2(192.,128.)'}).rg;
      vec2 trees=shade16(p);
      float openWater=smoothstep(.018,.64,edge.x);
      float current=anim*.018;
      // Independent, fixed world-space wave directions. The texture footprint
      // is clamped at glancing angles so the lake doesn't become a flat mirror.
      vec2 a=mat2(.91,.4146,-.4146,.91)*p;
      vec2 b=mat2(.663,-.7486,.7486,.663)*p;
      float footprint=max(.001,d*2./(screenRes.y*projectionMatrix[1][1]));
      float lod=max(0.,log2(footprint*18.));
      vec4 pool=texture2D(windNoise,p*.00029+current*vec2(.016,.012));
      vec2 fronts=textureLod(windNoise,a*vec2(.0029,.013)+vec2(.23,.33)*current,lod*.39).rg-.5;
      vec2 wind=textureLod(windNoise,b*vec2(.009,.039)+vec2(-.63,.59)*current,lod*.64).ba-.5;
      vec2 capillary=textureLod(windNoise,a*vec2(.027,.114)+vec2(.43,-1.7)*current,lod+.24).rg-.5;
      float shelter=1.-.4*trees.x-.29*edge.y;
      float gust=(1.-.55*pool16)*(.51+.96*pool.g)*shelter*(.54+.46*openWater);
      vec2 slope=(.66*fronts+1.12*wind+.97*capillary)*gust;
      vec2 uv=gl_FragCoord.xy/screenRes;
      vec2 source=vec2(1.-uv.x,uv.y);
      if(history13){
        // Project the reflected ray into the last mirror. Its depth estimates
        // the displacement of near objects, while the sky rotates at infinity.
        vec2 dir=old13.xy/max(.0001,old13.w);
        vec2 rotated=.5+.5*dir;
        float z=textureLod(zMirror16,rotated,0.).r;
        float inv=(1450.-z*(1450.-near17))/(near17*1450.);
        inv=min(inv,1./max(.25,old13.w));
        vec2 delta=.5*(oldEye16.xy-oldEye16.w*dir)*inv;
        source=rotated+clamp(delta,vec2(-.014),vec2(.014));
      }
      float scale=mix(.87,1.18,smoothstep(.045,.26,view.y));
      vec2 warp=vec2(.0047,.037)*slope*scale;
      vec2 sampleAt=clamp(source+warp,.001,.999);
      float blur=(.004+.010*gust)*scale;
      vec2 radius=vec2(.0015*wind.x,blur);
      vec3 image=texture2D(mirrorMap,sampleAt).rgb*.46+
          (texture2D(mirrorMap,sampleAt-radius).rgb+texture2D(mirrorMap,sampleAt+radius).rgb)*.27;
      // Broad olive subsurface light, darker sheltered edges and arch shadow.
      float shadow=mix(1.,.31,trees.y)*(1.-.44*trees.x)*(1.-.81*edge.y);
      shadow*=.51+.49*smoothstep(.002,.22,edge.x);
      float sediment=.55*pool.r+.29*pool.b+.16*pool.a;
      vec3 deep=mix(vec3(.113,.124,.017),vec3(.219,.223,.045),sediment);
      vec3 body=mix(vec3(.111,.101,.046),deep,openWater);
      body=mix(body,mix(vec3(.092,.241,.229),vec3(.027,.173,.212),openWater),pool16);
      body=mix(body,mix(vec3(.077,.065,.029),vec3(.037,.093,.114),pool16),late16);
      body=mix(body,vec3(.008,.011,.017),night16);
      float graze=1.-clamp(view.y+.074*slope.y,0.,1.);
      float fresnel=.118+.581*graze*graze*graze*graze;
      ${area?`
        // Beyond the reflection budget fade to skylight, including aerial views.
        vec3 ambient16=mix(vec3(.31,.43,.51),vec3(.66,.37,.245),late16)*(1.-.95*night16);
        image=mix(image,ambient16,smoothstep(96.,170.,d));
      `:''}
      float light=dot(image,vec3(.24,.67,.09));
      float sky=smoothstep(.19,.66,light);
      vec3 reflected=mix(image*vec3(.829,.848,.592),image*vec3(1.,.994,.925),sky);
      // Deep-water sky reflection increases at low viewing angles. Avoid
      // boosting the much darker, sheltered green returned by the banks.
      reflected*=1.+(1.-late16)*sky*(.30+.39*graze);
      float glint=1.+(.127+.31*sky)*slope.y;
      float clarity=mix(.71,1.045,smoothstep(.012,.24,light));
      vec3 result=body*shadow*(1.-.67*fresnel)*clarity+reflected*fresnel*glint;
      vec3 n=normalize(vec3(slope.x*.142,1.,slope.y*.119));
      vec3 h=normalize(sunDir+view);
      float spec=pow(max(0.,dot(n,h)),204.);
      result+=shadow*mix(vec3(.98,.897,.696),vec3(1.,.576,.29),late16)*spec*(1.-night16);
      result*=1.+.089*slope.x;
      ${area?`
        float fogDepth16=gl_FragCoord.w>0.?fogAmount16/gl_FragCoord.w:0.;
        result=mix(result,fogColor16,1.-exp(-fogDepth16*fogDepth16));
      `:''}
      gl_FragColor=vec4(result,1.);
    }`
  });
  m.name='湖岸 · 风纹与岸影';
  return m;
}

// Clip the shore outlines against the main camera including the near plane.
// Use a conservative rectangle for concave bays and retain margins for
// ripple displacement, reflection reprojection and filtering.
function reflectionBounds16(){
  const polygons=geo.water.map(poly=>poly.map(([x,z])=>new V(x,.102,z)));
  const work=[[],[]],pt=new V();
  function next(row,n){
    return row[n]||(row[n]=new V());
  }
  return (clip,target)=>{
    let l=1,r=0,b=1,t=0;
    for(const poly of polygons){
      let count=poly.length,input=poly,pass=0;
      for(const plane of clip.planes){
        if(!count)break;
        const output=work[pass];pass=1-pass;
        let prev=input[count-1],dp=plane.distanceToPoint(prev),n=0;
        for(let j=0;j<count;j++){
          const cur=input[j],dc=plane.distanceToPoint(cur);
          if((dp<0)!==(dc<0))next(output,n++).lerpVectors(prev,cur,dp/(dp-dc));
          if(dc>=0)next(output,n++).copy(cur);
          prev=cur;dp=dc;
        }
        input=output;count=n;
      }
      for(let j=0;j<count;j++){
        pt.copy(input[j]).project(camera);
        const x=.5-.5*pt.x,y=.5+.5*pt.y;
        l=min(l,x);r=max(r,x);b=min(b,y);t=max(t,y);
      }
    }
    if(r<=l||t<=b)return false;
    const left=floor(clamp(l-.055)*target.width),bottom=floor(clamp(b-.126)*target.height);
    const right=Math.ceil(clamp(r+.055)*target.width),top=Math.ceil(clamp(t+.126)*target.height);
    target.scissor.set(left,bottom,right-left,top-bottom);
    return true;
  };
}


;

'use strict';
const Grounds17=(()=>{
  const stats={nets:0,walk:0,slabs:0,raised:0,offset:0};
  const ways=[];
  for(const row of Site17.paths)for(let i=1;i<row.length;i++)ways.push([...row[i-1],...row[i]]);
  function reserved(x,z){
    if(x<280||x>830||z< -320||z>115)return false;
    return ways.some(([a,b,u,v])=>{
      const dx=u-a,dz=v-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
      return (x-a-dx*t)**2+(z-b-dz*t)**2<2.24**2;
    });
  }
  function pave(){
    const edge=0x938b79;
    const caps=new Set();
    for(const [x,z,X,Z] of ways){
      const narrow=x===X&&(x===420||x===537.6||x===297.55);
      const w=narrow?1.88:x>600?2.36:2.65,y=x>600?.145:.124;
      const a=Math.atan2(X-x,Z-z),L=hypot(X-x,Z-z),paver=x>600?0xc1977e:0xc9bda5;
      path(x,z,X,Z,w+.22,edge,y-.012,.145);
      path(x,z,X,Z,w,paver,y,.063);
      for(const [u,v] of [[x,z],[X,Z]]){
        const k=u+","+v;if(caps.has(k))continue;caps.add(k);
        disk(u,y-.061,v,w*.5+.11,.081,edge);
        disk(u,y-.032,v,w*.5+.004,.054,paver);
      }
      for(let t=1.62;t<L-1;t+=1.62){
        box(x+t*sin(a),y+.003,z+t*cos(a),w,.006,.025,0x958c79,a,mat,false);
      }
      avenues.push([x,z,X,Z,w]);stats.walk+=L;
    }
    const curve=Site17.road;
    for(let j=1;j<curve.length-1;j++){
      const [x,z]=curve[j];
      disk(x,.013,z,4.75,.064,0xd5cfbf);disk(x,.031,z,3.01,.056,0x999b9e,3.01,asphalt);
    }
    for(let j=1;j<curve.length;j++){
      const [x,z]=curve[j-1],[u,v]=curve[j],a=Math.atan2(u-x,v-z),l=hypot(u-x,v-z);
      for(const s of sides)for(let t=2.95;t<l-2.95;t+=1.2){
        const px=x+sin(a)*t+s*3.13*cos(a),pz=z+cos(a)*t-s*3.13*sin(a);
        if(!reserved(px,pz))box(px,.081,pz,.213,.104,1.177,0xb9b09e,a,mat,false);
      }
    }
    for(const z of [39,-38])for(let j=-4;j<=4;j++)
      box(415.1+j*.735,.151,z,.397,.008,2.19,0xe3dfcf,0,mat,false);
  }
  function seat(x,z,a=0){
    const pt=(u,v)=>[x+u*cos(a)+v*sin(a),z+v*cos(a)-u*sin(a)];
    function plank(u,y,v,w,h,d,c){const [X,Z]=pt(u,v);box(X,y,Z,w,h,d,c,a)}
    for(const s of sides){
      plank(.79*s,.298,0,.091,.46,.48,0x404942);
      plank(.79*s,.721,-.243,.08,.64,.071,0x404942);
    }
    for(let j=-2;j<=2;j++)plank(0,.54,j*.112,2.12,.058,.10,0x966543);
    for(let j=0;j<3;j++)plank(0,.732+j*.123,-.197,2.12,.107,.055,0xa87750);
    wall(x,z,abs(cos(a))*2.1+abs(sin(a))*.57,abs(sin(a))*2.1+abs(cos(a))*.57);
    shade(x,z,2.71,1.65,.45,.164);
  }
  function entry(x,z,a){
    const C=cos(a),S=sin(a),trim=0x695b4b,beam=0xe0d7c3;
    function add(u,y,v,w,h,d,c,m=mat){
      const X=x+C*u+S*v,Z=z-S*u+C*v;
      box(X,y,Z,w,h,d,c,a,m);
      return [X,Z];
    }
    add(0,.063,1.86,6.57,.162,3.72,0xb1a895);
    add(0,.137,1.88,6.39,.055,3.61,0xd7cdbb);
    add(0,1.67,.085,4.03,3.15,.128,0x35494b,glass);
    for(let j=-2;j<=2;j++)add(.986*j,1.72,.18,.076,3.15,.108,trim);
    for(const y of [.29,2.61,3.14])add(0,y,.184,4.09,.104,.107,trim);
    for(const s of sides){
      add(.145*s,1.24,.285,.045,.63,.054,0xcfc5b4);
      const [X,Z]=add(2.61*s,1.781,2.93,.242,3.34,.246,beam);
      add(2.61*s,.38,2.93,.341,.481,.349,trim);wall(X,Z,.33,.33);
    }
    add(0,3.51,1.61,6.43,.24,3.7,beam);
    add(0,3.69,1.61,6.54,.126,3.8,trim);
    for(let j=-5;j<=5;j++)add(j*.578,3.34,1.72,.093,.123,3.41,0x936e51);
    add(0,3.25,3.31,6.12,.147,.178,trim);
  }
  function buildings(){
    entry(313.84,57,PI/2);entry(380.54,92.1,PI/2);entry(767,-257.17,.123);
    box(316.27,.46,24.7,34.13,.85,.228,0x998467);
    box(314.8,.067,26.44,18.61,.158,3.52,0xc6b49a);
    box(314.8,3.32,26.34,18.59,.183,3.54,0xe0c99e);
    box(314.8,3.492,26.34,18.82,.188,3.77,0x8d624a);
    for(let j=0;j<=6;j++){
      const x=306.1+j*2.9;
      box(x,1.66,27.63,.22,3.22,.23,0xe9d7b5);wall(x,27.63,.225,.25);
      box(x,3.143,26.24,.167,.216,3.46,0x996a52);
    }
    for(const x of [301,314,330.6]){
      beam([x,.178,24.964],[x,10.41,24.964],.131,0x817c6e);
      for(let j=1;j<=5;j++)disk(x,j*1.827,24.964,.097,.067,0x5b554b);
    }
    for(const b of [[307.52,25.47],[316.25,25.47],[322.1,25.47],[342,36.89],[374,36.89],[383,41.3,PI],[361.7,17.26],[394.3,59,-PI/2],[717,-239.1,PI+.39],[786,-245.59,PI]])seat(...b);
  }
  // Fences and goal nets share a single instanced shader with distance filtering.
  function wire(){
    const m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false});
    m.customProgramCacheKey=()=> 'woven17';
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 net17;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n net17=uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*8.5;');
      s.fragmentShader='varying vec2 net17;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 q=abs(fract(net17+.5)-.5),f=max(fwidth(net17),vec2(.001));
        vec2 weave=(1.-smoothstep(vec2(.019),.027+f*.59,q))*min(vec2(1.),.074/f);
        float density=mix(max(weave.x,weave.y),.092,smoothstep(.42,1.,max(f.x,f.y)));
        diffuseColor.a*=min(1.,density*1.23);
        #include <opaque_fragment>`);
    };
    return m;
  }
  function fields(){
    const m=wire(),frame=0x245347;
    for(const line of Site17.gates)for(let j=1;j<line.length;j++){
      const [x,z]=line[j-1],[X,Z]=line[j],L=hypot(X-x,Z-z),n=Math.ceil(L/3.49),h=x>600?3.93:3.24;
      for(let k=0;k<=n;k++)disk(mix(x,X,k/n),h/2+.112,mix(z,Z,k/n),.058,h+.17,frame);
      for(const y of [.26,h+.13])beam([x,y,z],[X,y,Z],.084,frame);
      instance('tile',(x+X)/2,h/2+.131,(z+Z)/2,L,h,1,0x284d40,0,Math.atan2(z-Z,X-x),0,m,false);
      wall((x+X)/2,(z+Z)/2,abs(x-X)+.1,abs(z-Z)+.1);
    }
    function goal(x,z,w,h,d,a){
      const C=cos(a),S=sin(a),c=0xe7e7d6;
      const pt=(u,y,v)=>[x+u*C+v*S,y+.163,z-u*S+v*C];
      const sheet=(u,y,v,width,height,rx,ry)=>instance('tile',...pt(u,y,v),width,height,1,c,rx,ry,0,m,false);
      sheet(0,h/2,d,w,h,0,a);sheet(0,h,d/2,w,d,PI/2,a);
      for(const s of sides){
        sheet(w*s/2,h/2,d/2,d,h,0,a+PI/2);
        beam(pt(w*s/2,0,d),pt(w*s/2,h,d),.043,c);
        beam(pt(w*s/2,h,0),pt(w*s/2,h,d),.044,c);
      }
      beam(pt(-w/2,h,d),pt(w/2,h,d),.039,c);stats.nets++;
    }
    for(const s of sides){
      goal(478,39+s*52,7.32,2.44,1.67,s<0?PI:0);
      for(const z of [16,62])goal(478+s*36.4,z,5,2,1.24,s*PI/2);
    }
    for(const z of [7,44,69])goal(531.25,z,5,2,1.24,z===7?0:PI);
  }
  function build(){
    // Parking placement uses the original footprints. Upgrade only after all lots are laid out.
    for(const c of Garage.cars){
      const s=Garage.shape(c);
      c.wall.splice(0,c.wall.length,...s);c.wall.parked=c;
    }
    const saved=seed;seed=201217;
    pave();buildings();fields();
    for(const [x,z,h] of [[699,-246,11],[710,-248,13],[723,-254,12],[727,-238,10],[743,-237,13],[755,-241,10],[774,-252,11],[785,-253,13],[805,-243,11]])
      if(!reserved(x,z)&&!inHouse(x,z,1)&&!onWater(x,z))tree(x,z,h,0,false,true,true);
    seed=saved;
  }
  // Resolve local ties only. Use four separating axes, including rotated sidewalks.
  function stabilise(){
    const slabs=[],cells=new Map();
    function apart(p,q,dx,dz){
      const c=abs(p.u*q.u+p.v*q.v),s=abs(p.u*q.v-p.v*q.u);
      return abs(dx*p.u+dz*p.v)>=p.w+q.w*c+q.d*s-.004||
             abs(dz*p.u-dx*p.v)>=p.d+q.d*c+q.w*s-.004;
    }
    for(const {items,type} of groups.values()){
      if(type!=='box'&&type!=='cyl')continue;
      for(const item of items){
        const m=item[0].elements,y=m[13]+m[5]*.5;
        if(item.car||y<-.025||y>.251||m[5]>.33||m[5]<0||abs(m[1])+abs(m[9])>.0003)continue;
        const w=.5*hypot(m[0],m[2]),d=.5*hypot(m[8],m[10]);
        if(w*d<.026||min(w,d)<.009)continue;
        const x=m[12],z=m[14],u=m[0]/(2*w),v=m[2]/(2*w),a=abs(u)*w+abs(v)*d,b=abs(u)*d+abs(v)*w;
        slabs.push({x,z,w,d,u,v,m,y,a,b});
      }
    }
    slabs.sort((a,b)=>a.y-b.y||b.w*b.d-a.w*a.d);
    stats.slabs=slabs.length;
    for(const p of slabs){
      let top=p.y;
      for(let i=floor((p.x-p.a)/8);i<=floor((p.x+p.a)/8);i++)
        for(let j=floor((p.z-p.b)/8);j<=floor((p.z+p.b)/8);j++){
          const k=i*2048+j;
          if(!cells.has(k))cells.set(k,[]);
          const bin=cells.get(k);
          for(let s=bin.length-1;s>=0;s--){
            const q=bin[s];if(p.y-q.y>.028)break;
            if(q.top+.0032<=top)continue;
            const dx=p.x-q.x,dz=p.z-q.z;
            if(!apart(p,q,dx,dz)&&!apart(q,p,dx,dz))top=q.top+.0032;
          }
          bin.push(p);
        }
      const move=min(.024,top-p.y);p.top=p.y+move;
      if(move>.00001){p.m[13]+=move;stats.raised++;stats.offset=max(stats.offset,move)}
    }
  }
  return {build,stabilise,reserved,stats};
})();


;

'use strict';
// Existing trees keep their own trunks, distant foliage, wind phase and ground shadow.
// Only nearby terminal branches enter the shared leaf geometry.
const Grove17=(()=>{
  const hash=(x,z)=>floor(x/24)*1024+floor(z/24),cells=new Map(),stats={trees:0,buds:0};
  const visible=new Array(1536),obj=new T.Object3D(),clip=new T.Frustum(),view=new T.Matrix4();
  let inner=null;
  function prepare(trees){
    const frac=x=>x-floor(x);
    for(const t of trees){
      if(t.flowering||t.h<4||t.limbs.length<2)continue;
      stats.trees++;
      for(const [j,[,[x,y,z]]] of t.limbs.entries()){
        const p=new V(x,y,z),key=hash(x,z);
        if(!cells.has(key))cells.set(key,[]);
        const r=clamp(t.h*.169,1.04,3.2),hue=frac(sin(x+z*5)*673.1);
        const sun=clamp(.38+.27*(x<t.x)+.16*(z>t.z)+.12*hue);
        obj.position.copy(p);obj.rotation.set(hue-.5,j*2.4+x,.47*sin(z),'YXZ');
        obj.scale.set(r*(.91+.28*hue),r*.87,r);obj.updateMatrix();
        const tone=new Float32Array([clamp(y/t.h*.92,.38,.95),sun,hue]);
        cells.get(key).push({p,matrix:new Float32Array(obj.matrix.elements),sphere:new T.Sphere(p,r*1.68),tone});
        stats.buds++;
      }
    }
    inner=heart15(visible,stats,true);visible.length=0;
    for(const o of inner.groups){o.count=0;o.visible=false;scene.add(o)}
  }
  function hide(){if(inner)for(const o of inner.groups)o.visible=false}
  function update(on){
    if(!inner)return;
    if(!on||camera.position.y>75){hide();return}
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const eye=camera.position,k=hash(eye.x,eye.z);
    visible.length=0;
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const list=cells.get(k+1024*i+j);
      if(!list)continue;
      for(const b of list){
        if(visible.length<1536&&b.p.distanceToSquared(eye)<64*64&&clip.intersectsSphere(b.sphere))visible.push(b);
      }
    }
    inner.update(clip,eye,clamp(camera.fov/53,.74,1));
    stats.draw=inner.groups.map(o=>o.count);
  }
  function mirror(render){
    if(!inner)return render();
    const prev=inner.groups.map(o=>o.visible);hide();
    try{return render()}finally{inner.groups.forEach((o,i)=>o.visible=prev[i])}
  }
  return {prepare,update,mirror,stats};
})();


;

'use strict';
// Shared atmosphere for the main campus. Keep the exhibition world and the
// bridge's higher-resolution field separate from the campus lighting state.
const Campus16=(()=>{
  const planting=[],surfaces=[],water=[],boxes=[],hidden=[],low=[],zone={value:1};
  const clip=new T.Frustum(),matrix=new T.Matrix4();
  let active=false,lighting,finishMat16,localTarget,trees=0,order;
  let enhanced=false,prepared=false;
  try{enhanced=localStorage.getItem('shipai-light17')==='full'}catch{}
  function toggle(){
    enhanced=!enhanced;
    try{localStorage.setItem('shipai-light17',enhanced?'full':'classic')}catch{}
  }
  function plant(x,z,h,imported=0){
    const row={x,z,h,limbs:[]};
    if(imported)row.limbs.push([null,[x,h*.78,z]]);
    planting.push(row);
    return row;
  }
  function distanceMap(poly){
    const xs=poly.map(q=>q[0]),zs=poly.map(q=>q[1]);
    const x0=min(...xs)-1,z0=min(...zs)-1,sx=max(...xs)+1-x0,sz=max(...zs)+1-z0;
    const pool=poly.length===5?1:0,field=pool?64:256,values=new Uint8Array(field*field*4);
    for(let k=0;k<field*field;k++){
      const x=x0+sx*((k%field)+.5)/field,z=z0+sz*(floor(k/field)+.5)/field;
      let best=64;
      for(let j=1;j<poly.length;j++){
        const [a,b]=poly[j-1],u=poly[j][0]-a,v=poly[j][1]-b;
        const t=clamp(((x-a)*u+(z-b)*v)/max(.00001,u*u+v*v));
        best=min(best,(x-a-t*u)**2+(z-b-t*v)**2);
      }
      values[4*k]=Math.round(255*sqrt(best)/8);values[4*k+3]=255;
    }
    const map=new T.DataTexture(values,field,field);
    map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return {map,pool,bounds:new T.Vector4(x0,z0,sx,sz)};
  }
  function paint(m,tag,hook){
    const copy=m.clone();
    copy.customProgramCacheKey=()=>tag;
    copy.onBeforeCompile=(s,r)=>{m.onBeforeCompile(s,r);hook(s)};
    return copy;
  }
  function outdoor(m,tag){
    return paint(m,'campus-ground-'+tag,s=>{
      lighting.ground(s);
      s.vertexShader='varying vec3 contact16;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 pos16=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pos16=instanceMatrix*pos16;
        #endif
        contact16=(modelMatrix*pos16).xyz;
        #include <project_vertex>`);
      s.fragmentShader='varying vec3 contact16;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(contact16.y<2.1){
          vec3 tint16=under16(contact16.xz,0.);
          outgoingLight*=mix(tint16,vec3(1.),smoothstep(.17,2.1,contact16.y));
        }
        #include <opaque_fragment>`);
    });
  }
  function front(s){
    lighting.ground(s);
    s.fragmentShader=room15+s.fragmentShader.replace('#include <opaque_fragment>',`
      // Recess only windows tagged by the original author. Preserve sign faces
      // and the original planar reflections on ground-floor doors.
      if((kind==2||kind==9||kind==10)&&wp.y>4.6&&abs(wn.y)<.22&&bay.z>.00001){
        vec2 key16=floor(vec2(dot(wp.xz,vec2(norm.z,-norm.x))/2.65,wp.y/3.45));
        vec3 eye16=-dir;
        vec3 ray16=vec3(dot(eye16.xz,vec2(norm.z,-norm.x)),eye16.y,abs(dot(eye16,norm)));
        vec2 dim16=vec2(2.65,2.15);
        vec3 interior16=interior15(fract(bay.xy)*dim16,dim16,ray16,key16,weather,uNight,.074);
        outgoingLight=mix(outgoingLight,interior16,.146*(1.-.68*uNight));
      }
      if(wp.y<3.6){
        outgoingLight*=mix(under16(wp.xz,0.),vec3(1.),.24+.76*smoothstep(.03,3.6,wp.y));
      }
      #include <opaque_fragment>`);
  }
  function foliage(s){
    s.uniforms.direct16=skyVars.uSun;
    s.vertexShader='uniform vec3 direct16;varying float crown16;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 axis16=normalize(instanceMatrix[1].xyz);
      vec3 radial16=normalize(instanceMatrix[0].xyz)*position.x+axis16*position.y;
      crown16=clamp(.90+.36*radial16.y+.41*dot(radial16,direct16),.54,1.38);`);
    s.fragmentShader='varying float crown16;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=mix(vec3(.68,.8,.94),vec3(1.23,1.16,.84),smoothstep(.55,1.31,crown16));
      #include <opaque_fragment>`);
  }
  function prepare(){
    prepared=true;trees=planting.length;Grove17.prepare(planting);
    lighting=lakeLight16(zone,planting);planting.length=0;
    finishMat16=lighting.finish(finishMat.clone());order=sky.renderOrder;
    const backdrop=sky.material.clone();backdrop.uniforms=sky.material.uniforms;
    backdrop.vertexShader=backdrop.vertexShader.replace(/}\s*$/,'gl_Position.z=gl_Position.w;}');
    lighting.sky16(backdrop);
    surfaces.push([sky,sky.material,backdrop]);
    const shaders=new Map([[grassMat,outdoor(grassMat,'grass')],[asphalt,outdoor(asphalt,'street')],
      [mat,outdoor(mat,'paving')],[vertex,paint(vertex,'campus-windows-16',front)],
      [sprays[0],paint(sprays[0],'campus-leaves-16',foliage)]]);
    const fixed=new Set([...sceneryBands.map(i=>i.mesh),...detailChunks.map(i=>i.mesh)]);
    const identity=new T.Matrix4();
    for(const o of scene.children){
      if(!o.isMesh)continue;
      const m=o.material;
      if(shaders.has(m))surfaces.push([o,m,shaders.get(m)]);
      if(!studioQuality&&fixed.has(o)&&!o.matrixAutoUpdate&&o.matrix.equals(identity)){
        if(o.isInstancedMesh&&!o.boundingBox)o.computeBoundingBox();
        if(!o.isInstancedMesh&&!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        const b=o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox;
        boxes.push([o,b.clone().expandByScalar(m===sprays[0]?4:2)]);
      }
    }
    const w=studioQuality?720:608,h=studioQuality?405:342;
    localTarget=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h)});
    localTarget.crop16=reflectionBounds16();
    const source=pools.children.find(o=>o.material.uniforms.history13).material;
    for(const [i,o] of pools.children.entries()){
      if(!geo.water[i])continue;
      const layer=water16(source,lighting,localTarget,distanceMap(geo.water[i]));
      layer.uniforms.fogColor16={value:scene.fog.color};
      layer.uniforms.fogAmount16={value:scene.fog.density};
      const b=new T.Box3().setFromObject(o).expandByScalar(.25);
      water.push(b);surfaces.push([o,o.material,layer]);
    }
  }
  function update(now){
    if(now&&!prepared)prepare();
    Grove17.update(now);
    now=now&&enhanced;
    if(now!==active){
      lighting.restore();active=now;
      for(const [o,base,improved] of surfaces)o.material=active?improved:base;
      lakeTarget=active?localTarget:campusLakeTarget;
      waterVars.mirrorMap.value=lakeTarget.texture;
      sky.renderOrder=active?1000:order;
      lakeStamp=-10;shadowCenter.x=1e6;
    }
    if(active){
      camera.updateMatrixWorld();
      clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }
  }
  function waterInView(){
    return active&&water.some(b=>b.distanceToPoint(camera.position)<176&&clip.intersectsBox(b));
  }
  function mirror(render){
    if(!active)return Grove17.mirror(render);
    if(!localTarget.crop16(clip,localTarget)){lakeStamp=-10;return}
    const pending=renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate=false;
    localTarget.scissorTest=true;
    // Use the existing opaque size bands only in the blurred secondary view.
    for(const {mesh,box,sizes} of sceneryBands)if(mesh.visible&&mesh.count&&mesh.material!==sprays[1]){
      const d=box.distanceToPoint(camera.position)*clamp(camera.fov/55,.32,1.3);
      const n=min(mesh.count,sizes[d>90?3:d>38?2:1]);
      if(n<mesh.count){low.push(mesh,mesh.count);mesh.count=n}
    }
    try{return Grove17.mirror(render)}
    finally{
      while(low.length){const n=low.pop();low.pop().count=n}
      renderer.shadowMap.needsUpdate=pending;
      localTarget.scissorTest=false;localTarget.scissor.set(0,0,localTarget.width,localTarget.height);
    }
  }
  function finish(){
    if(!active)return renderFinish();
    const quad=presentation.children[0],base=quad.material;
    quad.material=finishMat16;
    if(!renderer.shadowMap.needsUpdate)for(const [o,b] of boxes){
      if(o.visible&&!clip.intersectsBox(b)){o.visible=false;hidden.push(o)}
    }
    try{return renderFinish()}
    finally{
      for(const o of hidden)o.visible=true;
      hidden.length=0;quad.material=base;lighting.restore();
    }
  }
  function light(){
    if(!active)return;
    lighting.light();
    for(const obj of pools.children)obj.material.uniforms.fogAmount16.value=scene.fog.density;
  }
  return {plant,toggle,get enhanced(){return enhanced},update,finish,mirror,waterInView,light,
    get active(){return active},stats(){return {trees,materials:surfaces.length,water:water.length,boxes:boxes.length}}};
})();


;

'use strict';
// All runtime overrides are confined to the bridge neighbourhood. Keep the original
// objects so the same trip can return to the full campus, the exhibition or the film.
const Shore11=(()=>{
  const replacements=[],extra=[],cones=[],reflected=[],costly=[],pads=[],foliage=[];
  let active=false,grove;
  const open=new T.CylinderGeometry(.15,.5,1,5,1,true);
  const close=new T.CylinderGeometry(.15,.5,1,8,2,true);
  const rough=new T.CylinderGeometry(.15,.5,1,3,1,true);
  const skyOrder15=sky.renderOrder;
  const mirrorRail14=[],lakeDetails=[],curved=[],marsh=[],beds=[],slices=[],pond=[],pondSources=[];
  // Original pads share one large cell. Keep the close rim and veins, switch
  // to radial fans independently for each patch on the other side of the pond.
  function splitPads14(o){
    const groups=new Map(),m=new T.Matrix4(),c=new T.Color();
    for(let i=0;i<o.instanceMatrix.count;i++){
      o.getMatrixAt(i,m);
      const key=floor(m.elements[12]/14)*512+floor(m.elements[14]/14);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(i);
    }
    const g=o.geometry,middle=g.clone(),ix=[],step=g===geos.lotus?3:4;
    for(let j=step;j<g.attributes.position.count;j+=step)ix.push(0,j-1,j+step-1);
    middle.setIndex(ix);
    for(const ids of groups.values()){
      const v=new T.InstancedMesh(g,o.material,ids.length);v.name='荷塘分区';v.receiveShadow=true;
      ids.forEach((i,k)=>{o.getMatrixAt(i,m);v.setMatrixAt(k,m);o.getColorAt(i,c);v.setColorAt(k,c)});
      v.computeBoundingBox();v.computeBoundingSphere();
      pond.push([v,g,middle]);extra.push(v);
    }
    pondSources.push(o);
  }
  const mainClip=new T.Frustum(),vp=new T.Matrix4();
  const medium=new T.CylinderGeometry(.15,.5,1,7,1,true);
  // Reuse the authored blade colours and poses in smaller culling volumes.
  function reeds13(o){
    const fine=o.name==='水岸 · 细叶莎草',groups=new Map(),m=new T.Matrix4();
    for(let i=0;i<o.instanceMatrix.count;i++){
      o.getMatrixAt(i,m);
      const id=floor(m.elements[12]/14)+','+floor(m.elements[14]/14);
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(i);
    }
    marsh.push(o);
    const low=o.geometry.clone(),ix=[];
    const bands=fine?2:4;
    for(let j=0;j<9;j++){
      let k=j*3*(bands+1);
      const a=k+1,l=k+3,r=l+2,m=k+bands*3+1;
      if(fine)ix.push(a,r,l,l,r,m);
      else ix.push(a,r,l,l,r,l+6,r,r+6,l+6,l+6,r+6,m);
    }
    low.setIndex(ix);
    for(const ids of groups.values()){
      const v=new T.InstancedMesh(o.geometry,o.material,ids.length);
      v.name=o.name;v.receiveShadow=true;
      ids.forEach((index,i)=>{o.getMatrixAt(index,m);v.setMatrixAt(i,m)});
      v.computeBoundingBox();v.boundingBox.expandByScalar(.19);v.computeBoundingSphere();v.boundingSphere.radius+=.19;
      v.onBeforeRender=(_r,_s,cam)=>{
        const d=v.boundingBox.distanceToPoint(cam.position)*clamp(cam.fov/60,.33,1.2);
        const budget=cam===mirror?.15:lightRestart?.62:1;
        v.count=Math.ceil(ids.length*budget*clamp((131-d)/77,.06,1));
      };
      beds.push([v,o.geometry,low]);extra.push(v);
    }
  }
  // Instancing uses a broad bounding sphere by default. A grazing view can
  // miss the entire cell but still intersect that sphere. Use tight world
  // bounds only for immutable, untransformed batches, per camera and pass.
  const boxes13=[],excluded13=[],mirrorClip13=new T.Frustum();
  // At 720 x 405 small street fittings can cost more than the entire bridge.
  // Use the same size-sorted prefixes as the campus, but budget them per pass.
  // Never touch the main pass on shadow refresh, or change vegetation density here.
  const details15=new Map(),restored15=[],clipY15=new T.Matrix4();
  function clipped13(clip,render){
    const reflecting=clip===mirrorClip13;
    const zoom=clamp(camera.fov/55,.24,1.22);
    let size=0;
    for(const [o,b] of boxes13){
      if(!o.visible)continue;
      if(!clip.intersectsBox(b)){excluded13.push(o);o.visible=false;continue}
      const info=details15.get(o);
      if(!info)continue;
      const d=b.distanceToPoint(camera.position)*zoom;
      const band=reflecting?(d>41?3:d>11?2:1):(d>154?3:d>79?2:d>31?1:0);
      if(!band)continue;
      const n=min(o.count,info.sizes[band]);
      if(!n){excluded13.push(o);o.visible=false;continue}
      const low=(reflecting||d>44)&&info.low||o.geometry;
      if(o.count===n&&low===o.geometry)continue;
      restored15[size++]=o;restored15[size++]=o.count;restored15[size++]=o.geometry;
      o.count=n;o.geometry=low;
    }
    try{return render()}
    finally{
      for(const o of excluded13)o.visible=true;
      excluded13.length=0;
      while(size){
        const geo=restored15[--size],n=restored15[--size],o=restored15[--size];
        o.count=n;o.geometry=geo;
      }
    }
  }
  function drawMirror13(world){
    if(!active||world!==scene)return renderer.render(world,mirror);
    mirror.updateMatrixWorld();
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    // Reject entire cells above the scissor, including a two-pixel margin.
    if(lakeTarget.scissorTest){
      const r=lakeTarget.scissor,s=(r.w+4)/lakeTarget.height,x=(r.z+4)/lakeTarget.width;
      clipY15.identity();
      clipY15.elements[0]=1/x;clipY15.elements[12]=(1.-(2*r.x+r.z)/lakeTarget.width)/x;
      clipY15.elements[5]=1/s;clipY15.elements[13]=(1.-(2*r.y+r.w)/lakeTarget.height)/s;
      vp.premultiply(clipY15);
    }
    mirrorClip13.setFromProjectionMatrix(vp);
    return clipped13(mirrorClip13,()=>renderer.render(world,mirror));
  }
  const viewBlend={value:1},suspended=[],isDetail=new Set();
  let baseFinish,nearFinish,light16,mirror16;
  const leafProxy=(()=>{
    const g=new T.BufferGeometry(),p=[0,-.048,0],ix=[];
    for(let i=0;i<=11;i++){
      const a=i*(TAU-.14)/11;
      p.push(.5*cos(a),.046+.024*sin(a*4),.5*sin(a));
      if(i)ix.push(0,i,i+1);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
  })();
  const patch=(m,id,hook)=>{
    const copy=m.clone();
    copy.onBeforeCompile=(s,r)=>{m.onBeforeCompile(s,r);hook(s)};
    copy.customProgramCacheKey=()=>id;
    return copy;
  };
  function towers(){
    // The day-time fog had swallowed almost all contrast at 650-800 metres.
    // Preserve the authored elevations, floor count and footprints at the horizon.
    return patch(skylineMat,'horizon-13',s=>{
      s.uniforms.horizon11=viewBlend;
      const shared='varying vec3 lot12;\n';
      s.vertexShader=shared+s.vertexShader.replace('cityUV=vec2',`
        vec2 site=instanceMatrix[3].xz;
        float family=site.y< -690.?0.:site.x<1220.?1.:2.;
        lot12=vec3(family,uv.x,step(65.,sizeM.y)*step(10.,w)*step(849.,site.x)*step(-855.,site.y)*step(site.y,-386.));
        if(lot12.z>.5)count=floor(w/(family<.5?2.72:family<1.5?3.42:3.93)+.5);
        cityUV=vec2`);
      s.fragmentShader=shared+'uniform float horizon11;\n'+s.fragmentShader
        .replace('diffuseColor.rgb=mix(paint,pane,opening);',`
          vec3 color12=mix(paint,pane,opening);
          if(lot12.z>.5&&cityLoc.y<.5){
            float family=lot12.x,screenX=lot12.y;
            float shaft=family<.5?abs(screenX-.56):family<1.5?abs(abs(screenX-.5)-.24):abs(screenX-.32);
            float core=1.-smoothstep(.038,.065,shaft);
            float facade=fract(cityUV.x*(family<.5?.33:.5));
            float rib=1.-smoothstep(.02,.072+filterSize*.22,min(facade,1.-facade));
            float balcony=step(.43,rnd(vec2(floor(id.x*.5),floor(103.*towerId))));
            float lip=1.-smoothstep(.045,.126+filterSize*.5,abs(f.y-.12));
            float lintel=smoothstep(.67,.89,f.y);
            vec3 plaster=family<.5?vec3(.553,.563,.54):family<1.5?vec3(.488,.267,.202):vec3(.49,.445,.376);
            plaster*=.72+.087*row+.118*room+.16*towerId;
            vec3 bay=plaster*(1.-.21*lintel-.21*balcony+.18*rib);
            vec3 glass12=pane*(.32+.49*room+.11*row);
            float curtain=step(.82,room)*step(.56,f.y);
            glass12=mix(glass12,vec3(.37,.369,.325),.64*curtain*(1.-cityDusk));
            vec3 coat=mix(bay,glass12,opening);
            coat=mix(coat,plaster*(.91+.18*row),lip*balcony);
            coat=mix(coat,plaster*vec3(.52,.56,.57),core*.88);
            // Glazing sits below a shaded reveal. Vary curtains by dwelling,
            // weather streaks by shaft, and filter anything smaller than a pixel.
            float suite=rnd(vec2(id.x+29.,id.y+91.));
            float course=rnd(vec2(id.x,floor(towerId*137.)));
            float sharp=1.-smoothstep(.12,.33,filterSize);
            float occlusion=smoothstep(.31,.49,max(abs(f.x-.43),f.y-.45));
            float service=1.-smoothstep(.071,.162,abs(f.x-.51));
            float grate=step(.71,course)*step(.21,room)*service*(1.-smoothstep(.51,.68,f.y))*smoothstep(.22,.37,f.y);
            float streak=.91+course*.104-.17*pow(f.y,3.)*(1.-suite);
            vec3 linen=mix(vec3(.173,.206,.22),vec3(.53,.47,.373),suite);
            coat=mix(coat,linen,opening*step(.77,suite)*(.34+.51*sharp)*(1.-cityDusk));
            coat*=streak*(1.-.23*occlusion*sharp-.37*core);
            coat=mix(coat,vec3(.48,.48,.443),grate*sharp);
            coat*=1.-.24*sharp*smoothstep(.75,.99,f.y);
            color12=coat*(.69+.31*smoothstep(.01,.07,1.-cityLoc.x));
          }
          diffuseColor.rgb=color12;
        `).replace('haze*.92','haze*mix(.92,.162,horizon11)');
    });
  }
  function groundCover(){
    return patch(grassMat,'soil-16',s=>{
      light16.ground(s);
      s.uniforms.mask11={value:grove.shadeMap};s.uniforms.soil11={value:maps.bark_brown_01};
      s.vertexShader='varying vec2 turf11;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nturf11=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader='varying vec2 turf11;uniform sampler2D mask11,soil11;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 rawUV=(turf11-vec2(425.,-414.))*4.5/vec2(1024.,512.);
        float ao=texture2D(mask11,rawUV).r;
        vec2 oblique=mat2(.78,.63,-.63,.78)*turf11;
        float pebble=texture2D(soil11,oblique*.313).r;
        float patchy=texture2D(map,oblique*.043).g;
        float speckle=texture2D(soil11,oblique*.072).b;
        float rough=texture2D(map,turf11*.83).r;
        vec3 earth=vec3(.146,.103,.056)*(.53+pebble*.86+.29*rough);
        float shadow=texture2D(mask11,rawUV+(vec2(rough,speckle)-.45)*.016).r;
        vec3 grass=diffuseColor.rgb*vec3(.95,.89,.64)*(.02+.82*patchy+.76*rough+.26*speckle);
        grass*=mix(vec3(.75,.84,.72),vec3(1.17,1.06,.81),smoothstep(.31,.65,patchy+.24*(pebble-.51)));
        ao=mix(ao,shadow,.66);
        diffuseColor.rgb=mix(earth,grass,smoothstep(.16,.76,ao+.33*(rough-.56)))*(.31+.71*ao)*under16(turf11,rough-.5);
      `);
    });
  }
  function paving(){
    return patch(mat,'walkside-16',s=>{
      light16.ground(s);
      s.uniforms.mask11={value:grove.shadeMap};
      s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
        if(worldPt.x>433.&&worldPt.x<618.&&worldPt.z< -303.&&worldPt.z> -399.&&
           length(instanceColor-vec3(.038204,.061246,.016807))<.0001){
          transformed.y=position.y*.37-.218;
          transformed.xz*=.76;
        }
        #include <project_vertex>`);
      s.fragmentShader='uniform sampler2D mask11;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(worldPt.y<.235 && abs(localPt.y)>.48 && worldPt.x>434.&&worldPt.x<619.&&worldPt.z< -301.&&worldPt.z> -398.){
          float ao=texture2D(mask11,(worldPt.xz-vec2(425.,-414.))*4.5/vec2(1024.,512.)).r;
          float patina=texture2D(paving,worldPt.xz*.42).r;
          if(diffuseColor.r>1.62*diffuseColor.g && diffuseColor.g>.07 && dims.z>1.){
            vec2 grid=localPt.xz*dims.xz*vec2(3.9,7.8);
            grid.x+=.5*mod(floor(grid.y),2.);
            float edge=grout(grid,.029);
            diffuseColor.rgb*=.63+.25*grain(floor(grid))+.32*(patina-.42)-.48*edge;
          }
          diffuseColor.rgb*=(.57+.41*ao+.31*(patina-.43))*under16(worldPt.xz,patina-.5);
        }`);
    });
  }
  function woods(){
    return patch(bark,'shore-trunks',s=>{
      s.uniforms.speckle={value:maps.concrete_wall_007};
      s.vertexShader='varying vec3 treePos; varying float stem11;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        treePos=(instanceMatrix*vec4(position,1.)).xyz;
        stem11=length(instanceMatrix[0].xyz);
        float amount=smoothstep(.145,.37,stem11)*(.25-position.y*position.y);
        transformed.xz+=vec2(sin(treePos.x*3.71+treePos.y),cos(treePos.z*3.25))*.51*amount;
        transformed.xz*=1.+.34*(1.-smoothstep(0.,.84,treePos.y));
        transformed.xz*=1.+.123*sin(position.x*18.+position.z*26.+treePos.y*1.78);
        transformed.y*=1.026;
      `);
      s.fragmentShader='varying vec3 treePos;varying float stem11;uniform sampler2D speckle;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec2 q=vec2(treePos.x+.78*treePos.z,treePos.y);
        vec2 woodUV=vMapUv*vec2(1.15,1.97)+vec2(sin(treePos.y*3.72)*.027,treePos.y*.11);
        vec3 oak=texture2D(map,woodUV).rgb;
        float ridge=texture2D(map,woodUV*vec2(2.38,.54)).r;
        float lichen=texture2D(speckle,q*vec2(1.61,.57)).r;
        float fleck=texture2D(speckle,q*vec2(5.23,2.12)).g;
        float worn=smoothstep(.49,.624,.41*fleck+.59*lichen);
        diffuseColor.rgb*=mix(vec3(.065)+oak*vec3(1.23,1.33,1.64),vec3(.912,.938,.816),worn*.68);
        diffuseColor.rgb*=clamp(.43+1.42*ridge,.37,1.47);
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        float whitewash=1.-smoothstep(1.03,1.09,treePos.y+.166*(lichen-.46));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.475,.465,.445)*(.55+.65*ridge),whitewash*smoothstep(.185,.26,stem11)*.95);
        diffuseColor.rgb*=.62+.68*smoothstep(.0,2.4,treePos.y);
      `);
    });
  }
  function blocks(){
    return patch(vertex,'bank-frontage-15',s=>{
      s.fragmentShader=room15+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(abs(wp.x-540.)<140.&&abs(wp.z+354.)<116.&&abs(wn.y)<.24&&wp.y>1.9){
          float level=fract((wp.y-.48)/3.35);
          float shadow=1.-smoothstep(.03,.22,1.-level);
          float damp=texture2D(stone,wp.xz*.12+wp.yy*vec2(.044,.101)).g;
          outgoingLight*=.94-.18*shadow+.18*(damp-.48);
        }
        bool qin14=wp.x>557.&&wp.x<644.&&wp.z> -283.&&wp.z< -263.;
        bool flats14=abs(wp.x-633.)<23.&&abs(wp.z+420.)<7.;
        bool west14=wp.x>259.&&wp.x<312.&&wp.z> -500.&&wp.z< -462.;
        if(qin14&&kind==7)outgoingLight*=mix(.135,1.,weather);
        if(qin14&&wp.y>21.9&&wp.y<23.4&&wn.y<-.48)outgoingLight*=.65;
        if((qin14||flats14||west14)&&abs(wn.y)<.17&&wp.y>7.1){
          float pitch=qin14?3.32:flats14?3.07:3.398;
          float y=(wp.y-(qin14?9.31:flats14?.85:.384))/pitch;
          float bay14=dot(wp.xz,vec2(norm.z,-norm.x))/(flats14?1.943:1.26);
          float dirt14=texture2D(stone,vec2(bay14*.334,y*.117)).g;
          float suite=rnd(vec2(floor(bay14),floor(y)));
          float line14=1.-smoothstep(.031,.081+fwidth(bay14)*.49,abs(fract(bay14)-.5));
          float shadow14=smoothstep(.67,.962,fract(y));
          if(kind==2||kind==9||kind==10){
            float sheer14=step(.74,suite)*smoothstep(.24+suite*.29,.46+suite*.28,fract(y));
            outgoingLight=mix(outgoingLight*(.47+.51*suite),vec3(.24,.235,.21),sheer14*.52);
            vec2 dim15=vec2(flats14?1.943:1.26,qin14?2.38:flats14?1.676:2.67);
            vec2 local15=vec2(fract(bay14),clamp(fract(y)*pitch/dim15.y-.127,.01,.99));
            vec3 eye15=normalize(cameraPosition-wp);
            vec3 sight15=vec3(dot(eye15.xz,vec2(norm.z,-norm.x)),eye15.y,abs(dot(eye15,norm)));
            vec3 room=interior15(local15*dim15,dim15,sight15,floor(vec2(bay14,y)),weather,uNight,.093);
            outgoingLight=mix(outgoingLight,room,qin14?.54:.42);
            outgoingLight=mix(outgoingLight,vec3(.073,.074,.069),line14*.47);
            outgoingLight*=mix(1.,.69,qin14?1.:.27);
          }else{
            outgoingLight*=vec3(.928,.963,.991)*(.91+.43*(dirt14-.43));
          }
          outgoingLight*=1.-.32*shadow14;
          if(qin14&&kind!=7){
            float under=smoothstep(.53,.932,fract(y));
            float streak=texture2D(stone,vec2(wp.x*.55,wp.y*.079)).r;
            outgoingLight*=.965-.24*under+.46*(streak-.43);
            if(kind==8)outgoingLight*=vec3(.86,.95,.97);
          }
          if(flats14&&kind==1){
            float streak=texture2D(stone,vec2(wp.x*.391,wp.y*.081)).r;
            float under=smoothstep(.47,1.,fract((wp.y-.85)/3.07));
            outgoingLight*=vec3(.839,.926,1.028)*(.95+.45*(streak-.44)-.17*under);
          }
        }
        #include <opaque_fragment>`);
    });
  }
  function prepare(){
    grove=grove11();
    light16=lakeLight16(viewBlend);
    const pond16=pools.children.find(q=>q.material.uniforms?.history13);
    const w=studioQuality?720:608,h=studioQuality?405:342;
    mirror16=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h)});
    mirror16.crop16=reflectionBounds16();
    replacements.push([pond16,pond16.material,water16(pond16.material,light16,mirror16)]);
    Object.assign(grove,shoreDetails11(grove));
    const cleanSky=sky.material.clone();
    // Draw the opaque sky behind finished depth. Sky colour is needed only
    // in pixels not covered by terrain, roofs, water or foliage.
    cleanSky.vertexShader=cleanSky.vertexShader.replace(/}\s*$/, 'gl_Position.z=gl_Position.w;}');
    cleanSky.uniforms=sky.material.uniforms;
    cleanSky.fragmentShader=cleanSky.fragmentShader.replace('texture2D(skyDay,uv)','textureLod(skyDay,uv,0.)').replace('texture2D(skyNight,uv)','textureLod(skyNight,uv,0.)');
    light16.sky16(cleanSky);
    replacements.push([sky,sky.material,cleanSky]);
    const horizon=patch(outsideMaterial,'far-granite-12',s=>{
      s.vertexShader='varying vec3 local12;varying vec3 dims12;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        local12=position;
        dims12=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);`);
      s.fragmentShader='varying vec3 local12;varying vec3 dims12;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 bay=vec2((local12.x*dims12.x+local12.z*dims12.z)/3.17,local12.y*dims12.y/3.33);
        float aa=min(.43,max(fwidth(bay.x),fwidth(bay.y))*.6);
        float d=max(abs(fract(bay.x)-.5)-.26,abs(fract(bay.y)-.52)-.29);
        float open14=(1.-smoothstep(-aa-.035,aa+.035,d));
        float room14=fract(sin(dot(floor(bay),vec2(73.38,104.7)))*743.77);
        float shaft14=smoothstep(.38,.47,abs(fract(bay.x*.327)-.5));
        float lip14=1.-smoothstep(.035,.096+aa,abs(fract(bay.y)-.161));
        float shade14=1.-.28*smoothstep(.66,.98,fract(bay.y));
        diffuseColor.rgb*=.51+.19*room14-.44*open14;
        diffuseColor.rgb*=shade14*(.94-.34*shaft14+.18*lip14);
        diffuseColor.rgb*=.76+.25*smoothstep(.02,.28,fract(bay.y));
        diffuseColor.rgb+=open14*room14*vec3(.025,.044,.059);
      `).replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          float mist=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(.38,.47,.52),.36),mist*.385);
        #endif`);
    });
    const keys=new Map([[bark,woods()],[skylineMat,towers()],[mat,paving()],[grassMat,groundCover()],[vertex,blocks()]]);
    baseFinish=presentation.children[0].material;nearFinish=light16.finish(finishMat.clone());
    for(const q of detailChunks){
      isDetail.add(q.mesh);
      if(q.mesh.name.startsWith('14 · 情人桥')&&q.counts[3]>90000)mirrorRail14.push(q);
      if(!q.mesh.name.startsWith('14 · 情人桥'))lakeDetails.push(q);
    }
    const bridgeSkins=new Map();
    const fixed=new Set(sceneryBands.map(item=>item.mesh));
    const fittings=new Set([geos.box,geos.cyl,geos.ball,geos.rock,geos.bicycleWheel,geos.rim,geos.tire]);
    for(const info of sceneryBands)if(fittings.has(info.full)&&info.mesh.material!==skylineMat)
      details15.set(info.mesh,info);
    const box=new T.Box3(),identity=new T.Matrix4();

    for(const obj of scene.children){
      if(!obj.isMesh||!obj.geometry?.attributes.position)continue;
      const m=obj.material,g=obj.geometry;
      if(obj.name.startsWith('14 · 情人桥')&&m.customProgramCacheKey()==='stone-arch-10'){
        if(!bridgeSkins.has(m))bridgeSkins.set(m,patch(m,'bridge-bounce-16',light16.stone));
        replacements.push([obj,m,bridgeSkins.get(m)]);
      }
      if(obj.isInstancedMesh){
        if(!obj.boundingBox)obj.computeBoundingBox();
        box.copy(obj.boundingBox);
      }else{
        if(!g.boundingBox)g.computeBoundingBox();
        box.copy(g.boundingBox);
      }
      if(!studioQuality&&(fixed.has(obj)||isDetail.has(obj))&&obj.matrix.equals(identity)&&
        !obj.matrixAutoUpdate&&g!==geos.flower10&&g!==geos.pad10&&g!==geos.lotus){
        boxes13.push([obj,box.clone().expandByScalar(m===sprays[0]?4:2)]);
      }
      const local=box.max.x>=432&&box.min.x<628&&box.max.z>=-409&&box.min.z< -294;
      const visibleFront=m===vertex&&/^(39 · 沁园|48 · 中区教工住宅|西区 · 运动场及游泳区 · 泳池东侧)/.test(obj.name);
      if(m===skylineMat||m===grassMat||visibleFront||(local&&(m===mat&&g===geos.box||m===vertex)))
        replacements.push([obj,m,keys.get(m)]);
      if(m===outsideMaterial)replacements.push([obj,m,horizon]);
      if(m===bark&&local)replacements.push([obj,m,keys.get(m)]);
      if(m===sprays[0]&&local){
        replacements.push([obj,m,grove.crown]);
        curved.push([obj,g,box.clone()]);
      }
      if(!studioQuality&&local&&obj.isInstancedMesh&&
         (obj.name==='水岸 · 细叶莎草'||obj.name==='水岸 · 挺水阔叶'))reeds13(obj);
      if(m===bark&&(g===geos.cone||g===simpler.cone))cones.push([obj,box.clone()]);
      if(obj.isInstancedMesh){
        if(g===geos.lotus||g===geos.pad10){
          if(!studioQuality&&local)splitPads14(obj);
          else pads.push([obj,g,box.clone()]);
        }
        if(m===sprays[0]&&!studioQuality)foliage.push([obj,box.clone()]);
        const skip=g===geos.lotus||g===geos.pad10||g===geos.flower10||g===geos.rock||g===geos.ball||
          g===geos.cyl||g.type==='TorusGeometry'||obj.name==='水岸 · 细叶莎草';
        if(skip||m===bark||m===sprays[0]||m===sprays[1])
          reflected.push({obj,skip,m,box:box.clone()});
      }
      if(m===vertex&&g.attributes.position.count>29000&&box.min.y<2.5&&box.max.y<11)
        costly.push([obj,box.clone()]);
    }
    Object.assign(grove,Branch12.build(grove));
    extra.push(...grove.canopy.inner.groups,...grove.fronts14,...grove.canopy.groups);
    for(const [o] of beds)slices.push(o);
    for(const t of grove.trunks){t.renderOrder=-4;boxes13.push([t,t.geometry.boundingBox])}
    extra.push(...grove.trunks,grove.supports,grove.twigs,grove.leaves,grove.litter,grove.grass,grove.buttress,grove.buildings);
    for(const o of extra){o.visible=false;scene.add(o)}
  }
  function update(away=false){
    for(const o of suspended)if(!isDetail.has(o)||studioQuality)o.visible=true;
    suspended.length=0;
    const p=camera.position;
    const now=!away&&p.x>420&&p.x<640&&p.z> -416&&p.z< -287&&p.y<86;
    if(now||away)Campus16.update(false);
    if(!grove&&!now){if(!away)Campus16.update(true);return}
    if(!grove)prepare();
    if(active!==now){
      light16.restore();
      lakeTarget=now?mirror16:campusLakeTarget;
      waterVars.mirrorMap.value=lakeTarget.texture;
      sky.renderOrder=now?1000:skyOrder15;
      active=now;grove.switchAtLake(now);grove.nest(now);
      for(const [obj,m,better] of replacements)obj.material=now?better:m;
      for(const o of marsh)o.visible=!now;
      if(!now)for(const o of pondSources)o.visible=o.count>0;
      if(!now){
        for(const [o,g] of curved)o.geometry=g;
        for(const [o,g] of pads)o.geometry=g;

        if(studioQuality)for(const [o] of cones)o.geometry=geos.cone;
      }
      for(const obj of extra)obj.visible=now;
      shadowCenter.x=1e6;lakeStamp=-10;
    }
    if(!now){if(!away)Campus16.update(true);return}
    camera.updateMatrixWorld();
    mainClip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const lens=clamp(camera.fov/53,.26,1);
    grove.canopy.update(mainClip,p,clamp(lens,.64,1));
    grove.canopy.inner.update(mainClip,p,lens);
    for(const [o,g] of curved)o.geometry=g;
    for(const o of slices)o.visible=mainClip.intersectsBox(o.boundingBox);
    for(const o of pondSources)o.visible=false;
    for(const [o,g,mid] of pond){
      const d=o.boundingBox.distanceToPoint(p)*lens;
      o.visible=d<150&&mainClip.intersectsBox(o.boundingBox);
      if(o.visible)o.geometry=d<12?g:d<28?mid:leafProxy;
    }
    for(const [o,g,low] of beds)o.geometry=o.boundingBox.distanceToPoint(p)*lens>14?low:g;
    grove.litter.visible=grove.grass.visible=p.y<25;
    grove.buttress.visible=p.y<46;
    viewBlend.value=clamp(min(p.x-420,640-p.x,p.z+416,-287-p.z,86-p.y)/18);
    if(!studioQuality){
      // Never drop complete silhouettes. Skip sub-pixel trim on the far bank.
      const zoom=clamp(camera.fov/54,.64,1.15);
      for(const {mesh,counts,sphere} of lakeDetails){
        if(!mesh.visible)continue;
        const d=max(sphere.center.distanceTo(p)-sphere.radius,mesh.geometry.boundingBox.distanceToPoint(p))*zoom;
        const band=d>186?0:d>88?1:d>46?2:3;
        if(counts[band])mesh.geometry.setDrawRange(0,min(mesh.geometry.drawRange.count,counts[band]));
      }
      for(const [obj,g,b] of pads)obj.geometry=b.distanceToPoint(p)>23?leafProxy:g;
      for(const [o,b] of foliage){
        const d=b.distanceToPoint(p)*clamp(camera.fov/53,.6,1);
        // The original bake orders the large leaf groups by visual contribution.
        // Preserve branch tips close up. Thin only redundant non-casting fill.
        if(o.visible&&o.instanceMatrix.count>128){
          // Telephoto views magnify gaps between sprays. Keep continuous silhouettes.
          const wide=T.MathUtils.smoothstep(camera.fov,36,56);
          const protectedCore=o.material===grove.crown;
          const fill=o.castShadow?1:protectedCore?mix(.64,.52,wide):mix(1,.76,wide);
          const limit=mix(1,clamp(1.-max(0,d-24)/135,.21,1),wide);
          const far=clamp(1.-max(0,d-34)/125,.24,1);
          o.count=min(o.count,Math.ceil(o.instanceMatrix.count*min(far,fill*limit)));
        }
      }
    }

    for(const [obj,b] of cones)if(obj.visible){
      const d=b.distanceToPoint(p)*max(lens,.64);
      obj.geometry=studioQuality?close:d<8?medium:d>45?rough:open;
    }
    for(const [o,b] of costly)if(o.visible&&b.distanceToPoint(p)>195&&p.y<21&&camera.fov>34){
      o.visible=false;suspended.push(o);
    }
  }
  function reflection(render){
    if(!active)return Campus16.mirror(render);
    // Avoid drawing submerged detail, wheels and tiny leaves in a 720px water mirror.
    if(!mirror16.crop16(mainClip,mirror16)){lakeStamp=-10;return}
    const saved=[],pending=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
    function change(o,g,visible){
      saved.push([o,o.geometry]);o.geometry=g;o.visible=visible;
    }
    for(const {obj:o,m,box,skip} of reflected){
      if(!o.visible)continue;
      if(skip||box.distanceToPoint(camera.position)>158)change(o,o.geometry,false);
      else if(m===bark)change(o,rough,true);
      else if(o.geometry===grove.curled)change(o,geos.tile,true);

    }
    change(grove.leaves,geos.tile,true);
    // In the blurred mirror only the nearest continuous trunk silhouettes are legible.
    for(const o of grove.trunks)if(o.visible&&o.geometry.boundingBox.distanceToPoint(camera.position)>33)
      change(o,o.geometry,false);
    const trimmed=[];
    // Preserve the full dry bridge. Omit only the finest relief in distant reflections.
    for(const {mesh,counts} of mirrorRail14){
      const g=mesh.geometry,n=g.drawRange.count;
      if(mesh.visible&&g.boundingBox.distanceToPoint(camera.position)>15&&counts[2]&&counts[2]<n){
        trimmed.push([g,n]);g.setDrawRange(0,counts[2]);
      }
    }
    for(const {mesh,counts} of lakeDetails)if(mesh.visible&&mesh.geometry.boundingBox.distanceToPoint(camera.position)>32){
      const g=mesh.geometry,n=g.drawRange.count;
      const limit=(g.boundingBox.distanceToPoint(camera.position)*camera.fov/55>90&&counts[0])||counts[1]||counts[2];
      if(limit&&limit<n){trimmed.push([g,n]);g.setDrawRange(0,limit)}
    }
    for(const [o,b] of costly)if(o.visible&&b.distanceToPoint(camera.position)>38)change(o,o.geometry,false);
    for(const o of extra)if(o.visible&&o!==grove.leaves&&!grove.trunks.includes(o)&&o.name!=='水岸 · 挺水阔叶')change(o,o.geometry,false);
    const was=lakeTarget.scissorTest;
    lakeTarget.scissorTest=true;
    grove.mirror15.value=true;
    try{return render()}
    finally{
      grove.mirror15.value=false;
      lakeTarget.scissorTest=was;
      lakeTarget.scissor.set(0,0,lakeTarget.width,lakeTarget.height);
      renderer.shadowMap.needsUpdate=pending;
      for(const [g,n] of trimmed)g.setDrawRange(0,n);
      for(const [o,g] of saved){o.visible=true;o.geometry=g}
    }
  }
  function finish(){
    if(!active)return Campus16.finish();
    const quad=presentation.children[0];
    quad.material=nearFinish;
    try{
      // Off-screen geometry can cast visible shadows. Keep it on refresh frames.
      if(studioQuality||renderer.shadowMap.needsUpdate)renderFinish();
      else clipped13(mainClip,renderFinish);
    }finally{quad.material=baseFinish;light16.restore()}
  }
  function lighting(){
    if(active)light16.light();else Campus16.light();
  }
  return {update,reflection,drawMirror13,finish,lighting,get active(){return active}};
})();


;

'use strict';
// Each finger belongs to just one control. Brake always wins over propulsion.
const Touch18=(()=>{
  const held=new Map(),points=new Map();
  let pinch=0;
  function pressed(id){return held.has(id)}
  function throttle(){
    if(!Garage.active&&!ride.active)return null;
    if(pressed('brake18'))return Garage.active?0:-1;
    if(pressed('reverse18')&&Garage.active)return -1;
    return pressed('gas18')?1:null;
  }
  function menu(open){
    if(open)$('toast').hidden=true;
    $('hudTop').classList.toggle('more18',open);
    $('menuBtn').textContent=open?'×':'☰';
    $('menuBtn').setAttribute('aria-expanded',String(open));
    $('menuBtn').setAttribute('aria-label',open?'收起菜单':touchDevice18.matches?'更多操作':'游玩指南与设置');
  }
  function reset(){
    for(const id of held.keys())$(id).classList.remove('held');
    held.clear();points.clear();pinch=0;
    if($('hudTop').classList.contains('more18'))menu(false);
  }
  function pedals(){
    for(const id of ['gas18','brake18','reverse18']){
      const b=$(id);
      b.oncontextmenu=e=>e.preventDefault();
      b.onpointerdown=e=>{
        if(activePage||!started||(!Garage.active&&!ride.active)||held.has(id))return;
        e.preventDefault();b.setPointerCapture(e.pointerId);
        held.set(id,e.pointerId);b.classList.add('held');
      };
      b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>{
        if(held.get(id)!==e.pointerId)return;
        held.delete(id);b.classList.remove('held');
      };
    }
  }
  function gestures(){
    const span=()=>{
      const [a,b]=points.values();return max(12,hypot(a.x-b.x,a.y-b.y));
    };
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'||!started||activePage||Avenue7.active||Garage.active)return;
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(points.size<2)return;
      e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);drag=null;pinch=span();
    },true);
    canvas.addEventListener('pointermove',e=>{
      const pt=points.get(e.pointerId);if(!pt)return;
      pt.x=e.clientX;pt.y=e.clientY;
      if(points.size!==2||!pinch)return;
      e.stopImmediatePropagation();
      const d=span(),factor=pinch/d;pinch=d;
      if(WalkCam.follow&&!hero.alt&&!cameraOpen&&!fieldFocus)WalkCam.radius=clamp(WalkCam.radius*factor,2.15,6.5);
      else hero.fov=clamp(hero.fov*factor,15,89);
    },true);
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      canvas.addEventListener(event,e=>{
        if(!points.delete(e.pointerId)||!pinch)return;
        if(points.size<2){
          pinch=0;
          for(const [id,p] of points)drag={id,x:p.x,y:p.y};
        }else pinch=span();
      },true);
    }
  }
  // Some mobile browsers drop the compatibility click after a pinch, or when
  // another finger is still steering. Resolve short taps on the same button.
  function tapButtons(container){
    const taps=new Map();
    container.addEventListener('touchstart',e=>{
      for(const t of e.changedTouches){
        const b=t.target.closest('button');
        if(b)taps.set(t.identifier,{b,x:t.clientX,y:t.clientY});
      }
    },{passive:true});
    container.addEventListener('touchcancel',()=>taps.clear(),{passive:true});
    container.addEventListener('touchend',e=>{
      for(const t of e.changedTouches){
        const q=taps.get(t.identifier);taps.delete(t.identifier);
        if(!q||!e.cancelable)continue;
        e.preventDefault();
        if(hypot(t.clientX-q.x,t.clientY-q.y)>14||!q.b.contains(document.elementFromPoint(t.clientX,t.clientY)))continue;
        q.b.click();
      }
    },{passive:false});
  }
  function bind(){
    pedals();gestures();menu(false);
    tapButtons($('hudTop'));tapButtons($('carPad'));
    $('menuBtn').onclick=()=>{
      if(!touchDevice18.matches)return help();
      menu(!$('hudTop').classList.contains('more18'));
    };
    $('help18').onclick=help;$('escape18').onclick=backtrack17;
    document.addEventListener('pointerdown',e=>{
      if($('hudTop').classList.contains('more18')&&!e.target.closest('.tools'))menu(false);
    },true);
    $('hudTop').addEventListener('click',e=>{
      if(e.target.closest('button')!==$('menuBtn')&&$('hudTop').classList.contains('more18'))menu(false);
    });
    const cancel=()=>{if(touchDevice18.matches||held.size){releaseMotion();menu(false)}};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
    window.addEventListener('pagehide',cancel);
    window.addEventListener('orientationchange',cancel);
    touchDevice18.addEventListener?.('change',()=>{releaseMotion();menu(false)});
  }
  return {bind,reset,throttle,get braking(){return Garage.active&&pressed('brake18')}};
})();


;

'use strict';
let movieSound;
function soundtrack(){
  if(!movieSound&&document.querySelector('#music')){
    movieSound=$('music');movieSound.volume=.82;
  }
  if(!movieSound||muted)return;
  movieSound.currentTime=0;movieSound.play().catch(()=>toast('音频未能启动，可直接播放独立 MP4 版。'));
}
let sound,drag=null,joyX=0,joyY=0,step=0,last=performance.now(),prevMap=0;
let chosenTime=0,walkSpeed=0,walkX=0,walkZ=0,headBob=0,groundView=null;
const frameState={w:0,h:0};
function initAudio(){
  if(muted||!window.AudioContext)return;
  try{sound??=new AudioContext();if(sound.state==='suspended')sound.resume()}catch{muted=true}
}
function noiseBurst(at,length,freq,level){
  if(!sound||muted)return;
  const n=Math.ceil(sound.sampleRate*length),data=sound.createBuffer(1,n,sound.sampleRate);
  const wave=data.getChannelData(0);
  for(let i=0;i<n;i++)wave[i]=(Math.random()*2-1)*Math.exp(-i/n*6);
  const src=sound.createBufferSource(),low=sound.createBiquadFilter(),amp=sound.createGain();
  src.buffer=data;low.type='lowpass';low.frequency.value=freq;amp.gain.value=level;
  src.connect(low);low.connect(amp);amp.connect(sound.destination);src.start(sound.currentTime+at);
}
function snapSound(){noiseBurst(0,.063,2900,.52);noiseBurst(.082,.102,1800,.41)}
function size(){
  const budget=touchDevice18.matches&&!studioQuality?900000:1480000;
  const ratio=min(devicePixelRatio,sqrt(budget/innerWidth/innerHeight))*fidelity;
  const w=floor(innerWidth*ratio),h=floor(innerHeight*ratio);
  if(frameState.w!==w||frameState.h!==h){
    frameState.w=w;frameState.h=h;
    renderer.setSize(w,h,false);
  }
}
function fits(fov){
  const aspect=canvas.width/canvas.height;
  return min(99,2*Math.atan(Math.tan(fov*PI/360)*max(1,1.53/aspect))*180/PI);
}
// Physical gates, wall segments and the map all follow the same perimeter.
const perimeter=geo.campusFence;
const gateAprons={
  '西门':[[-210,-388],[-178,-388],[-178,-364],[-210,-364]],
  '正门':[[-25,21],[25,21],[25,64],[-25,64]],
  '南门':[[410.8,112],[418.5,112],[418.5,138],[410.8,138]]
};
function gateAccess({name,a:[x,z],b:[u,v]}){
  if(gateAprons[name])return gateAprons[name];
  const len=hypot(u-x,v-z),c=(u-x)/len,s=(v-z)/len;
  return [[.37,-2],[len-.37,-2],[len-.37,9.8],[.37,9.8]]
    .map(([a,b])=>[x+a*c-b*s,z+a*s+b*c]);
}
const walkAreas=[perimeter.outline,...perimeter.gates.map(gateAccess)];
const fenceIndex=perimeter.walls.map(p=>[...bounds(p),p]);
function againstFence(x,z){
  return fenceIndex.some(([a,b,c,d,p])=>x>a-.34&&x<c+.34&&z>b-.34&&z<d+.34&&
    (inside(x,z,p)||inside(x-.31,z-.31,p)||inside(x+.31,z-.31,p)||
     inside(x-.31,z+.31,p)||inside(x+.31,z+.31,p)));
}
function onBoardwalk(x,z,r=.889){
  if(x<561-r||x>611+r||z< -356-r||z> -336+r)return false;
  return geo.boardwalk.some(([u,v],i,p)=>{
    if(!i)return false;
    const [a,b]=p[i-1];
    return x>=min(a,u)-r&&x<=max(a,u)+r&&z>=min(b,v)-r&&z<=max(b,v)+r;
  });
}
function blocked(x,z,margin=0,skip=null){
  const area=groundZone(x,z);
  if(!area)return true;
  if(area===2&&!onBoardwalk(x,z)&&(abs(x-546)>2.48||abs(z+354)>20.2))return true;
  if(abs(z+354)<22.32&&abs(x-546)>2.48&&abs(x-546)<3.18)return true;
  if(collisionCells.size)return colliderHit(x,z,margin,skip);
  return againstFence(x,z)||inHouse(x,z)||solids.some(([a,b,c,d])=>x>a-.32&&x<c+.32&&z>b-.32&&z<d+.32);
}
function hallRise(x,z){
  const a=geo.firstHall,u=abs(x),t=-z;
  if(t<a.lower[0]||t>a.north[1]||u>a.southWidth)return 0;
  const progress=([lo,hi],p)=>clamp((p-lo)/(hi-lo));
  const top=a.hall-a.street,base=a.landing-a.street;
  if(t<=a.southDeckEnd&&u<=a.topWidth)
    return base*progress(a.lower,t)+(top-base)*progress(a.upper,t);
  if(t>=a.rampFront&&t<=a.rampBack&&x>=a.ramp[0]&&x<=a.ramp[1])
    return base+(top-base)*(1-progress(a.ramp,x));
  if(t<=a.landingEnd&&u>a.topWidth)return base*progress(a.lower,t);
  if(t<a.northDeckStart)return u<=a.hallWidth?top:0;
  return u<=a.northWidth?top*(1-progress(a.north,t)):0;
}
function bridgeRamp(x,z){
  // Keep the deck and the two stone ramps aligned with district_waterwalk._ww_folded.
  const t=abs(x-566)<1.04&&z>=-337?z+337:abs(z+355)<1.04&&x>=610?x-610:Infinity;
  return .51*clamp((2.90-t)/1.90);
}
function groundHeight(x,z){
  const portal=hallRise5(x,z);if(portal!==null)return portal;
  const stairs=stairSurface(x,z);if(stairs)return stairs;
  const ramp=bridgeRamp(x,z);if(ramp)return ramp;
  const floorY=courtyardHeight(x,z);if(floorY)return floorY;
  if(onBoardwalk(x,z))return .51;
  if(abs(x)<geo.firstHall.southWidth)return hallRise(x,z);
  const d=abs(z+354);
  if(abs(x-546)<2.73&&d<=20)return .18+3.08*(1-(d/20)**2);
  // The old ground datum jumped by 18 cm at contact with the bridge deck.
  if(abs(x-546)<2.38&&d>20&&d<23)return .18*clamp((23-d)/1.6);
  return 0;
}
function elevation(){
  return hero.alt?0:groundHeight(hero.x,hero.z);
}
function point(a,b,c){
  const dx=a-hero.x,dz=c-hero.z;
  hero.yaw=Math.atan2(dx,-dz);hero.tilt=Math.atan2(b-hero.eye-hero.alt-elevation(),hypot(dx,dz));
}
function centerGoal(){
  if(fieldFocus){
    const [,,,a,b,c,fov]=fieldFocus.pose;
    point(a,b,c);hero.fov=fov;return;
  }
  const goal=stations[current],near=hypot(goal.x-hero.x,goal.z-hero.z)<10.5;
  if(near||hero.alt){
    point(...goal.aim.toArray());hero.fov=hero.alt?57:goal.view[6];
  }else{
    point(goal.x,hero.eye,goal.z);hero.fov=62;
    toast('已朝向取景点');
  }
}
function travel(i,place=true){
  Garage.park(true);
  CampusNav.stop();
  stopRide();closePanel();resetMovement();groundView=null;
  if(started&&cameraOpen)setCamera(false);
  started=true;watching=false;
  $('start').hidden=$('movie').hidden=true;$('play').hidden=false;
  assignGoal(i);const o=stations[i];
  if(!place){step=0;prevMap=-1;return}
  Object.assign(hero,{x:o.x,z:o.z,eye:o.view[1],alt:0});
  syncMotion();centerGoal();
  // A landmark's authored camera may use a telephoto lens. Do not put the student in front of it.
  fieldFocus={title:o.name,pose:o.view};
  prevMap=0;step=0;drawPlayer();
}
function sunToggle(){
  chosenTime=(chosenTime+1)%3;setTime(chosenTime);
  $('timeBtn').textContent=['白天','黄昏','夜晚'][chosenTime];
}
const atBridge=(a,b)=>abs(a-566)<1.6&&abs(b+336.5)<3.1||abs(a-610)<3.3&&abs(b+355)<1.6;
function gradeAllowed(a,b,x,z,lift,auto=false){
  const h=groundHeight(a,b),next=groundHeight(x,z),change=next-h;
  if(abs(change)<.185)return true;
  const bridge=atBridge(x,z)||atBridge(a,b)||onBoardwalk(a,b)||onBoardwalk(x,z);
  if(bridge)return abs(change)<=.22;
  const steep=abs(x-313)<36&&abs(z+322.5)<36;
  if(steep)return abs(change)<=.222;
  if(x>312&&x<335&&z>-244&&z<-175)return abs(change)<=.205;
  // Only the measured doorsteps allow a short hop onto a higher edge.
  const curbs=stairSurface(a,b)||stairSurface(x,z);
  if(curbs&&change>.22)return lift>0&&change<=lift+.025;
  if(curbs&&change<-.22)return !auto&&change>=-.66;
  return abs(change)<=.22;
}
function stepAllowed(x,z){
  return !blocked(x,z)&&!residenceGate.blocks(x,z)&&gradeAllowed(hero.x,hero.z,x,z,motion.lift);
}
function hud(){
  Garage.prompt();
  if(fieldFocus&&hypot(fieldFocus.pose[0]-hero.x,fieldFocus.pose[2]-hero.z)>3)assignGoal(current);
  updateWalk();
  if(playingTime-prevMap>.13&&$('mini').offsetWidth){paintMap($('radar').getContext('2d'),true);prevMap=playingTime}
  if(!cameraOpen)return;
  if(!fieldFocus&&here&&here.i<stations.length&&current!==here.i)assignGoal(here.i);
  const {near,framed}=shotReady(),ready=near&&framed;
  $('focusRing').classList.toggle('ready',ready);$('shutter').classList.toggle('ready',ready);
  $('aim').hidden=!near&&!fieldFocus;
  $('clue').textContent=hero.alt?'航拍 · '+hero.alt.toFixed(1)+' m':ready?stations[current].name+' · 可收录':near?'对准 '+stations[current].name:'自由取景 · '+$('where').textContent;
  $('zoom').textContent=(60/hero.fov).toFixed(1)+' ×';
}
function help(){
  panel('help','在校园里走走','从西门出发，随时打开地图，选择想去的地方。','FIELD GUIDE',
    '<div class="keymap">'+[
      ['G','一路通 · 直线驾车看校园'],['J','选择角色'],['M','地图中选自动步行或直达'],['W A S D','行走或接管寻路'],['Shift / X','按住跑步 / 切换常速、加速、急速'],['空格','跳跃 · 相机中拍照'],['V','跟随或第一人称'],
      ['鼠标','拖动，或点击锁定环视'],['滚轮','跟随距离或镜头变焦'],['← → / R Z','转头或仰俯'],['Y','上下自行车'],
      ['W / S','踩踏或刹车'],['A / D','骑行转向'],['F','靠近汽车上下车，骑行回正或相机对准'],['驾驶','W 前进，S 刹车或倒车，空格急刹'],['汽车 X','90 / 144 / 198 公里每小时'],['N / R','校园驾车时切换穿透 / 更换车模'],['C / P','相机或相册'],
      ['U','步行脱困 · 退回最近脚印'],['H','隐藏界面'],['T / B','白天、黄昏、夜晚 / 飞行'],['Q / E','按住下降或上升'],['Esc','释放鼠标或关闭面板']
    ].map(([k,v])=>'<div><b>'+k+'</b>'+v+'</div>').join('')+
    '</div><p style="margin-top:14px">经典光影保留情人桥的湖岸光影，其他区域沿用推广前的光照。靠近停放的轿车后点上车，驾驶时摇杆下拉刹车和倒车。一路通按 R 巡航，空格停车，按住 A 或 D 看两侧。触屏拖动画面转头，左手控制摇杆，右手按住油门或刹车。两指缩放跟随视角。上汽车默认开启穿透，可点穿透按钮关闭。点相机可停车取景，收起后继续骑行。照片在地标附近对准可收入相册，随手拍仅在本次打开时保留，请及时下载。</p>'+
    '<div class="actions"><button class="cta" id="continue">'+(started?'继续探索':'进入校园')+'</button><button class="minor" id="quality">'+(fidelity===1?'流畅画质':'精细画质')+'</button><button class="minor" id="lightStyle17">光影 · '+(Campus16.enhanced?'全校':'经典')+'</button><button class="minor" id="sound">'+(muted?'开启音效':'关闭音效')+'</button>'+(started&&!hero.alt&&!ride.active&&!Garage.active&&!cameraOpen?'<button class="minor" id="backtrack17">步行脱困</button>':'')+(started?'<button class="minor" id="home">标题页</button>':'')+'</div>');
  $('continue').onclick=()=>{initAudio();if(started)closePanel();else startWalk()};
  if($('backtrack17'))$('backtrack17').onclick=()=>{closePanel();backtrack17()};
  $('lightStyle17').onclick=()=>{Campus16.toggle();help()};
  $('quality').onclick=()=>{fidelity=fidelity===1?.68:1;size();help()};
  $('sound').onclick=()=>{muted=!muted;initAudio();help()};
  if($('home'))$('home').onclick=home;
}
function home(){
  Garage.park(true);
  CampusNav.stop();
  stopRide();started=false;setCamera(false);
  WalkCam.hide();movieSound?.pause();fastMode=false;
  closePanel();watching=false;$('play').hidden=$('movie').hidden=true;
  $('start').hidden=false;finishVars.film.value=0;setTime(chosenTime);
  $('begin').textContent=visited.size?'再逛校园　→':'自由探索　→';$('shelf').hidden=!count()&&!snapshots.length;
}
function playMovie(){
  soundtrack();
  watching=true;clockStart=performance.now();$('start').hidden=true;$('movie').hidden=false;
  $('reel').width=1280;$('reel').height=720;renderer.setSize(1280,720,false);
  frameState.w=0;
}
function heading(){
  const t=playingTime*.086;
  const view=[-8.1+sin(t)*1.42,1.83,50+1.27*cos(t),-8.1,5.42,23,42];
  if(innerWidth<innerHeight)view.splice(0,7,0,1.82,58,0,5,23,38);
  view[6]=fits(view[6]);pose(view);updateRideView(0);drawWorld(playingTime);
}
function animate(now){
  // Limit tab resume jumps. Smaller internal steps handle collision sweeps.
  const dt=clamp((now-last)/1000,0,.125);last=now;
  if(!activePage&&!document.hidden&&!renderer.getContext().isContextLost()){
    playingTime+=dt;
    if(Avenue7.active){size();Avenue7.tick(dt);requestAnimationFrame(animate);return}
    if(!started||watching){Traffic7.tick(dt);Crowd.tick(dt)}
    if(watching){
      const t=movieSound&&!movieSound.paused?movieSound.currentTime:(now-clockStart)/1000;
      if(t>=filmDuration)home();
      else{filmPose(t);filmOverlay(t);$('reel').getContext('2d').drawImage(filmCanvas,0,0)}
    }else{
      size();if(started){move(dt);drawPlayer(dt)}else heading();
    }
  }
  requestAnimationFrame(animate);
}
function pointerLook(){
  canvas.onpointerdown=e=>{
    if(!started||activePage||drag||document.pointerLockElement)return;
    motion.shift=0;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const gain=(e.pointerType==='touch'?clamp(2.55/innerWidth,.0046,.0072):.0046)*hero.fov/60;
    motion.shift+=hypot(e.clientX-drag.x,e.clientY-drag.y);
    lookBy((e.clientX-drag.x)*gain,-(e.clientY-drag.y)*gain*(e.pointerType==='touch'?.74:1));
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
  canvas.onwheel=e=>{
    if(!started||activePage||Avenue7.active)return;
    if(WalkCam.follow&&!cameraOpen&&!hero.alt&&!fieldFocus)WalkCam.radius=clamp(WalkCam.radius+Math.sign(e.deltaY)*.32,2.15,6.5);
    else hero.fov=clamp(hero.fov+Math.sign(e.deltaY)*4,15,89);
  };
  const joy=$('joystick');
  joy.onpointerdown=e=>{
    if(!started||activePage||joystickId!==null)return;
    joystickId=e.pointerId;joy.setPointerCapture(e.pointerId);
    joy.onpointermove(e);
  };
  joy.onpointermove=e=>{
    if(joystickId!==e.pointerId||activePage||!joy.hasPointerCapture(e.pointerId))return;
    const box=joy.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
    const radius=min(box.width,box.height)*.33, length=hypot(x,y);
    const scale=length?clamp((length/radius-.14)/.86)/length:0;
    joyX=x*scale;joyY=y*scale;
    if((Garage.active||ride.active)&&abs(joyY)<.29*abs(joyX))joyY=0;
    $('stick').style.transform='translate('+joyX*radius+'px,'+joyY*radius+'px)';
  };
  joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{
    if(joystickId!==e.pointerId)return;
    joystickId=null;joyX=joyY=0;$('stick').style.transform='';
  };
}
function bind(){
  Avenue7.bind();
  $('pickName').textContent='角色 · '+Wardrobe.name;
  $('pickName').onclick=$('peopleBtn').onclick=Wardrobe.show;
  $('begin').onclick=startWalk;
  $('tryCar').onclick=()=>{initAudio();quickVisit6('drive')};
  $('phase17').onclick=()=>{Garage.phase();$('phase17').blur()};
  $('model17').onclick=()=>{Garage.changeModel();$('model17').blur()};
  $('carBtn').onclick=()=>{Garage.toggle();$('carBtn').blur()};
  $('viewBtn').onclick=()=>WalkCam.toggle();$('jumpBtn').onclick=jump;
  $('cameraMode').onclick=()=>setCamera(!cameraOpen);
  $('how').onclick=help;Touch18.bind();
  $('shelf').onclick=$('albumBtn').onclick=albumPanel;
  $('watch').onclick=playMovie;$('stopMovie').onclick=home;
  $('close').onclick=closePanel;
  $('modal').onclick=e=>{if(e.target===$('modal'))closePanel()};
  $('mini').onclick=$('mapBtn').onclick=mapPanel;
  $('timeBtn').onclick=sunToggle;$('droneBtn').onclick=drone;
  $('boostBtn').onclick=toggleFast;bindFlightPad();
  $('aim').onclick=()=>{centerGoal();drawPlayer(0)};
  $('zoom').onclick=()=>hero.fov=hero.fov<=26?60:hero.fov<=42?24:40;
  $('shutter').onclick=shutter;
  const actions={KeyU:backtrack17,KeyN:()=>Garage.phase(),KeyR:()=>Garage.changeModel(),KeyJ:Wardrobe.show,KeyV:()=>WalkCam.toggle(),KeyY:toggleRide,KeyF:()=>{
    if(Garage.toggle())return;
    if(cameraOpen&&(fieldFocus||shotReady().near))$('aim').click();
    else if(ride.active){ride.look=0;hero.yaw=ride.heading;hero.tilt=0}
    else if(WalkCam.follow)hero.tilt=.01;
  },KeyP:albumPanel,KeyM:mapPanel,KeyT:sunToggle,KeyB:drone,KeyX:toggleFast,KeyC:()=>setCamera(!cameraOpen),KeyH:toggleQuiet,
    Space:()=>{if(cameraOpen)quickShot();else if(!ride.active)jump()}};
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(Avenue7.active){Avenue7.press(e);return}
    if(e.code==='KeyG'&&!activePage&&!watching&&!e.repeat){Avenue7.enter();return}
    if(e.code==='Escape'&&!e.repeat){
      if(document.pointerLockElement){document.exitPointerLock();return}
      if(watching)home();else if(activePage)closePanel();else if(CampusNav.active)CampusNav.stop("已停止自动步行");else if(quietView)toggleQuiet();else if(cameraOpen)setCamera(false);else if(started)help();return;
    }
    if(activePage||watching)return;
    if(!started){if(e.code==='Enter'&&e.target.tagName!=='BUTTON')$('begin').click();return}
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
    if(e.repeat&&!keys.has(e.code))return;
    keys.add(e.code);

    if(!e.repeat&&actions[e.code])actions[e.code]();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  const interrupt=()=>{releaseMotion();if(document.pointerLockElement)document.exitPointerLock()};
  addEventListener('blur',interrupt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
  addEventListener('shipai:toggle-bike',toggleRide);
  pointerLook();setupMouse();
}
function quickVisit6(key){
  if(key==='pink'){
    travel(stations.findIndex(s=>s.name==='东区异木棉'));
    toast(touchDevice18.matches?'东区异木棉 · 拖动看花，两指缩放':'东区异木棉 · 拖动看花，滚轮缩放');
    return;
  }
  const title={parking:'东区停车带',lawn:'三教草院',court:'东区篮球场',track:'旧田径场',eastcourt:'东湖球场南门',conference:'国际会议厅',library:'图书馆西角',eastlake:'东湖柳荫步道',southgate:'南门',lake:'情人桥侧拱',deck:'情人桥桥面',alley:'涂鸦小径石阶',west:'文科楼正门',drive:'西门街车'}[key];
  if(!title)return;
  const i=campusViews.findIndex(p=>p.title===title);
  visitField(i);
  if(!started)return;
  if(key==='parking'){
    leavePreview();WalkCam.follow=true;WalkCam.snap=true;drawPlayer(0);
    toast(touchDevice18.matches?'左下摇杆移动 · 拖动画面转头':'东区停车带 · W 穿过车缝，S 退回车道，U 步行脱困');
  }else if(key==='drive')toast(Garage.nearest()?(touchDevice18.matches?'点右下角「上车」开始试驾':'按 F 或点上车 · W 前进，S 刹车或倒车'):'车已移动，可在街边选择其他汽车');
  else if(touchDevice18.matches)toast(title+' · 摇杆移动，拖动画面转头');
  else if(key==='lake'||key==='deck')toast('情人桥 · 拖动环视，WASD 漫游，Y 骑行，T 切换光线');
  else if(key==='alley')toast(title+' · 直走上台阶');
  else toast(title+' · 拖动环视，WASD 漫游，T 切换光线');
}
async function boot(){
  await buildCampus();finishMaterials();windSetup();indexCameraWalls();collisionIndex();Crowd.init();CampusNav.init();Traffic7.init();
  if(studio){
    size();pose(views[0]);drawWorld(1);$('intro').hidden=true;return;
  }
  restore();readVisits();bind();if(typeof RideView!=='undefined')RideView.init();size();heading();home();
  if(renderer.getContext().isContextLost())return;
  $('intro').hidden=true;
  const tour=location.hash.match(/^#tour(?:-(\d{1,3}))?$/);
  if(tour){Avenue7.enter();if(tour[1]&&Avenue7.lots[tour[1]-1])Avenue7.landmark(Avenue7.lots[tour[1]-1])}
  else quickVisit6(location.hash.slice(1));
  if(lightRestart)toast('已用流畅画质恢复 · 可在游玩指南切换画质');
  requestAnimationFrame(animate);
}
function launch(){
 boot().catch(e=>{console.error(e.stack||e);$('loadmsg').textContent='场景加载未完成 · '+e.message});
}
if(studio)launch();else requestAnimationFrame(()=>requestAnimationFrame(launch));
