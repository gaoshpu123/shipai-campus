
'use strict';
const T=THREE, V=T.Vector3, PI=Math.PI, TAU=2*PI;
const {cos,sin,abs,hypot,max,min,floor,sqrt,pow}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(v,b)), mix=(a,b,t)=>a+(b-a)*t;
let seed=19331106;
function rand(a=0,b=1){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return mix(a,b,seed/4294967296);
}
const pick=a=>a[floor(rand(0,a.length))];
const touchDevice18=matchMedia('(pointer:coarse)');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(59,1,.23,1450);
const canvas=document.getElementById('scene');
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
const studioQuality=location.search.includes('studio');
const restoreKey='shipai-light-restart';
let lightRestart=false;
try{
  if(!studioQuality){
    lightRestart=sessionStorage.getItem(restoreKey)==='1';
    sessionStorage.removeItem(restoreKey);
  }
}catch{}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  document.getElementById('intro').hidden=false;
  if(!studioQuality)try{sessionStorage.setItem(restoreKey,'1')}catch{}
  document.getElementById('loadmsg').textContent='图形设备暂停了。恢复后将以流畅画质重新载入，也可关闭其他三维页面后刷新。';
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
scene.fog=new T.FogExp2(0xc2e1eb,.00224);
const sun=new T.DirectionalLight(0xffedcb,2.32), ambient=new T.HemisphereLight(0xfff9ec,0xa4b8bd,1.86);
scene.add(sun,sun.target,ambient);
sun.castShadow=true;
const sh=sun.shadow;
sh.mapSize.setScalar(studioQuality?4096:lightRestart||touchDevice18.matches?1024:2048);
Object.assign(sh.camera,{near:5,far:420,left:-68,right:68,bottom:-68,top:68});
sh.camera.updateProjectionMatrix();
sh.bias=-.0001;sh.normalBias=.023;sh.radius=2;
const sunlight=new V(-.66,.94,.59).normalize();
const mat=new T.MeshLambertMaterial(), glow=new T.MeshBasicMaterial({color:0xfff6ca});
const glass=new T.MeshLambertMaterial({emissive:0x0c2833});
const geos={
  box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(.5,.5,1,12),
  cone:new T.CylinderGeometry(.15,.5,1,9),
  rock:new T.DodecahedronGeometry(.5,0),ball:new T.IcosahedronGeometry(.5,1),
  puff:new T.IcosahedronGeometry(.5,0),tile:new T.PlaneGeometry()
};
// Store instances in spatial cells. Off-camera streets then cost no draw or shadow work.
let stampingCar=null;
const groups=new Map(), dummy=new T.Object3D(), up=new V(0,1,0);
const tint=new T.Color(), vector=new V(), solids=[], avenues=[], labels=[];
let shadowCenter=new V(10000,0,10000), evening=0;
function instance(type,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,material=mat,cast=true){
  if(Site17.mode===1){x=Site17.arts(x);w*=.743}else if(Site17.mode===2)x-=78;
  const key=[type,material.id,floor((x+46)/102),floor((z+46)/102),cast].join('/');

  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
  if(rx?.isQuaternion) dummy.quaternion.copy(rx);
  else dummy.rotation.set(rx,ry,rz,'YXZ');
  dummy.updateMatrix();
  const item=[dummy.matrix.clone(),tint.set(color).clone()];
  if(stampingCar?.proxy){
    const [m,tone]=item;
    m.elements[13]-=.084;
    stampingCar.parts.push({m,tone,type,mesh:{material},localOnly:true});return;
  }
  if(!groups.has(key))groups.set(key,{type,material,cast,items:[]});
  if(stampingCar)item.car=stampingCar;
  Branch12.tag(item,type,material);
  groups.get(key).items.push(item);
}
// Reuse the campus instance cells. Close groups retain all original geometry.
// Order opaque details by size once, then draw shorter prefixes from the same GPU buffers.
const sceneryBands=[],streetSigns=[];
const simpler={
  cone:new T.CylinderGeometry(.15,.5,1,5,1,true),
  cyl:new T.CylinderGeometry(.5,.5,1,6),
  ball:new T.IcosahedronGeometry(.5,0),
  tire:new T.TorusGeometry(.263,.071,4,10).rotateY(PI/2),
  rim:new T.CylinderGeometry(.2,.2,.149,7).rotateZ(PI/2),
  bicycleWheel:new T.TorusGeometry(.226,.039,4,9)
};
function itemBand(type,item){
  const a=item[0].elements;
  const w=hypot(a[0],a[1],a[2]),h=hypot(a[4],a[5],a[6]),d=hypot(a[8],a[9],a[10]);
  const wide=max(w,h,d),area=max(w*h,h*d,w*d);
  if(type==='cone')return w<.125?3:w<.20?2:h>=2?0:1;
  if(type==='tile')return w*h<.45?3:w*h<2?2:0;
  if(type==='cyl')return w>8||h>3&&w>.09?0:w<.08&&d<.08?3:area<.4?2:1;
  if(type==='box')return area<.075?3:area<.37?2:wide<2.5&&area<1.48?1:0;
  if(type==='ball'||type==='rock'||type==='puff')return wide<.36?3:wide<1?2:1;
  if(type==='flower10'||type==='pad10'||type==='lotus'||type==='bicycleWheel'||type==='rim')return 2;
  return 0;
}
// Infer solid tree bases and elevated obstacles from the final, transformed instances.
// Do this after placement so a new collider cannot change procedural placement elsewhere.
function indexStreetGeometry(){
  const extent=new T.Box3();
  for(const {type,material,items} of groups.values()){
    const trunk=type==='cone'&&material===bark,scenic=type.startsWith('building-'),tree=type.startsWith('tree_');
    if(!trunk&&!tree&&!scenic&&type!=='box'&&type!=='cyl')continue;
    const g=geos[type];
    if(!g.boundingBox)g.computeBoundingBox();
    for(const [m] of items){
      const a=m.elements;
      if(trunk&&a[13]-.5*a[5]<.18&&a[5]>2.5){
        const x=a[12]-.5*a[4],z=a[14]-.5*a[6],w=hypot(a[0],a[1],a[2]);
        wall(x,z,w*.92,w*.92);
      }
      if(!scenic&&!tree&&!trunk&&a[13]+.5*(abs(a[1])+abs(a[5])+abs(a[9]))<2.8)continue;
      extent.copy(g.boundingBox).applyMatrix4(m);
      const {min:l,max:h}=extent;
      if(h.y<2.8)continue;
      if(trunk&&a[5]<1.4)continue;
      if(tree)markAirspace(a[12]-1,a[14]-1,a[12]+1,a[14]+1,h.y);
      else markAirspace(l.x,l.z,h.x,h.z,h.y);
    }
  }
}
function bake(){
  Grounds17.stabilise();indexFloor();Blossom18.build();indexStreetGeometry();NightStreet.init();Avenue7.collect();
  for(const {type,material,items,cast} of groups.values()){
    const band=[0,0,0,0];
    if(!studioQuality){
      const leaves=type==='tile'&&sprays.includes(material)||type==='bloomFan18';
      let i=0;
      for(const it of items){
        const small=itemBand(type,it);
        it[2]=leaves?max(small,[0,1,2,1][i++%4]):small;
        band[it[2]]++;
      }
      if(band[0]!==items.length)items.sort((a,b)=>a[2]-b[2]);
    }
    const mesh=new T.InstancedMesh(geos[type],material,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);items[i].car?.parts.push({mesh,i,m,tone:c,type})});
    Branch12.bake(mesh,items);
    mesh.castShadow=cast;
    mesh.receiveShadow=material!==glow;
    mesh.computeBoundingSphere();scene.add(mesh);
    if(!studioQuality&&(band[0]!==items.length||simpler[type])){
      mesh.computeBoundingBox();
      sceneryBands.push({mesh,box:mesh.boundingBox,full:geos[type],low:simpler[type],
        sizes:[items.length,band[0]+band[1]+band[2],band[0]+band[1],band[0]]});
    }
    mesh.matrixAutoUpdate=false;
  }
  groups.clear();
}
function districtDetail(){
  if(studioQuality)return;
  const eye=camera.position,zoom=clamp(camera.fov/60,.15,1.2)*(1+clamp((eye.y-17)/65)*.36);
  for(const {mesh,box,full,low,sizes} of sceneryBands){
    const depth=box.distanceToPoint(eye)*zoom;
    const band=depth<57?0:depth<118?1:depth<(eye.y>25?296:260)?2:3;
    mesh.count=sizes[band];mesh.visible=mesh.count>0;
    if(low)mesh.geometry=band&&!(full===geos.cyl&&box.max.x-box.min.x>88)?low:full;
  }
  for(const o of streetSigns)o.visible=o.position.distanceToSquared(eye)*zoom*zoom<o.userData.readable;
}
function box(x,y,z,w,h,d,c,ry=0,m=mat,cast=true){
  instance('box',x,y,z,w,h,d,c,0,ry,0,m,cast);
}
function disk(x,y,z,r,h,c,rz=r,m=mat,cast=false){
  instance('cyl',x,y,z,2*r,h,2*rz,c,0,0,0,m,cast);
}
function ell(x,y,z,w,h,d,c,detail='rock'){
  instance(detail,x,y,z,w,h,d,c,rand(-.22,.22),rand(0,PI),rand(-.22,.22));
}
function beam(a,b,r,c,type='cyl',width=r){
  vector.subVectors(new V(...b),new V(...a));
  const h=vector.length(), q=new T.Quaternion().setFromUnitVectors(up,vector.normalize());
  instance(type,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,h,r,c,q);
}
function wall(x,z,w,d){
  if(Site17.mode===1){x=Site17.arts(x);w*=.743}else if(Site17.mode===2)x-=78;
  solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
}
function block(x,z,w,h,d,color){
  box(x,h/2,z,w,h,d,color);wall(x,z,w,d);
  shade(x,z,w*1.36+6,d*1.42+6,.27);
}
function texture(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  // Procedural paint layers can issue tens of thousands of paths. Rasterise
  // these one-off textures on the CPU before uploading one final bitmap.
  draw(cv.getContext('2d',{willReadFrequently:true}),w,h);
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const blob=new T.MeshBasicMaterial({map:texture(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#1d2731ee');g.addColorStop(.52,'#1c273294');g.addColorStop(1,'#18273200');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
}),transparent:true,depthWrite:false,opacity:.48});
function shade(x,z,w,d,strength=.4,y=.16){
  instance('tile',x,y,z,w,d,1,0xffffff,-PI/2,0,0,blob,false);
}
const signMaps=new Map();
function sign(text,x,y,z,w,h,color='#554134',font='KaiTi',rot=0,bg=null){
  const sizePx=clamp(text.length*92,192,1536);
  const key=JSON.stringify([text,w,h,color,font,bg]);
  const t=signMaps.get(key)||texture(sizePx,clamp(Math.round(sizePx*h/w),48,200),(ctx,W,H)=>{
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    const size=min(W/text.length*1.04,H*.91);
    ctx.font='bold '+size+'px "'+font+'", "Microsoft YaHei",sans-serif';
    if(font==='Arial'){
      ctx.font='bold 96px Arial';
      const span=ctx.measureText(text).width;
      ctx.translate(W/2,H*.535);
      ctx.scale(W*.99/span,H*.0108);
      ctx.fillText(text,0,0);
    }else{
      Array.from(text).forEach((char,i)=>ctx.fillText(char,(i+.5)*W/text.length,H*.53));
    }
  });
  signMaps.set(key,t);
  const bright=text.includes('交流中心')||(text.includes('欢迎')&&!text.includes('2026'))||text==='华师大厦'||text==='雍园';
  const m=new T.MeshLambertMaterial({map:t,transparent:true,alphaTest:.1,side:T.FrontSide,emissive:bright?0xffffff:0x181818,emissiveMap:t,emissiveIntensity:bright?1.17:.17});
  const ribbon=text==='SOUTH CHINA NORMAL UNIVERSITY';
  const face=new T.PlaneGeometry(w,h,ribbon?48:1,1);
  if(ribbon){
    // Follow the embossed banner along its entire curve, including the upturned ends.
    const p=face.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=abs(2*p.getX(i)/w);
      p.setY(i,p.getY(i)+h*1.98*a*a*(2.16-1.16*a));
    }
  }
  const panel=new T.Mesh(face,m);
  panel.rotation.y=rot;panel.position.set(x,y,z);panel.receiveShadow=!ribbon;scene.add(panel);
  panel.userData.readable=clamp(max(w*72,h*220),85,465)**2;
  streetSigns.push(panel);
  if(bg){const reverse=panel.clone();reverse.rotation.y+=PI;scene.add(reverse);streetSigns.push(reverse)}
}
function ring(x,y,z,r,thick,c,rz=r,start=0,end=TAU,steps=64){
  const pt=a=>[x+r*cos(a),y,z+rz*sin(a)];
  for(let i=0;i<steps;i++)beam(pt(mix(start,end,i/steps)),pt(mix(start,end,(i+1)/steps)),thick,c,'box');
}
function path(x,z,X,Z,w,c,y=.04,thick=.065){
  const dx=X-x,dz=Z-z;
  box((x+X)/2,y-thick/2,(z+Z)/2,w,thick,hypot(dx,dz)+.08,c,Math.atan2(dx,dz),mat,false);
}
function road(x,z,X,Z,w=9){
  avenues.push([x,z,X,Z,w]);
  path(x,z,X,Z,w+4,0xccc5b1,.053);
  path(x,z,X,Z,w,0x737f85,.067);
  const len=hypot(X-x,Z-z),dx=(Z-z)/len,dz=-(X-x)/len;
  for(const s of [-1,1]){
    const ox=dx*s*(w*.5-.28),oz=dz*s*(w*.5-.28);
    path(x+ox,z+oz,X+ox,Z+oz,.1,0xf5eed2,.078);
  }
  if(w<8)return;
  for(let i=2;i<len-4;i+=7){
    path(mix(x,X,i/len),mix(z,Z,i/len),mix(x,X,(i+3)/len),mix(z,Z,(i+3)/len),.13,0xf3dfa0,.08);
  }
}
function setTime(value){
  evening=value;
  const night=value===2;value=min(1,value);
  const blend=(a,b)=>new T.Color(a).lerp(new T.Color(b),value);
  scene.fog.color.copy(blend(0xc8d9e5,0xe5b999));
  ambient.color.copy(blend(0xfffcf2,0xffded9));ambient.groundColor.copy(blend(0xb9bdc4,0x8f81be));
  ambient.intensity=mix(1.95,1.04,value);
  sun.color.copy(blend(0xfff3e0,0xffc488));sun.intensity=mix(3.12,2.78,value);
  sunlight.set(mix(-.71,-1,value),mix(1.22,.43,value),mix(.67,.28,value)).normalize();
  glass.emissive.copy(blend(0x122d33,0xa76a37));glow.color.copy(blend(0xfff8da,0xffca76));
  skyVars.uDusk.value=value;skyVars.uNight.value=Number(night);
  if(night){
    scene.fog.color.setHex(0x223957);ambient.color.setHex(0xc0d7ff);ambient.groundColor.setHex(0x7489b9);
    sun.color.setHex(0xaccbff);sunlight.set(.38,.86,-.31).normalize();
    glass.emissive.setHex(0x956437);glow.color.setRGB(1.68,1.32,.88);
  }
  shadowCenter.x=10000;
}
const skyVars={uNight:{value:0},uSun:{value:sunlight},uDusk:{value:0},uTime:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(1150,24,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:skyVars,
  vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`
  varying vec3 v; uniform vec3 uSun; uniform float uDusk, uTime;
  float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);}
  float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 d=normalize(v);
    float s=max(0.,dot(d,uSun)),h=pow(max(0.,d.y),.53);
    vec3 day=mix(vec3(.83,.93,1.),vec3(.11,.55,.88),smoothstep(0.,.85,h));
    vec3 dusk=mix(vec3(1.,.73,.55),vec3(.29,.41,.74),h);
    vec3 color=mix(day,dusk,uDusk);
    if(d.y>0.005){
      vec2 uv=(d.xz/(d.y+.075))*2.65+vec2(uTime*.012,0.);
      float a=noise(uv)*.58+noise(uv*2.1)*.25+noise(uv*5.)*.115+noise(uv*12.)*.055;
      float cloud=smoothstep(.54,.68,a)*smoothstep(.015,.17,d.y);
      color=mix(color,mix(vec3(1.,.996,.97),vec3(1.,.8,.77),uDusk),cloud*.91);
    }
    color+=vec3(1.,.68,.42)*(.16*pow(s,6.)+.48*pow(s,90.)+smoothstep(.99965,.99991,s));
    gl_FragColor=vec4(pow(color,vec3(1.64)),1.);
  }`
}));
sky.renderOrder=-10;scene.add(sky);
function shadows(){
  const direction=camera.getWorldDirection(new V());
  const altitude=camera.position.y, flight=clamp((altitude-14)/78);
  const aim=direction.clone().multiplyScalar(mix(32,clamp(altitude/max(.35,-direction.y),48,225),flight)).add(camera.position);
  aim.y=0;
  const radius=68+Math.round(flight*8)*13;
  scene.fog.density=mix(.00224,.00174,flight);
  ambient.intensity=(evening===2?.62:mix(1.95,1.04,evening))*(1-.23*flight);
  sun.intensity=(evening===2?.43:mix(3.12,2.78,evening))*(1-.16*flight);
  if(aim.distanceTo(shadowCenter)<18+flight*18&&sh.camera.right===radius)return;
  if(sh.camera.right!==radius){
    Object.assign(sh.camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:590});
    sh.camera.updateProjectionMatrix();
    sh.normalBias=.023+.058*flight;
  }
  shadowCenter.copy(aim);
  sun.target.position.copy(aim);sun.position.copy(aim).addScaledVector(sunlight,198+flight*87);
  renderer.shadowMap.needsUpdate=true;
}
function drawWorld(time){
  // Increase precision for elevated reviews without clipping the walk camera.
  const near17=camera.position.y<39?.23:clamp((camera.position.y-max(38,flightClearance(camera.position.x,camera.position.z)))*.21,.23,65);
  if(Math.abs(near17-camera.near)>.0001){camera.near=near17;camera.updateProjectionMatrix();lakeStamp=-10}
  finishVars.near17.value=camera.near;
  Traffic7.render();
  skyVars.uTime.value=time;
  sky.position.copy(camera.position);
  updateDetail();districtDetail();Shore11.update();windTick(time);NightStreet.tick();shadows();Shore11.lighting();animateLife(time);passers(time);floatingFlowers(time);
  if(Shore11.active||Campus16.waterInView())reflectLake(time);
  facadeReflection();Shore11.finish();
}

;

const offlineAssets=/*SHIPAI:offlineAssets*/null;
