
'use strict';
// Non-destructive placement override, loaded before the collision and roof indices.
// The original coordinate system remains available to the street exhibition.
const Site17=(()=>{
  const arts=x=>9.6+.743*(x+68),hall=x=>x-78;
  const wings=new Set([69,235,236,237,238,239,300,301,302,303,304,305,306,307,308,641,642,643,644,654]);
  const chambers=new Set([74,290,291,292,344,652]);
  const moved=(p,fn)=>p.map(([x,z])=>[fn(x),z]);
  const shorten=([x,z])=>{
    const t=Math.max(0,Math.min(1,((702-x)*29+(-214.4-z)*20.2)/(29*29+20.2*20.2)));
    return [x+9*t,z+9*20.2/29*t];
  };
  for(const [id,fn] of [[16,arts],[20,hall]]){
    const shape=atlas.plan.forms[id];
    shape.outer=moved(shape.outer,fn);
    shape.holes=shape.holes.map(p=>moved(p,fn));
  }
  // Indexed against this version of the immutable source atlas, not unrelated props.
  if(!atlas.chunks[300][0].includes('文科楼')||!atlas.chunks[291][0].includes('国际会议厅')||
     Math.abs(atlas.walls[1169][0][0]-673.09)>.1)throw Error('场景底图版本不匹配');
  atlas.walls=atlas.walls.map((p,i)=>{
    if(i===1169)return p.map(shorten);
    if(i>=564&&i<=607)return moved(p,arts);
    if(i===156||i>=549&&i<=552||i>=672&&i<=675)return moved(p,hall);
    return p;
  });
  for(const [i,r] of atlas.sign.entries()){
    if(i>=228&&i<=247||i===339){r[1]=arts(r[1]);r[4]*=.743}
    if(i>=323&&i<=328)r[1]=hall(r[1]);
  }
  const road=atlas.plan.roads.find(([w,p])=>w===6&&p[0][0]===330.57)[1];
  road.splice(3,1,[353.63,81.60],[382,82.2]);
  function geometry(id,name,p){
    const fn=wings.has(id)?arts:chambers.has(id)?hall:null;
    if(!fn&&id!==353&&!name.startsWith('62D · 东区'))return null;
    const before=p.slice();
    if(fn){for(let i=0;i<p.length;i+=3)p[i]=fn(p[i]);return before}
    for(let i=0;i<p.length;i+=9){
      const x=(p[i]+p[i+3]+p[i+6])/3,z=(p[i+2]+p[i+5]+p[i+8])/3;
      if(id===353){
        if(x<515)continue;
        for(let k=i;k<i+9;k+=3){
          const line=Math.abs(z-22.5)<.2||Math.abs(z-53.5)<.2;
          p[k]=531.25+(p[k]-524)*(line?.60:1);
          if(line)p[k+2]+=z>30?6:0;
          else if(z>30&&z<49)p[k+2]+=6;
        }
      }else if(x>672.4&&x<702.6&&Math.abs(z+234.6-(x-673)*20.2/29)<.55){
        for(let k=i;k<i+9;k+=3)[p[k],p[k+2]]=shorten([p[k],p[k+2]]);
      }
    }
    return before;
  }
  const points=[
    [320,34],[339,34],[350,33],[378,33],[402,32],[336,48],[337,65],[384,72],[401,70],[401,52],
    [386,99],[347,75],[364,75],[406,97]
  ];
  // The shade tree count and random stream are preserved by transplanting the east row.
  const paths=[
    [[298,-3.7],[298,8],[297.55,12],[297.55,30],[323,30],[329,39],[392,39],[414.9,39],[420,39]],
    [[329,39],[330.57,69.74]],[[314.4,57],[330,57]],[[365,39],[361.48,18.25]],
    [[392,39],[392,83.6],[388,92.1],[381.15,92.1]],
    [[415,108],[420,108],[420,-38],[432,-38],[439,-32]],[[415.6,-38],[420,-38]],
    [[537.6,91],[537.6,-40],[517,-44],[502,-44],[494,-47]],[[537.6,31.5],[525,31.5]],
    [[657.6,-244],[661.8,-244]],[[669,-244],[669,-230.3],[691,-230.3],[691,-232.4]],
    [[688.7,-250.5],[691,-250.5]],[[691,-232.4],[704,-237],[730,-248],[750,-248],[813,-248],[813,-278.6],[797,-278.6]],
    [[730,-248],[737.5,-261],[737.5,-278.6]],[[750,-248],[750,-244]],[[767,-248],[767,-256.24]],
    [[702,-236.29],[704,-232.9],[713,-232.9]],
    [[537.6,91],[534,92],[526,92],[521,91]],
    [[10,-374.5],[12.57,-371.7]],[[-68,-316.4],[-68,-319.22]],
    [[-22.3,-348.439],[-17.35,-348.439]]
  ];
  const gates=[[[670.4,-246],[670.4,-266.5],[689.6,-266.5],[689.6,-252.3]],
    [[689.6,-248.7],[689.6,-232.5],[670.4,-232.5],[670.4,-242]]];
  for(const [lo,hi] of [[-23,27],[36,86]]){
    gates.push([[526.5,lo],[536,lo],[536,(lo+hi)/2-1.7]],[[536,(lo+hi)/2+1.7],[536,hi],[526.5,hi]]);
  }
  function field(x,z){return x>526.5&&x<536&&(z>-23&&z<27||z>36&&z<86)}
  function onMap(ctx,X,Y,s){
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    function line(group,color,w){
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,w*s);
      for(const row of group){
        ctx.beginPath();for(const [x,z] of row)ctx.lineTo(X(x),Y(z));ctx.stroke();
      }
    }
    ctx.fillStyle='#719e7d';
    for(const [x,z,w,d] of [[526.5,-23,9.5,50],[526.5,36,9.5,50],[671.5,-265.63,17.2,32.12]])ctx.fillRect(X(x),Y(z),s*w,s*d);
    line(paths,'#efe3c5',2.3);line(gates,'#335e50',.37);
    ctx.restore();
  }
  return {arts,hall,geometry,points,paths,gates,field,road,onMap,mode:0};
})();


;

'use strict';
// Dominant elevations in metres. Plane origin lies on the window line. Normals point out.
const elevations=[
  [atlas.plan.lifeCourt.west-.12,-51.625,-PI/2,26.625],[-90.275,atlas.plan.lifeCourt.north-.12,PI,26.675],
  [-90.275,atlas.plan.lifeCourt.south+.12,0,26.675],
  [-143,-364,PI,32],[-57,-601,0,22],[-137,-273,0,24],[-139,-237,PI,16],
  [3,-271,0,52],[0,-108,0,56],[-60.5,-51,PI/2,27],[50,-54,-PI/2,24],
  [161,-26,0,29],[156,-107,0,29],[261,13.4,PI,35],[170,30.9,PI,24],
  [379,-99,PI,28],[352,-252,PI+.084,25],[325,-210,-PI/2+.082,23],[351,-401,0,30],[141,-245,PI,28],
  [145,-334,0,35],[78,-327,0,26],[12.572,-365,PI,17.8],[364.335,-6.315,PI+.55,39],[601.48,-119,0,13],[259,-141,0,31],[257,-224,PI,32],
  [284,-397,0,27],[-68,-324.5,-.023,12],[145,-190,0,29],[158,-87,PI,27]
].map(([x,z,a,w])=>({p:new V(x,0,z),n:new V(sin(a),0,cos(a)),w}));
const facadeCam=new T.PerspectiveCamera();
const paneTarget=new T.WebGLRenderTarget(8,8,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
const paneVars={paneView:{value:null},paneMatrix:{value:new T.Matrix4()},panePlane:{value:new T.Vector4()},paneAmount:{value:0}};
const gaze=new V(),hit=new V(),lookPoint=new V(),plane=new T.Plane(),oblique=new T.Vector4(),qClip=new T.Vector4();
const galleryFloor={p:new V(0,.898,-140),n:new V(0,1,0),gallery:true};
const statueSides=[
  {p:new V(421.0795,0,-300),n:new V(-1,0,0),statue:true},
  {p:new V(422.9205,0,-300),n:new V(1,0,0),statue:true}
];
const statueCenter=new V(422,2.08,-300);
function primaryElevation(){
  const pos=camera.position;
  camera.getWorldDirection(gaze);
  const distance=hit.subVectors(statueCenter,pos).length();
  if(distance<9&&pos.y<5.6&&hit.dot(gaze)>distance*.74){
    const side=statueSides[pos.x<422?0:1];
    if(hit.subVectors(pos,side.p).dot(side.n)>.13)return side;
  }
  if(abs(pos.x)<9.6&&pos.z< -102&&pos.z> -179&&pos.y<6.1&&pos.y>1.12&&gaze.y<.53)return galleryFloor;
  let best=64,selected=null;
  for(const el of elevations){
    const cosAngle=-gaze.dot(el.n);
    if(cosAngle<.23)continue;
    const dist=hit.subVectors(pos,el.p).dot(el.n);
    if(dist<1||dist>best)continue;
    hit.addScaledVector(gaze,dist/cosAngle);
    const offset=abs(hit.x*el.n.z-hit.z*el.n.x);
    if(offset>el.w+1.5)continue;
    const score=dist/cosAngle+max(0,offset-el.w*.7)*2;
    if(score<best){selected=el;best=score}
  }
  return selected;
}
// Reproject a recent shop-window reflection only while the projected view remains close.
const paneCache={el:null,pos:new V(),dir:new V(),stamp:-1,dusk:-1,fov:0,aspect:0};
function facadeReflection(){
  paneVars.paneAmount.value=0;
  paneVars.paneView.value=null;
  if(fidelity<.9||camera.position.y>31)return;
  const el=primaryElevation();
  if(!el){paneCache.el=null;return}
  if(!studioQuality&&!el.gallery&&!el.statue&&camera.position.x< -95&&camera.position.z< -314){
    const prev=paneCache;
    if(prev.el===el&&prev.dusk===evening&&prev.aspect===camera.aspect&&abs(prev.fov-camera.fov)<.45&&
       prev.pos.distanceToSquared(camera.position)<.25&&prev.dir.dot(gaze)>.9992&&
       playingTime>=prev.stamp&&playingTime-prev.stamp<.126){
      paneVars.paneView.value=paneTarget.texture;paneVars.paneAmount.value=1;return;
    }
    prev.el=el;prev.stamp=playingTime;prev.dusk=evening;prev.aspect=camera.aspect;prev.fov=camera.fov;
    prev.pos.copy(camera.position);prev.dir.copy(gaze);
  }else paneCache.el=null;
  // The reflected camera looks through an oblique near plane. Geometry on the
  // indoor side is clipped, so people, traffic and foliage stay in the right street.
  const {p,n}=el;
  plane.setFromNormalAndCoplanarPoint(n,p);
  const dist=plane.distanceToPoint(camera.position);
  facadeCam.position.copy(camera.position).addScaledVector(n,-2*dist);
  facadeCam.up.set(0,el.gallery?-1:1,0);
  facadeCam.lookAt(lookPoint.copy(facadeCam.position).add(gaze.reflect(n)));
  facadeCam.updateMatrixWorld();
  const proj=facadeCam.projectionMatrix.copy(camera.projectionMatrix);
  paneVars.paneMatrix.value.multiplyMatrices(proj,facadeCam.matrixWorldInverse);
  paneVars.panePlane.value.set(n.x,n.y,n.z,plane.constant);
  plane.constant-=el.statue?.025:el.gallery?.029:.61;
  plane.applyMatrix4(facadeCam.matrixWorldInverse);
  oblique.set(...plane.normal.toArray(),plane.constant);
  const m=proj.elements;
  qClip.set(Math.sign(oblique.x)/m[0],Math.sign(oblique.y)/m[5],-1,(1+m[10])/m[14]);
  oblique.multiplyScalar(2/oblique.dot(qClip));
  m[2]=oblique.x;m[6]=oblique.y;m[10]=oblique.z+1;m[14]=oblique.w;
  facadeCam.projectionMatrixInverse.copy(proj).invert();
  const w=el.statue?320:studioQuality?1024:640;
  paneTarget.setSize(w,Math.max(128,Math.round(w/camera.aspect)));
  pools.visible=false;
  sky.position.copy(facadeCam.position);
  renderer.setRenderTarget(paneTarget);renderer.render(scene,facadeCam);
  renderer.setRenderTarget(null);sky.position.copy(camera.position);
  pools.visible=true;
  paneVars.paneView.value=paneTarget.texture;
  paneVars.paneAmount.value=1;
}
// Local coordinates derived from each rectangular glass facet. They remain anchored
// to the window even on rotated buildings, without a second set of exported UVs.
function windowCoordinates(p,finish){
  const uvw=new Uint16Array(p.length);
  for(let k=0;k<p.length;k+=9){
    const id=finish[k/3];
    if(id!==2&&id!==9)continue;
    const x=Math.min(p[k],p[k+3],p[k+6]), X=Math.max(p[k],p[k+3],p[k+6]);
    const y=Math.min(p[k+1],p[k+4],p[k+7]),Y=Math.max(p[k+1],p[k+4],p[k+7]);
    const z=Math.min(p[k+2],p[k+5],p[k+8]),Z=Math.max(p[k+2],p[k+5],p[k+8]);
    if(Y-y<.52||X-x+Z-z<.22)continue;
    const axis=X-x>Z-z?0:2,lo=axis?z:x;
    const width=hypot(X-x,Z-z),count=Math.max(1,Math.round(width/3.68));
    const salt=(Math.sin(x*47.36+y*71.26+z*13.47)*17947.057)%1;
    for(let j=k;j<k+9;j+=3){
      uvw[j]=Math.round((p[j+axis]-lo)/(axis?Z-z:X-x))*count*256;
      uvw[j+1]=Math.round((p[j+1]-y)/(Y-y)*4096);
      uvw[j+2]=1+Math.floor(30000*(salt+1));
    }
  }
  return new T.BufferAttribute(uvw,3);
}

;

'use strict';
// Local repairs follow studio/district_math.py. Keep the original walls elsewhere.
function mathWalls4(walls){
  const targets=[
    [132.89,-56.33,145.82,-51.30], // four treads and low podium
    [142.54,-56.12,150.88,-53.28]  // barrel-vaulted outside stair
  ];
  const fixed=walls.filter(p=>{
    const b=bounds(p);
    return !targets.some(t=>t.every((a,i)=>abs(a-b[i])<.011));
  });
  if(walls.length-fixed.length!==2)return walls;
  function rect(x,z,w,d){
    const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5;
    fixed.push([[a,c],[b,c],[b,e],[a,e]]);
  }
  // Continuous side parapets; do not box the treads or seal the bottom of the flight.
  for(const sign of [-1,1])rect(146.97,-54.699+1.117*sign,8.27,.131);
  rect(151.00,-54.699,.092,2.31);
  rect(150.17,-55.967,1.67,.283);
  rect(136.511,-55.244,.878,.878); // the planter next to the closed annexe
  for(let i=0;i<5;i++)for(const s of [-1,1])rect(142.6+2.03*i,-54.699+1.408*s,.054,.054);
  // 142534 starts facing the west wall. The tiled wing starts at x=131.6.
  rect(130.77,-66.87,2.86,21.38);
  rect(127.18,-64.79,.27,20.91);
  rect(127.18,-78.27,.27,.96);
  rect(129.88,-54.397,5.643,.124);
  rect(129.22,-78.691,4.365,.124);
  return fixed;
}
// Return local geometric height above the original 71 mm avatar reference.
function mathRise4(x,z){
  if(x>=124.02&&x<132.8&&z>=-78.75&&z<=-54.335){
    if(x>=127.03)return 1.009;
    if(z>=-77.79&&z<=-75.245)return .097+.152*clamp(1+floor((x-124.81)/.37),0,6);
  }
  if(x>=132.89&&x<=151.03&&z>=-56.33&&z<=-51.298){
    if(x>=142.8725&&z>=-55.816&&z<=-53.582){
      if(x>=149.46)return 4.32;
      return .667+.167*clamp(1+floor((x-142.8725)/.301),1,22);
    }
    if(x<=145.815){
      if(z<=-52.898)return .649;
      return .129+.13*clamp(1+floor((-51.298-z)/.4),1,4);
    }
  }
  if(x>=157.1&&x<=165.7&&z<=-21.05&&z>=-46.8){
    if(z> -21.7)return .051; // existing 122 mm asphalt meets the first tread at +285 mm
    if(z> -23.3)return .069+.145*clamp(1+floor((-z-21.7)/.4),1,4);
    if(z>=-45.2)return .649;
    if(x>=161)return .129+.13*clamp(1+floor((z+46.8)/.4),1,4);
  }
  return 0;
}
function mathRoof4(x,z){
  if(x<119||x>166||z< -81||z> -21)return Infinity;
  if(x>=142.6&&x<=150.72&&abs(z+54.699)<1.408){
    const t=(z+54.699)/1.408;
    return 3.12+(x-142.6)*.555/1.015+.597*sqrt(max(0,1-t*t));
  }
  if(x>128.54&&x<129.4&&abs(z+76.52)<.95)return 3.47;
  if(x>157.1&&x<165.7&&z<=-23.195&&z>=-44.63)return z< -26?3.613:4.04;
  if(x>159.79&&x<165.73&&z< -44.63&&z>=-47.77)return 3.60;
  if(x>137.88&&x<158.68&&z<=-44.91&&z>=-47.62)return 2.563;
  if(x>145.77&&x<163.97&&z<=-50.50&&z>=-53.21)return 2.563;
  if(x>133.9&&x<136.6&&z<=-54.54&&z>=-56.33)return 3.39;
  if(x>132.39&&x<132.68&&abs(z+49.7)<1.62)return 2.77;
  return Infinity;
}
function mathFourth(){
  const prev=seed;seed=142534;
  const pearl=0xe7e4da,iron4=0x393f3c,moss4=0x63763e,tile4=0xa39f94,lining=0xd9d3be;
  const slab=(x,z,w,d,top,c)=>box(x,(top-.072)/2,z,w,top+.072,d,c,0,mat,false);
  const skin=(x,z,w,d,top,c)=>box(x,top-.012,z,w,.024,d,c,0,mat,false);
  function waste(x,z){
    box(x,.636,z,.628,.886,.621,0x28332f);
    box(x,1.087,z,.687,.094,.684,iron4);
    box(x,1.156,z,.325,.077,.074,0x494f48);
    wall(x,z,.628,.621);
  }
  function reel(x,z,h,r,base,wire){
    const pine4=0xbb8c60;
    for(const y of [base+.032,base+h-.032]){
      disk(x,y,z,r,.066,pine4);
      disk(x,y+.034,z,r*.108,.007,iron4);
    }
    disk(x,base+h*.5,z,wire?r*.82:r*.37,h-.116,wire?0x292c2a:pine4);
    if(wire)for(let i=0;i<7;i++)disk(x,base+.094+(h-.188)*i/6,z,r*.838,.022,0x454646);
    wall(x,z,r*1.8,r*1.8);
  }
  function works(){
    // 142534 00:00–00:15. Retaining edge, short steps and raised service building.
    // West face is in the strip left clear between the existing pavement and rear wing.
    slab(129.915,-66.544,5.77,24.42,1.08,moss4);
    slab(125.525,-76.518,3.01,2.56,.168,0x7d7771);
    for(let i=0;i<6;i++){
      const x=124.995+i*.37,h=.168+.152*(i+1);
      slab(x,-76.518,.37,2.545,h,0x868078);
      skin(x-.161,-76.518,.036,2.545,h+.003,lining);
    }
    skin(128.2,-76.518,2.38,2.61,1.083,0x8b887e);
    box(127.18,.53,-64.79,.27,1.075,20.91,0x605d55);
    for(let j=0;j<3;j++){
      let z=-75.232;
      while(z<-54.36){
        const dz=min(rand(.41,.98),-54.34-z);
        const c=pick([0x827d71,0x716c65,0x8c8379,0x9a9385,0x736d68]);
        box(127.033,.302+j*.30,z+dz*.5,.085,.282,dz-.016,c,0,mat,false);
        z+=dz;
      }
    }
    skin(127.129,-64.79,.387,20.92,1.091,0xb2ab9e);
    // Low grey rendered elevation with bars, vents, conduit, two AC condensers and hydrant.
    box(130.77,2.99,-66.87,2.86,3.846,21.38,0x8b8a7f);
    box(130.72,4.973,-66.87,3.26,.178,21.86,0x74726a);
    box(129.153,5.249,-66.87,.153,.422,21.81,0x8e8b7f);
    box(129.33,1.293,-66.87,.104,.421,21.38,0x58554e);
    registerRoofs([129.05,5.46,-77.81,132.35,5.46,-56,129.05,5.46,-56]);
    box(129.302,2.251,-76.52,.116,2.36,1.496,0x65665e);
    box(128.987,3.52,-76.52,.79,.087,1.89,0x4e675d);
    box(129.217,2.29,-75.958,.04,.367,.048,0xccc6b0);
    for(const h of [1.264,2.915])for(let k=0;k<11;k++)box(129.212,h+.039*k,-76.52,.048,.012,1.36,0x464842,0,mat,false);
    box(129.221,2.005,-76.68,.045,.229,.656,pearl);
    disk(129.18,2.228,-75.952,.031,.221,0xe3ddcb);
    beam([129.342,3.834,-77.34],[128.804,4.407,-78.19],.063,0x363632);
    beam([128.804,4.407,-78.19],[128.54,4.412,-78.64],.098,iron4);
    for(const z of [-73.99,-71.13,-67.22,-64.4,-60.3,-57.96]){
      box(129.29,2.771,z,.158,1.478,1.41,0x414740);
      for(let k=-4;k<=4;k++)box(129.123,2.772,z+k*.156,.032,1.566,.025,0xc6c5b7);
      for(const j of [-.753,.0,.753])box(129.126,2.774+j,z,.059,.044,1.49,0xb6b5a8);
      for(let i=0;i<4;i++)box(129.305,4.071+.081*i,z+.479,.076,.045,.655,0x52524f);
    }
    for(const z of [-69.23,-62.28]){
      box(129.025,2.67,z,.658,.771,1.046,0xc0bfb3);
      beam([128.66,2.67,z],[128.87,2.67,z],.599,0x505750);
      for(let i=-3;i<=3;i++)box(128.64,2.67+i*.072,z,.041,.021,.48,0xaaa99e);
      box(129.207,3.92,z+.564,.086,2.11,.092,0xb7b1a1);
    }
    disk(128.662,1.578,-77.561,.117,.997,0xb52824);
    beam([128.662,1.844,-77.79],[128.662,1.844,-77.331],.164,0x9a2524);
    wall(128.662,-77.561,.261,.459);
    // Cable stock is outside the lane. Warning ribbon breaks at the stair access.
    slab(125.488,-64.765,2.976,20.96,.146,0x816e58);
    for(const [x,z,h,r,wire] of [[125.67,-74.03,.91,.6,true],[124.88,-72.67,.83,.51,false],
        [125.82,-64.54,.86,.539,false],[125.33,-62.91,.937,.564,true],[126.22,-61,.773,.47,false],[125.39,-59.72,.85,.505,false]]){
      reel(x,z,h,r,.146,wire);
    }
    for(let k=0;k<14;k++){
      const x=124.89+(k%6)*.214,y=.22+floor(k/6)*.114;
      beam([x,y,-71.721],[x,y,-65.39],.136,k%3?0xbbc1c0:0x797f85);
    }
    wall(125.48,-68.56,1.48,6.34);
    for(const z of [-75.01,-68.361,-61.703,-55.04]){
      disk(124.28,.671,z,.027,1.098,iron4);
      wall(124.28,z,.076,.076);
    }
    for(let j=0;j<3;j++)for(let k=0;k<17;k++){
      box(124.28,.954,-74.814+j*6.656+k*.392,.023,.049,.397,k%2?0xe8e2d0:0xc54e49,0,mat,false);
    }
    wall(124.28,-65.025,.045,19.99);
  }
  function lane(){
    // 00:16–00:32. Keep the centre of the gate approach and the full through pavement clear.
    slab(127.78,-51.094,8.27,2.526,.211,0x925949);
    for(let j=0;j<22;j++)skin(123.684+j*.388,-51.098,.023,2.54,.215,0x6e5044);
    for(let j=0;j<9;j++)skin(127.78,-52.307+j*.288,8.24,.018,.217,0x754337);
    for(const x of [125.43,126.44,127.45,128.46]){
      ebike(x,-51.97,1.29,0x1a94a8);
      wall(x,-51.97,.658,1.53);
    }
    for(const s of [-1,1]){
      const z=-49.79+s*1.792;
      disk(120.37,.557,z,.082,.929,0x303532);
      for(const y of [.456,.871])disk(120.37,y,z,.084,.103,0xe9aa14);
      wall(120.37,z,.176,.176);
    }
    waste(123.839,-46.96);
    for(const z of [-48.81,-48.319])bike(128.42,z,0x2884bd);
    wall(128.42,-48.56,1.942,.762);
    // Low kerb and stop tubes border the west parking strip. Slot the paving for grass.
    slab(128.65,-34.543,6.94,19.386,.102,0x88846b);
    for(let j=0;j<37;j++){
      const z=-43.844+j*.516;
      skin(128.65,z,6.934,.061,.108,moss4);
    }
    for(let j=0;j<12;j++)skin(125.497+.568*j,-34.543,.04,19.362,.109,0x75725e);
    for(const [z,c] of [[-40.124,0xe1e1d9],[-37.29,0xb9bbb4],[-33.651,0x9b9e9a],[-30.719,0xecece8]]){
      streetCar(128.526,z,PI*.5+.022,c);
    }
    for(const [z,n] of [[-39.21,9.98],[-29.26,8.818]]){
      slab(125.128,z,.236,n,.235,0x988d80);
      beam([125.25,.452,z-n/2],[125.25,.452,z+n/2],.062,0xc79928);
      for(let j=-2;j<=2;j++)beam([125.25,.085,z+j*n*.242],[125.25,.467,z+j*n*.242],.049,0xe5bc40);
      wall(125.188,z,.145,n);
    }
  }
  function front(){
    // 00:34–00:58. Shrubs and grass occupy the gap between the red path and the asphalt.
    // Keep old bicycles on the existing parking strip; align the grass to their south.
    slab(140.39,-12.636,29.873,5.437,.14,0x6e843f);
    for(const z of [-15.356,-9.929])skin(140.39,z,29.95,.112,.152,0xa9a396);
    for(let i=0;i<300;i++){
      const x=rand(125.6,155.2),z=rand(-15.19,-10.1),c=pick([0x819447,0x717e37,0x4e6625,0xbab293]);
      instance('tile',x,.145,z,rand(.061,.223),rand(.038,.196),1,c,-PI/2,rand(-3,3),0,mat,false);
    }
    for(const [x,z] of [[128.28,-13.7],[133.06,-14],[139.346,-14.221],[145.13,-13.711],[149.91,-14.392],[153.847,-14.016]]){
      const h=rand(.843,1.026);
      disk(x,.354,z,.094,.469,0x654b38);
      instance('ball',x,.127+h*.44,z,1.382,.917*h,1.27,0x56742e,0,rand(.1,2),0,mat,false);
      for(let i=0;i<32;i++){
        const u=i*2.4,r=rand(.267,.746),y=.484+.58*h*sqrt(1-(r/.78)**2);
        instance('tile',x+r*cos(u),y,z+r*sin(u),.711,.637,1,pick(shrubs),rand(-1.314,.925),u,rand(-.71,.71),sprays[0],false);
      }
      shade(x,z,1.98,1.87,.54,.151);
      wall(x,z,.873,.861);
    }
    // Two grated drains, inspection cover and vehicle by the hedge. Never cover the door.
    streetCar(168.61,-16.036,-PI*.5,0xe7e5df);
    for(const x of [155.494,164.45]){
      skin(x,-14.1,.283,5.563,.147,0x524d46);
      for(let j=0;j<43;j++)skin(x,-16.838+j*.13,.304,.047,.154,0x93918c);
    }
    disk(163.347,.14,-15.411,.431,.019,0x57544d);
    disk(163.347,.147,-15.411,.399,.019,0x7e7668);
    for(const z of [-15.511,-15.311])skin(163.347,z,.388,.034,.161,iron4);
    // 00:44. Rear stays on the blue board, clear of the door jamb.
    for(const x of [147.13,151.31,156.12]){
      beam([x,.09,-25.841],[x,3.45,-22.527],.091,0xa8a59b,'box');
      box(x,2.857,-24.166,.09,.062,3.402,0x989891);
      wall(x,-24.128,.099,3.112);
    }
    for(const x of [147.64,155.97]){
      box(x,.196,-21,.47,.11,.47,iron4);
      for(let j=0;j<5;j++)disk(x,.291+j*.127,-21,.169-.024*j,.128,j%2?pearl:0x93382a);
      wall(x,-21,.402,.402);
    }
  }
  function hall(){
    // 01:06–01:20. Joints across the hallway and the missing fire equipment beside the stairs.
    for(let j=0;j<25;j++)skin(161.399,-25.17-j*.794,8.413,.013,.723,0xaca69b);
    for(let j=0;j<10;j++)skin(157.735+j*.808,-34.553,.011,20.347,.724,0xaca69b);
    for(const z of [-36.364,-36.669]){
      disk(165.149,1.049,z,.119,.656,0xaa2f23);
      disk(165.149,1.39,z,.061,.119,0xbd3527);
      box(165.114,1.482,z,.196,.057,.091,iron4);
      box(165.024,1.183,z,.012,.18,.129,pearl);
    }
    box(165.157,.884,-36.539,.331,.302,.881,0xb7392b);
    wall(165.157,-36.539,.357,.88);
    box(157.357,2.965,-43.74,.401,1.269,.818,0xa12823);
    box(157.567,2.965,-43.74,.02,1.15,.67,0xb93428);
    for(const z of [-43.92,-43.732,-43.535])box(157.581,3.115,z,.013,.139,.121,lining);
    // 01:22. A small cable reel and a folded metal frame next to the rear egress.
    reel(165.168,-48.518,.381,.287,.2,true);
    box(165.275,.785,-46.991,.419,1.171,.648,0x9b8c65);
    for(let i=0;i<3;i++)box(165.269,.786,-46.616+i*.071,.411,1.167,.052,0x806f51);
    wall(165.269,-46.85,.443,1);
    waste(135.288,-47.278);
    box(135.96,.334,-47.3,.411,.261,.43,0xb52f22);
    disk(135.96,.63,-47.3,.096,.5,0xaf3325);
    wall(135.96,-47.3,.438,.454);
  }
  // The return shot shows the west end of the optics wing, the stair enclosure and external units.
  function corner(){
    // Existing optics block ends at x=131.6. The convex glass screen is attached to that face.
    const base=131.665,cz=-84.1,rr=1.242;
    for(let j=0;j<10;j++){
      const t=(j+.5)*PI/10,x=base-rr*sin(t),z=cz+rr*cos(t);
      box(x,5.073,z,.437,9.025,.128,j%3===0?0x657784:0x597580,-t,glass);
      const e=j*PI/10;
      box(base-1.31*sin(e),5.064,cz+1.31*cos(e),.04,9.042,.043,0xb9c3bf,-e);
      for(const y of [.33,3.5,6.58,9.5])box(x,y,z,.44,y===.33?.635:.106,.192,0xbfc4c2,-t);
    }
    wall(131.034,-84.1,1.27,2.61);
    for(let i=0;i<3;i++){
      const y=1.698+i*1.178,z=-79.182;
      box(131.357,y,z,.57,.817,1.065,0xb9b6ac);
      beam([131.021,y,z],[131.102,y,z],.621,0x4f5a5d);
      for(const s of [-1,1]){
        box(131.31,y-.445,z+s*.368,.615,.063,.059,iron4);
        box(131.517,y,z+s*.637,.132,1.29,.095,0xd1cfc4);
      }
    }
    box(131.52,2.267,-80.44,.179,4.673,.159,0xaaa8a0);
    registerRoofs([130.29,9.64,-85.42,131.665,9.64,-82.78,130.29,9.64,-82.78]);
  }
  function extra(){
    // 00:52–00:59. A red information case runs along the parking side. No personal information.
    for(const x of [166.86,172.772]){
      disk(x,1.371,-20.482,.071,2.562,0x7c827b);
      beam([x,2.29,-20.482],[x,2.66,-19.813],.047,0x797e79);
    }
    box(169.816,2.687,-20.295,6.268,.095,.961,0x6c736f);
    box(169.816,1.476,-20.482,5.98,1.81,.131,0x9d2933);
    for(const y of [.594,2.362])box(169.816,y,-20.398,5.98,.075,.076,0xc0c5bd);
    for(let i=0;i<4;i++){
      const x=167.59+i*1.48;
      box(x,1.987,-20.395,1.106,.075,.025,0xe4c8a8);
      for(let j=0;j<6;j++)box(x,1.78-j*.136,-20.398,j===5?.604:1.121,.027,.022,0xd6aca4);
    }
    wall(169.816,-20.482,6.071,.182);
    // Continue the existing handrail at the landing, including the exposed end.
    for(const z of [-53.582,-55.816]){
      box(150.13,4.705,z,1.70,.631,.119,0xabc3b3);
      for(const x of [149.52,150.22,150.94])box(x,5.157,z,.042,.308,.048,0xb7bbb5);
      box(150.132,5.313,z,1.71,.052,.052,0xa4b2ab);
    }
    box(150.951,4.705,-54.699,.118,.631,2.236,0xabc3b3);
    box(150.933,5.313,-54.699,.052,.052,2.26,0xa4b2ab);
    // Utility sacks visible below the paired spools, on the construction side of the tape.
    for(let j=0;j<3;j++)instance('ball',125.842,.225+j*.125,-62.065,1.058,.187,.614,0x466a50,.03,j*.21,.03,mat,false);
    wall(125.842,-62.065,.965,.559);
  }
  try{
    works();lane();front();hall();corner();extra();
  }finally{
    seed=prev;
  }
}



;

'use strict';
// Source: studio/district_axis.py, _axis_portals + _axis_leaf. The positions
// below are the four existing triple entrances, in the original world frame.
// [z, opening direction, centre hinge, inner jamb, outer hinge, centre leaf, clear line]
const hallDoors5=[
  [-107.62, 1,1.027,1.340,2.252,.903,1.765],
  [-129.87,-1,1.252,1.837,3.093,1.073,2.413],
  [-149.12,-1,1.252,1.837,3.098,1.073,2.413],
  [-174.86, 1,1.280,1.604,3.897,1.073,2.120]
];
function hallWalls5(walls){
  // Remove just the former four demonstration rectangles for each side.
  // Match by measured dimensions and centre, independent of atlas ordering.
  const replace=new Set(),added=[];
  for(const [z,d,gap,inner,outer,len] of hallDoors5){
    for(const s of [-1,1]){
      const old=[
        [3.06,z+.461,2.941,1.138],
        [3.677,z,1.942,.554],
        [gap+.212,z+d*.508,.536,1.142],
        [outer,z+d*.5,.143,1.142]
      ];
      const matched=old.map(([u,v,w,h])=>walls.find(p=>{
        if(p.length!==4||Math.abs(p[0][1]-v)>.69)return false;
        const [l,a,r,b]=bounds(p);
        return Math.abs((l+r)*.5-s*u)<.008&&Math.abs((a+b)*.5-v)<.008&&
          Math.abs((r-l)-w)<.012&&Math.abs((b-a)-h)<.012;
      }));
      if(!matched.every(Boolean))continue;
      for(const p of matched)replace.add(p);
      function rect(x0,x1,z0,z1){
        const l=s<0?-x1:x0,r=s<0?-x0:x1;
        const a=Math.min(z0,z1),b=Math.max(z0,z1);
        added.push([[l,a],[r,a],[r,b],[l,b]]);
      }
      // Sidelights and solid jambs stay closed. Folded leaves project into
      // the hall, with a small local allowance for the two projecting pulls.
      rect(gap-.04,inner+.035,z-.07,z+.07);
      rect(outer-.036,4.684,z-.348,z+.348);
      for(const [u,w] of [[gap,len],[outer,(outer-inner)*.871]]){
        rect(u-.045,u+.045,z-d*.036,z+d*(w+.036));
        rect(u-.107,u+.107,z+d*(w-.082),z+d*(w-.011));
      }
    }
  }
  return walls.filter(p=>!replace.has(p)).concat(added);
}
function hallRise5(x,z){
  if(Math.abs(x)>3.345||z> -106.94||z< -175.54)return null;
  // The original hall is .898 above datum and the stainless rib tops at
  // .912. Interpolate into the existing hallRise convention on either side.
  for(const [door] of hallDoors5){
    const d=Math.abs(z-door);
    if(d<.62)return .798+.039*clamp((.62-d)/.248);
  }
  return null;
}
function hallLines5(){
  // Thin brass strips sit on the existing threshold, inside the open part of
  // each jamb. The narrowed line on the north side leads past the stair wall.
  for(const [z,,,,,,u] of hallDoors5){
    for(const s of [-1,1]){
      const width=z> -110?.56:.724;
      for(const end of [-1,1])box(s*u,.913,z+.308*end,width,.014,.047,0xd3b46e,0,mat,false);
    }
  }
}
function hallPaths5(){
  const routes=[];
  for(const [z,,,,,,u] of hallDoors5)for(const s of [-1,1]){
    routes.push([[s*u,z+1.855],[s*u,z],[s*u,z-1.855]]);
  }
  return routes;
}


;

'use strict';
const maps={},mload=new T.TextureLoader();
const geo=atlas.plan;
const geoAsset=['asphalt_02','leafy_grass','concrete_wall_007','bark_brown_01','kloofendal_48d_partly_cloudy_puresky','qwantani_dusk_2_puresky'];
const skies={day:{value:null},night:{value:null}};
async function assets(){
  await Promise.all(geoAsset.map(async key=>{
    const t=await mload.loadAsync(offlineAssets[key]);maps[key]=t;
    t.wrapS=T.RepeatWrapping;t.wrapT=key.endsWith('sky')?T.ClampToEdgeWrapping:T.RepeatWrapping;
    t.anisotropy=4;
  }));
  skies.day.value=maps.kloofendal_48d_partly_cloudy_puresky;
  skies.night.value=maps.qwantani_dusk_2_puresky;
}
const vertex= new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const envCode=`
  uniform sampler2D skyDay,skyNight;
  uniform float weather,uNight;
  vec3 env(vec3 d){
    vec2 uv=vec2(atan(d.z,d.x)*.15915494+.38, .5+asin(max(.009,d.y))*.31831);
    vec3 daylight=texture2D(skyDay,uv).rgb;
    vec3 dusk=texture2D(skyNight,uv).rgb;
    return mix(pow(daylight,vec3(2.05)),pow(dusk,vec3(1.84))*vec3(1.34,1.06,.88),weather)*mix(vec3(1.),vec3(.024,.063,.137),uNight);
  }
`;
Object.assign(sky.material.uniforms,{skyDay:skies.day,skyNight:skies.night,weather:skyVars.uDusk});
sky.material.fragmentShader=envCode+`
  varying vec3 v;
  uniform vec3 uSun;
  void main(){
    vec3 d=normalize(v);
    vec3 c=env(d);
    vec3 horizon=mix(vec3(.62,.741,.835),vec3(.93,.55,.32),weather);
    c=mix(horizon,c,smoothstep(-.05,.18,d.y));
    float sun=max(0.,dot(d,uSun));
    c+=vec3(1.,.76,.52)*(.11*pow(sun,7.)+.66*pow(sun,84.)+.9*pow(sun,1024.));
    if(uNight>.5){
      vec2 cell=d.xz/(d.y+.26)*125.;
      float spark=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.55);
      float stars=smoothstep(.995,1.,spark)*(1.-smoothstep(.02,.22,length(fract(cell)-.5)));
      vec3 haze=mix(vec3(.023,.048,.093),vec3(.003,.009,.036),smoothstep(-.04,.7,d.y));
      c=haze+env(d)*.34+vec3(.57,.68,.87)*stars*smoothstep(.16,.58,d.y);
      c+=vec3(.86,.91,1.)*(.06*pow(sun,365.)+1.4*smoothstep(.99972,.99979,sun));
    }
    gl_FragColor=vec4(c,1.);
  }`;
const shadeHelpers=`
  float rnd(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float seams(vec2 tile,float width){
    vec2 edge=abs(fract(tile-.5)-.5),deriv=max(fwidth(tile),vec2(.0001));
    vec2 line=(1.-smoothstep(vec2(0.),deriv+width,edge))*min(vec2(1.),width/deriv);
    return max(line.x,line.y);
  }
`;
vertex.onBeforeCompile=s=>{
  Object.assign(s.uniforms,paneVars,{uNight:skyVars.uNight,weather:skyVars.uDusk,skyDay:skies.day,skyNight:skies.night,stone:{value:maps.concrete_wall_007},barkMap:{value:maps.bark_brown_01}});
  s.vertexShader='attribute float finish;attribute vec3 pane;varying vec3 bay; varying float f; varying vec3 wp,wn;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    f=finish;bay=pane/vec3(256.,4096.,60002.);wp=(modelMatrix*vec4(position,1.)).xyz;wn=mat3(modelMatrix)*normal;`);
  s.fragmentShader=envCode+shadeHelpers+'uniform sampler2D stone,paneView,barkMap;uniform mat4 paneMatrix;uniform vec4 panePlane;uniform float paneAmount;varying vec3 bay; varying float f; varying vec3 wp,wn;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    int kind=int(f+.49);
    vec3 dir=normalize(wp-cameraPosition);
    vec3 norm=normalize(wn);
    vec2 uv=abs(norm.y)>.66?wp.xz:vec2(dot(wp.xz,vec2(norm.z,-norm.x)),wp.y);
    float dist=length(cameraPosition-wp);
    float tex=texture2D(stone,uv/4.71).r;
    float weathered=clamp(1.+(tex-.524)*.68,.65,1.18);
    float closeup=1.-smoothstep(36.,133.,dist);
    if(kind==2||kind==9||kind==10){
      vec3 rd=reflect(dir,norm);
      float cosine=abs(dot(dir,norm));
      float fresnel=.14+.55*pow(1.-cosine,3.);
      vec2 loc=vec2(fract(bay.x),bay.y);
      vec2 id=vec2(floor(bay.x)+bay.z*417.,bay.z*63.);
      float variance=rnd(id),tone=rnd(id+73.1);
      // Sample the opposite side of this street through the primary elevation.
      vec3 skyLight=env(rd);
      vec3 result=mix(vec3(.046,.069,.054),skyLight,smoothstep(-.04,.23,rd.y));
      if(paneAmount>.5){
        vec4 projected=paneMatrix*vec4(wp,1.);
        vec2 pos=projected.xy/max(.01,projected.w)*.5+.5;
        vec2 limits=min(pos,1.-pos);
        float valid=smoothstep(.00,.076,min(limits.x,limits.y))*smoothstep(.75,.98,abs(dot(panePlane.xyz,norm)));
        valid*=1.-smoothstep(3.8,11.,abs(dot(panePlane,vec4(wp,1.))));
        vec2 ripple=vec2(sin(uv.x*5.+uv.y),cos(uv.y*4.8+uv.x))*.00049;
        result=mix(result,texture2D(paneView,clamp(pos+ripple,vec2(.001),vec2(.999)),.38).rgb,valid*.92);
      }
      vec3 tint=diffuseColor.rgb;
      float green=step(tint.r*1.78,tint.g)*step(tint.b*1.09,tint.g);
      float entry=1.-smoothstep(3.4,5.1,wp.y);
      float open=(.008+.415*step(.33,variance)*tone+.19*step(.82,tone))*(1.-entry);
      float shade=abs(loc.x-.5)-(.5-open+.029*sin(loc.y*5.+variance*6.));
      float reflective=step(.37,tint.b)*step(tint.r,tint.b);
      if(abs(wp.x)<5.5&&abs(wp.z+107.57)<.35||abs(wp.x-145.)<14.&&wp.y>8.4&&abs(wp.z+334.)<4.4||abs(wp.x-3.)<9.&&wp.y<18.&&wp.z< -266.&&wp.z> -273.)reflective=1.;
      float sheer=smoothstep(-.005,.005,shade)*step(.000002,bay.z)*(1.-reflective);
      float gather=uv.x*(27.+tone*6.)+.81*sin(uv.x*12.)+loc.y*(tone*3.-1.5);
      float crease=sin(gather)+.37*cos(gather*2.-.3);
      float depth=mix(.74,1.,smoothstep(.02,.21,loc.y)*(1.-smoothstep(.79,1.,loc.y)));
      vec3 fabric=mix(vec3(.55,.64,.72),vec3(.76,.68,.56),smoothstep(.63,.94,tone));
      fabric=mix(fabric,vec3(.16,.51,.27),green)*(.49+.35*tone+.15*crease);
      if(kind==9)fabric*=.42;
      // Offset the back of a room behind its mullions to keep the recess visible on approach.
      float parallax=dot(dir.xz,vec2(norm.z,-norm.x))/max(cosine,.23);
      vec2 interior=vec2(uv.x+parallax*1.26,loc.y+dir.y*.48/max(cosine,.26));
      float back=step(.24,fract(interior.x*.29))*step(.04,interior.y)*step(interior.y,.82);
      float lightband=step(.77,interior.y)*step(interior.y,.79)*step(.52,fract(interior.x*.39))*step(.62,tone);
      float blind=step(.74,variance)*step(.4,tone)*step(.48,loc.y)*(.5+.5*sin(uv.y*94.))*(1.-entry);
      lightband*=1.-reflective;
      vec3 inner=tint*(.34+.36*tone+.235*back)+vec3(.084,.089,.098)*blind;
      diffuseColor.rgb=mix(inner,fabric,sheer*.76)*depth;
      vec3 mirrorTint=mix(vec3(.78,.929,1.),vec3(.66,.94,.72),green);
      float reflectance=(fresnel+.175*reflective+.137*entry+(kind==9?.068:0.))*(1.-.67*sheer);
      totalEmissiveRadiance=result*mirrorTint*reflectance+vec3(.44,.42,.34)*lightband*.51;
      totalEmissiveRadiance+=weather*weather*step(.59,variance)*vec3(.84,.403,.113)*(.4+.29*sheer);
      if(kind==10){
        diffuseColor.rgb=tint*.21;
        totalEmissiveRadiance=result*.7+vec3(.12,.126,.14);
      }
    }else if(kind==14){
      // Warm foyer walls are indirectly lit, with a strip concealed above the jamb.
      float lamp=exp(-abs(wp.y-3.81)*1.75)+exp(-abs(wp.y-.68)*3.61);
      diffuseColor.rgb*=.68+.15*tex;
      totalEmissiveRadiance=vec3(1.,.64,.31)*(.196+.41*lamp)*(.93+.47*weather);
    }else if(kind==15){
      vec2 holes=uv*vec2(21.,20.3);
      float aa=max(.005,length(fwidth(holes))*.35);
      float bore=1.-smoothstep(.191-aa,.197+aa,length(fract(holes)-.5));
      bore=mix(bore,.12,smoothstep(.24,.56,aa));
      diffuseColor.rgb*=weathered*(1.-.86*bore-.18*seams(uv*vec2(.82,.61),.006));
      totalEmissiveRadiance=vec3(.085,.093,.107)*(1.-bore);
    }else if(kind==16){
      vec3 rd=reflect(dir,norm);
      vec3 horizon=mix(vec3(.19,.23,.14),env(rd),smoothstep(-.11,.34,rd.y));
      float brush=texture2D(stone,uv*vec2(.17,3.82)).r;
      diffuseColor.rgb*=.67+.34*brush;
      totalEmissiveRadiance=horizon*vec3(.29,.237,.153)*(.68+.63*brush);
    }else if(kind==13){
      // Ochre stone. Use a continuous field on all facets to avoid a tiled front.
      vec2 vein=vec2(wp.x+.39*wp.z,wp.y+.11*wp.z);
      float drift=texture2D(stone,vein*.59).r;
      vec2 grain=vein*vec2(1.15,.39)+.42*drift;
      float bed=texture2D(stone,grain).g;
      float spots=texture2D(stone,vein*4.18).b;
      float fleck=smoothstep(.28,.68,drift*.37+bed*.42+spots*.21);
      diffuseColor.rgb*=mix(vec3(.198,.116,.063),vec3(1.34,1.26,.89),fleck);
      diffuseColor.rgb*=.78+.51*spots;
      totalEmissiveRadiance=env(reflect(dir,norm))*.05;
    }else if(kind==12){
      float joint=seams(uv,.006);
      float polish=.106+.295*pow(1.-abs(dir.y),3.);
      float edgeOcclusion=smoothstep(.0,.95,abs(3.14-abs(wp.x)));
      diffuseColor.rgb*=(.91+.102*tex-.23*joint)*(.83+.17*edgeOcclusion);
      if(abs(norm.y)>.99&&wp.y<.95&&wp.y>.86&&abs(wp.x)<10.&&wp.z< -100.&&wp.z> -181.){
        vec3 reflection=vec3(.23,.245,.221);
        if(paneAmount>.5&&panePlane.y>.99){
          vec4 projected=paneMatrix*vec4(wp,1.);
          vec2 pos=projected.xy/max(.01,projected.w)*.5+.5;
          vec2 limits=min(pos,1.-pos);
          float valid=smoothstep(.005,.11,min(limits.x,limits.y));
          reflection=mix(reflection,texture2D(paneView,clamp(pos+vec2(tex-.49)*.0016,vec2(.001),vec2(.999)),1.86).rgb,valid);
        }
        diffuseColor.rgb*=1.-polish;
        totalEmissiveRadiance=reflection*polish*(1.-.47*joint);
      }
    }else if(kind==17){
      // Triplanar bark stays continuous across the forks and buttresses.
      vec3 w=pow(abs(norm),vec3(4.));w/=max(.0001,w.x+w.y+w.z);
      vec3 bark=w.x*texture2D(barkMap,wp.zy*vec2(.97,.67)).rgb+
                w.z*texture2D(barkMap,wp.xy*vec2(.97,.67)).rgb+
                w.y*texture2D(barkMap,wp.xz*.89).rgb;
      diffuseColor.rgb*=clamp(.43+1.62*bark,vec3(.48),vec3(1.63));
    }else if(kind==18){
      float rim=pow(max(0.,1.-abs(dot(dir,norm))),2.);
      float light=abs(dot(norm,normalize(vec3(-.71,1.22,.67))));
      totalEmissiveRadiance=diffuseColor.rgb*vec3(1.,.68,.27)*(.18+.38*rim+.13*light);
      diffuseColor.rgb*=.88+.14*tex;
    }else if(kind==19||kind==20){
      vec3 rd=reflect(dir,norm);
      float silver=step(19.5,f);
      float edge=pow(max(0.,1.-abs(dot(dir,norm))),2.);
      vec3 environment=mix(vec3(.135,.165,.15),env(rd),smoothstep(-.21,.39,rd.y));
      vec3 tint=mix(vec3(.32,.56,.89),vec3(.89,.95,1.),silver);
      float shine=pow(max(0.,dot(rd,normalize(vec3(-.71,1.22,.67)))),35.);
      diffuseColor.rgb*=.92-.25*silver;
      totalEmissiveRadiance=tint*(environment*(.067+.35*silver+.28*edge)+.52*shine+.022);
    }else if(kind==23){
      vec3 tint=diffuseColor.rgb;
      float angle=max(.22,abs(dot(dir,norm)));
      float windowX=uv.x+dot(dir.xz,vec2(norm.z,-norm.x))*.46/angle;
      float windowY=wp.y+dir.y*.18/angle;
      float bayTone=rnd(vec2(floor(windowX*.78),floor(wp.z/12.)));
      float lightStrip=smoothstep(3.08,3.12,windowY)*(1.-smoothstep(3.20,3.27,windowY));
      float sill=smoothstep(.54,.66,windowY)*(1.-smoothstep(1.1,1.42,windowY));
      float exhibit=sill*smoothstep(.55,.80,bayTone)*smoothstep(.27,.38,fract(windowX*.73));
      vec3 floorTone=mix(vec3(.055,.085,.073),vec3(.118,.178,.163),bayTone);
      diffuseColor.rgb=tint*(.41+.29*bayTone);
      totalEmissiveRadiance=floorTone*(.51+.49*smoothstep(1.1,2.7,windowY))
        +vec3(.19,.19,.168)*lightStrip*(.51+.49*bayTone)+vec3(.185,.116,.058)*exhibit;
      totalEmissiveRadiance+=env(reflect(dir,norm))*(.09+.19*pow(1.-angle,2.));
    }else if(kind==24){
      totalEmissiveRadiance+=diffuseColor.rgb*1.35;
    }else if(kind==22){
      // A local, blurred reflection of the stone paving and planting around the statue.
      vec3 reflected=reflect(dir,norm);
      float edge=pow(1.-abs(dot(dir,norm)),2.4);
      float gleam=pow(max(0.,dot(reflected,normalize(vec3(-.52,.67,.53)))),4.);
      float distanceToGround=min(34.,wp.y/max(.02,-reflected.y));
      vec2 ground=wp.xz+reflected.xz*distanceToGround;
      float square=1.-smoothstep(5.9,7.6,length(ground-vec2(422.,-300.)));
      float gardenPath=(1.-smoothstep(.48,1.28,abs(ground.x-421.55)))
          *smoothstep(-319.,-314.,ground.y)*(1.-smoothstep(-307.,-305.,ground.y));
      vec3 groundTint=mix(vec3(.061,.076,.032),vec3(.283,.263,.230),max(square,gardenPath));
      vec3 treeRay=normalize(vec3(427.2,2.2,-307.2)-wp);
      float tree= smoothstep(.923,.986,dot(reflected,treeRay));
      treeRay=normalize(vec3(420.4,4.1,-311.5)-wp);
      tree=max(tree,smoothstep(.946,.987,dot(reflected,treeRay)));
      float roof=(1.-smoothstep(.23,.30,reflected.y))*smoothstep(.53,.71,reflected.x);
      vec3 skyline=mix(vec3(.321,.353,.344),vec3(.159,.129,.106),roof);
      skyline=mix(skyline,vec3(.072,.109,.049),tree*.86);
      vec3 softReflection=mix(groundTint,skyline,smoothstep(-.11,.07,reflected.y));
      if(paneAmount>.5 && abs(norm.x)>.95 && abs(panePlane.x)>.95
          && abs(dot(panePlane,vec4(wp,1.)))<.028){
        vec4 projected=paneMatrix*vec4(wp,1.);
        vec2 pos=projected.xy/max(.01,projected.w)*.5+.5;
        vec2 margin=min(pos,1.-pos);
        float usable=smoothstep(.01,.12,min(margin.x,margin.y));
        vec3 localScene=texture2D(paneView,clamp(pos,vec2(.01),vec2(.99)),1.4).rgb;
        softReflection=mix(softReflection,localScene*vec3(.73,.57,.49),usable*.73);
      }
      diffuseColor.rgb*=.89+(tex-.5)*.10;
      totalEmissiveRadiance=.42*(softReflection*(.28+.61*edge)+env(reflected)*.032
        +vec3(.105,.073,.064)*gleam);
    }else if(kind==7){
      totalEmissiveRadiance=vec3(1.,.836,.56)*(.96+weather*1.4);
    }else if(kind==6){
      diffuseColor.rgb*=1.+(tex-.5)*.42;
      totalEmissiveRadiance=vec3(.054,.087,.057);
    }else{
      float factor=weathered*(.78+.22*smoothstep(0.,1.71,wp.y));
      if(kind==1||kind==3){
        vec2 grid=uv*(kind==3?vec2(3.88,10.67):vec2(10.5,10.5));
        if(kind==3)grid.x+=.5*mod(floor(grid.y),2.);
        float mortar=seams(grid,.034)*closeup;
        factor+=(rnd(floor(grid))-.5)*(kind==3?.28:.117)*closeup;
        factor+=mortar*(kind==3?.47:-.61);
      }
      if(kind==8||kind==11){
        vec2 grid=uv*(kind==8?vec2(11.9,11.9):vec2(15.6,6.7));
        factor+=.115*(rnd(floor(grid))-.5)*closeup;
        factor-=seams(grid,.04)*.53;
      }
      float grime=texture2D(stone,vec2(uv.x*.32,uv.y*.056)).b;
      float stains=texture2D(stone,vec2(uv.x*.97,uv.y*.17)).r;
      float hairline=texture2D(stone,vec2(uv.x*3.84,uv.y*.26)).g;
      factor*=clamp(.76+grime*.36+stains*.115,.6,1.17);
      if(kind==1||kind==4||kind==8||kind==11){
        float run=(1.-smoothstep(.16,.48,stains*.62+hairline*.38));
        factor*=1.-(.23*run+.29*run*(1.-smoothstep(.07,1.65,wp.y)))*closeup;
      }
      if(kind==4)factor+=.095*rnd(floor(uv*119.))-.23*seams(uv*vec2(.77,1.59),.012);
      if(kind==5)factor*=.94+.16*sin(uv.x*38.);
      diffuseColor.rgb*=factor;
    }
    // Soft bounce from the canteen soffits. Use the same local axis as the stair flights.
    if(wp.x>316. && wp.x<336. && wp.z> -236. && wp.z< -182. && wp.y<4.36 && kind!=7){
      vec2 rel=wp.xz-vec2(326.0693,-210.3);
      float u=dot(rel,vec2(.08151,.99667)),v=dot(rel,vec2(-.99667,.08151));
      float coverage=max(max(1.-smoothstep(4.92,5.58,abs(u)),1.-smoothstep(3.,3.57,abs(u+20.075))),
                         1.-smoothstep(2.37,2.97,abs(u-20.115)));
      float foyer=coverage*(1.-smoothstep(-1.,2.7,v));
      float skylight=.32+.27*smoothstep(-4.2,1.6,v);
      float lampPool=pow(max(.0,cos(4.172*(v-.08))),2.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.93,.85)*(skylight+.118*lampPool),foyer);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.153,.121,.082)*foyer*(.53+.47*lampPool);
    }
    // Skylight falls off inside the through hall. Leave lit panels and daylight at both exits.
    if(kind!=7 && wp.y<4.01 && abs(wp.x-161.4)<4.36 && wp.z< -25.9 && wp.z> -44.63){
      float hall=smoothstep(0.,4.,min(-26.-wp.z,44.56+wp.z));
      float spill=.55+.13*tex+.089*cos(1.78*(wp.z+27.07));
      float skirting=smoothstep(.72,1.075,wp.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.913,.943,.94)*spill*(.86+.14*skirting),hall);
      if(kind==12)totalEmissiveRadiance+=.029*hall*max(0.,cos(1.78*(wp.z+27.07)))*vec3(1.,.95,.82);
    }
    // Weathering and expansion joints remain visible on exposed flat roofs.
    if(norm.y>.985&&wp.y>11.5&&kind!=2&&kind!=9&&kind!=10){
      vec2 panel=wp.xz*vec2(.29,.39);
      float variation=rnd(floor(panel));
      float patina=texture2D(stone,wp.xz*.034).r;
      diffuseColor.rgb*=.71+.17*variation+.24*patina-.24*seams(panel,.009);
    }
    if(wp.y<9.32&&abs(wp.x-258.)<43.&&abs(wp.z+211.)<14.5){
      float shade=smoothstep(0.,7.6,14.5-abs(wp.z+211.));
      diffuseColor.rgb*=1.-.48*shade;
    }
  `);
};
// Smooth adjacent faces only within a shallow dihedral angle. Orthogonal jambs and
// corners keep their edges, even when they share a quantized point with a fillet.
function softenRounds(g){
  const p=g.attributes.position.array,n=g.attributes.normal.array;
  const cell=new Map(),original=n.slice(),keys=new Int32Array(p.length/3);
  for(let k=0;k<p.length;k+=3){
    const x=Math.round(p[k]*200),y=Math.round(p[k+1]*200),z=Math.round(p[k+2]*200);
    const hash=((x*73856093)^(y*19349663)^(z*83492791));
    keys[k/3]=hash;
    if(!cell.has(hash))cell.set(hash,[]);
    cell.get(hash).push(k);
  }
  for(let k=0;k<p.length;k+=3){
    let a=0,b=0,c=0;
    for(const j of cell.get(keys[k/3])){
      if(p[j]!==p[k]||p[j+1]!==p[k+1]||p[j+2]!==p[k+2])continue;
      if(original[k]*original[j]+original[k+1]*original[j+1]+original[k+2]*original[j+2]<.703)continue;
      a+=original[j];b+=original[j+1];c+=original[j+2];
    }
    const d=hypot(a,b,c)||1;
    n[k]=a/d;n[k+1]=b/d;n[k+2]=c/d;
  }
}
// A conservative one metre roof raster for free flight. Fine vertical edges and
// sloped roofs share the same limits as the exported scene, even in tight courts.
const roofHeights=new Float32Array(1400*860);
function registerRoofs(p){
  for(let i=0;i<p.length;i+=9){
    const height=max(p[i+1],p[i+4],p[i+7]);
    if(height<2.8)continue;
    const l=max(0,floor(min(p[i],p[i+3],p[i+6])+229.42));
    const r=min(1399,floor(max(p[i],p[i+3],p[i+6])+230.58));
    const a=max(0,floor(min(p[i+2],p[i+5],p[i+8])+714.42));
    const b=min(859,floor(max(p[i+2],p[i+5],p[i+8])+715.58));
    for(let j=a;j<=b;j++){
      for(let k=1400*j+l;k<=1400*j+r;k++)if(roofHeights[k]<height)roofHeights[k]=height;
    }
  }
}
// Use the same one-metre cells for trees, canopies and distant buildings.
const airspace=new Float32Array(1400*900);
function markAirspace(l,t,r,b,height){
  const x=max(0,floor(l+229.75)),u=min(1399,floor(r+230.25));
  const z=max(0,floor(t+714.75)),v=min(899,floor(b+715.25));
  for(let j=z;j<=v;j++)for(let i=j*1400+x;i<=j*1400+u;i++)if(airspace[i]<height)airspace[i]=height;
}
function flightClearance(x,z){
  if(x< -230||x>=1170||z< -715||z>=185)return 2.5;
  const k=floor(x+230)+1400*floor(z+715);
  return max(2.5,roofHeights[k]||0,airspace[k]);
}
const clearGlass=new T.MeshPhongMaterial({color:0x97d9cc,specular:0xb3e1e2,shininess:56,
  side:T.DoubleSide,transparent:true,opacity:.245,depthWrite:false});
clearGlass.forceSinglePass=true;
// Coincident sphere poles and very thin glyph corners sometimes coincide after
// quantisation. Test the integer edges before deriving normals or roof heights.
function hasArea(d,i){
  const a=d[i+3]-d[i],b=d[i+4]-d[i+1],c=d[i+5]-d[i+2];
  const u=d[i+6]-d[i],v=d[i+7]-d[i+1],w=d[i+8]-d[i+2];
  return a*v!==b*u||b*w!==c*v||c*u!==a*w;
}
async function buildings(){
  const loaded=await fetchChunks;
  const stream=new Blob(loaded).stream().pipeThrough(new DecompressionStream('gzip'));
  loaded.length=0;
  const data=new Int16Array(await new Response(stream).arrayBuffer());
  const colors=atlas.mat.map(([hex])=>new T.Color(hex));
  let offset=0,chunkIndex=0;
  for(const [name,x,z,y,n] of atlas.chunks){
    const units=atlas.quant?.[chunkIndex++]||200;
    let count=0;
    for(let i=offset;i<offset+n*10;i+=10)if(hasArea(data,i))count++;
    const g=new T.BufferGeometry(),p=new Float32Array(count*9),c=new Uint8Array(count*9),finish=new Uint8Array(count*3);
    for(let k=0,i=0;k<n;k++,offset+=10){
      if(count!==n&&!hasArea(data,offset))continue;
      const matId=data[offset+9],tone=colors[matId];
      for(let j=0;j<3;j++){
        const k=i*9+j*3;
        p[k]=x+data[offset+j*3]/units;p[k+1]=y+data[offset+j*3+1]/units;p[k+2]=z+data[offset+j*3+2]/units;
        c[k]=Math.round(tone.r*255);c[k+1]=Math.round(tone.g*255);c[k+2]=Math.round(tone.b*255);
        finish[i*3+j]=atlas.mat[matId][1];
      }
      i++;
    }
    if(!count)continue;
    const previous17=Site17.geometry(chunkIndex-1,name,p);
    registerRoofs(p);
    g.setAttribute('position',new T.BufferAttribute(p,3));
    g.setAttribute('color',new T.BufferAttribute(c,3,true));
    g.setAttribute('pane',windowCoordinates(p,finish));
    g.setAttribute('finish',new T.BufferAttribute(finish,1));g.computeVertexNormals();g.computeBoundingSphere();
    if(/气球|门前石球|地球仪|天文圆顶|灯笼|石雕|苏铁|红木棉|青铜坐像/.test(name))softenRounds(g);
    const packed=new Int8Array(p.length);
    for(let j=0;j<p.length;j++)packed[j]=Math.round(g.attributes.normal.array[j]*127);
    g.setAttribute('normal',new T.BufferAttribute(packed,3,true));
    const clear=finish[0]===21;
    if(clear&&!finish.every(k=>k===21))throw Error('透明组中有实体 '+name);
    const mesh=new T.Mesh(g,clear?clearGlass:vertex);
    mesh.matrixAutoUpdate=false;mesh.name=name;mesh.castShadow=mesh.receiveShadow=!clear;scene.add(mesh);
    if(previous17){
      const old=g.clone();
      old.setAttribute('position',new T.BufferAttribute(previous17,3));
      old.computeVertexNormals();old.computeBoundingBox();old.computeBoundingSphere();
      Avenue7.register(chunkIndex-1,new T.Mesh(old,mesh.material));
    }else Avenue7.register(chunkIndex-1,mesh);
    if(!studioQuality&&!clear&&count>180)detailBands(mesh,p);
  }
  if(offset!==data.length)throw Error('Blender 网格读取不完整');
  const raised=new Set(atlas.relief||[]);
  for(const [index,[txt,x,y,z,w,h,id,angle,face]] of atlas.sign.entries()){
    if(raised.has(index)||txt==='★')continue;
    const color='#'+colors[id].getHexString();
    const font=({bold:'SimHei',serif:'KaiTi',en:'Arial',ink:'STXingkai'})[face];
    sign(txt,x,y,z,w,h,color,font,angle);
  }
}
const inside=(x,z,p)=>{
  let flag=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i][0],b=p[i][1],u=p[j][0],v=p[j][1];
    if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)flag=!flag;
  }
  return flag;
};
function bounds(p){
  const x=p.map(a=>a[0]),z=p.map(a=>a[1]);
  return [min(...x),min(...z),max(...x),max(...z)];
}
atlas.walls=hallWalls5(mathWalls4(atlas.walls));
const wallIndex=atlas.walls.map(p=>[...bounds(p),p]);
function inHouse(x,z,gap=.31){
  return wallIndex.some(([a,b,c,d,p])=>x>=a-gap&&x<=c+gap&&z>=b-gap&&z<=d+gap&&(
    inside(x,z,p)||inside(x-gap,z-gap,p)||inside(x+gap,z-gap,p)||inside(x-gap,z+gap,p)||inside(x+gap,z+gap,p)));
}
// Three distance bands within each static mesh. Keep all roofs, signage, walk
// colliders and the near mesh. Group triangles by area once, no per-frame allocation.
const detailChunks=[];
function detailBands(mesh,p){
  const n=p.length/9,band=new Uint8Array(n),sizes=[0,0,0,0];
  for(let i=0,k=0;i<n;i++,k+=9){
    const a=p[k+3]-p[k],b=p[k+4]-p[k+1],c=p[k+5]-p[k+2];
    const u=p[k+6]-p[k],v=p[k+7]-p[k+1],w=p[k+8]-p[k+2];
    const cross2=(a*v-b*u)**2+(b*w-c*v)**2+(c*u-a*w)**2;
    band[i]=cross2>.16?0:cross2>.0081?1:cross2>.000256?2:3;
    sizes[band[i]]+=3;
  }
  const counts=[sizes[0],sizes[0]+sizes[1],sizes[0]+sizes[1]+sizes[2],n*3];
  if(counts[0]>n*2.9)return;
  // Reorder the existing unindexed arrays rather than allocating a second index buffer.
  for(const attribute of Object.values(mesh.geometry.attributes)){
    const data=attribute.array,bytes=attribute.itemSize,copy=data.slice();
    const next=[0,counts[0]*bytes,counts[1]*bytes,counts[2]*bytes];
    for(let i=0,k=0;i<n;i++){
      const b=band[i];let t=next[b];
      for(let j=0;j<bytes*3;j++)data[t++]=copy[k++];
      next[b]=t;
    }
  }
  if(!counts[0]&&n<550){counts[0]=counts[1];}
  detailChunks.push({mesh,counts,sphere:mesh.geometry.boundingSphere});
}
function updateDetail(){
  if(studioQuality)return;
  const zoom=clamp(camera.fov/60,.20,1.3);
  const factor=1+clamp((camera.position.y-15)/72)*.45;
  for(const {mesh,counts,sphere} of detailChunks){
    const dist=(sphere.center.distanceTo(camera.position)-sphere.radius)*zoom;
    const d=dist*factor;
    const n=counts[d>(camera.position.y>30?311:280)?0:d>144?1:d>75?2:3];
    mesh.visible=n>0;
    mesh.geometry.setDrawRange(0,n);
  }
}

;

'use strict';
// Original illustrated panels for the eight bays. Headings follow stills 033–037.
// Obscured dishes and the gaps between views are illustrative.
const foodBoards=[];
const dishes=[
 ['商务套餐','饮料','上海馄饨'],['烧卤','中式早餐','西式扒饭'],
 ['小卖部','水果捞｜鲜榨果汁','焗饭'],['广式汤粉面｜拉肠粉','传统早点','手工水饺'],
 ['四川老麻抄手','重庆小面','营养烫菜'],['碗碗饭','营养早餐','老火靓汤'],
 ['营养早餐','蒸笼点心','香菇烧卖'],['螺蛳粉','甜品','商务套餐']
];
function paintBoard(ctx,index){
  let state=150+index;
  const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
  function oval(x,y,w,h,c,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,TAU);ctx.fillStyle=c;ctx.fill();
  }
  function bowl(x,y,r,style){
    ctx.save();ctx.translate(x,y);ctx.scale(r/120,r/120);
    ctx.shadowBlur=18;ctx.shadowColor='#1e1612bc';ctx.shadowOffsetY=10;
    oval(0,0,127,122,'#271b1b');ctx.shadowBlur=ctx.shadowOffsetY=0;
    const steam=style===1;
    for(const [i,c]of (steam?['#ba7646','#784729','#cf9e60','#543622']:['#fff7df','#c8bca1','#f6edd4','#935024']).entries()){
      oval(0,0,121-i*6,119-i*6,c);
    }
    ctx.beginPath();ctx.arc(0,0,100,0,TAU);ctx.clip();
    if(steam){
      for(let i=-4;i<=4;i++) {ctx.fillStyle='#6e3d21';ctx.fillRect(i*23,-105,18,210)}
      for(let k=0;k<3;k++){
        const a=k*TAU/3+.26,bx=54*cos(a),by=54*sin(a);
        for(let i=0;i<12;i++){
          const t=i*TAU/12;
          oval(bx+cos(t)*18,by+sin(t)*18,30,20,i%2?'#f6dfb1':'#d6af84',t);
        }
        oval(bx,by,10,8,'#a3683d');oval(bx-3,by,6,5,'#e3b271');
      }
    }else{
      const spicy=index===5||index===2;
      oval(0,0,106,104,spicy?'#9a3519':'#ba7e45');
      if(style===0)for(let k=0;k<67;k++){
        ctx.strokeStyle=k%2?'#f7da95':'#e4a45d';ctx.lineWidth=2+rand()*1.4;
        ctx.beginPath();ctx.arc(rand()*100-50,rand()*100-50,rand()*53+15,rand()*3,4+rand()*2);ctx.stroke();
      }
      for(let i=0;i<(style===2?10:31);i++){
        const t=i*2.4,r=Math.sqrt(rand())*(style===2?82:71),x=r*cos(t),y=r*sin(t);
        if(style===2){
          ctx.save();ctx.translate(x,y);ctx.rotate(t);
          oval(0,0,33,21,'#753d20');oval(0,-3,33,19,'#dfb477');
          for(let k=-3;k<=3;k++)oval(k*8,-10+k*k*.91,6,9,'#ffdfac',k*.22);
          oval(0,0,26,10,'#ecc388');ctx.restore();
        }else{
          oval(x,y,22,13,'#5e2217',t);oval(x,y-3,20,9,spicy?'#da6231':'#a8552d',t);
        }
      }
      for(let k=0;k<98;k++){
        const x=rand()*150-75,y=rand()*135-67;
        oval(x,y,rand()*7+1,rand()*3+1,['#61923a','#e9ca7d','#355619','#f54a1f','#f9eaaf'][k%5],k);
      }
    }
    ctx.restore();
  }
  const wash=ctx.createLinearGradient(0,0,1240,295);
  wash.addColorStop(0,index%2?'#fce1c4':'#e4f2f2');wash.addColorStop(1,index%2?'#fcf1da':'#c5e2eb');
  ctx.fillStyle=wash;ctx.fillRect(0,0,1240,376);
  bowl(202,279,162,0);bowl(470,54,138,1);bowl(708,44,142,1);bowl(1021,235,183,2);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  for(const [i,text]of dishes[index].entries()){
    const x=[204,593,1035][i],y=[52,231,48][i];
    ctx.font='900 '+(text.length>7?37:52)+'px Microsoft YaHei';
    ctx.lineWidth=9;ctx.strokeStyle='#fff9e8';ctx.strokeText(text,x,y);ctx.fillStyle='#241a17';ctx.fillText(text,x,y);
    for(let j=-3;j<=3;j++)oval(x+j*26,y+44,12,12,'#a43b31');
    ctx.font='bold 16px Microsoft YaHei';ctx.fillStyle='#fff9eb';
    for(const [j,c]of Array.from('美味从清晨开始').entries())ctx.fillText(c,x+(j-3)*26,y+44);
  }
  ctx.fillStyle='#173564';ctx.fillRect(0,327,1240,49);
  ctx.textAlign='left';ctx.fillStyle='#fffbee';ctx.font='bold 19px Arial, Microsoft YaHei';
  ctx.fillText('美食坊     /     FOOD STREET',26,353);ctx.fillText('华 南 师 范 大 学      ·      石 牌 校 园',880,353);
}
function menuPanels(){
  dishes.forEach((_,i)=>{
    if(i===6)return;
    const map=texture(1240,376,ctx=>paintBoard(ctx,i));
    const face=new T.MeshLambertMaterial({map,emissive:0x484748,emissiveMap:map});
    const panel=new T.Mesh(new T.PlaneGeometry(4.048,1.229),face);
    panel.position.set(-143-(i===0?26.31:6.6*(i-4)),3.257,-364.291);panel.rotation.y=PI;
    panel.receiveShadow=true;scene.add(panel);foodBoards.push(panel);
  });
}

;

'use strict';
// Illustrative cafeteria graphics drawn locally. Small print, menus and posters
// use campus-themed copy rather than quoting unreadable photographs.
const taoPanels=[];
function taoPanel(x,y,z,width,height,draw,wall='west',power=.08){
  const a=wall==='north'?Math.PI+Math.atan2(4.94,58.75):Math.atan2(7.14,87.31)-Math.PI/2;
  const u=(wall==='north'?352.32:322.88+7.14*39/87.31)+x*cos(a)+z*sin(a);
  const v=(wall==='north'?-251.846:-210.30)-x*sin(a)+z*cos(a);
  const angle=wall==='side'?a+Math.PI/2:a;
  const pixels=width>3?1024:width>1.3?768:384;
  const rows=Math.min(1024,Math.round(pixels*height/width));
  const map=texture(pixels,rows,(ctx,w,h)=>{
    ctx.scale(w/600,h/(600*height/width));
    draw(ctx,600,600*height/width);
  });
  const face=new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:power});
  const board=new T.Mesh(new T.PlaneGeometry(width,height),face);
  board.position.set(u,y,v);board.rotation.y=angle;
  board.receiveShadow=true;scene.add(board);
  taoPanels.push({board,pose:[u,y,v,width,height,angle,power]});
}
function taoText(ctx,txt,x,y,size,col,align='center',maxWidth=540){
  ctx.fillStyle=col;ctx.textBaseline='middle';ctx.textAlign=align;
  ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif';
  ctx.fillText(txt,x,y,maxWidth);
}
function taoPlate(ctx,x,y,r,i){
  ctx.save();ctx.translate(x,y);ctx.scale(r/100,r/100);
  function oval(x,y,a,b,c,rot=0){
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,rot,0,2*Math.PI);ctx.fill();
  }
  oval(3,8,102,100,'#26170444');oval(0,0,100,100,'#fffbee');
  oval(0,0,93,93,'#a4b49c');oval(0,0,90,90,'#fcf1dc');
  const rice=['#fffdf3','#e9dfc5','#fbf5de'];
  for(let j=1;j<126;j++){
    const d=Math.sqrt(j)*3.74,t=j*2.4;
    oval(28+d*cos(t),27+d*sin(t),6,2.85,rice[j%3],t);
  }
  for(let j=0;j<18;j++){
    const t=j*2.38;
    oval(37+22*cos(t),-34+17*sin(t),19,8,['#779343','#487a3b','#b4bf4b'][j%3],t);
  }
  for(let j=0;j<9;j++){
    const a=j*.354+1.76,k=(j+i)%3;
    const p=-21+27*cos(a),q=54*sin(a);
    oval(p,q,23,16,['#9d401a','#de8238','#bf4a1b'][k],a);
    oval(p-5,q-4,13,6,['#ec993a','#ffbf62','#ef7233'][k],a);
    oval(p+2,q+3,5,2.1,'#5f8034',a);
  }
  if(i%2){oval(-18,2,35,28,'#fff5d7',.4);oval(-18,2,16,16,'#f69f16')}
  else {oval(5,-54,19,18,'#bd3423');oval(2,-58,11,8,'#ee4d30')}
  ctx.restore();
}
function taoNotice(index){
  return (ctx,w,h)=>{
    const colors=['#166659','#9f2724','#165994','#b14027','#224f75'];
    const c=colors[index%5],light='#fff8e5';
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=c;ctx.fillRect(0,0,w,h*.142);ctx.fillRect(0,h*.928,w,h*.072);
    taoText(ctx,['文明用餐','光盘行动','餐具回收','特色餐食','食堂外卖'][index%5],300,h*.075,Math.min(78,h*.094),light);
    taoText(ctx,'陶 园    ·    华 南 师 范 大 学',300,h*.964,Math.min(29,h*.042),light);
    const menu=index===3,rows=menu?3:2;
    if(h>700){
      if(!menu){
        taoPlate(ctx,300,h*.382,Math.min(203,h*.212),index);
        taoText(ctx,['排队有序','珍惜每一粒粮食','餐后请送回餐具','陶园风味','校内配送'][index%5],300,h*.671,53,c);
        taoText(ctx,['就餐后带走随身物品','按需取餐  ·  避免浪费','剩饭与餐具分开放置','一餐一味','取餐时请核对取餐号'][index%5],300,h*.789,36,'#29382c');
        ctx.fillStyle=c;ctx.fillRect(187,h*.853,226,3);
        return;
      }
    }
    for(let j=0;j<rows;j++){
      const y=h*(.17+.74*(j+.5)/rows);
      ctx.fillStyle='#eddabb';ctx.fillRect(22,y+.346*h/rows,552,2);
      for(let k=0;k<2;k++){
        const a=2*j+k;
        taoPlate(ctx,85+k*285,y,Math.min(67,h*.236/rows),a);
        taoText(ctx,['时蔬','炖汤','小炒','烧味','盖饭','面食'][a],215+k*285,y,37,c);
      }
    }
  };
}
function taoDisplay(i){
  return (ctx,w,h)=>{
    ctx.fillStyle='#102439';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#21567f';ctx.fillRect(0,0,w,63);
    taoText(ctx,'陶 园',25,32,33,'#ffffff','left');
    taoText(ctx,['今日餐食','用餐提示','餐具回收'][i],567,32,26,'#e5eef7','right');
    const cy=(h+64)/2;
    if(i===0)taoPlate(ctx,137,cy,Math.min(94,(h-78)/2),i);
    else{
      ctx.save();ctx.translate(135,cy);
      ctx.scale(Math.min(1,(h-90)/200),Math.min(1,(h-90)/200));
      ctx.fillStyle='#427688';ctx.beginPath();ctx.arc(0,0,95,0,TAU);ctx.fill();
      ctx.strokeStyle='#fff5db';ctx.lineCap='round';ctx.lineWidth=6;
      if(i===1){
        ctx.beginPath();ctx.arc(0,0,59,0,TAU);ctx.stroke();
        ctx.beginPath();ctx.moveTo(0,-37);ctx.lineTo(0,0);ctx.lineTo(29,18);ctx.stroke();
        ctx.fillStyle='#ffcf71';ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();
      }else{
        for(const y of [0,23,46]){
          ctx.beginPath();ctx.ellipse(-10,y,50,18,0,.11,PI-.11);ctx.stroke();
        }
        ctx.beginPath();ctx.ellipse(-10,-7,52,16,0,0,TAU);ctx.stroke();
        ctx.strokeStyle='#ffcf71';ctx.beginPath();ctx.moveTo(-18,-27);ctx.lineTo(38,-60);
        ctx.lineTo(19,-65);ctx.moveTo(38,-60);ctx.lineTo(32,-41);ctx.stroke();
      }
      ctx.restore();
    }
    const rows=[['主食　米饭　面食','配菜　肉类　时蔬','汤品　例汤'],['有序排队　按需取餐','珍惜粮食　文明用餐','餐后请带走随身物品'],['请将餐具送至回收处','保持桌面整洁','谢谢配合']][i];
    for(let j=0;j<3;j++){
      taoText(ctx,rows[j],277,87+j*(h-84)/3,24,j?'#edefec':'#ffd98e','left',299);
      ctx.fillStyle='#36546b';ctx.fillRect(277,105+j*(h-84)/3,287,2);
    }
  };
}
function taoIllustrations(){
  // All boards are flush with the actual stonework, including the side-facing notice.
  for(const [u,w] of [[-20.075,6.96],[20.115,5.023]]){
    for(let i=0;i<3;i++)taoPanel(u+(i-1)*w*.241,2.937,-5.551,w*.216,.941,taoDisplay(i),'west',.44);
  }
  taoPanel(2.444,2.937,-5.551,2.191,.941,taoDisplay(0),'west',.46);
  for(const [x,i] of [[3.842,3],[4.688,4],[-4.879,0]])taoPanel(x,1.957,2.037,.737,1.598,taoNotice(i));
  taoPanel(-23.217,2.482,1.879,1.01,2.544,taoNotice(3),'side');
  taoPanel(-18.143,2.583,2.138,.712,.906,taoNotice(2));
  taoPanel(-22.37,2.127,1.998,.324,1.258,taoNotice(1));
  taoPanel(22.62,1.615,1.995,.625,.904,taoNotice(4));
  const strip=(copy,bg,fg)=>(ctx,w,h)=>{
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    taoText(ctx,copy,w/2,h/2,h*.639,fg);
  };
  for(const x of [-4.991,0,4.991]){
    for(let j=0;j<3;j++)taoPanel(x,2.34+.38*j,1.692,.543,.249,
      strip(['文 明 餐 桌','节 约 粮 食','光 盘 行 动'][j],x?'#c1995c':'#e6e2d5','#432b22'));
  }
  for(const [x,w,z] of [[-20.075,4.898,1.214],[-2.496,4.059,1.004],[2.496,4.059,1.004],[20.115,4.364,1.047]]){
    for(const s of [-1,1])taoPanel(x+s*(w+(w>4.2?2.09:1.879))*.25,2.396,z+.157,
      .78,.073,strip('华 南 师 范 大 学','#1a638e','#e7f0ed'));
  }
  for(const [x,z,w,h,i] of [[-2.493,3.093,1.265,2.286,0],[-6.132,3.048,.989,1.784,1],
                             [-3.84,3.36,1.878,1.434,3],[3.84,3.36,1.878,1.434,3]]){
    taoPanel(x,.581+h/2,z+.105,w-.072,h-.044,taoNotice(i),'north');
  }
  taoPanel(0,3.631,3.056,5.839,.483,strip('欢 迎 光 临 陶 园','#6d2926','#efb566'),'north',.3);
  for(const x of [24.29,25.564])taoPanel(x,2.55,2.556,1.106,.182,strip('自 助 售 卖','#224070','#fcf7dc'),'north');
}


;

'use strict';
// Only footprints with a traversable floor change the player's eye height.
function startCourtyard(){
  if(!started)initAudio();
  setCamera(false);releaseMotion();visitField(21);
  toast('穿过门厅，右转去球场，左转去侧门。');
}
// The west front is rotated off true north, just like the cadastral polygon.
// v is distance towards the street. The clear landings separate two short flights.
function taoHeight(x,z){
  const c=87.31/hypot(87.31,7.14),s=7.14/hypot(87.31,7.14);
  const dx=x-(322.88+7.14*39/87.31),dz=z+210.3;
  const u=s*dx+c*dz,v=-c*dx+s*dz;
  if(u< -31.035||u>31.035||v>8.91||v< -5.91)return 0;
  if(u>=-16.62&&u< -13.73&&v>3.93&&v<6.456)return 1.117;
  if(u>=-13.73&&u<=-6.712&&v>=4.143&&v<=5.695)return .142+.962*(-6.712-u)/7.018;
  if(u>27.113&&u<29.13&&v>=-.13&&v<2.913)return .143+.974*clamp((29.13-u)/2.017);
  if(u>27.113&&u<28.121&&v>=4.27&&v<6.952)return .143+.391*clamp((28.121-u)/1.008);
  if((u>=-23.53&&u<=-16.62)||abs(u)<=5.438||(u>=17.398&&u<=27.113)){
    const end=2.903+.313*(u< -16?5:4);
    if(v<end)return .534+.583*clamp((end-v)/(end-2.903));
    if(v<7.956)return .143+.391*clamp((7.956-v)/1.008);
  }
  return v>0?.143*clamp((8.91-v)/.46):0;
}
// Radii and arcs match plaza_seating() in photo_details.py. The coloured
// bench faces are 14 cm above their timber neighbours. Rise over a short
// foot contact patch at each lip, keeping the remainder of each seat flat.
const theatreHighlights=[
  [1,-2.018,-1.753],[5,-2.194,-1.753],[1,-.629,-.164],
  [5,-.761,-.164],[2,-.065,.315],[6,-.065,.492]
];
function theatreRowHeight(i,t,r){
  if(i<0)return 0;
  if(i>8)return 3.247;
  let y=.432+.343*i;
  for(const [row,a,b] of theatreHighlights){
    if(row===i)y+=.14*clamp(.5+min(t-a,b-t)*r/.32);
  }
  return y;
}
function theatreTerraces(r,t){
  // Blend across the two aisle edges. The outer stair ends at the solid cheek wall.
  const aisle=clamp(.5+max(min(t+1.746,-1.653-t),min(t+.157,-.069-t),t-1.612)*r/.32);
  const n=clamp(floor((r-14.241+.235)/.884),0,9);
  const next=clamp((r-14.241-n*.884+.235)/.314);
  const bench=mix(theatreRowHeight(n-1,t,r),theatreRowHeight(n,t,r),next);
  if(!aisle)return bench;
  const j=clamp(floor((r-14.231+.147)/.442),0,18);
  const step=mix(j===0?0:.221+.1715*(j-1),j===18?3.247:.221+.1715*j,
    clamp((r-14.231-j*.442+.147)/.204));
  return mix(bench,step,aisle);
}
function courtyardHeight(x,z){
  if(abs(x-427.22)<9.02&&abs(z+373.33)<9.02){
    const r=hypot(x-427.22,z+373.33);
    if(r<=9.013)return r<=4.237?.3535:r<=4.865?.2325:.1125;
  }
  if(x>312&&x<337&&z> -245&&z< -176)return taoHeight(x,z);
  if(x>=295.365&&x<=303.793&&z>=-160.26&&z<=-151.40)return .835*clamp((303.793-x)/3.1);
  if(x>=170.64&&x<=174.08&&abs(z+237.006)<2.85)return .27*clamp((174.08-x)/.67);
  if(abs(x-422)<6.62&&abs(z+300)<6.62){
    const u=abs(x-422),v=abs(z+300);
    const d=max(u,v,(u+v)*Math.SQRT1_2)/.9238795325;
    if(d<=4.617)return .5565;
    if(d<=5.034)return .4095;
    if(d<=5.451)return .2625;
    if(d<=7.152)return .119;
  }
  if(x>=420.6&&x<=422.6&&z<=-306.1&&z>=-315.95&&abs(x-(421.8+.072*(z+306.1)))<.75)return .136;
  if(x>481&&x<540&&z>-282&&z<-266){
    const dx=x-509.575,dz=z+267.69;
    const u=-.995977*dx+.089605*dz,v=-.089605*dx-.995977*dz;
    if(abs(u)<=27.45&&v>=1.45&&v<=4.418){
      if(v<=3.1175)return .688;
      return .169*(4-Math.floor((v-3.1175)/.325));
    }
  }
  if(abs(x-643.25)<=1.18&&abs(z+285.64)<=.72)return .126;
  if(x>=542&&x<=642&&z>-297&&z<-269){
    const rise=qinyuanRise(x,z);
    if(rise)return rise;
  }
  if(Math.abs(x-313)<35&&Math.abs(z+322.5)<35){
    const r=hypot(x-313,z+322.5),raw=Math.atan2(z+322.5,x-313)-.86,t=raw< -PI?raw+2*PI:raw;
    if(t>=-2.59&&t<=1.865&&r>=13.99){
      if(r<22.33)return theatreTerraces(r,t);
      if(r<26.38)return 3.247;
      if(abs(t-.26)<=.066&&r<34.18){
        const d=r-26.38;
        const k=d<4.2?min(9,floor(d/.36)):floor((d-.6)/.36);
        return 3.247-.161*clamp(k,0,19);
      }
      return max(0,(34.17-r)*.47-.025);
    }
    if(t>1.865&&t<2.35&&r>=22&&r<=26.35){
      const k=clamp(floor((t-1.865)*24/.485),0,23);
      if(k===7||k===8)return 2.207;
      if(k===15||k===16)return 1.17;
      return 3.243-(k+.5)*3.11/24;
    }
  }
  if(x>=157.1&&x<=165.7&&z<=-21.7&&z>=-46.8){
    if(z> -23.3)return .72*clamp((-z-21.7)/1.6);
    return .2+.52*clamp((z+46.8)/1.6);
  }
  if(z>=-70.35&&z<=-44.6&&x>=131&&x<=178.4)return .2;
  if(z>=-53&&z<=-47&&x>118&&x<131)return .2*clamp((x-118)/5);
  return 0;
}
// The room and the covered walk use a hand-placed planting scheme.
// Suppress only the old procedural trees in these rectangles.
function courtClearance(x,z){
  return x>714&&x<782&&z>-194&&z<-183 || x>648&&x<654&&z>-365&&z<-320 || x>540&&x<560&&z>-277&&z<-258||x>42&&x<149&&z>-397&&z<-390 ||
    x>192&&x<254&&z>-404&&z<-387 || x>167&&x<199&&z>-440&&z<-387 ||
    hypot(x-427.22,z+373.33)<9||x>438&&x<541&&z>-390&&z<-368 ||
    x>657&&x<675&&z>-306&&z<-280 ||
    x>566&&x<643&&z>-313&&z<-292 ||
    x>420&&x<538&&z>-279&&z<-260 ||
    x>549&&x<579&&z>-279&&z<-265 ||
    x>664&&x<704&&z>-216&&z<-201 ||
    x>728&&x<810&&z>-323&&z<-279 ||
    x>682&&x<717&&z>-318&&z<-306 ||
    x>183&&x<202&&z>-266&&z<-244 ||
    x>170&&x<187&&z>-242&&z<-232 ||
    x>391&&x<458&&z>-322&&z<-269||hypot(x-378,z+327)<9||
    x>294&&x<339&&z>-7&&z<26||
    x>569&&x<634&&z>-120&&z<-99 || x>77&&x<105&&z>-25&&z<-7 ||
    x>108&&x<131&&z>-91&&z<-21 || x>113&&x<181&&z>-71&&z<-21 ||
    x>208&&x<331&&z>-245&&z<-108 ||
    x>331&&x<399&&z>-151&&z<-111 ||
    x>303&&x<410&&z>-83&&z<3 ||
    x>490&&x<543&&z>-217&&z<-161;
}
function supportedTree(x,z,h,pink=false){
  tree(x,z,h,pink?1:0,false,true);
  for(let j=0;j<3;j++){
    const a=j*TAU/3+.3;
    beam([x+1.23*cos(a),.087,z+1.23*sin(a)],[x,h*.37,z],.044,0x29785a);
  }
}
function courtyardGardens(){
  const previous=seed;seed=20261218;
  // The glass-fronted building, at both ends of the second walk around the block.
  for(const x of [228,238,248,270,280,290]){
    supportedTree(x,-236.3,6.1+rand(-1,1),true);
    supportedTree(x+1,-113.6,5.3+rand(-1,1));
  }
  for(const x of [207.6,305.96]){
    for(let j=0;j<12;j++)if(j!==5&&j!==6&&!(x>300&&j===3)){
      const z=-121-10.66*j;
      tree(x,z,rand(11,15),0,false,true);
      if(j%3===1)blueLamp(x+1,z-1.8,PI*.5);
    }
  }
  for(const x of [237,247,270,281]){
    supportedTree(x,-172,rand(5,7),x>266);
    supportedTree(x,-191,rand(5,7));
    hedge(x,-195,4.8,1.1,.62);
  }
  for(const x of [221,243,275,298]){
    supportedTree(x,-119,5.7,x>260);
    hedge(x,-120.65,3.2,.96,.58);
  }
  // Lawn between the two entrances, north of the teaching block.
  for(const [x,z]of [[331,-137],[346,-136],[343,-119],[332,-120],[366,-134],[397,-126],[397,-142],[365,-121],[374,-143],[390,-146]]){
    tree(x,z,rand(11,15),0,false,true);
  }
  for(let j=0;j<8;j++){
    const x=373+j*2.9,h=rand(10.7,14.8);
    disk(x,h*.37,-144,.177,h*.74,0x655647);
    for(let k=0;k<12;k++){
      const y=h*(.31+k*.059),width=1.92-.123*k;
      for(let j=0;j<4;j++){
        const a=1.57*j+k*.69+x;
        const u=x+width*.63*cos(a),v=-144+width*.61*sin(a);
        beam([x,y-.42,-144],[u,y,v],.048,0x534334);
        instance('tile',u,y,v,2*width,width*2.25,1,k%3?0x345039:0x486644,rand(-.5,.5),a,rand(-.4,.4),sprays[0],false);
      }
    }
  }
  for(const x of [378.7,387.3])for(const z of [-140,-134]){
    tree(x,z,rand(5.4,7.3),0,false,true);
  }
  for(const x of [377,389])for(const z of [-136,-124])hedge(x,z,2.1,1.47,.85);
  for(const x of [239,246,276,281,286])palm(x,3.33,11.6+rand(-1.3,2));
  for(let j=0;j<7;j++)tree(310.7,-16.9-j*7.93,rand(11,15),0,false,true);
  for(const [x,z] of [[332,-60],[341,-62],[346,-76],[356,-55],[373,-46],[382,-55],[336,-31],[387,-36]]){
    tree(x,z,rand(9.8,14),0,false,true);
  }
  // The street past the round glass corner into the rear gate of the maths building.
  for(const x of [108.3,123.7])for(const z of [-78,-69,-61,-55,-44,-36,-28]){
    tree(x,z,rand(10.2,16),0,false,true);
  }
  for(let j=0;j<15;j++){
    const z=-76+j*2.65;
    if(abs(z+49.7)<4.6)continue;
    ebike(121.26,z,.18+rand(-.081,.081),j%4?0x318cc4:0x195b5e);
    wall(121.26,z,2.03,.73);
  }
  for(let j=0;j<4;j++)streetCar(111,-76+j*9,-.03,j%2?0xebeded:0x3e454c);
  box(86,.098,-16.85,12.45,.151,13.3,0x81935c,0,mat,false);
  streetCar(93.65,-14.5,.06,0xc8cdcf);
  ebike(149.7,-92.3,1.42,0xe298ae);
  for(const x of [145,168])tree(x,-101,9.31,0,false,true);
  for(const x of [581,591,612,623])tree(x,-113.5,11,0,false,true);
  for(const [x,z] of [[295,4],[331.53,5],[318.4,6.92],[323,8.8]])streetCar(x,z,.11,0x505761);
  qinyuanStreetTrees();
  zijinShopFront();
  for(const [x,z] of [[307.35,-188],[307.01,-199],[320,-173],[308,-172],[331,-148],[198,-98],[220,-99],[231,-99],[138,-83]])tree(x,z,12.4,0,false,true);
  for(const [x,z] of [[127,-85],[130,-85],[133,-85],[136,-85],[198,-106],[222,-105],[230,-105],[239,-105]])supportedTree(x,z,6.9);
  for(let j=0;j<9;j++)ebike(127.24+j*.74,-82.11,1.42,[0x047897,0x185ea3,0xabca52,0x436e8e][j%4]);
  box(643.25,.063,-285.64,2.36,.126,1.44,0xaaa294,0,mat,false);
  ebike(643.25,-285.64,.65,0x207c94);
  wall(643.25,-285.64,1.34,1.01);
  for(const x of [647,651,656,661])ebike(x,-288.27,.65,0x207c94);
  tree(427.22,-373.33,16,0,false,true);
  for(let x=572;x<=640;x+=8)tree(x,-298-(x-566)*.12,9+rand(-.9,1.9),1,false,true);
  for(const x of [300,304,312,317,324,329,334])palm(x,6.7,10.4+rand(-.5,1.2));
  for(const [x,z,h] of [[350.35,-19.27,11],[351.82,-16.88,12.5],[353.1,-14.73,10.6],[350.47,-20.11,11]])palm(x,z,h);
  for(const [x,z] of [[344,-31],[349.5,-35],[336,-41],[345,-48.5],[354,-35]])tree(x,z,9,0,false,true);
  for(const [x,z,h] of [[-121,-239.6,15],[-123.5,-239.6,13.6],[-125.7,-239.6,15.7]])palm(x,z,h);
  for(const [x,z] of [[-119,-290],[-117,-315],[-116,-292]])tree(x,z,13.5,0,false,true);
  tree(298.734,-155.985,6.2,0,false,true);
  // The red-leaf hedge follows the track side of the brick walk, with gaps at both stairs.
  for(let i=0;i<220;i++){
    const u=19.28+rand(-.53,.53),v=rand(35.46,52.34);
    const x=222.71+.07792*u-.99696*v,z=-416.29+.99696*u+.07792*v;
    instance('tile',x,rand(.47,.68),z,.72,.56,1,pick([0x572838,0x784439,0x5e342b,0x52432a]),rand(-1.22,1.22),rand(-PI,PI),rand(-.4,.4),sprays[0],false);
  }
  for(const [x,z,h] of [[189,-391,10.6],[198,-386,12.8],[212,-388,11.8],[231,-390.3,11.6],
        [243,-392.3,13.1],[162,-424,10.2],[172.7,-404.72,8.3],[175,-435,11.5]])tree(x,z,h,0,false,true);
  for(const x of [157,162,167])palm(x,-430,10.8+rand(-1,1.4));
  // 006, 12:35–13:10. Two separate clearings, with a palm grove north of the statue.
  for(const [x,z,h] of [[411,-310,13],[416,-312,14],[424.5,-311,15],[430,-310,13],[434,-308,11.8],
        [416,-285,12.6],[421,-284,11],[429,-284,13],[440,-286.5,13],[447,-287,11.4]])palm(x,z,h);
  for(const [x,z,h] of [[402,-313,14],[407,-320,16],[411,-318,12],[417,-321,13.3],[423,-323,16.5],[429,-320,15],
        [435,-321,15],[441,-316,14],[445,-314,16],[399,-299,13],[406,-304,14],[449,-293,14],
        [585,-335,12],[599,-329,14],[610,-342,13],[624,-338,12],[642,-335,15],[649,-326,13]])tree(x,z,h,0,false,true);
  for(const x of [414,419,427,432,437,442])hedge(x,-311-Math.abs(x-423)*.21,3.6,2.1,1.17);
  for(const [x,z,h] of [[612,-350,12.8],[623,-347,12.6],[620,-338,16],[635,-343,14.1],[604,-345,14.9],
      [599,-342,12.4],[596,-333,13.8],[627,-326,15.2],[631,-331,13.7]])tree(x,z,h,0,false,true);
  for(const x of [409,414,419,424,429,440,445,450])hedge(x,-281.6-(x-410)*.084,5.1,1.38,.75);
  streetCar(178.97,-230.74,PI*.5,0xc6c7c3);
  streetCar(176.61,-233.24,PI*.5,0x2e353a);
  for(const [x,z,h] of [[-44,-38,12],[-44,-64,12],[-52,-59.3,6],[-52,-42.7,6]])tree(x,z,h,0,false,true);
  for(const [x,z,h] of [[177.63,-51.3,8.4],[177.71,-57.1,9.6],[177.59,-63.6,8.5],[177.68,-67,7.6],
    [242.2,-128.245,4.7]])tree(x,z,h,0,false,true);
  seed=previous;
}

// Local longitudinal distance follows the campus edge towards the north.
// Positive cross distance is on the city side of the gate.
function zijinShopFront(){
  const savedSeed=seed;
  const at=(u,v)=>[446.43-.996403*u-.084739*v,-261.925+.084739*u-.996403*v];
  for(const u of [-19,-2,14])tree(...at(u,12.03),10.6,0,false,true);
  const [x,z]=at(16,8.52);
  streetCar(x,z,Math.PI/2+.08484,0x30373f);
  wall(x,z,4.52,1.81);
  seed=savedSeed;
}
function qinyuanWalkZ(x){
  if(x<548)return -275.70785-1.07693*(x-548);
  const turn=clamp((557-x)/9);
  const returnToApron=clamp((x-630)/8);
  return -279.81-(x-546.37)*11.53/94.99+4.3*turn*turn+3.4*returnToApron*returnToApron;
}
function qinyuanWalkTaper(x){
  const inner=.31+.45*clamp((x-546.7)/1.3)+.24*clamp((x-548)/3.1);
  return .23+(inner-.23)*clamp((642-x)/3.4);
}
function qinyuanWalkLevel(x){
  return (.152+.004*clamp((x-546.7)/1.3)+.20*clamp((x-632)/6))*clamp((642-x)/4);
}
function qinyuanRise(x,z){
  const dx=x-597.71,dz=z+274.83;
  const u=-.994687*dx+.102942*dz,v=-.102942*dx-.994687*dz;
  const walk=x>=546.7&&x<=642&&abs(z-qinyuanWalkZ(x))<=1.29*qinyuanWalkTaper(x)?qinyuanWalkLevel(x):0;
  if(abs(u)<=10.16&&v>=-.07&&v<=6.693){
    const step=clamp(Math.floor((v-3.333)/.335),0,9);
    return max(walk,1.755-step*.138);
  }
  if(abs(u)<=18.28&&v>=1.25&&v<=12.69){
    const step=clamp(Math.floor((v-11.625)/.31),0,2);
    return max(walk,v<11.625?.346:.305-step*.103);
  }
  if(abs(u+30.352)<=5.92&&v>=-.048&&v<=5.156){
    const step=clamp(Math.floor((v-2.03)/.347),0,8);
    return max(walk,1.699-.154*step);
  }
  if(abs(u+30.352)<=10.94&&v>=4.89&&v<=10.91){
    const step=clamp(Math.floor((v-9.992)/.299),0,2);
    return max(walk,v<9.992?.357:.364-.086*step);
  }
  if(abs(v-.219)<=3.53&&u>=39.99&&u<=47.264){
    const step=clamp(Math.floor((u-41.9745)/.311),0,16);
    return u<41.9745?3.072:3.066-.174*step;
  }
  if(abs(v-.219)<=3.53&&u>47.264&&u<=48.663)
    return max(walk,.282-.268*clamp((u-47.264)/1.399));
  if(u>=18.203&&u<=46.2&&v>=3.10&&v<=8.55-1.85*clamp((u-35)/11.2))return max(walk,.133);
  const staffU=-v,staffV=u-40.023;
  const rounding=clamp((staffV-6.7)/3.7);
  const apronEdge=-7.125+1.68*rounding*rounding*(3-2*rounding);
  if(staffV>=.655&&staffV<=11.485&&staffU<=11.387&&staffU>=apronEdge)return max(walk,.1535);
  return walk;
}
function qinyuanStreetTrees(){
  // Shared points keep the two curbs and the brick surface aligned through the turn.
  const strip=(near,far,height,color,edge=false,begin=546.7)=>{
    const positions=[],indices=[];
    const count=564;
    for(let i=0;i<=count;i++){
      const x=mix(begin,642,i/count),z=qinyuanWalkZ(x),taper=qinyuanWalkTaper(x);
      const y=qinyuanWalkLevel(x)+height-.156;
      positions.push(x,y,z+near*taper,x,edge?.025:y,z+far*taper);
      if(i<count){const a=2*i;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    mesh.receiveShadow=true;scene.add(mesh);
  };
  strip(-1.29,1.29,.156,0xa26554);
  strip(-1.29,-1.29,.164,0x978879,true,548.15);
  strip(1.29,1.29,.164,0x978879,true,549.7);
  strip(-1.29,-1.16,.164,0xb8afa1,false,548.15);
  strip(1.16,1.29,.164,0xb8afa1,false,549.7);
  for(let row=0;row<5;row++){
    const side=-1.16+row*.464;
    if(row)strip(side-.009,side+.009,.1566,0x895849);
    for(let x=548.4+.27*(row%2);x<641.6;x+=.54){
      const z=qinyuanWalkZ(x),taper=qinyuanWalkTaper(x);
      path(x,z+side*taper,x,z+(side+.464)*taper,.013,0x8e6051,qinyuanWalkLevel(x)+.001,.006);
    }
  }
  for(const x of [552,557,564,578,584,614,631.5]){
    const z=qinyuanWalkZ(x)-(x===631.5?.42:0);
    const ground=max(qinyuanWalkLevel(x),qinyuanRise(x,z));
    box(x,ground+.021,z,1.47,.042,1.38,0xada699,0,mat,false);
    box(x,ground+.046,z,1.16,.01,1.12,0x675442,0,mat,false);
    tree(x,z,12,0,false,true);
  }
  const savedSeed=seed;
  for(let x=553;x<632;x+=.83){
    if(x>564&&x<571||x>584&&x<609||x>616&&x<636)continue;
    hedge(x,qinyuanWalkZ(x)+2.07,.9,.67,.50);
  }
  seed=savedSeed;
}

function eastVergeFrame({name,a:[x,z],b:[u,v]}){
  const l=hypot(u-x,v-z),c=(u-x)/l,s=(v-z)/l;
  const at=(t,d)=>[(x+u)/2+t*c-d*s,(z+v)/2+t*s+d*c];
  const strip=(t1,t2,d,w,color,y)=>path(...at(t1,d),...at(t2,d),w,color,y,.046);
  return {north:name==='东北门',at,strip,yaw:Math.atan2(-s,c)};
}
function vergeRoad(a,b,level){
  const [x,z]=a,[u,v]=b,L=hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z);
  const point=(t,d)=>[x+(u-x)*t/L-(v-z)*d/L,z+(v-z)*t/L+(u-x)*d/L];
  // Disks cap the corner where the two tangent strips intersect.
  path(...a,...b,12.9,0xbcb6a7,.046,.125);
  disk(x,-.015,z,6.46,.117,0xbcb6a7);
  box((x+u)/2,level-.042,(z+v)/2,7.66,.084,L+.15,0x92999c,yaw,asphalt,false);
  disk(x,.019,z,3.84,.081,0x92999c,3.84,asphalt);
  for(let i=1.6;i<L-2;i+=6.45)
    path(...point(i,0),...point(i+2.71,0),.107,0xe7c474,.088,.014);
  path(...point(0,3.43),...point(L,3.43),.104,0xf1ead7,.083,.012);
}
function eastVergeRoads(south,north){
  // Both road axes are 14.1 m off the fence. Join them at the real
  // intersection of their tangents rather than ending two roads in grass.
  const a=south.at(0,14.1),b=north.at(0,14.1);
  const c=cos(south.yaw),s=sin(south.yaw),d=cos(north.yaw),k=sin(north.yaw);
  const bend=south.at(((b[1]-a[1])*d+(b[0]-a[0])*k)/(c*k-s*d),14.1);
  const route=[[255,232],[437,231],[603,210],[727,175],[861,90],[908,39],south.at(-146,14.1),bend,north.at(52,14.1),[1160,-572],[1218,-737]];
  for(let i=1;i<route.length;i++)vergeRoad(route[i-1],route[i],i%2?.067:.071);
  for(let t=-135;t<158;t+=10.3){
    if(abs(t)<43)continue;
    tree(...south.at(t,7.12),rand(9,15),0,true,true);
    tree(...south.at(t+2.47,21.95),rand(12,18),0,true,true);
    if(t>110&&t<140)continue;
    if(Math.round(t/10)%3===0)blueLamp(...south.at(t-2.3,9.29),south.yaw);
  }
}
function vergeTreePit(at,t,yaw,h){
  const [x,z]=at(t,7.14);
  box(x,.041,z,1.57,.084,1.57,0x5a4b38,yaw,mat,false);
  for(const dir of sides){
    path(...at(t-.847,7.14+.818*dir),...at(t+.847,7.14+.818*dir),.125,0xb0aa9c,.179,.186);
    path(...at(t+.818*dir,6.4),...at(t+.818*dir,7.88),.125,0xb0aa9c,.179,.186);
  }
  tree(x,z,h,0,false,true);
}
// A reflective sleeve and a steel cap make the ends of the kerbs legible
// from the gate. All posts are outside the vehicular opening.
function vergeStud(x,z){
  disk(x,.161,z,.125,.126,0x545859);
  disk(x,.521,z,.074,.781,0x455155);
  disk(x,.767,z,.077,.098,0xf2cb67);
  disk(x,.918,z,.082,.055,0xbbc4c2);
  wall(x,z,.16,.16);
}
function gateApronFinish({north,at,strip,yaw}){
  const paint=0xf2eddc;
  // Carry the approach line and crossing across the junction on the campus side.
  strip(-4.14,4.14,-6.85,.158,paint,.096);
  for(let i=-5;i<=5;i++)
    path(...at(.74*i,-6.11),...at(.74*i,-3.91),.36,paint,.093,.019);
  for(const d of [-3.12,.63,4.38])path(...at(0,d),...at(0,d+2.34),.121,0xf4d082,.097,.016);
  strip(-4.21,-.27,9.39,.28,paint,.091);
  for(const t of [-4.08,4.08]){
    strip(t-.16,t+.16,-2.21,1.038,0x4b4f4f,.092);
    for(let j=-5;j<=5;j++)strip(t-.147,t+.147,-2.21+j*.088,.033,0x848888,.105);
  }
  for(const side of sides){
    const start=side*5.38,end=side*(north?side===1?47:12.1:43);
    strip(start,end,7.63,4.76,north?0xbeb6a6:0xc29b82,.075);
    strip(start,end,10.016,.24,0xd7d4c6,.136);
    strip(start,end,8.498,.295,0xd6b776,.094);
    strip(start,end,10.643,.111,paint,.083);
    for(let t=6.4;t<abs(end);t+=1.53)
      path(...at(side*t,5.31),...at(side*t,9.887),.014,0x8b887e,.084,.016);
    for(const d of [2.1,8.46])vergeStud(...at(side*5.96,d));
    for(let t=9.23,j=0;t<abs(end);t+=8.71,j++){
      vergeTreePit(at,t*side,yaw,rand(8.6,13.2));
      if(!j||j===3)blueLamp(...at((t-1.38)*side,9.34),yaw);
      if(north&&j===1)continue;
      for(let k=0;k<4;k++)hedge(...at((t-1.85+1.71*k)*side,2.15),1.31,1.89,.81,!north&&k===1);
    }
  }
  if(north){
    // A short cycle stand and a pair of return rails at the residential end.
    strip(8.31,17.34,4.38,2.132,0x9b9286,.129);
    for(let j=0;j<6;j++)ebike(...at(8.97+1.027*j,4.31),yaw-PI*.5+rand(-.17,.16),pick([0x356381,0x24373d,0xe7e2cc]));
    for(const t of [15.53,16.59]){
      const [x,z]=at(t,4.42);
      box(x,.793,z,.077,.077,1.08,iron,yaw);
      for(const d of [3.91,4.93]){
        const [u,v]=at(t,d);disk(u,.462,v,.038,.669,iron);
      }
    }
  }else{
    // A planted corner separates the crossing from the longer tree-lined verge.
    for(const side of sides){
      strip(6.91*side,18.62*side,3.125,3.23,0x8b8b79,.173);
      for(let j=0;j<7;j++)hedge(...at(side*(7.71+1.65*j),3.643),1.85,2.07,.744,j%2===0);
    }
  }
  for(let j=-3;j<=4;j++){
    if(north&&j< -1)continue;
    const t=j*9.76+(north?3.41:1.65);
    tree(...at(t,21.38),rand(11.5,18.41),0,true,true);
    tree(...at(t+rand(-4,4),27.31),rand(7.3,12),0,true,true);
    if(j%3===0)blueLamp(...at(t-2.6,19.46),yaw+PI);
    if(!north&&j===0)palm(...at(t-4.29,24.08),7.39);
    for(let m=0;m<4;m++)hedge(...at(t-4.17+m*2.33,20.28),1.931,2.59,rand(.78,1.29));
  }
  for(const side of sides){
    const offset=north?(side>0?29.36:-8.83):(side>0?11.8:-24.16);
    streetCar(...at(offset,14.1+1.83*side),yaw+PI*.5+(side>0?0:PI));
  }
}
function westVergeWalk(){
  // 35.31 m of blue surfacing is already part of the Blender west wing.
  // Support it from below, then join the two ends with stone paving.
  const x=-177.34;
  box(x,.019,-346,3.48,.226,35.37,0xa69d8e,0,mat,false);
  for(const side of sides){
    box(x+side*1.809,.049,-346,.165,.247,35.34,0xbdb5a7,0,mat,false);
    for(let j=0;j<22;j++)box(x+side*1.809,.174,-362.58+j*1.57,.162,.006,.017,0x69655d,0,mat,false);
  }
  path(x,-363.635,x,-371.42,3.79,0xb8afa1,.13,.21);
  path(x,-328.345,x,-323.48,3.79,0xb8afa1,.13,.21);
  path(x,-325.334,-151.12,-325.334,3.754,0xb8afa1,.124,.21);
  for(const z of [-363.707,-328.281]){
    box(x,.137,z,3.693,.019,.21,0x6e706b,0,mat,false);
    for(let j=-18;j<=18;j++)box(x+.098*j,.149,z,.034,.012,.173,0xa6a397,0,mat,false);
  }
  for(let j=0;j<7;j++){
    const z=-359.3+4.613*j,x=-182.33+.09*(z+359.3);
    hedge(x,z,1.053,4.03,rand(.554,.812),j===2||j===4);
    if(j===1||j===5)lamp(x+.992,z);
  }
}
function perimeterPlanting(){
  const old=seed;seed=121849;
  const gates=geo.campusFence.gates;
  const south=eastVergeFrame(gates.find(g=>g.name==='东南门'));
  const north=eastVergeFrame(gates.find(g=>g.name==='东北门'));
  eastVergeRoads(south,north);
  gateApronFinish(south);
  gateApronFinish(north);
  westVergeWalk();
  // A planted strip begins after the last entrance and turns onto the north drive.
  for(const [x,z,h] of [[321.39,-236.87,7.7],[319.35,-243.22,10.8],[321.6,-250.29,8.19]]){
    tree(x,z,h,0,false,true);
  }
  for(let i=0;i<7;i++)hedge(319.44-.126*i,-235.99-1.93*i,1.63,1.97,.739);
  for(let i=0;i<6;i++)hedge(321.47-.126*i,-236.44-2.11*i,1.8,1.97,.62,true);
  seed=old;
}

;

'use strict';
// The blocks beyond the wall are a distant backdrop. Reject sites in the school,
// on the adjoining road or in another building. Keep the campus RNG unchanged.
const skylineSites=[];
function reserveSite(x,z,w,d,margin){
  const border=geo.campusFence.outline;
  if(inside(x,z,border))return false;
  const radius=.5*hypot(w,d)+margin;
  for(let i=1;i<border.length;i++){
    const [u,v]=border[i-1],[a,b]=border[i],dx=a-u,dz=b-v;
    const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1));
    if(hypot(x-u-t*dx,z-v-t*dz)<radius)return false;
  }
  if(skylineSites.some(([X,Z,W,D])=>abs(x-X)<(w+W)/2+3&&abs(z-Z)<(d+D)/2+3))return false;
  skylineSites.push([x,z,w,d]);return true;
}

// One instanced material for both long and short faces. The upper floors get
// a little more sky. Faded mullions and floor slabs avoid distant stripe aliasing.
const skylineMat=new T.MeshLambertMaterial();
skylineMat.onBeforeCompile=shader=>{
  shader.uniforms.cityDusk=skyVars.uDusk;
  const shared='varying vec2 cityUV; varying vec3 cityLoc; varying float towerId;\n';
  shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    float endWall=step(.5,abs(normal.x));
    float w=mix(sizeM.x,sizeM.z,endWall);
    towerId=fract(dot(instanceMatrix[3].xz,vec2(.1374,.3175)));
    float count=max(2.,floor(w/(2.85+towerId*.88)));
    cityUV=vec2(uv.x*count,uv.y*floor(sizeM.y/3.37+.5));
    cityLoc=vec3(uv.y,abs(normal.y),uv.x*w);
  `);
  shader.fragmentShader=shared+'uniform float cityDusk;\n'+shadeHelpers+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 f=fract(cityUV);
    vec2 id=floor(cityUV)+floor(towerId*713.);
    float room=rnd(id),row=rnd(vec2(id.y,1.));
    float side=mix(.355,.215,step(.59,towerId));
    float dist=max(abs(f.x-.5)-side,abs(f.y-.53)-.301);
    float filterSize=clamp(max(fwidth(cityUV.x),fwidth(cityUV.y))*.56,.012,.32);
    float opening=(1.-smoothstep(-filterSize,filterSize,dist))*(1.-cityLoc.y);
    float frame=1.-smoothstep(.007,.012+filterSize,abs(f.x-.5));
    float blind=step(.63,room)*smoothstep(.38+room*.39,.43+room*.39,f.y);
    vec3 pane=mix(vec3(.065,.108,.115),vec3(.284,.377,.428),room*.55+cityLoc.x*.45);
    pane*=.755+.26*row;
    pane=mix(pane,vec3(.466,.451,.386),blind*.86);
    pane*=1.-.42*frame;
    float shelf=smoothstep(.035,.06,f.y)*(1.-smoothstep(.064,.082,f.y));
    float seam=seams(cityUV,.017);
    float inset=step(.61,rnd(vec2(floor(id.x*.5),towerId*758.)));
    vec3 paint=diffuseColor.rgb*(.805+.19*cityLoc.x-.09*inset-.157*seam+.086*shelf);
    paint*=.93+.08*row;
    float lit=step(.76,room)*cityDusk*cityDusk;
    pane+=lit*vec3(1.6,.823,.295);
    diffuseColor.rgb=mix(paint,pane,opening);
  `).replace('#include <fog_fragment>', `
    #ifdef USE_FOG
      float haze=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
      vec3 distant=mix(fogColor,vec3(.38,.47,.52),.34);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,distant,haze*.92);
    #endif
  `);
};
function outsideBlock(x,z,w,d,h,tone,near,index){
  const concrete=near?0xbab8ac:0x8e9294;
  const trim=near?mat:skylineMat;
  box(x,h*.5,z,w,h,d,tone,0,skylineMat,near);
  box(x,h+.16,z,w+.45,.372,d+.51,concrete,0,trim,false);
  const side=index%2?1:-1;
  box(x+w*.144*side,h+1.65,z,w*.34,2.84,d*.416,tone,0,trim,false);
  if(index%3){
    const x1=x-w*.274*side;
    box(x1,h+.89,z+d*.23,w*.148,1.43,d*.17,concrete,0,trim,false);
    for(let i=0;i<3;i++)box(x1,h+.595+i*.256,z+d*.32,w*.119,.105,.149,0x747d7c,0,mat,false);
  }
  for(let i=0;i<h;i+=index%2?16.2:20.42){
    if(i<4||h-i<4)continue;
    box(x,i,z,w+.352,.213,d+.409,concrete,0,trim,false);
  }
  // Shallow vertical balconies and paired edge piers on two of the elevation families.
  if(index%4!==1)for(const s of [-1,1]){
    for(const q of [-.385,.385])box(x+w*q,h*.5,z+s*d*.5,.402,h,.483,concrete,0,trim,false);
    if(index%4===0)box(x+s*w*.499,h*.493,z+d*.231,.583,h*.986,1.016,concrete,0,trim,false);
  }
}
function outerSkyline(){
  // Prioritise the edge streets over the distant ring. Do not consume any extra
  // random numbers: campus vegetation and the walkway are authored separately.
  const candidates=[];
  for(let i=0;i<220;i++){
    const a=i*2.399,s=rand(1.01,1.39);
    const h=rand(25,129),w=rand(16,49),d=rand(17,45);
    const color=pick([0xb0ada7,0xb7b3aa,0x998d83,0xb8a793,0x929f9d]);
    candidates.push({a,s,h,w,d,color});
  }
  const keep=seed;
  seed=1735;
  let count=0;
  function street(x,z,w,d,n){
    const col=pick([0xc0bab0,0xc2c2b8,0xc4b9ab,0xa79d93,0xb49d88]);
    if(reserveSite(x,z,w,d,8))outsideBlock(x,z,w,d,n*3.26,col,true,count++);
  }
  for(let i=0;i<17;i++){
    const z=-635+i*35,x=-241+max(0,z+360)*.148;
    street(x,z,rand(32,42),rand(14,19),5+i%4);
    street(x-52,z+8,32,20,7+(i%4)*4);
  }
  for(let j=0;j<12;j++)street(90+j*41,-625-j*2,31,16,7+j%4);
  for(let j=0;j<9;j++)street(314+j*34,142+j*3,24,17,5+j%4);
  // The aerial shows lower mixed blocks immediately behind this boundary.
  // Use the existing footprint reservation so the new layer stays outside campus.
  for(let i=0;i<18;i++){
    const x=405+i*32,z=-682-(i%3)*11;
    street(x,z,24+3*(i%2),18+3*(i%3),3+i%5);
    if(i%2===0)street(x+12,z-38,27,21,5+i%4);
  }
  for(let i=0;i<12;i++){
    const z=-601+32*i,x=890+13*(i%3);
    street(x,z,19+4*(i%4),18,3+i%5);
  }
  // Roads and skyline beyond the fence are scenery, never survey targets.
  // Low perimeter blocks break the uninterrupted lawn between campus and city.
  for(let j=0;j<14;j++){
    const x=601+23*j,z=174+(j%2)*7-.37*(x-601);
    if(x<715||x>856)street(x,z,17,13,4+j%5);
  }
  for(let i=0;i<9;i++)street(954+i*13,65-i*25,18,14,5+i%4);
  for(const {a,s,h,w,d,color} of candidates){
    for(let n=0;n<5;n++){
      const x=412+cos(a)*(751*s+55*n),z=-274+sin(a)*(538*s+55*n);
      if(!reserveSite(x,z,w,d,x>780?36:18))continue;
      // Low and uneven eastern silhouettes behind the lotus pond.
      const height=x>850&&abs(z+354)<230?min(h,36+count%5*6):h;
      if(count%4===2&&w/d<2&&d/w<2){
        const kind=height>65?'building-skyscraper-c':count%8===2?'building-j':'building-c';
        instance(kind,x,0,z,w,height,d,0xf6f2e9,0,0,0,outsideMaterial,false);
        count++;
      }else outsideBlock(x,z,w,d,height,color,false,count++);
      break;
    }
  }
  seed=keep;
}

;

'use strict';
// Offsets share vertices along the bend. Laying rectangular paving over an arc
// leaves exposed wedges at the kerb and diagonal seams in the carriageway.
function lifeStrip(name,first,last,low,high,y,color,material=mat,drop=0){
  const points=geo.lifeLane,vertices=[],triangles=[],uv=[];
  for(let i=first;i<=last;i++){
    const [x,z]=points[i];
    const a=i<=10?-PI/2-PI*i/20:i<=21?PI+(PI/2+Math.atan(.2125)-PI)*(i-11)/10:PI/2+Math.atan(.2125);
    const nx=cos(a),nz=sin(a);
    for(const [j,distance] of [low,high].entries()){
      const X=x+nx*distance,Z=z+nz*distance;
      vertices.push(X/400,.5-drop*j,Z/400);
      uv.push(X/6.2,Z/6.2);
    }
    const k=2*(i-first);
    if(k>0)triangles.push(k-2,k+1,k,k-2,k-1,k+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(triangles);g.computeVertexNormals();
  geos[name]=g;
  instance(name,0,y-.5,0,400,1,400,color,0,0,0,material,false);
}

function campusWestBend(){
  const pathPoints=geo.lifeLane,last=pathPoints.length-1;
  for(let i=1;i<=last;i++){
    const [x,z]=pathPoints[i-1],[u,v]=pathPoints[i];
    const len=hypot(u-x,v-z);
    avenues.push([x,z,u,v,7.42]);
    if(len<15)continue;
    for(let q=3;q<len-4.6;q+=7.8){
      const a=q/len,b=(q+2.8)/len;
      path(mix(x,u,a),mix(z,v,a),mix(x,u,b),mix(z,v,b),.107,0xe7c880,.079,.021);
    }
  }
  lifeStrip('westTar',0,last,-3.71,3.71,.067,0x999b9e,asphalt);
  lifeStrip('westFlag',0,last,-3.916,-3.71,.114,0x9c988f);
  lifeStrip('innerKerbFace',0,last,-3.71,-3.708,.114,0x887e71,mat,.19);
  lifeStrip('outerKerbFace',4,last,3.71,3.712,-.067,0x887e71,mat,-.16);
  lifeStrip('outerVerge',4,last,5.394,5.395,.082,0xb3a89b,mat,.16);
  lifeStrip('innerVerge',21,last,-5.395,-5.39,-.069,0xb3a89b,mat,-.162);
  lifeStrip('insideLine',0,last,-3.45,-3.366,.08,0xe4dcbc);
  lifeStrip('outsideLine',3,last,3.38,3.465,.08,0xe4dcbc);
  lifeStrip('westOut',4,last,3.71,5.395,.082,0xc6c1b6);
  lifeStrip('westEdge',4,last,3.71,3.92,.093,0xaaa497);
  // Two radiused pavement fans, each extending right to the tangent point.
  lifeStrip('westN',0,10,-7.75,-3.71,.107,0xc6beb0);
  lifeStrip('westS',11,21,-9,-3.71,.107,0xc6beb0);
  lifeStrip('westSouthLine',21,last,-5.39,-3.71,.093,0xc6c1b6);

  path(-115.86,-86.12,-58.94,-86.12,3.29,0xc6beb0,.105,.172);
  path(-115.86,-88.126,-59.03,-88.05,.821,0xc6beb0,.103,.177);
  path(-115.86,-88.454,-59.03,-88.37,.167,0xaca598,.11,.179);
  // Close the last sliver at the southern tangent. A square slab here
  // would clip the turn and leave an isolated step running out into the lawn.
  path(-115.07,-23.668,-112.9,-23.668,2.172,0xc6beb0,.096,.171);

}

// The long strip is a pedestrian apron. Do not hide the west windows with a row of trees.
function lifeFootpath(){
  const {west,north,south,join}=geo.lifeCourt;
  const pave=0xc6beb0;
  // Skirting, column and grille depths leave at least a 1.5 m path outside the planters.
  wall(west-.144,(north+south)/2,.311,south-north);
  for(const z of [north-.25,south+.25])wall((west+join)/2,z,join-west,.53);
  path(-118.11,-84.48,-118.11,-24.61,3.58,pave,.108,.189);
  for(let i=0;i<=32;i++){
    const z=north-1.63+i*1.69;
    path(west-.09,z,west-2.65,z,.021,0x9b938a,.112,.021);
  }
  for(const d of [.68,2.21])path(west-d,north-2.35,west-d,south+.72,d===.68?.137:.034,0x948d81,.114,.025);
  for(const z of [-76.93,-66.79,-51.58,-38.06,-27.92]){
    box(west-.68,.118,z,.29,.025,.63,iron);
    for(let i=0;i<8;i++)box(west-.68,.137,z-.266+i*.076,.248,.016,.032,baseStone);
  }
  for(const z of [-70,-48.91,-29.3]){
    blueLamp(-119.62,z,-PI/2);wall(-119.62,z,.21,.21);
  }
  for(const [a,b] of [[-76.7,-71.25],[-68.6,-64.4],[-48,-42.3],[-39.3,-30.8]]){
    const z=(a+b)/2,span=b-a;
    box(west-.887,.188,z,.819,.255,span,0x93897d);
    box(west-.887,.324,z,.895,.088,span+.09,0xd3cbbf);
    box(west-.887,.37,z,.78,.06,span-.12,0x564333);
    hedge(west-.887,z,.732,span-.34,.98);
    wall(west-.887,z,.895,span);
  }
  for(const z of [-82,-70,-58.1,-46.3]){
    tree(-132.51,z,rand(10.6,12.84),0,false,true);
    hedge(-130.75,z+1.33,1.54,8.17,.776);
  }
  path(west-.052,north-1.34,join+1,north-1.34,2.71,pave,.099,.17);
  path(west-.054,south+1.24,join+3.25,south+1.24,2.52,pave,.098,.171);
  path(join-2,-81.36,-44,-81.36,3.54,pave,.113,.19);
  path(join-2,-21.26,-44,-21.26,2.33,pave,.113,.19);
  // A paved north shoulder joins Qingsong Road, leaving the corner visible both ways.
  path(-116.36,-82.72,-43.51,-82.72,5.77,0xb8b3a9,.091,.163);
  for(let i=0;i<3;i++){
    const x=[-108,-91.53,-73.85][i];
    hedge(x,-85.32,7.0,1.13,.69);
    box(x,.093,-85.32,7.35,.217,1.42,0xc3beb3);
    wall(x,-85.32,7.22,1.177);
  }
  for(const [x,z]of [[-112.94,-85.48],[-102.71,-85.44],[-81.47,-85.43],[-66.08,-85.44],[-52.91,-85.5]]){
    box(x,.088,z,1.87,.17,1.763,0x605644);
    for(const s of sides){
      box(x+s*.894,.124,z,.113,.17,1.837,0xbab1a4);
      box(x,.124,z+s*.862,1.714,.17,.116,0xbab1a4);
    }
    tree(x,z,10.6+rand(-1.16,1.48),0,false,true);
  }
  for(const x of [-98.71,-58.34]){blueLamp(x,-85.37,PI);wall(x,-85.37,.182,.182)}
}

function lifeCanopy(){
  // From 107 at 00:10.96 the foliage closes in on the southern wing. The curved
  // roadside narrows towards the west, so start the tall planting beyond the corner.
  const row=[[-98.59,-19.55,10.67],[-91.47,-18.21,14.84],[-85.53,-17.45,16.16],
             [-78.1,-15.78,17.54],[-70.61,-15.77,16.32],[-62.68,-13.47,16.41],
             [-54.78,-14.16,16.75],[-47.01,-12.84,13.88],[-51.34,-9.73,12.45],[-44.18,-9.7,11.19]];
  const [[u,v],[a,b]]=geo.lifeLane.slice(-2);
  for(const [x,z,h] of row){
    const distance=((x-u)*(b-v)-(z-v)*(a-u))/hypot(a-u,b-v);
    if(distance<5.39+1.37)throw Error('生科院南翼树池越过步道');
    tree(x,z,h,0,false,x< -90);
    hedge(x-1.61,z-1.36,5.23,1.68,.61);
  }
  const tints=[0x404e59,0xecdfcc,0x292835,0x809c9a,0x587996,0x262729,0xf0ede5];
  // Wing parking remains outside the central walk from the main fountain.
  for(let i=0;i<9;i++){
    const x=-42.76+rand(-.17,.27),z=-45.95+i*.815;
    ebike(x,z,rand(-.31,.385),pick(tints));
  }
  wall(-42.76,-42.69,1.665,7.13);
  wall(-42.1,-59.54,1.89,6.98);
  for(const z of [-59.39,-42.61])wall(z===-59.39?-30.47:-31.14,z,z===-59.39?6.63:5.32,.975);
  for(const z of [-65.72,-35.81]){
    blueLamp(-41.59,z,PI/2);
    wall(-41.59,z,.196,.196);
  }
}

function lifeGround(){
  const saved=seed;
  seed=123107;
  lifeFootpath();lifeCanopy();
  seed=saved;
}



;

'use strict';
const sides=[-1,1],iron=0x363d40,stone=0xbcb7ab,ivory=0xe9e6dc,baseStone=0x9b978b;
const shrubs=[0x627437,0x445f29,0x536637,0x7f8c3b,0x3c5521];
const foliage=[0x30482c,0x375525,0x577331,0x93a845,0x759447,0x3d6932];
const bark=new T.MeshLambertMaterial(),asphalt=new T.MeshLambertMaterial();
const grassMat=new T.MeshLambertMaterial({color:0x91ac74});
const ground=new T.Mesh(new T.PlaneGeometry(2220,1620),grassMat);
ground.position.set(426,-.064,-300);ground.rotation.x=-PI/2;ground.receiveShadow=true;scene.add(ground);
function northGateCenter(x){
  const a=abs(x),oldZ=-177.36+(x-201.52)*((-178.46+177.36)/(-115.86-201.52));
  return a<=34?-183.2:mix(-183.2,oldZ,clamp((a-34)/17));
}
function leafSpray(flower=false){
  const map=texture(512,512,g=>{
    // Draw individual sprays around short twigs, with holes for light transmission.
    g.translate(256,278);
    for(let i=0;i<52;i++){
      const a=rand(0,TAU),r=rand(60,213);
      const x=cos(a)*r,y=sin(a)*r-43;
      g.strokeStyle='#47433d';g.lineWidth=rand(.6,2.2);
      g.beginPath();g.moveTo(0,70);g.quadraticCurveTo(x*.57,y*.41,x,y);g.stroke();
      for(let j=0;j<57;j++){
        const k=rand(.51,1.1),dx=x*k+rand(-26,26),dy=y*k+rand(-23,23);
        const b=clamp(floor(186-dy*.25+rand(-59,57)),68,255);
        g.fillStyle='rgb('+b+','+b+','+b+')';
        g.save();g.translate(dx,dy);g.rotate(a+rand(-1.6,1.6));
        const size=rand(5,13);g.beginPath();g.moveTo(-size,0);
        g.quadraticCurveTo(0,-size*.78,size,0);g.quadraticCurveTo(0,size*1.14,-size,0);g.fill();
        if(flower&&j%4===0){
          g.beginPath();
          for(let n=0;n<5;n++){g.rotate(1.2566);g.ellipse(6,0,7,4,0,0,TAU)}
          g.fillStyle='#fefbea';g.fill();
        }
        g.restore();
      }
    }
  });
  map.anisotropy=1;
  return new T.MeshLambertMaterial({side:T.DoubleSide,map,alphaTest:.41});
}
const sprays=[leafSpray(),leafSpray(true)];
function branch(x,y,z,X,Y,Z,r){
  vector.set(X-x,Y-y,Z-z);
  const len=vector.length(),q=new T.Quaternion().setFromUnitVectors(up,vector.normalize());
  instance('cone',(x+X)/2,(y+Y)/2,(z+Z)/2,r,len,r,0x73634f,q,0,0,bark);
}
function tree(x,z,h,style=0,simple=false,forecourt=false,solidTrunk=false){
  // Keep the avenue trees in their soil beds, clear of the north glazing and entry.
  if(abs(z+367.56)<.04){
    if(abs(x+1.69)<.04)z=-368.697;
    if(abs(x-12.52)<.04){x=16.75;z=-369.212}
  }
  if(abs(x-368.045)<.04&&abs(z+316.98)<.04)x=370.92;
  if(!forecourt&&courtClearance(x,z))return;
  if(x>343&&x<362&&z>-273&&z<-251)return;
  if(x>420&&x<425&&z>-316&&z<-284)return;
  if(!(forecourt&&solidTrunk)&&z>-493&&z<-443&&(x>-166&&x<-115||x>-95&&x<-41))return;
  if(z>-318&&z<-270&&x>-166&&x<-120&&!forecourt)return;
  // Move the old north-south planting strips off the playing areas and pool decks.
  if(x>-23&&x<34&&z>-577&&z<-487)x=-23.42;
  if(x>-39&&x<30&&z>-440&&z<-400){
    x=-36+((x+39)*2.6+(z+440)*2.18)%62;
    z=z<-421?-443.4:-398.4;
  }
  if(x>148&&x<258&&z>-534&&z<-449){
    x=154+((x-148)*1.44+z+534)%100;
    z=-536.4;
  }
  if(x>4&&x<32&&z>-487&&z<-452)x=2.45;
  if(x>=-158&&x<=-124&&z>=-239&&z<=-185||x>712&&x<791&&z>-189&&z<-107||x>-75&&x<-53&&z>-396&&z<-365||x>348&&x<365&&z>-403&&z<-376||
     x>357&&x<398&&z>=-126&&z<-90||x>146&&x<184&&z>-18&&z<11||
     x>242&&x<279&&z>-15&&z<11||(!forecourt&&x>-155&&x<-121&&z>-273&&z<-235)||
     x>64&&x<93&&z>=-326&&z<-305||x>212&&x<242&&z>-329&&z<-306||hypot(x-313,z+322.5)<23.8||x>260&&x<288&&z>-400&&z<-378)return;
  // The red portal has no tree in either jamb. Keep the roadside trunks on the opposite verge.
  if(x>-115&&x<-110&&z>-303&&z<-285){x=-100.6;z+=2.73}
  // Leave a view from Zijin Road into the canteen, and from Qingsong Road to the entrance.
  if(x>585&&x<609&&z>-298&&z<-275)x=x<596?581:612;
  if(x>164&&x<185&&z>-98&&z<-85)x=x<179?162.1:190;
  if(z>-216&&z<-184&&abs(x)>4&&abs(x)<11)x=Math.sign(x)*(12+abs(x)*.27);
  if(x>544&&x<569&&z>4&&z<18)x=574.3;
  // Keep the employment centre doors visible from the opposite kerb.
  if(x>-126&&x<-113&&z>-374&&z<-364)x=-112.82;
  const gateDelta=z-northGateCenter(x);
  if(abs(x)<=66&&abs(gateDelta)<5.4)z=northGateCenter(x)+(gateDelta<0?-5.55:5.55);
  if(style===1 && !forecourt && (x<196||x>410||z< -300))style=0;
  const r=rand(.029,.043)*h,dx=rand(-.7,.7),dz=rand(-.5,.5),wide=rand(.75,1.22)*(forecourt ? 0.51:1);
  const palette=style===1?[0xcc7282,0xdf95ab,0xeebfce,0xd98992]:style===2?[0xbe492c,0xe45825,0x807b32]:foliage;
  const shadeTree16=Campus16.plant(x,z,h);shadeTree16.flowering=!!style;
  Branch12.start(x,z,h,dx,dz,r,simple,style);
  branch(x,0,z,x+dx,h*.58,z+dz,r*1.22);
  if(!simple){
    const hh=rand(.86,1.21);
    beam([x,.028,z],[x+dx*hh/(h*.58),hh,z+dz*hh/(h*.58)],r*1.223,0xdcd8cd);
    for(let i=0;i<4;i++)beam([x+.57*r*cos(i*1.57),.1,z+.57*r*sin(i*1.57)],[x+dx*.04,.47,z+dz*.04],.252*r,0x999284);
  }
  if(!simple){
    shade(x,z,r*9,r*9,.65,.157);
    for(let n=0;n<4;n++)branch(x+r*.84*cos(n*1.56),0,z+r*.84*sin(n*1.56),x+dx*.02,.33,z+dz*.02,r*.37);
  }
  if(!simple||solidTrunk)wall(x,z,r*.83,r*.83);
  const n=simple?7:12;
  for(let i=0;i<n;i++){
    const a=i*2.4+x,t=i/n,rx=cos(a)*h*wide*(.39-.29*t),rz=sin(a)*h*(.36-.27*t)*(forecourt ? 0.7:1);
    const y=h*(.59+.41*t+rand(-.073,.06))+(forecourt?2.48:0),u=x+dx+rx,v=z+dz+rz;
    const ax=x+dx*.89+rx*.54,ay=h*(.38+.31*t)+(forecourt?2:0),az=z+dz*.89+rz*.51;
    shadeTree16.limbs.push([null,[u,y,v]]);
    if(style===1){
      Blossom18.bud(u,y,v,1.36);
      instance('tile',u,y+.13,v,h*.244,h*.235,1,0xffede8,.43,a+.67,t,petalSprays[0],false);
    }
    Branch12.fork(ax,ay,az,u,y,v);
    if(!simple||i%2===0)branch(x+dx*.63,h*(.27+.19*t),z+dz*.63,ax,ay,az,r*.58);
    if(!simple)branch(ax,ay,az,u,y,v,r*.31);
    for(let j=0;j<(simple?4:9);j++){
      const b=a+j*2.38,size=h*rand(.23,.38)*(forecourt ? 0.85:simple?1.58:1.08);
      const col=pick(palette);
      const xpos=u+size*.22*cos(b),zpos=v+size*.24*sin(b);
      const ypos=y+rand(-.13,.14)*h;
      instance('tile',xpos,ypos,zpos,size*1.13,size,1,col,rand(-1.16,1.16),b,rand(-.78,.78),sprays[style?1:0],!simple&&j%3===1);
      if(j%4===2&&!simple)branch(ax,ay,az,xpos,ypos,zpos,r*.128);
    }
  }
  Branch12.end();
}
function hedge(x,z,w,d,h,blossom=false){
  box(x,h*.35,z,w*.89,h*.54,d*.83,0x374623,0,mat,false);
  for(let i=0;i<Math.ceil(w*d*5.15);i++){
    const X=x+rand(-.5,.5)*w,Z=z+rand(-.5,.5)*d;
    const pink=blossom&&rand()<.28;
    const a=rand(-PI,PI),c=pink?pick([0xd32c51,0xc43964,0xd64062]):pick(shrubs);
    instance('tile',X,rand(.53,.87)*h,Z,1.19,.97,1,c,rand(-1.1,1.1),a,rand(-.4,.4),sprays[pink?1:0],false);
  }
}
function lamp(x,z){
  disk(x,.45,z,.127,.86,iron);disk(x,2.84,z,.058,5.68,iron);
  for(const s of sides){
    beam([x,4.61,z],[x+s*.41,5.03,z],.055,iron);
    disk(x+s*.41,5.14,z,.133,.38,0xfff2cf,.133,glow);
    disk(x+s*.41,5.36,z,.237,.11,iron);
  }
}
function bike(x,z,tone){
  for(const s of sides){
    for(let j=0;j<16;j++){
      const at=k=>[x+s*.59+cos(k*TAU/16)*.342,.46+sin(k*TAU/16)*.342,z];
      beam(at(j),at(j+1),.045,iron,'box');
      if(j%2===0)beam([x+s*.59,.46,z],at(j),.008,0xa3a69e,'box');
    }
    beam([x+s*.59,.46,z],[x,.49,z],.049,tone);
    beam([x+s*.59,.46,z],[x+s*.37,1.07,z],.052,tone);
    beam([x+s*.37,1.07,z],[x,.49,z],.052,tone);
  }
  beam([x-.37,.94,z],[x+.37,1.04,z],.052,tone);
  box(x-.34,1.122,z,.31,.092,.204,iron);box(x+.39,1.147,z,.057,.063,.62,iron);
  for(let i=0;i<5;i++)box(x+.63,.936+i*.06,z,.31,.023,.4,iron);
  shade(x,z,2.42,.89);
}
function topography(){
  grassMat.map=maps.leafy_grass;grassMat.map.repeat.set(474,345);
  grassMat.color.setRGB(.226,.378,.163);
  bark.map=maps.bark_brown_01;bark.map.repeat.set(2,3);
  asphalt.map=maps.asphalt_02;asphalt.map.repeat.set(1,14);
  asphalt.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreet=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 street;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 sampleT=texture2D(map,street.xz/6.2).rgb;
      diffuseColor.rgb*=pow(sampleT*1.74,vec3(1.53))+.11;
    `);
  };
  // The north gate, its two tapers and the old road share constant-x sections.
  const oldRoadZ=x=>-177.36+(x-201.52)*(1.1/317.38);
  const gateBlend=x=>clamp((abs(x)-34)/17);
  const gateHalf=x=>mix(3.13,4.5,gateBlend(x));
  const gateZ=x=>abs(x)<=51?northGateCenter(x):oldRoadZ(x);
  const roadHeight=x=>{
    if(x<-51)return mix(.063,.135,clamp((x+57)/6));
    return mix(.160,x<0?.135:.063,gateBlend(x));
  };
  const roadTint=x=>mixColor(0x777b7b,0x999b9e,gateBlend(x));
  function mixColor(a,b,t){return new T.Color(a).lerp(new T.Color(b),t)}
  const gateAsphalt=asphalt.clone();
  gateAsphalt.onBeforeCompile=asphalt.onBeforeCompile;
  gateAsphalt.vertexColors=true;
  const roadStrips=new Map();
  function strip(sections,color,material=mat){
    const key=material.id+'/'+color;
    if(!roadStrips.has(key))roadStrips.set(key,{material,color,positions:[],uv:[],indices:[],colors:[]});
    const {positions,uv,indices,colors}=roadStrips.get(key);
    for(const [i,[x,z0,z1,y,tone]] of sections.entries()){
      const k=positions.length/3;
      positions.push(x/400,y+.44,z0/400,x/400,y+.44,z1/400);
      uv.push(x/6.2,z0/6.2,x/6.2,z1/6.2);
      if(tone)colors.push(tone.r,tone.g,tone.b,tone.r,tone.g,tone.b);
      if(i)indices.push(k-2,k-1,k,k-1,k+1,k);
    }
  }
  function northGateRoad(x,a,len){
    const sections=[a-.13,-57,-51,-46,-40,-34,34,40,46,51,x+.13];
    const edgePaint=x=>roadHeight(x)+.01;
    const oldWalkHalf=6.255;
    strip(sections.map(x=>[x,gateZ(x)-gateHalf(x),gateZ(x)+gateHalf(x),roadHeight(x),roadTint(x)]),0xffffff,gateAsphalt);
    for(const side of sides){
      const bounds=(x,inner,outer,y)=>{
        const p=gateZ(x)+side*inner,q=gateZ(x)+side*outer;
        return [x,min(p,q),max(p,q),y];
      };
      strip(sections.map(x=>{
        const width=gateHalf(x),outer=side<0
          ?width+mix(.72,oldWalkHalf-4.5,gateBlend(x))
          :oldRoadZ(x)+oldWalkHalf-gateZ(x);
        const y=mix(.153,.049,gateBlend(x));
        return bounds(x,width,outer,y);
      }),0xd5cfbf);
      strip([-51,-46,-40,-34,34,40,46,51].map(x=>{
        const width=gateHalf(x);
        return bounds(x,width,width+mix(.14,0,gateBlend(x)),roadHeight(x)+mix(.006,-.014,gateBlend(x)));
      }),0xe4dfcf);
      for(const line of [[a,-57,-51,-46,-40,-34], [34,40,46,51,x]]){
        strip(line.map(x=>{
          const offset=gateHalf(x)-mix(.031,.29,gateBlend(x));
          return bounds(x,offset-.0415,offset+.0415,edgePaint(x));
        }),0xebdfbd);
      }
      strip([-44,-40,-34,34,40,44].map(x=>{
        const t=clamp((abs(x)-40)/4);
        const center=mix(.10,.047,t),half=mix(.0375,.014,t);
        return bounds(x,center-half,center+half,roadHeight(x)+.006);
      }),0xf4f2e9);
    }
    // The second classroom has a raised lane and a continuous line in its model.
    strip([[-57,-178.142,-178.058,.132],[-51,gateZ(-51)-.042,gateZ(-51)+.042,.143],
      [-45,gateZ(-45)-.053,gateZ(-45)+.053,roadHeight(-45)+.009]],0xedb93d);
    for(let j=1.1;j<len-4;j+=7.8){
      const from=mix(x,a,(j+3)/len),to=mix(x,a,j/len);
      for(const [low,high] of [[a,-98.48],[45.3,x]]){
        const start=max(low,from),end=min(high,to);
        if(start<end)strip([start,end].map(x=>[x,gateZ(x)-.056,gateZ(x)+.056,roadHeight(x)+.012]),0xeacb86);
      }
    }
  }
  campusWestBend();
  for(const [w,vs]of geo.roads)for(let i=1;i<vs.length;i++){
    if(w===9&&vs[0][0]===-115.86&&vs[0][1]===-118.61&&i>=2&&i<=geo.lifeLane.length)continue;
    const [x,z]=vs[i-1],[a,b]=vs[i],len=hypot(a-x,b-z);
    if(len<.04||abs(x)<16&&z>-87)continue;
    if(w===3&&vs[0][0]===402.5&&vs[0][1]===-281.15)continue;
    if(w<=3){path(x,z,a,b,w,0xd1cbbf,.041);continue}
    avenues.push([x,z,a,b,w]);
    if(w===9&&x===201.52&&z===-177.36&&a===-115.86&&b===-178.46){
      northGateRoad(x,a,len);
      continue;
    }
    path(x,z,a,b,w+3.51,0xd5cfbf,.049);
    box((x+a)/2,.032,(z+b)/2,w,.062,len+.27,0x999b9e,Math.atan2(a-x,b-z),asphalt,false);
    if(len<27)continue;
    for(const side of sides){
      const u=(b-z)/len*(w/2-.29)*side,v=(x-a)/len*(w/2-.29)*side;
      // Qingsong Road meets a side street at the west of the first classroom building.
      if(x===-115.86&&z===-92.25&&side===-1){
        path(-115.89,-88.818,-59.14,-88.72,.085,0xe2dccc,.081,.024);
        path(-58.94,-87.94,a+u,b+v,.083,0xebdfbd,.072);
        continue;
      }
      const stop=x===-115.86&&z===-92.25?5.64:0;
      path(x+u+stop,z+v,a+u,b+v,.083,0xebdfbd,.072);
    }
    if(w<8)continue;
    for(let j=1.1;j<len-4;j+=7.8)path(mix(x,a,j/len),mix(z,b,j/len),mix(x,a,(j+3)/len),mix(z,b,(j+3)/len),.112,0xeacb86,.075);
  }
  for(const [index,{material,color,positions,uv,indices,colors}] of [...roadStrips.values()].entries()){
    const geometry=new T.BufferGeometry(),name='northGateStrip'+index;
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(colors.length)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    geos[name]=geometry;
    instance(name,0,-.44,0,400,1,400,color,0,0,0,material,false);
  }
  const gatePoint=(x,side=0)=>{
    const z=northGateCenter(x),slope=(northGateCenter(x+.05)-northGateCenter(x-.05))/.1;
    const n=Math.hypot(1,slope);return [x-side*slope/n,z+side/n];
  };
  for(let x=-51;x<51;x+=1.3){
    const X=min(51,x+1.3),[u,v]=gatePoint(x),[a,b]=gatePoint(X);
    avenues.push([u,v,a,b,3.13]);
  }
  for(const [x,side] of [[0,1],[-17,-1],[13,1],[31,1]]){
    const [tipX,tipZ]=gatePoint(x+(side>0?-1.1:1.1),side*1.25),[rearX,rearZ]=gatePoint(x+(side>0?1.1:-1.1),side*1.25);
    path(rearX,rearZ,tipX,tipZ,.22,0xf4f2e9,.166,.025);
    const [wingX,wingZ]=gatePoint(x+(side>0?-.45:.45),side*.91);
    const [wing2X,wing2Z]=gatePoint(x+(side>0?-.45:.45),side*1.59);
    path(tipX,tipZ,wingX,wingZ,.22,0xf4f2e9,.166,.025);
    path(tipX,tipZ,wing2X,wing2Z,.22,0xf4f2e9,.166,.025);
  }
  // South-side pedestrian paving meets both old lanes without covering the asphalt.
  // Fill the wedges between tangential paving segments at the roundabout.
  disk(197.13,.032,-239.96,3.12,.061,0x999b9e,3.12,asphalt,false);
  for(const [w,line] of geo.roads)if(w===6&&line[0][0]===202.62){
    for(const [x,z] of line)disk(x,.032,z,3.07,.061,0x999b9e,3.07,asphalt,false);
  }
  for(const [x,z,w,d]of [[0,14,28,27],[0,-18,20,42],[0,-53.1,28,31],[0,-78,34,20],[0,-102,96,11],[0,-255,79,33],[3,-222,6,75],[79,-302,17,38],[-32,-51,44,37],[36,-53,28,31],[162,-18,54,18],[157,-100,47,18],[143,-184,38,12],[144,-304,66,54],[359,-157,58,14],[544,-354,5,78]]){
    box(x,.055,z,w,.088,d,0xd9d5c9,0,mat,false);
  }
  box(0,.082,-12,11.49,.06,55,0xc9b8a5,0,mat,false);
  // 107 00:26: the square pool connects to the flanking streets and the gridded forecourt.
  box(0,.107,-53.1,74,.074,15.61,0xb59c8e,0,mat,false);
  box(0,.108,-62.84,32.25,.082,49.716,0xb59c8e,0,mat,false);
  for(let i=-4;i<=4;i++)box(i*4,.161,-62.84,.226,.018,49.716,0xd9ccbd,0,mat,false);
  for(let i=-8;i<=4;i++)box(0,.164,-53.1+4*i,abs(i)<3?72:32.24,.016,.218,0xd9ccbd,0,mat,false);
  path(-59,-92,63,-92,8.5,0x5d6063,.107,.046);
  // North gate road is defined above from the survey; do not retain the former duplicate.
  for(const s of sides){
    for(const z of [-96.06,-87.92])path(-58,z,61,z,.147,0xe2dccc,.151,.024);
    path(37*s,-92,37*s,-107,6.97,0x66686b,.151,.027);
    path(37*s,-87,37*s,-1,6.65,0x68696d,.146,.024);
    path(17.812*s,-87.63,17.812*s,-2.71,2.24,0xc5b4a9,.155,.023);
    for(let k=0;k<5;k++)instance('ball',s*(2.77+k*1.426),.45,-35.02,.667,.667,.667,0xbcb6b0);
  }
  box(0,.082,48,110,.06,23,0x91918e,0,asphalt,false);
  for(let i=-12;i<=12;i++)box(1.05*i,.126,41,.52,.016,5.11,0xeeeae0,0,mat,false);
  for(const [x,z]of [[64,-252],[219,-258],[301,-265],[532,-285]])for(let i=-5;i<=5;i++)box(x,.094,z+i*.841,3.98,.022,.409,0xe8e3ce,.08,mat,false);
  for(const s of sides){
    for(let i=0;i<7;i++){
      const z=-3.52-i*5.32;
      if(i!==4)tree(12.8*s,z,rand(12,17.8),i===3?2:0);
      if(i<6)hedge(9.86*s,z,1.78,6.44,.63,false);
      if(i%2===0)blueLamp(7.16*s,z,s>0?-1.57:1.57);
    }
    for(let j=0;j<6;j++){
      const x=[19.96,23.16,27.86,32.18,42.67,48.9][j]*s;
      hedge(x,-99.55,3.14,1.34,.81,j%2===0);
      tree(x,-102.31,rand(8.3,11.6),j===0?2:0,true);
    }
    for(let j=0;j<3;j++)hedge((11.86+.05*j)*s,-259.47-j*3.42,1.49,3.3,.87,false);
    hedge(s*7.32,25.57,3.32,1.38,1.54,true);
    for(let i=0;i<6;i++){
      const X=s*(5.3+i*.69);
      disk(X,.52,-5.97,.087,.92,iron);disk(X,.817,-5.97,.09,.14,0xe5bd62);
    }
    for(let i=0;i<6;i++)tree(s*(21+rand(-4,4)),(i===4||i===5)?-76-i:-3-i*11,rand(11,18),0,i%2===1);
  }
  for(const [x,z]of [[-36,-84],[21,-83],[138,-18],[176,-18],[127,-183],[-32,-256],[216,-267],[339,-150],[168,-96.6]]){
    for(let i=0;i<6;i++)bike(x+1.94*i,z+rand(-.3,.3),pick([0x637477,0xb5b9ad,0x418b94,0xe1aa33,0x7d878c]));
  }
  for(let x=-99;x<666;x+=11.72){
    if([0,106,192,310,415,545].some(X=>abs(X-x)<12))continue;
    const z=x<190?-251:-257-(x-208)*.086;
    for(const s of sides){
      if(x>-47&&x<47||x>108&&x<180)continue;
      tree(x,z+s*7.76+rand(-.43,.43),rand(10.7,16.71),x>222&&x<410&&rand()<.35?1:0,x>590);
      if(s===1){
        // Leave the parked sedan and the canopy trunk clear at the western apron.
        if(x>428&&x<429)blueLamp(x+5.42,z+5.79,PI);
        else blueLamp(x+2.08,z+6.12,PI);
      }
    }
  }
  for(let x=-158;x<732;x+=14.21){
    const z=-376-clamp(x-155,0,540)*.043;
    if(abs(x-545)<12||abs(x-187)<12)continue;
    if(x<-100)continue;
    tree(x,z-8.44,rand(11,17),0,true);
    if(x<420)tree(x,z+8.44,rand(9,16),rand()<.14?1:0,true);
  }
  for(let x=87;x<646;x+=12.81){
    if([110,157,199,276,332,359,415].some(a=>abs(x-a)<13))continue;
    tree(x,abs(x-478)<8?-114.96:-86-(x-86)*.036,rand(9,14),rand()<.16?1:0,true);
  }
  for(const x of [-107,104,198,414])for(let z=-242;z<-17;z+=14.24){
    if(abs(z+92)<9||abs(z+177)<8||inHouse(x+7,z,1.2))continue;
    tree(x+7,z,rand(9,18),0,true);
  }
  for(let i=0;i<663;i++){
    const x=rand(-177,1050),z=rand(-675,48);
    if(x<206&&z>-400||!inside(x,z,geo.boundary)||inHouse(x,z,4)||onWater(x,z))continue;
    if(x>400&&x<665&&z>-404&&z< -231||x>207&&x<413&&z>-393&&z<-241)continue;
    if(abs(x-95)<66&&abs(z+492)<115||abs(x-478)<66&&abs(z-39)<110)continue;
    if(avenues.some(([u,v,a,b,w])=>x>=min(a,u)-w&&x<=max(a,u)+w&&z>=min(v,b)-w&&z<=max(v,b)+w))continue;
    // Move saplings off the new track without changing vegetation elsewhere.
    tree(x>773&&x<828&&z>-534&&z<-482?(x<801?772:829):x,z,rand(8.4,18),rand()<.05?1:0,true);
  }
}

const campusLakeTarget=new T.WebGLRenderTarget(720,405),mirror=new T.PerspectiveCamera(),pools=new T.Group();
let lakeTarget=campusLakeTarget;
const waterVars={mirrorMap:{value:lakeTarget.texture},anim:{value:0},screenRes:{value:new T.Vector2()},dusk:skyVars.uDusk};
const river=new T.ShaderMaterial({
  uniforms:waterVars,
  vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
  fragmentShader:`
    varying vec3 wp;uniform sampler2D mirrorMap;uniform float anim,dusk;uniform vec2 screenRes;
    void main(){
      vec2 uv=gl_FragCoord.xy/screenRes;
      vec3 d=normalize(cameraPosition-wp);
      vec2 p=wp.xz;
      float wave=sin(18.*p.x+cos(9.*p.y+anim*1.3)+anim)+sin(28.*p.y+9.*p.x-anim*1.3)+cos(9.*p.x-12.*p.y+anim*1.97);
      vec2 offset=vec2(.0019,.0058)*wave*min(1.,length(cameraPosition-wp)/10.);
      vec3 reflected=texture2D(mirrorMap,vec2(1.-uv.x,uv.y)+offset).rgb;
      vec3 base=mix(vec3(.097,.154,.048),vec3(.045,.065,.069),dusk);
      gl_FragColor=vec4(mix(base,reflected,.21+.48*pow(1.-max(d.y,.01),3.))*(1.+.071*wave)+smoothstep(2.88,2.99,wave)*.79,1.);
    }`
});
function onWater(x,z){return geo.water.some(p=>inside(x,z,p))}
function lakes(){
  for(const poly of geo.water){
    const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)));
    const reservoir=new T.Mesh(new T.ShapeGeometry(shape),river);
    reservoir.rotation.x=-PI/2;reservoir.position.y=.102;pools.add(reservoir);
    for(let j=1;j<poly.length;j++){
      const [a,b]=poly[j-1],[c,d]=poly[j],len=hypot(c-a,d-b);
      path(a,b,c,d,.58,0x9b9989,.303,.35);
      for(let f=0;f<len;f+=3.67){
        const x=mix(a,c,f/len),z=mix(b,d,f/len);
        if(x>706&&x<774&&z>-190||x>438&&x<541&&z>-390&&z<-368)continue;
        if(onBoardwalk(x,z,4)||abs(x-546)<6||x<448&&abs(z+356)<7)continue;
        // Leave small windows from the north park path to the lotus beds.
        if(x>575&&x<584&&z<-372)continue;
        ell(x,.27,z,rand(1.31,3.82),rand(.42,1.5),rand(1.31,3.32),pick([0x968575,0xa39889,0x958e7e]));
        if(f%15<4&&x>410)tree(x,z,rand(8.7,16.47),rand()<.25?1:0,x>645);
        if(x>420)hedge(x,z,3.65,1.85,rand(.73,1.51),j%4===1);
      }
    }
  }
  scene.add(pools);
  const {blade,petals}=Lake10.lotus();
  for(let i=0;i<4200;i++){
    const x=rand(440,602),z=rand(-387,-313);
    if(x<539&&z<-327&&z>-377||!onWater(x,z)||abs(x-546)<5||abs(z+354)<11&&x>527)continue;
    const r=rand(.19,.62),y=rand(.14,.32);
    instance('pad10',x,y,z,r*2,r*1.3,r*1.73,pick([0x638141,0x587827,0x557a34,0x8c9b38]),rand(-.18,.18),rand(0,TAU),rand(-.18,.18),blade,false);
    if(rand()>.11)continue;
    disk(x,.43,z,.015,.61,0x698331);
    instance('flower10',x,.717,z,1,1,1,0xffffff,.12,i*2.4,.064,petals,false);
    disk(x,.813,z,.048,.181,0xf5d664);
  }
}
const waterView=new T.Frustum(),waterMatrix=new T.Matrix4(),lakePos=new V(10000,0,10000),lakeRot=new T.Quaternion();
let lakeStamp=-10,lakeDusk=-1,lakeLens=0,lakeAspect=0;
function reflectLake(time){
  Lake10.useHistory(false);
  if(!studioQuality){
    camera.updateMatrixWorld();
    waterView.setFromProjectionMatrix(waterMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!pools.children.some(pool=>{
      if(!pool.userData.waterBox)pool.userData.waterBox=new T.Box3().setFromObject(pool).expandByScalar(.25);
      return waterView.intersectsBox(pool.userData.waterBox);
    }))return;
    // Limit parallax correction to shallow views with a valid local depth history.
    const drift13=(Shore11.active||Campus16.active)&&camera.fov>16&&camera.fov<81&&abs(camera.matrixWorld.elements[9])<.66;
    const wide16=drift13&&camera.fov>31;
    const age16=drift13?.109:.078,step16=wide16?.1024:.07;
    if(lakeDusk===evening&&time>=lakeStamp&&time-lakeStamp<age16&&
       (!drift13||abs(camera.position.y-lakePos.y)<.076)&&
       lakePos.distanceToSquared(camera.position)<step16&&abs(lakeRot.dot(camera.quaternion))>(wide16?.999963:.999995)&&
       abs(lakeLens-camera.fov)<.06&&camera.aspect===lakeAspect){
      Lake10.useHistory(drift13);
      waterVars.anim.value=time;renderer.getDrawingBufferSize(waterVars.screenRes.value);return;
    }
    lakeStamp=time;lakeDusk=evening;lakeLens=camera.fov;lakeAspect=camera.aspect;
    lakePos.copy(camera.position);lakeRot.copy(camera.quaternion);
  }
  pools.visible=false;ground.visible=false;
  waterVars.anim.value=time;renderer.getDrawingBufferSize(waterVars.screenRes.value);
  try{Shore11.reflection(()=>Lake10.mirrorPass(scene,.102))}
  finally{pools.visible=true;ground.visible=true}
}
function southSports(x,z){
  // 107, 01:45–01:53. One surface for the worn grass, unmarked cinder
  // track and the artificial practice strip which occupies the east straight.
  const field=new T.MeshLambertMaterial();
  surface(field,`
    vec2 p=worldPt.xz-vec2(478.,39.);
    float bend=length(vec2(p.x,max(0.,abs(p.y)-46.)));
    bool strip=p.x>48.5&&p.x<58.&&((p.y>-62.&&p.y< -12.)||(p.y> -3.&&p.y<47.));
    bool straight=p.x< -37.9&&p.x> -48.1&&abs(p.y)<71.;
    if(bend>47.&&!straight&&!strip)discard;
    float speck=filteredGrain17(p*45.);
    float grassTone=texture2D(turf,p*.159).g;
    float dust=texture2D(paving,p*.073).r;
    float stain=texture2D(paving,p*.026).g;
    float grassVariation=texture2D(turf,p*.046).b;
    vec3 base=vec3(.37,.335,.303)*(.65+.39*dust+.22*stain+.09*speck);
    if(strip){
      base=vec3(.047,.218,.082)*(.66+.64*grassTone+.14*speck);
      if(p.y< -16.5)base*=.84;
    }else if(bend<38.2){
      float dz=abs(p.y)-23.+1.5*sin(.2*p.x+.11*p.y);
      float oil=texture2D(paving,p*.091).r*.37+texture2D(paving,p*.007).b*.68;
      dz+=6.5*(oil-.5)+3.5*(fieldDust(p*.088)-.5);
      float worn=length(vec2(p.x*.034,dz*.072));
      float crease=length(vec2((abs(p.x)-31.)*.127,dz*.214));
      float edge=.74*grassVariation+.35*dust+.19*stain+.09*speck;
      float dirt=1.-smoothstep(.087,1.39,min(worn,crease)+edge-.56+.36*(fieldDust(p*.19)-.5)+.68*(fieldDust(p*.064)-.5)+.42*(oil-.44));
      vec3 lawn=vec3(.126,.185,.064)*(.47+grassTone+.28*stain+.16*speck);
      vec3 bare=vec3(.45,.362,.251)*(.68+.43*dust+.15*speck);
      base=mix(lawn,bare,dirt)*(.77+.51*oil);
      if(bend>37.66)base=vec3(.47,.465,.367)*(.84+.31*dust);
    }
    if(!strip&&bend>38.2&&bend<46.96){
      float lane=abs(fract((bend-38.2)/1.094+.5)-.5)*1.094;
      float aa=max(.006,fwidth(bend));
      base=mix(base,vec3(.58,.545,.447),(.20+.37*dust)*(1.-smoothstep(.022,.045+aa,lane))*min(1.,.055/aa));
    }
    diffuseColor.rgb*=base;
  `);
  instance('tile',x+5,.161,z,110,188,1,0xffffff,-PI/2,0,0,field,false);
  // Keep the planting seed independent of the other streets.
  const savedSeed=seed;seed=107109;
  for(let i=0;i<15;i++)tree(x-60.1,z-72+i*9.43,rand(10,15),0,true);
  for(let i=0;i<14;i++){
    const X=x-45+i*7.13;
    if(X<472||X>484)tree(X,z-95.9+rand(-.36,.36),rand(12,18),0,true);
    tree(X,z+96.3+rand(-1,1),rand(11,17),0,true);
  }
  for(const [u,v] of Site17.points)tree(u,v,rand(6.5,10.5),0,true);
  seed=savedSeed;
}
function sports(x,z){
  if(x===478)return southSports(x,z);
  const red=0xa24c47,green=0x807c51,paint=0xbba398,pitch=0xa4a17d;
  box(x,.021,z,94,.118,92,red,0,mat,false);
  box(x,.078,z,70,.043,105,green,0,mat,false);
  {
    // The grass is a worn rectangle within two broad red run-offs (03, 01:20).
    for(let j=0;j<10;j++)for(let i=0;i<6;i++){
      const c=[0x807c53,0x7d7b4f,0x807b50,0x7f7a51,0x827c54][(i*7+j*3+i*j)%5];
      box(x+(i-2.5)*11.56,.105,z+(j-4.5)*10.46,11.56,.017,10.46,c,0,mat,false);
    }
    for(const side of sides){
      box(x+side*18,.86,z-57.5,7.4,1.58,4.5,stone);
      box(x+side*18,1.68,z-57.5,7.6,.16,4.7,ivory);
      for(let j=0;j<=8;j++)path(x+side*(38+j*1.065),z-46,x+side*(38+j*1.065),z-66,.08,paint,.124);
    }
  }
  for(const side of sides){
    disk(x,.018,z+side*46,47,.111,red);
    box(x+side*42.4,.031,z-56,9.26,.067,22,red,0,mat,false);
    for(let i=0;i<=8;i++){
      const r=38+i*1.065;
      path(x+side*r,z-46,x+side*r,z+46,.083,paint,.124);
      ring(x,.124,z+side*46,r,.084,paint,r,side===1?0:PI,side===1?PI:TAU,64);
    }
    for(const k of sides){
      const X=x+side*47,Z=z+k*64;
      disk(X,12,Z,.181,24,iron);box(X,24,Z,5.21,2.62,.256,iron);
      for(let i=0;i<15;i++)box(X+(i%5-2)*1.04,23.12+floor(i/5)*.856,Z,.78,.679,.45,0xfff4ca,0,glow);
      box(x+3.66*k,1.35,z+52*side,.116,2.47,.107,ivory);
      beam([x+3.66*k,2.56,z+52*side],[x+3.66*k,.16,z+54.21*side],.084,ivory);
      path(x+20*k,z+52*side,x+20*k,z+35.5*side,.139,pitch,.145);
    }
    path(x-20,z+35.5*side,x+20,z+35.5*side,.136,pitch,.145);
    box(x,2.58,z+52*side,7.44,.11,.11,ivory);
    path(x+33*side,z-52,x+33*side,z+52,.135,pitch,.145);
    path(x-33,z+52*side,x+33,z+52*side,.135,pitch,.145);
  }
  path(x-33,z,x+33,z,.122,pitch,.145);ring(x,.151,z,9.15,.115,pitch);
  for(let j=0;j<14;j++){
    box(x-48-j*.78,.17+j*.21,z,.79,.34+j*.42,69,j%2?0xba5b36:0xae4a26);
    for(let k=-2;k<=2;k++)box(x-48-j*.78,.38+j*.42,z+13.6*k,.8,.1,1.31,stone);
  }
  wall(x-53,z,11.36,70);
  for(let j=-4;j<=4;j++){
    box(x-59.2,6.47,z+8.37*j,.37,13,.31,iron);
    beam([x-59.2,8.63,z+j*8.37],[x-47.4,13.95,z+j*8.37],.213,iron);
  }
  sign('华南师范大学',x-45,13.85,z,19.4,1.67,'#913424','STXingkai',PI/2,'#d4d3c6');
}
function surveyPlanting(){
  const prev=seed;seed=767473;
  // The northwestern edge is Wushan Road. Keep off-campus background blocks outside the walking boundary.
  path(-198,-645,-198,-360,19.1,0x646970,.096);
  path(-198,-360,-151,-43,17.6,0x646970,.096);
  path(-198,-645,-198,-360,.38,0xeddca8,.139);
  path(-198,-360,-151,-43,.38,0xeddca8,.139);
  for(let i=0;i<39;i++){
    const z=-637+15*i, x=-198+max(0,z+360)*.148;
    tree(x-11,z,rand(11.7,17.8),0,true);
    if(abs(z+376)>9)tree(x+11,z,rand(10,15),0,true);
    for(const s of sides)path(x+s*4.61,z,x+s*4.61,z+5,.109,0xeeeeea,.143);
    if(i%2===0)streetCar(x+(i%4===0?3.1:-6.31),z, (z>-360?.148:0)+(i%4===0?0:PI));
  }
  // Off-campus houses now live in city.js. Keep the tree placement stable.
  for(let i=0;i<17*4+12+9;i++)rand();
  for(const z of [-389,-442,-494,-543]){
    path(-171,z,-30,z,4.1,0x787675,.091);
    for(let j=0;j<15;j++){
      const x=-163+j*8.42;
      if(abs(x+107)>5)tree(x,z-2.42,rand(10.8,15.7),0,true);
    }
  }
  for(const x of [-169,-99,-37]){
    path(x,-585,x,-381,3.77,0x8e8b84,.094);
    for(let j=0;j<21;j++)tree(x+2,-390-j*9.36,rand(11,15),0,true);
  }
  // Left and right roads break the blank verge between the southern and northern teaching wings.
  for(const s of sides){
    path(s*66,-179,s*66,-92,4.84,0x797978,.093);
    for(let j=0;j<8;j++)tree(s*72,-101-j*9.21,rand(9,16),0,true);
    for(let j=0;j<7;j++)tree(s*39,-193-j*7.24,rand(11,17),0,true);
    for(let j=0;j<5;j++)tree(s*25,-76-j*2.07,rand(8.6,12),0,true);
    for(let j=0;j<3;j++)streetCar(3+s*(18.7+j*2.89),-259.43,PI);
    for(let j=0;j<5;j++)tree(480+s*48.24,110-j*2.53,rand(9.6,14),0,true);
  }
  for(let i=0;i<10;i++)tree(441+i*8.5,135,rand(11,15),0,true);
  for(let i=0;i<10;i++)tree(594+i*4,-349,rand(9,15),0,true);
  for(let i=0;i<7;i++)tree(639,-371+i*5,rand(9,15),0,true);
  for(let j=0;j<5;j++)tree(-94,-276-j*7.419,rand(10,16),0,true);
  for(let j=0;j<5;j++)tree(-167,-174-j*15.4,rand(15,18),0,true);
  for(let j=0;j<5;j++){
    const z=-403.8-27.6*j;
    path(416,z,661,z,4.12,0x92908b,.106,.061);
    for(let i=0;i<15;i++){
      const x=423+16.15*i;
      if(abs(x-544)<6)continue;
      tree(x,z-2.51,rand(9,15.6),0,true);
    }
  }
  for(const x of [414,474,605])path(x,-394,x,-538,4.3,0x837f7a,.109,.057);
  for(let j=0;j<18;j++){
    const x=454+j*4.74,z=-375+7.2*sin(j*.251);
    if(!onWater(x,z))continue;
    // Retain the three rooted islets, with reeds instead of floating green slabs.
    if(j>5&&j<13&&j%2===0)ell(x,.135,z,2.38,.61,1.97,0x615334);
    else {rand();rand();rand()}
    if(j>5&&j<13&&j%2===0)tree(x,z,rand(5.8,9.1),0,true);
  }
  for(const s of sides)for(let j=0;j<14;j++)tree(690+j*8.11,-363+s*28.44,rand(9,16),0,true);
  for(let j=0;j<12;j++)tree(610+j*4.67,-378,rand(10,18),0,true);
  for(let j=0;j<20;j++)tree(87+j*9.42,-594+3*sin(j),rand(11,19),0,true);
  // 03 01:20: paved strip beside the east stand and an avenue behind the north bend.
  path(160,-535,160,-449,5.65,0x999488,.122,.087);
  path(151,-545,245,-545,4.41,0x737778,.121,.071);
  for(let j=0;j<17;j++)tree(144+6.728*j,-540+rand(-.72,.72),rand(9,14),0,true);
  for(let j=0;j<16;j++)tree(70+j*4.73,-389,rand(9,15),0,true);
  for(let j=0;j<16;j++)tree(450+j*6.84,-585,rand(10,19),0,true);
  for(let j=0;j<20;j++)tree(422+j*8,-384,rand(10,14),0,true);
  for(let j=0;j<12;j++){
    tree(410,-334-j*3.8,rand(10,16),0,true);
    tree(635,-336-j*3.54,rand(9,16),0,true);
    tree(-98+2*sin(j),-183-j*5.283,rand(10,17),0,true);
    tree(50,j===0?-210:-184-j*5.427,rand(10,15),0,true);
  }

  for(const s of sides){
    // Paired tree lawns flank the steps. Preserve an unobstructed view along the road.
    const x=3+s*19.665,z=-265.82;
      disk(x,.154,z,3.484,.177,0xaa9d8f,2.25);
      disk(x,.312,z,3.284,.167,0x537037,2.061);
      for(let i=0;i<14;i++)instance('ball',x+2.54*sin(i*TAU/14),.534,z+1.36*cos(i*TAU/14),1.508,.927,1.362,0x547537);
  }
  seed=prev;
}
function city(){
  outerSkyline();
  for(let i=0;i<66;i++)tree(i===64?406.7:-179+i*9.25,54+i*1.21,rand(12,20),0,true);
  for(let i=0;i<53;i++)tree(-175+max(0,i-11)*.95,-320+i*6.86,rand(10,18),0,true);
}
const birds=new T.Group();
function air(){
  for(let i=0;i<13;i++){
    const g=new T.Group();g.position.set(rand(-13,14),rand(1,6),rand(-7,7));
    for(const side of sides){
      const m=new T.Mesh(new T.ConeGeometry(.126,.84,4),new T.MeshBasicMaterial({color:0x46494a}));
      m.position.z=side*.329;m.rotation.x=side*1.29;g.add(m);
    }
    birds.add(g);
  }
  scene.add(birds);
}
function animateLife(t){
  birds.position.set((t*6.2+88)%246-123,32+sin(t*.32),-116);
  birds.children.forEach((a,i)=>a.children.forEach((b,j)=>b.rotation.x=(j?1:-1)*(1.26+sin(t*5+i)*.45)));
}
async function buildCampus(){
  await assets();await buildings();menuPanels();taoIllustrations();
  topography();path(-219,-376,-186,-376,12.6,0x747979,.057);path(-185,-429,-205,-324,18,0x73787d,.064);path(357,-156,357,-110,13.82,0xd5c9b7,.104);lakes();sports(95,-490);sports(478,39);city();air();
  // Built geometry supplies the west entrance paving and the half-ring of seats.
  const plazaSeed=seed;
  for(let i=0;i<19;i++){
    const a=i===11?1.258:-2.59+.86+4.72*i/18;
    tree(313+cos(a)*31.75,-322.5+sin(a)*31.75,rand(10,16),0,true);
  }
  for(const z of [-333.41,-328.22,-322.99]){
    for(let i=0;i<6;i++)palm(253.91+i*5.761,z,rand(8.16,11.9));
  }
  for(let i=0;i<5;i++){
    const x=242.44+i*7.51;
    hedge(x,-309.52,7.39,1.729,.868);
    tree(x,-303.71,rand(10.23,14.62),0,true);
  }
  hedge(238.54,-313.5,6.34,2.7,.715);
  seed=plazaSeed;
  for(let j=0;j<17;j++){
    tree(366+rand(-10,60),-334+rand(-32,31),rand(10,18),j%4===1?1:0,true);
  }
  for(const [x,z,name]of [[-13,-12,'石牌校园'],[115,-260,'紫荆西路'],[275,-258,'紫荆中路'],[183,-183,'一课北'],[113,-99,'青松路'],[447,-366,'玉兰中路']]){
    disk(x,1.93,z,.059,3.87,iron);
    sign(name,x,3.39,z+.078,2.62,.74,'#fffef4','SimHei',0,'#1a4e4a');
  }
  streetscape();walkway();silkFlossGardens();lifeGround();
  surveyPlanting();
  seed=41007;
  for(const x of [546.4,550.2,559.9,565.5,571.8,577.4,581.3]){
    tree(x,2.41,rand(13,19),0,false);
  }
  for(let k=0;k<8;k++)bike(561+1.77*k,14.73+rand(-.3,.3),pick([0x486658,0x354347,0xaba99b,0x358079]));
  for(const s of sides){
    hedge(555+s*10,7.86,6.34,1.11,.51);
    tree(271+s*12.63,-17.27,13.7);
    palm(271+s*10.45,-21.66,12);
  }
  for(let k=0;k<10;k++)ebike(-42.1+rand(-.54,.41),-62.6+k*.68,rand(-.35,.35),pick(carPaint));
  marxCourt();courtyardGardens();perimeterPlanting();
  campusApproaches();detailedDistricts();
  for(const add of [westThird,midThird,eastThird,mathFourth,mainFourth,longFourth,walkFourth,campusFifth,lakeFifth,westFifth,airFifth,campusSixth,lakeSixth,westSixth,alleySixth,teachSeventh,lakeSeventh,westSeventh]){const oldSeed=seed;add();seed=oldSeed}
  Grounds17.build();bake();Lake10.build();setTime(0);
}

function marxCourt(){
  const savedSeed=seed;seed=531218;
  // In photos 057–058 the trees flank the bridge. Leave a clear path under the sign.
  for(const x of [-160.51,-144.84,-128.6]){
    const z=x<-158?-268.46:-269.28;
    tree(x,z,15.8,0,false,true);
    box(x,.169,z,1.147,.043,1.139,0x614e3d,0,mat,false);
    for(let k=0;k<3;k++)ebike(x+1.47+k*.865,z-.39,1.22+rand(-.21,.21),pick(carPaint));
    wall(x+2.33,z-.39,2.46,1.69);
  }
  for(let k=0;k<9;k++)hedge(-120.46,-226.1+k*4.25,1.22,1.84,1.08);
  for(const x of [-140.82,-133.18])hedge(x,-272.28,2.792,.76,1.43,true);
  // Red side entrance opens onto a paved setback, with the planting confined to the ends.
  for(const z of [-292,-314])hedge(-115.31,z,5.03,.82,.856,true);
  for(const s of sides){
    for(let i=0;i<3;i++)palm(s*(20.59+i*5.07),-65.91,9.25+i*.51);
    for(let i=0;i<3;i++)palm(s*(20.59+i*5.07),-40.33,10.56-i*.41);
    for(let j=0;j<4;j++)tree(28.6*s,-8-j*8.49,rand(12,17),0,true);
  }
  seed=savedSeed;
}
function palm(x,z,h){
  Campus16.plant(x,z,h,.65);
  branch(x,.05,z,x+.08,h+.45,z,.49);
  for(let j=0;j<14;j++)disk(x,h-.55+j*.066,z,.236,.041,0x574733);
  for(let j=0;j<13;j++){
    const a=j*2.4,r=rand(2.86,4.41),lift=rand(1.26,3.77);
    function f(t){return [x+r*t*cos(a),h+lift*t-4.13*t*t,z+r*t*sin(a)]}
    const color=pick([0x375220,0x45601f,0x6a7826,0x3d5c22]);
    for(let i=0;i<5;i++)beam(f(i*.2),f((i+1)*.2),.072,0x65732d,'box');
    for(let i=2;i<=20;i++){
      const t=i/20,[u,y,v]=f(t),len=sin(PI*t*.93)*rand(.6,.94);
      for(const s of sides){
        const dst=[u+len*(cos(a)*.67+s*sin(a)),y-len*.72,v+len*(sin(a)*.67-s*cos(a))];
        beam([u,y,v],dst,.033,color,'box',.188);
      }
    }
  }
  wall(x,z,.44,.44);
}
function streetscape(){
  seed=455887;
  for(let i=0;i<40;i++){
    const x=211+i*5.59;
    tree(x,-236-.086*(x-211)+rand(0,7),rand(9.5,17),i%9===0?1:0,true);
    if(i%2)tree(x,-304+rand(-9,3),rand(10,18),0,true);
  }
  for(let j=0;j<23;j++){
    const x=13+rand(-7,2),z=-593+j*9.26;
    tree(x,z,rand(11,19),0,true);
    if(j%3===0&&abs(z+490)>45)tree(171,z,rand(11,17),0,true);
  }
  for(let j=0;j<27;j++)tree(65+j*6.93,-601+rand(-5,4),rand(12,23),0,true);
  for(let i=0;i<7;i++){
    tree(-171,-389-i*8.9,rand(11,16),0,true);
    tree(-171,-363+i*8.7,rand(9,16),0,true);
    bike(209+i*2.3,-265.94,pick([0x54797c,0x569899,0xcca24a]));
  }
  for(const s of sides){
    for(let i=0;i<6;i++){
      hedge(s*7.64,-32+i*5.84,1.23,5.62,.56,false);
    }
  }
  // Shade the long pedestrian approaches with railings, planters and a second line of trees.
  for(let j=0;j<7;j++){
    for(const s of sides){
      tree(424+9.8*j,-215+8.68*s,rand(9,13),0,true);
      hedge(424+9.8*j,-215+6.75*s,6.15,1.25,.86,j%3===1);
    }
    bike(466+j*2,-208.3,0x5c8777);
  }
  for(let i=0;i<8;i++){
    for(const s of sides){
      const x=95+s*51,z=-490+i*13-46;
      box(x,1.24,z,.127,2.44,.133,iron);
    }
  }
  for(let i=0;i<8;i++){
    const z=-490+i*13-46;
    if(i<7)for(let j=0;j<5;j++)box(146,.38+.49*j,z+6.5,.046,.022,13,0x4a5653);
  }
  for(let i=0;i<8;i++){
    const x=32+i*17.84;
    tree(x,-590,rand(8,15),0,true);
  }
  for(let j=0;j<10;j++){
    const x=17+j*21.88,z=-648-rand(0,64),h=rand(29,73),w=rand(16,20.65);
    box(x,h/2,z,w,h,15.4,0xb5b4ac,0,mat,false);
    for(let k=2;k<h;k+=3.21)box(x,k,z,w+.06,1.34,15.56,0x68747b,0,mat,false);
    for(let k=-3;k<=3;k++)box(x+w*.134*k,h/2,z,.75,h,15.74,0xb9b7a9,0,mat,false);
  }
  for(let j=0;j<8;j++){
    const x=-178+j*5.16;
    if(j%2)tree(x,-384.55,rand(8,13),0,true);
  }
  for(let n=0;n<6;n++){
    for(const s of sides)box(95+s*3.66,1.23,-438+n*.38,.013,2.17,.015,ivory,0,mat,false);
    box(95,.29+n*.41,-435.98,7.23,.014,.014,ivory,0,mat,false);
  }
  for(let j=-8;j<=8;j++)box(95+.41*j,1.29,-435.98,.012,2.3,.012,ivory,0,mat,false);
  seed=455887;
  for(const s of sides){
    palm(144+s*18.66,-317,10.28);
    palm(144+s*24,-303,8.02);
    palm(24.21*s,-95.62,9.88);
    for(let i=0;i<7;i++){
      hedge(144+s*11.91,-317+i*6.37,3,4.25,1.06,i%2===0);
      hedge(144+s*7.2,-317+i*6.37,1.55,4.58,.62,true);
      tree(144+s*(21+rand(0,3)),-319+i*7.18,rand(8,13),i===3?1:0,true);
    }
    for(let j=0;j<6;j++){
      hedge(s*12.84,-248+j*7.32,2.4,5.34,.77,j%2);
      tree(s*(26.44+rand(0,6)),-234+j*9.64,rand(10,14),0,true);
    }
    hedge(s>0?182:150.44,-20.55,6.13,1.49,.78,true);
    tree(161+s*15.78,-19.48,12.56,0);
    hedge(141+s*13.46,-182.15,6.46,1.41,.93,true);
    tree(141+s*19.36,-184.14,11.82,0);
    tree(s>0?165.8:137.27,-100,11.77,0);
    for(let j=0;j<4;j++)hedge(79+s*10.65,-321+j*6,2.33,5.72,1.05,true);
    tree(79+s*17.35,-316,11.4,0);
    for(let i=0;i<11;i++){
      const x=23.64*s,z=-9.31-i*7.53;
      if(abs(z+51)<9)continue;
      hedge(x,z,2.44,5.88,rand(.66,1.13),i%3===0);
    }
    for(let i=0;i<4;i++){
      hedge(-34+i*6.8,-51+s*10.42,6.89,1.37,.92,i%2);
      hedge(350+s*14.54,-154+i*5.78,2.8,5.03,.85,true);
    }
    for(let j=0;j<9;j++){
      // Keep the west fountain axis clear. Place its planters along the two parking edges.
      const x=s>0?32:-33.15+(j%5)*1.34,z=s>0?-59+j*1.14:(j<5?-59.39:-42.61);
      box(x,.355,z,1.31,.72,.94,stone);
      hedge(x,z,1.39,1.07,1.02,true);
    }
  }
  for(let i=0;i<10;i++){
    const x=227+i*14.48,z=-267-(x-230)*.086;
    for(let j=0;j<4;j++){
      box(x,.58,z+.17*j,2.86,.076,.141,0x85593d);
      box(x,.69+.154*j,z-.11,2.86,.128,.094,0x805235);
    }
    for(const s of sides)box(x+s*1.06,.31,z+.23,.131,.61,.63,iron);
    if(i%3===0)disk(x+2.17,.55,z,.33,.98,0x526559);
  }
  for(let i=0;i<42;i++){
    const x=129+i*10.54,z=-252-(x-182)*.086;
    if(i%3)for(const s of sides){
      const Z=z+s*4.1;
      box(x,.081,Z,.63,.028,.38,0x585a54);
      for(let j=-3;j<=3;j++)box(x+j*.07,.102,Z,.028,.017,.33,iron);
    }
  }

}

function campusApproaches(){
  const savedSeed=seed;
  seed=176722;
  // The aerial shows a shaded belt between the lotus water and the parallel street.
  // Each branch ends at an existing bridge approach or at a street verge.
  for(const [points,width,color] of [
    [[[545,-382],[554,-381],[574,-382],[600,-385],[607,-387],[606.8,-390]],2.35,0xa16a58],
    [[[548,-329],[558,-331],[579,-331],[598,-332],[610,-337],[613,-352]],2.45,0x9c6957],
    [[[566,-331],[566,-337]],1.77,0xa8a394],
    [[[613,-355],[610,-355]],1.82,0xa8a394],
    [[[579,-331],[580,-320],[591,-311]],1.65,0xb1a896],
    [[[613,-352],[613,-369],[607,-387]],1.85,0xabaa98],
    [[[492,-306],[514,-317],[531,-326],[544,-329]],1.95,0xa96f5b],
    [[[545,-382],[546,-380],[546,-374]],2.5,0xa16a58],
    [[[548,-329],[546,-330],[546,-334]],2.5,0xa16a58],
  ]){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i];
      path(x,z,u,v,width+.34,0xb7ae9d,.119,.037);
      path(x,z,u,v,width,color,.129,.026);
      disk(u,.11,v,width*.51,.037,color,width*.51,mat,false);
    }
  }
  // Group shrubs in the lawn between branches, leaving views across the water.
  for(const [x,z,h] of [[563,-321,14],[574,-315,12],[606,-326,13],[620,-346,15],[616,-375,11],
    [506,-308,14],[521,-318,10],[527,-310,15],[535,-320,12]]){
    tree(x,z,h,0,true,false,true);
    hedge(x+1.5,z-1.1,3.6,2,.49);
  }
  // 107 04:07–04:18 shows the residential blocks bounded by a wooded street.
  // The street and housing footprints are existing survey geometry.
  for(const [x,z,u,v] of [[678,-406,678,-431],[678,-431,677,-467],[677,-467,676.8,-499]]){
    path(x,z,u,v,2.06,0xb3aa97,.106,.04);
    disk(u,.088,v,1.04,.037,0xb3aa97,1.04,mat,false);
  }
  for(const [x,z,h] of [[683,-412,13],[684,-422,17],[682,-438,12],[686,-449,17],
    [681,-461,14],[684,-473,15],[681,-490,18],[688,-499,15]]){
    tree(x,z,h,0,true,false,true);
    hedge(x+2,z+1,3.15,1.44,.52);
  }
  for(const [x,z] of [[678,-414],[677.4,-453],[677,-486]])
    path(x,z,x-6,z,1.55,0xb3aa97,.106,.042);

  // Shaded side lawns frame the open classroom axis in 107 00:23–00:41.
  for(const side of sides){
    for(const [z,length] of [[-23,13],[-69,13],[-81,5]]){
      box(side*23.6,.116,z,6.9,.08,length,0xa9a393,0,mat,false);
      box(side*23.6,.167,z,6.54,.04,length-.34,0x566943,0,mat,false);
      hedge(side*23.6,z-1.8,4.9,2.9,.57);
    }
  }
  seed=savedSeed;
}

;

'use strict';
// Flowering branches share one close-up mesh. Distant sprays keep their authored silhouettes.
const Blossom18=(()=>{
  const tips=new Map(),stats={byArea:{},planted:[],buds:0},cell=(x,z)=>floor(x/20)*2048+floor(z/20);
  const v=new T.Object3D(),frustum=new T.Frustum(),vp=new T.Matrix4(),nearby=[];
  let flowers;
  // A shallow folded spray reads from the side and falls back to two triangles in the distance.
  const fan=geos.bloomFan18=new T.PlaneGeometry(1,1,4,4);
  const pos=fan.attributes.position;
  for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j);
    pos.setZ(j,.47*x*x-.37*y*y+.046*sin(x*8+y*3)+.1*x*y);
  }
  fan.computeVertexNormals();simpler.bloomFan18=geos.tile;
  function bud(x,y,z,r=1){
    const key=cell(x,z);
    if(!tips.has(key))tips.set(key,[]);
    const p=new V(x,y,z);
    v.position.copy(p);v.rotation.set(sin(x*4+z)*.82,y*3+x*.73,z*.55,'YXZ');v.scale.setScalar(r);v.updateMatrix();
    tips.get(key).push({p,m:v.matrix.clone(),sphere:new T.Sphere(p,1.31*r),d:0});stats.buds++;
  }
  function twig(){
    const xyz=[],color=[],ids=[],tmp=new T.Color();
    function add(p,c){
      xyz.push(p.x,p.y,p.z);tmp.setHex(c);color.push(tmp.r,tmp.g,tmp.b);return xyz.length/3-1;
    }
    function quad(a,b,c,d){ids.push(a,b,c,a,c,d)}
    for(let i=0;i<12;i++){
      const a=i*2.4,r=.14+.57*sqrt(i/12);
      const p=new V(r*cos(a),rand(-.37,.34)+.12*cos(i),r*sin(a));
      const normal=p.clone().normalize();normal.y+=rand(-.27,.18);normal.normalize();
      const t=new V(-sin(a),0,cos(a)),b=new V().crossVectors(normal,t);
      const size=rand(.073,.131),rim=pick([0xffa9c4,0xf684aa,0xfbc4ce,0xffb8d5]),inner=0xffebc4;
      const base=add(p,0xe4ac47);
      for(let j=0;j<5;j++){
        const w=j*TAU/5+sin(i),co=cos(w),si=sin(w);
        const point=(x,y,z,c)=>add(p.clone().addScaledVector(t,size*(x*co-y*si))
          .addScaledVector(b,size*(x*si+y*co)).addScaledVector(normal,size*z),c);
        const u=point(.34,-.147,.18,inner),v=point(.34,.147,.18,inner);
        ids.push(base,u,v);
        const l=point(.76,-.39,.48,rim),m=point(.79,0,.32,0xf275a3),h=point(.76,.39,.48,rim);
        ids.push(u,l,m,u,m,v,v,m,h);
        const end=point(1.02,.026,.56,rim);
        ids.push(l,end,m,m,end,h);
        const top=point(.01,.044,.43,0xffd671);
        ids.push(base,point(.055,0,.07,0xffd16c),top);
      }
      const p0=add(p.clone().multiplyScalar(.57),0x456331),p1=add(p.clone().multiplyScalar(.81).addScaledVector(t,.068),0x637c3c);
      const p2=add(p.clone().multiplyScalar(1.13).addScaledVector(t,.16),0x93a654),p3=add(p.clone().multiplyScalar(.92).addScaledVector(t,.012),0x486938);
      quad(p0,p1,p2,p3);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setIndex(ids);geo.computeVertexNormals();
    const paint=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x1b0b0c});
    windMaterial(paint,false);
    const cap=touchDevice18.matches?124:224;
    flowers=new T.InstancedMesh(geo,paint,cap);flowers.name='异木棉 · 五瓣花枝';
    flowers.count=0;flowers.frustumCulled=false;flowers.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(flowers);
  }
  function update(){
    if(!flowers)return;
    const eye=camera.position,k=cell(eye.x,eye.z);
    flowers.count=0;flowers.visible=false;
    if(eye.y>38)return;
    nearby.length=0;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const range=touchDevice18.matches?13:18;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const list=tips.get(k+i*2048+j);if(!list)continue;
      for(const a of list){
        a.d=a.p.distanceToSquared(eye);
        if(a.d<range*range&&frustum.intersectsSphere(a.sphere))nearby.push(a);
      }
    }
    if(!nearby.length)return;
    const cap=flowers.instanceMatrix.count;
    if(nearby.length>cap)nearby.sort((a,b)=>a.d-b.d);
    for(const a of nearby){
      if(flowers.count===cap)break;
      const fade=clamp((range-sqrt(a.d))/3);
      const m=v.matrix.copy(a.m);
      for(let j=0;j<12;j++)m.elements[j]*=fade;
      flowers.setMatrixAt(flowers.count++,m);
    }
    flowers.visible=true;flowers.instanceMatrix.needsUpdate=true;
  }
  function plant(x,z,h){
    const trunk=rand(.28,.41),u=rand(-.48,.48),v=rand(-.29,.29);
    const tone=pick([0xffdcd9,0xffdeeb,0xffbbd0,0xfff3ea]),tone2=pick([0xd65283,0xf281a4,0xef91ab]);
    const row=Campus16.plant(x,z,h);row.flowering=true;
    wall(x,z,trunk,trunk);branch(x,-.085,z,x+u,h*.67,z+v,trunk*1.33);
    shade(x,z,h*.74,h*.65,.43,.013);
    for(let j=0;j<11;j++){
      const t=j/11,a=j*2.4+x,span=h*(.39-.28*t)*rand(.74,1.14);
      const X=x+u+cos(a)*span,Z=z+v+sin(a)*span,Y=h*(.57+.42*t)+rand(-.46,.37);
      const start=h*(.275+t*.345),cx=x+u+span*.57*cos(a),cz=z+v+span*.57*sin(a),cy=Y-h*.15;
      branch(x+u*start/(h*.67),start,z+v*start/(h*.67),cx,cy,cz,trunk*.56);
      branch(cx,cy,cz,X,Y,Z,trunk*.31);
      row.limbs.push([null,[X,Y,Z]]);
      instance('bloomFan18',X,Y-.4,Z,h*.35,h*.28,h*.33,pick([0x677d3a,0x526934,0x80983f]),rand(-1,1),a,.14,sprays[0],false);
      for(let i=0;i<3;i++){
        const b=a+i*2.09,d=h*rand(.069,.134),r=h*rand(.226,.314);
        const q=X+d*cos(b),f=Y+rand(-.55,.58),s=Z+d*sin(b);
        branch(X,Y,Z,q,f,s,.043);
        instance('bloomFan18',q,f,s,r,r*.94,r,i===0?tone:0xffe7eb,rand(-1.32,1.32),b,.32*sin(a),petalSprays[0],i===0&&j%3===0);
        if(i===1)instance('bloomFan18',q,f,s,r*.88,r,r,tone,rand(-.5,.75),b+1.46,a,petalSprays[0],false);
        else instance('bloomFan18',q,f-.13,s,r*.84,r*.86,r,0xffc8d6,.44*sin(b),b+1.37,.21,petalSprays[0],false);
        bud(q,f,s,rand(.78,1.13));
      }
    }
    for(let i=0;i<30;i++){
      const a=rand(0,TAU),d=rand(.6,2.4),px=x+d*cos(a),pz=z+d*sin(a);
      if(campusFloor(px,pz)<.001)instance('puff',px,-.04,pz,.071,.016,.052,pick([tone,tone2]),0,a,.12,mat,false);
    }
    drifting.push([x,z,h,tone2]);
  }
  function build(){
    const saved=seed;seed=180421;
    // Candidate groups are design additions on open lawns. Keep the middle of play fields clear.
    const gardens={
      '东区停车带':[[815,-232],[819,-219],[805,-213],[792,-221],[821,-245],[784,-197],[807,-201],[826,-209],[833,-231]],
      '三教草院':[[346,45],[357,49],[379,46],[384,63],[344,59],[358,71],[371,30],[395,29],[401,60],[342,26]],
      '东湖步道':[[704,-248],[719,-250],[725,-235],[752,-237],[770,-241],[798,-244],[700,-225]],
      '南区':[[275,33],[245,34],[218,37],[187,35],[149,40],[119,29],[72,31],[565,88],[589,73],[601,30],[607,1],[553,27]],
      '湖岸外侧':[[622,-314],[647,-286],[611,-301],[597,-259],[424,-240],[405,-237],[390,-222],[415,-188],[595,-205]],
      '东南绿地':[[657,43],[682,33],[698,27],[710,3],[747,-12],[757,26],[801,-21],[736,-60],[780,-66],[836,-54],[620,-31]],
      '西区':[[33,-224],[-26,-206],[-53,-222],[-75,-195],[-113,-155],[-43,-78],[35,-67],[55,-121],[121,-140],[186,-108]],
      '北区':[[464,-430],[527,-425],[597,-461],[651,-462],[394,-441],[332,-451],[498,-547],[557,-575],[641,-582],[706,-551],[869,-471],[927,-498]]
    };
    const existing=[];
    for(const {items,type,material} of groups.values())if(type==='cone'&&material===bark)for(const [m] of items){
      const a=m.elements;if(a[5]>1.5&&a[13]-a[5]*.5<.18)existing.push([a[12]-a[4]*.5,a[14]-a[6]*.5]);
    }
    const lanes=avenues.slice();
    for(const [w,path] of geo.roads)if(w<=3)for(let i=1;i<path.length;i++)lanes.push([...path[i-1],...path[i],w]);
    const views=[...stations.map(q=>[q.x,q.z]),...campusViews.map(q=>[q.pose[0],q.pose[2]]),...fieldFrames.map(q=>[q[2],q[3]])];
    function vacant(x,z){
      if(courtClearance(x,z)||Grounds17.reserved(x,z)||inside(x,z,works19)||!inside(x,z,geo.boundary))return false;
      if(x>421&&x<545&&z>-63&&z<141||x>36&&x<157&&z>-593&&z<-392||
         x>713&&x<795&&z>-191&&z<-104||x>669&&x<693&&z> -270&&z< -231||
         x>693&&x<818&&z>-335&&z<-260||x>778&&x<822&&z> -540&&z< -478)return false;
      if(existing.some(([a,b])=>(x-a)**2+(z-b)**2<5.8**2)||views.some(([a,b])=>(x-a)**2+(z-b)**2<5.2**2))return false;
      if(lanes.some(([a,b,u,v,w])=>{
        const dx=u-a,dz=v-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
        return (a+dx*t-x)**2+(b+dz*t-z)**2<(2.16+w/2)**2;
      }))return false;
      if(solids.some(([a,b,u,v])=>x>a-2.7&&x<u+2.7&&z>b-2.7&&z<v+2.7))return false;
      if(inHouse(x,z,3.6))return false;
      for(let j=-1;j<8;j++){
        const a=x+(j<0?0:cos(j*PI/4)*1.91),b=z+(j<0?0:sin(j*PI/4)*1.91);
        if(campusFloor(a,b)>-.001||againstFence(a,b)||onWater(a,b)||!inside(a,b,geo.boundary))return false;
      }
      return true;
    }
    for(const [area,anchors] of Object.entries(gardens)){
      let count=0;
      for(const [X,Z] of anchors){
        let n=0;
        for(let j=0;j<19&&n<2;j++){
          const r=j===0?0:j<7?3.86:7.38,a=j*2.4+X;
          const x=X+r*cos(a),z=Z+r*sin(a);
          if(!vacant(x,z))continue;
          const h=rand(6.7,10.6);
          plant(x,z,h);stats.planted.push([area,x,z,h]);existing.push([x,z]);n++;count++;
          if(n===1&&rand()<.65)break;
        }
      }
      stats.byArea[area]=count;
    }
    twig();seed=saved;
  }
  return {bud,build,update,stats};
})();


;

'use strict';
// Petal clusters and pods share a randomized twig shape, with a pale throat in each corolla.
function petals(white){
  const tex=texture(768,768,g=>{
    function bloom(x,y,r){
      g.save();g.translate(x,y);g.rotate(rand(0,TAU));g.scale(r,rand(.47,1)*r);
      const colors=white?['#fffdf3','#fff9e2','#e3e2db','#f5ecd3','#f9fcff']:['#fb97b2','#ffa1bb','#ffcdd6','#ee72a0','#f5839d','#dc517d'];
      const base=pick(colors);
      for(let i=0;i<5;i++){
        g.rotate(1.256+rand(-.075,.075));
        const paint=g.createLinearGradient(0,0,0,1);
        paint.addColorStop(0,'#ffca66');paint.addColorStop(.29,'#fffad9');paint.addColorStop(.60,base);paint.addColorStop(1,white?base:'#ffd1dc');
        g.fillStyle=paint;
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.24,.4,-.53,1.02,-.08,1);if(!white){g.lineTo(-.036,.918);g.lineTo(.017,1.011)}
        g.bezierCurveTo(.41,1.1,.43,.59,0,0);g.fill();
        g.beginPath();g.moveTo(.016,.16);g.lineTo(.063,.74);g.lineWidth=.033;g.strokeStyle=white?'#ccac7a70':'#be306f66';g.stroke();
      }
      g.fillStyle='#ce9439';g.beginPath();g.arc(0,0,.111,0,TAU);g.fill();g.restore();
    }
    for(let j=0;j<39;j++){
      const a=rand(0,TAU),d=rand(58,296);
      const x=384+d*cos(a),y=376+sin(a)*d;
      g.strokeStyle='#725549';g.lineWidth=rand(1,4);g.beginPath();g.moveTo(378,488);g.quadraticCurveTo(mix(378,x,.64),mix(488,y,.23),x,y);g.stroke();
      for(let n=0;n<10;n++){
        if(n%4===0){g.fillStyle=pick(white?['#7c7762','#645b36','#886337']:['#618141','#546335','#799647']);g.beginPath();g.ellipse(x+rand(-45,45),y+rand(-54,54),7,13,a,0,TAU);g.fill()}
        bloom(x+rand(-63,63),y+rand(-63,63),rand(12,28));
      }
    }
  });
  const m=new T.MeshLambertMaterial({map:tex,alphaTest:.39,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.24;');
  };
  return m;
}
const petalSprays=[petals(false),petals(true)],drifting=[];
function floss(x,z,h,white=false){
  const color=white?0xfff9eb:pick([0xff9abb,0xf471ae,0xffc4df,0xea6f98]);
  const offset=rand(-.61,.68);
  const r=white?.966:rand(.48,.76);
  const line=(p,q,w)=>beam(p,q,w,0x59483d);
  branch(x,.065,z,x+offset,h*.72,z-.15,r*1.34);
  branch(x,h*.13,z,x+offset,h*.94,z-.14,r*1.04);
  wall(x,z,r*1.12,r*1.12);
  shade(x,z,6.19,5.32,.58,.153);
  for(let j=0;j<23;j++){
    const a=j*2.397+x,u=j/23,L=h*(.53-.36*u)*rand(.76,1.05);
    const dx=cos(a)*L,dz=sin(a)*L;
    const base=[x+offset*(.37+.69*u),h*(.27+.46*u),z-.08];
    const elbow=[x+dx*.38,h*(.46+.393*u),z+dz*.38];
    const end=[x+dx*.72,h*(.59+.31*u),z+dz*.72];
    line(base,elbow,r*(.335-.17*u));line(elbow,end,r*.117);
    for(let i=0;i<5;i++){
      const b=i*2.4+a,l=rand(.68,1.21);
      const q=[x+dx*l+cos(b)*1.56,h*(.57+.37*u)+rand(-1.34,1.59),z+dz*l+sin(b)*1.45];
      const p=[mix(end[0],q[0],.61),mix(end[1],q[1],.57)-.14,mix(end[2],q[2],.61)];
      line(i===1?elbow:end,p,.094);line(p,q,.046);
      if(!white){
        Blossom18.bud(...q,1.11);
        if(i===0||i===3)instance('tile',p[0],p[1]-.2,p[2],3.22,2.48,1,0x659041,.64,b,a,sprays[0],false);
      }
      for(let k=0;k<4;k++){
        const len=rand(2.37,3.92);
        instance(white?'tile':'bloomFan18',q[0]+rand(-.624,.624),q[1]+rand(-.96,.96),q[2]+rand(-.73,.756),len,len,white?1:len*.93,
          white?pick([0xfff8e6,0xfffcfc,0xf0e6db]):pick([0xffe2e7,0xfff6ee,0xffc7db,0xffddea]),rand(-1.41,1.41),rand(0,TAU),rand(-1.12,1.12),petalSprays[white?1:0],k===1);
      }
    }
  }
  for(let i=0;i<(white?980:231);i++){
    const a=rand(0,TAU),d=rand(1.6,h*.52),u=x+d*cos(a),v=z+d*sin(a);
    if(onWater(u,v))continue;
    const y=white?.171:.164;
    instance('puff',u,y,v,rand(.047,.113),.023,rand(.048,.12),color,0,a,0,mat,false);
  }
  drifting.push([x,z,h,color]);
}
let drift;
function floatingFlowers(t){
  Blossom18.update();
  if(!drift)return;
  const f=drifting.filter(([x,z])=>hypot(camera.position.x-x,camera.position.z-z)<48);
  let n=0;drift.visible=!!f.length;
  for(const [x,z,h,c] of f){
    for(let j=0;j<22&&n<drift.instanceMatrix.count;j++){
      const a=x+j*2.19,r=1.2+3.65*(1+sin(a*.73))*.5;
      const k=(t*(.096+.021*cos(a))+abs(cos(a*3.27)))%1;
      const y=(1-k)*h*.78;
      dummy.position.set(x+cos(a)*r+sin(a+t*1.93)*.39+.87*k,y+.173,z+sin(a)*r+.36*cos(t*1.3+a));
      dummy.rotation.set(t*3+a,a+t*1.1,a*3);dummy.scale.set(.077,.016,.101).multiplyScalar(min(1,k*16,(1-k)*19));
      dummy.updateMatrix();drift.setMatrixAt(n,dummy.matrix);drift.setColorAt(n++,tint.set(c));
    }
  }
  drift.count=n;drift.instanceMatrix.needsUpdate=true;
  if(n)drift.instanceColor.needsUpdate=true;
}
function silkFlossGardens(){
  seed=110839;
  box(740,.069,-125,71,.116,24,0xc2b6a7,0,mat,false);
  box(769,.071,-153,10,.12,48,0xc6b69e,0,mat,false);
  box(787,.078,-138,26,.102,6.62,0xd3cebf,0,mat,false);
  box(740,.053,-186,61,.115,6.6,0xb8b7ab,0,mat,false);
  path(769,-135,782,-113,5.67,0xc8b5a1,.128);
  // The flowering tree beside the aquaculture tanks has its own brick tree well.
  floss(769,-137,12.7,true);
  for(const [x,z,h] of [[774,-119,11],[786,-127,12.7],[800,-137,11.7],[795,-150,13.63],[788,-159,12.91],[779,-167,13.82],[766,-178,11.57],[753,-195.8,12.36],[731,-194.6,10.89],[709,-184,12.8],[708,-161,12.46],[705,-136,11.68],[726,-107,12.1],[744,-107,11.47]]){
    floss(x,z,h);
  }
  for(let i=0;i<7;i++){
    if(i%3===0)blueLamp(775+6.45*i,-111-5.01*i,-1.99);
    streetCar(776+5.6*i,-113.4-4.74*i,2.18);
  }
  for(let i=0;i<16;i++){
    const x=772+rand(0,3),z=-151-rand(0,18);
    hedge(x,z,4.4,3.46,rand(1.2,2.46));
  }
  path(760,-111,817,-157,10.48,0x898789,.137,.044);
  path(759,-117,815,-163,3.41,0xc0b9ac,.156,.047);
  for(let i=0;i<15;i++){
    const treeX=694+i*5.03;
    tree(treeX,(treeX>707&&treeX<718?-204:-191)-rand(1.3,4.64),rand(12,21),0,true);
    if(i<10)tree(703+rand(-5,3),-174+i*5.46,rand(13,20),0,true);
    if(i<8){
      // The supermarket junction turns southeast at 799.51,-181.21.
      // The old straight planting row crossed both through lanes.
      const [a,b]=[[798.86,-191.66],[802.57,-190.24],[792.58,-177.53],[795.36,-174.09],
        [797.57,-170.19],[800.26,-167.36],[802.98,-163.88],[798.6,-163.96]][i];
      tree(a+rand(-.13,.13),b,rand(13,19),0,true);
    }
  }
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const x=727.8+i*24,z=-170.62+j*23;
    disk(x,.164,z,.32,.14,0x336674);
    for(let n=0;n<12;n++){
      const a=n*.5236;
      beam([x,.21,z],[x+.46*cos(a),.48,z+.46*sin(a)],.028,0xdee7de,'box');
      beam([x+.46*cos(a),.48,z+.46*sin(a)],[x+.84*cos(a),.15,z+.84*sin(a)],.023,0xf0f4ee,'box');
    }
  }
  // Planted court at the exchange centre and the inset side walls by the faculties.
  for(const s of sides){
    for(let k=0;k<3;k++){
      streetCar(170+s*(13+2.85*k),14.2,s*.2, k===0?0xf8f8ed:0x344554);
      hedge(170+s*11.55,5.3+k*2.15,3,2.12,.82,k===0);
      hedge(261+s*(7.8+3.17*k),8.74,3.11,1.76,.82,k===0);
      hedge(-51,-51+s*(6.7+2.9*k),2.51,2.87,.86,k===1);
      hedge(350+s*(9.8+3.12*k),-395,3.11,1.23,.77,k===1);
    }
    palm(170+s*11,13.86,7.65);palm(261+s*10.08,6.33,12.9);
    palm(170+s*13.26,8.74,5.77);palm(-53,-51+s*10.28,8.92);
    for(let j=0;j<16;j++){
      const x=145+s*(5.55+.092*j),y=2.72-.159*j,z=-327.88+.391*j;
      instance('tile',x,y+.187,z,.83,.6,1,j<8?0x709d38:0xfa4532,rand(-.36,.36),rand(-1,1),0,sprays[1],false);
    }
  }
  for(let j of [0,1,5,6,7])streetCar(241+5.87*j,1.18,PI/2,carPaint[j]);
  for(const s of sides){
    // Consume the removed courtyard plants' exact random draws without creating geometry.
    const skipHedge=(w,d)=>{for(let q=0;q<Math.ceil(w*d*5.15);q++)for(let r=0;r<7;r++)rand()};
    const skipSimpleTree=()=>{for(let q=0;q<4;q++)rand();for(let i=0;i<7;i++){rand();for(let j=0;j<4;j++)for(let r=0;r<5;r++)rand()}};
    for(let n=0;n<4;n++){
      skipHedge(1.36,4.44);
      rand(9,14);skipSimpleTree();
    }
    for(let j=0;j<8;j++){
      const z=j===0?-191.05:j===1?-200.2:j===2?-208.1:j===3?-216:j===4?-223.8:-185-7.64*j;
      if(j!==4){
        if(j===3)skipHedge(1.16,6.89);
        else hedge(s*3.93,z,1.16,6.89,.59);
      }
      if(j%2===0)tree(s*10.5,z,rand(13.1,16.28),0,true);
    }
    // The avenue of palms is now planted west of the amphitheatre.
  }
  // Old pale bars removed: they falsely read as a zebra crossing.
  const gateSeed=seed;
  streetCar(-18,-181,3*PI/2,0x315b78);
  streetCar(18,-181,3*PI/2,0xf5f4ee);
  seed=gateSeed;
  for(const s of sides)for(let j=0;j<7;j++){
    const z=-8.32-j*4.32;
    disk(s*5.9,.225,z,.285,.26,0xacaea5);
    ell(s*5.9,.46,z,.563,.56,.563,0xc9c7bc,'ball');
    wall(s*5.9,z,.49,.49);
  }
  for(let i=0;i<15;i++){
    const x=-33+3.81*i;
    if(abs(x)>5)ebike(x,-313.33,rand(-.14,.24),pick(carPaint));
  }
  drift=new T.InstancedMesh(geos.puff,new T.MeshLambertMaterial({emissive:0x483132}),512);
  drift.frustumCulled=false;scene.add(drift);
  // Entrance topiary, clipped double tiers and the photo-day flower bed in front of the first hall.
  for(const s of sides){
    const x=7.47*s;
    disk(x,1.89,25.9,.093,3.28,0x513b28);
    for(let k=0;k<2;k++)for(let i=0;i<27;i++){
      const a=i*2.4,f=rand(.41,1.04)*(1.15-k*.28);
      instance('tile',x+f*cos(a),2.1+k*1.14+rand(-.26,.32),25.97+f*sin(a),1.27,1.27,1,
        pick([0xed7196,0x53712b,0x74912e,0x588243]),rand(-.94,.94),a+1.11,rand(-.4,.4),sprays[0],false);
    }
    for(let n=0;n<15;n++)hedge(145+s*(5.64+n*.096),-327.8+n*.397,.6,.65,.43,false);
  }
  for(let i=0;i<135;i++){
    const x=rand(-7.31,7.31),z=rand(-52.4,-51.88);
    const color=sin(x*1.5+z*2.9)>.57?0xeeb42a:pick([0x942533,0xbf1234,0xe22137]);
    instance('tile',x,1.19+rand(0,.246),z,.612,.52,1,color,rand(-1.31,1.31),rand(-1.53,1.53),rand(-.5,.5),sprays[1],false);
  }
  for(let i=0;i<17;i++){
    const x=141.55+6.9*sin(i*.371),z=-324.6;
    if(i%3===2)shade(x,z,1.9,1.12);
  }
}

;

'use strict';
// Closed horizontal cross-sections. z is the length axis, +z faces the windscreen.
function panelBody(stations){
  const vertices=[],indices=[];
  const outline=[[.77,0],[.958,.064],[1,.21],[1,.7],[.91,.96],[.67,1],[-.67,1],[-.91,.96],[-1,.7],[-1,.21],[-.958,.064],[-.77,0]];
  for(const [z,r,base,top]of stations){
    const k=vertices.length/3;
    for(let i=0;i<12;i++){
      const [a,b]=outline[i],m=(i+1)%12;
      vertices.push(a*r,mix(base,top,b),z);
      if(k>0)indices.push(k-12+i,k-12+m,k+i,k-12+m,k+m,k+i);
    }
  }
  const end=vertices.length/3-12;
  for(let i=1;i<11;i++)indices.push(0,i+1,i,end,end+i,end+i+1);
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));mesh.setIndex(indices);
  mesh.computeVertexNormals();return mesh;
}
const paint=new T.MeshPhongMaterial({specular:0x989ea3,shininess:31}),windscreen=new T.MeshPhongMaterial({specular:0x788684,shininess:17});
for(const m of [paint,windscreen]){
  m.customProgramCacheKey=()=>m===paint?'clearcoat':'windshield';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uNight:skyVars.uNight,skyDay:skies.day,skyNight:skies.night,weather:skyVars.uDusk});
    s.fragmentShader=envCode+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      vec3 reflection=env(R)*smoothstep(-.15,.67,R.y)+vec3(.022,.034,.028);
      outgoingLight+=reflection*(${m===paint?'.084':'.26'}+.34*fres);
      #include <opaque_fragment>`);
  };
}
geos.shell=panelBody([[-2.28,.655,.39,.83],[-2.19,.849,.29,.95],[-1.89,.926,.241,.995],[-.9,.945,.219,1.019],[.43,.942,.214,.937],[1.78,.91,.251,.866],[2.17,.83,.277,.777],[2.29,.711,.37,.653]]);
geos.glazed=panelBody([[-1.69,.781,.94,1],[-1.34,.818,.946,1.27],[-.87,.808,.943,1.448],[-.12,.813,.92,1.49],[.39,.799,.888,1.385],[1.178,.742,.847,.893]]);
geos.roof=panelBody([[-1.02,.635,1.385,1.441],[-.71,.738,1.418,1.512],[-.1,.745,1.45,1.551],[.371,.692,1.366,1.46]]);
geos.tire=new T.TorusGeometry(.263,.071,6,21);
geos.rim=new T.CylinderGeometry(.2,.2,.149,18);
geos.tire.rotateY(PI/2);geos.rim.rotateZ(PI/2);
const carPaint=[0xeeeae4,0x273036,0x152935,0x384959,0x20222a,0xbac1c2,0xf2f3ee,0xf9f7ed,0x888a90,0x343334];
function streetCar(x,z,ang,col=pick(carPaint),proxy=false){
  stampingCar={x,z,h:PI-ang,proxy,parts:[]};
  const C=cos(ang),S=sin(ang),level=.084;
  const place=(what,a,y,b,w,h,d,tone,m=mat,cast=false,rot=0)=>{
    instance(what,x+a*C+b*S,y+level,z-a*S+b*C,w,h,d,tone,0,ang+rot,0,m,cast);
  };
  const rect=(a,y,b,w,h,d,tone,m)=>place('box',a,y,b,w,h,d,tone,m);
  place('shell',0,0,0,1,1,1,col,paint,true);
  place('glazed',0,0,0,1,1,1,0x17222a,windscreen,true);
  place('roof',0,0,0,1,1,1,col,paint,true);
  const tire=0x1f1e1c,alloy=0xc6c7c3;
  const pt=(a,y,b)=>[x+C*a+S*b,y+level,z-S*a+C*b];
  rect(0,.475,2.286,1.3,.224,.048,0x1b1d20);
  rect(0,.401,-2.235,1.42,.11,.041,0x1e1e1e);
  for(const i of sides){
    rect(0,i>0?.47:.655,i>0?2.315:-2.302,.45,.133,.023,pick([0x296496,0x489775]));
    rect(.612*i,.69,2.19,.412,.105,.14,0xd9e9ec,paint);
    rect(.617*i,.794,-2.213,.48,.149,.128,0x9f1512,paint);
    rect(.588*i,.81,-2.296,.32,.028,.02,0xff7b73);
    rect(i*.917,.349,0,.054,.095,2.45,tire);
    rect(i*.943,.838,-.65,.033,.038,.219,alloy);
    rect(i*.943,.855,.023,.033,.038,.219,alloy);
    rect(i*.942,.65,-.21,.017,.54,.014,0x303033);
    beam(pt(i*.813,.93,-.219),pt(i*.729,1.467,-.19),.063,graphiteTone,'box');
    beam(pt(i*.772,.925,1.11),pt(i*.674,1.423,.29),.076,col,'box');
    beam(pt(i*.801,.998,-1.55),pt(i*.678,1.441,-.88),.119,col,'box');
    rect(i*.9,1.015,.71,.225,.052,.09,tire);
    place('ball',i*1.003,1.057,.69,.246,.131,.153,col,paint);
    for(const b of [-1.42,1.433]){
      place('tire',i*.89,.335,b,1.63,1,1,tire);
      place('rim',i*.906,.335,b,1,1,1,0x5c5f61,paint);
      for(let j=0;j<5;j++)instance('box',...pt(i*.99,.337,b),.019,.027,.386,alloy,j*PI/5,ang,0,paint,false);
      place('rim',i*.986,.335,b,.21,.287,.287,0x272a2f);
    }
  }
  instance('tile',x,.148,z,3.81,6.98,1,0xffffff,-PI/2,ang,0,blob,false);
  instance('tile',x,.145,z,2.99,5.96,1,0xffffff,-PI/2,ang,0,blob,false);
  if(proxy){const model=stampingCar;stampingCar=null;return model}
  wall(x,z,1.76*abs(C)+4.39*abs(S),1.76*abs(S)+4.39*abs(C));
  stampingCar.wall=solids.at(-1);Garage.cars.push(stampingCar);stampingCar=null;
}
const graphiteTone=0x23252a;
function parking(){
  for(const [x,z,ang,count,pitch]of [
    [47,.6,PI/2,7,6.11],[117,.04,-PI/2,5,6.22],[192,-.41,-PI/2,2,6.24],
    [-42,-254.55,PI/2,4,6.37],[-43,-248.06,-PI/2,4,6.14],[22,-254.54,-PI/2,6,5.86],
    [-169,-263.4,0,4,2.63],[-125.7,-245.06,PI,4,2.81],[-109.58,-284.24,0,2,5.71],[-109.27,-311.64,0,2,5.76],
    [-110,-574,0,6,6.39],[-104.61,-483,0,7,6.03],[221,-.88,-PI/2,5,5.92],
    [235,8,PI,4,2.83],[318,-377.9,-PI/2,3,6.14],[111,-295,.06,3,2.97],
    [35,-17,0,4,6.23],[175,-16,.19,4,2.85],
    [-94,-381,-PI/2,4,5.87],[121,-153,1.63,3,6.11],[542.74,-258,0,2,5.97]
  ]){
    for(let j=0;j<count;j++){
      const spacing=abs(ang)>.2||pitch<4;
      const u=x+(spacing?j*pitch:0),v=z+(spacing?0:j*pitch);
      if(!inHouse(u,v,1.2))streetCar(u,v+rand(-.16,.16),ang+rand(-.038,.038));
    }
  }
}
geos.bicycleWheel=new T.TorusGeometry(.226,.039,5,16);
function ebike(x,z,a,shadeColor){
  const C=cos(a),S=sin(a),dark=0x202529,alloy=0xa6aaae;
  const pt=(u,h,v)=>[x+u*C+v*S,h+.127,z-u*S+v*C];
  const obj=(t,u,h,v,w,H,d,c)=>instance(t,...pt(u,h,v),w,H,d,c,0,a,0,mat,false);
  const line=(u,v,r,c)=>beam(pt(...u),pt(...v),r,c,'box');
  for(const i of sides){
    obj('bicycleWheel',i*.54,.263,0,1,1,1,dark);
    obj('ball',i*.54,.264,0,.207,.207,.101,alloy);
    line([i*.54,.264,0],[i*.364,.69,0],.063,shadeColor);
    line([i*.54,.264,0],[i*.144,.26,0],.051,dark);
    for(let j=0;j<4;j++){
      const du=.215*sin(j*.785),dy=.215*cos(j*.785);
      line([i*.54-du,.26-dy,0],[i*.54+du,.26+dy,0],.012,alloy);
    }
  }
  obj('box',-.217,.465,0,.345,.38,.244,shadeColor);
  obj('ball',-.305,.688,0,.631,.173,.252,dark);
  obj('box',.13,.232,0,.62,.063,.281,shadeColor);
  line([.24,.244,0],[.42,1.039,0],.089,shadeColor);
  obj('box',.37,1.028,0,.105,.081,.577,dark);
  obj('ball',.424,.953,0,.17,.127,.24,shadeColor);
  obj('box',.656,.633,0,.352,.03,.379,0x464a4d);
  for(let j=0;j<4;j++){
    obj('box',.659,.673+j*.055,0,.352,.017,.393,shadeColor);
  }
  shade(x,z,1.78,1.51,.7,.153);
}
function scooters(){
  const colors=[0x168bb4,0x20a0c2,0x3ebfc2,0xf7bc27,0x27343d,0xe9e7db,0x2391cd];
  for(const [x,z,a,count]of [[-166.1,-369,1.41,10],[-138,-369,1.42,12],[-175.8,-386,-1.29,4],[-166.1,-386,-1.29,8],[-158.8,-245.3,1.42,11],[-151,-268,-1.5,6],[-91,-258,-1.34,7],[109,-258,-1.53,7],[160,-241,-1.46,6],[173,-115,1.48,9],[132,-17,1.458,10],[177,-101,1.31,7],[313,-381,1.35,11],[13,-17,1.49,5],[37,-106,1.52,9],[53,-320,-1.5,8],[369,-108,1.42,9],[-52,-596,-1.34,6],[232,-126,-1.16,6]]){
    for(let i=0;i<count;i++)ebike(x+i*.82,z+rand(-.25,.27),a+rand(-.265,.265),pick(colors));
    wall(x+(count-1)*.41,z,count*.82,1.44);
  }
}

function blueLamp(x,z,a){
  if(x>345&&x<360&&z>-275&&z<-254||x>482&&x<515&&z>-294&&z<-266)return;
  if(x>585&&x<609&&z>-298&&z<-275)x=x<596?584:610;
  const pt=(s,h)=>[x+s*sin(a),h,z+s*cos(a)];
  disk(x,.62,z,.112,1.12,0x27578b);
  disk(x,2.51,z,.078,4.91,0x197db1);
  disk(x,5.61,z,.061,1.49,0xced7d3);
  beam(pt(0,5.85),pt(2.63,6.63),.066,0xcfd4d1);
  beam(pt(0,4.77),pt(.29,5.73),.052,ivory);
  beam(pt(.29,5.73),pt(1.21,6.19),.052,ivory);
  instance('box',...pt(2.57,6.64),.372,.137,.879,0x5f6468,-.18,a);
  instance('box',...pt(2.62,6.58),.316,.059,.753,0xe9ece9,-.18,a,0,glow,false);
}
function bollard(x,z){
  box(x,.116,z,.43,.071,.43,0x27272a,0,mat,false);
  instance('cone',x,.497,z,.328,.749,.328,0x1b6fb3);
  for(let i=0;i<3;i++)disk(x,.323+i*.21,z,.16-i*.034,.097,ivory);
  disk(x,.861,z,.062,.106,iron);
}
function linearPark(x,z,u,v,width,spacing,treeType='rain'){
  const d=hypot(u-x,v-z),c=(u-x)/d,s=(v-z)/d;
  const pt=(k,j)=>[x+k*c-j*s,z+k*s+j*c];
  for(const side of sides){
    const edge=side*(width*.5+.18),p=pt(0,edge),q=pt(d,edge);
    path(...p,...q,.26,0x97958b,.182,.167);
    path(...pt(0,edge+side*1.2),...pt(d,edge+side*1.2),2.22,0xc79582,.142,.131);
    for(let k=1;k<d;k+=1.6)path(...pt(k,edge-.1),...pt(k,edge+.1),.017,0x656155,.187,.025);
    for(let i=0,k=3+rand(0,2.22);k<d;k+=spacing,i++){
      const [tx,tz]=pt(k,edge+side*rand(1.88,2.76));
      if(courtClearance(tx,tz)||inHouse(tx,tz,1.4)||x===-107&&tx<-107&&tz>-316&&tz<-291)continue;
      if(i%3===0&&!(tx<-107&&tz>-314&&tz<-290)&&(tx<149||tx>173||tz<-40))blueLamp(...pt(k-1.71,edge+.29*side),Math.atan2(s*side,-side*c));
      if(treeType==='palm'||treeType==='avenue'&&i%2===1)palm(tx,tz,rand(10,14));
      else if(tx>-105&&tx<-99&&tz>-362&&tz<-317)palm(tx,tz,rand(11,15));
      else tree(tx,tz,rand(13.27,19.66),0,false);
      if(i%3===1){
        const [hx,hz]=pt(k+2,edge+side*1.43);
        if(hx>=160&&hx<=180&&hz>0&&hz<8)hedge(156,hz,1.3,1.29,.81);
        else hedge(hx,hz,1.3,1.29,.81);
      }
      for(let j=0;j<15;j++){
        const [U,Z]=pt(k+rand(-3.1,3),edge+side*rand(-.83,2.37));
        instance('tile',U,.159,Z,.052,.111,1,pick([0x856141,0x635539,0xb59749]),-PI/2,rand(0,6),0,mat,false);
      }
    }
  }
}
function bedding(){
  // Pedestrian areas and parking aprons, independent of the modelled walls.
  for(const [x,z,w,d]of [[-144,-266,58,18],[-141,-244,41,14],[-130,-257,34,4],[-143,-367,62,5.89],[-158,-386,80,10],[-134,-616,56,33],[-59,-594,44,14],[-26,-595,24,11],[144,-289,76,67],[117,-273,15,19],[176,-269,12,24],[146,-249,61,6.1],[80,-15,57,21],[160,-17,39,17],[171,10,49,19],[262,6,72,14],[350,-394,62,12],[380,-103,55,11],[3,30,77,29],[170,15,47,22],[378,-105,48,13],[275,-393,50,7],[336,-392,32,8],[20,-27,10,49],[-76,-311,39,15]]){
    box(x,.061,z,w,.098,d,0xd3cec4,0,mat,false);
  }
  for(let j=-5;j<=5;j++){
    box(143+j*6.9,.118,-289,.247,.013,66,0x777471,0,mat,false);
    box(144,.119,-290+j*5.44,74,.013,.23,0x777471,0,mat,false);
  }
  for(let j=-6;j<=6;j++){
    box(3.48*j,.048,-216,.49,.062,70,0x668045,0,mat,false);
    if(j<-2||j>2)tree(3.5*j,-202+rand(-5,5),rand(11,17),0,true);
  }
  // The road from the library terminates at the court, 01 04:05 and 107 01:34.
  box(-140.47,.086,-252.51,57.6,.105,10.79,0xbeb7ab,0,mat,false);
  for(let i=0;i<24;i++)box(-168.41+i*2.43,.148,-252.51,.067,.018,10.79,0x958e88,0,mat,false);
  for(let i=0;i<5;i++)box(-140.47,.149,-257.26+i*2.41,57.6,.016,.062,0x978f86,0,mat,false);
  for(const [x,z,r] of [[-113.63,-256.62,2.75],[-156.64,-247.45,2.32]]){
    disk(x,.245,z,r,.313,0x8e8779);disk(x,.436,z,r-.185,.111,0x5d6d30);
    for(let j=0;j<15;j++)instance('ball',x+(r-.593)*cos(j*2*PI/15),.741,z+(r-.593)*sin(j*2*PI/15),1.14,.832,1.16,j%3?0x80982e:0xacc344);
    wall(x,z,r*1.57,r*1.57);
  }
  palm(-156.84,-247.6,10.14);palm(-155.73,-246.71,8.27);
  path(-16,-249,24,-249,6.1,0x676968,.108,.046);
  path(-107,-599,-38,-599,5.89,0x77797a,.112,.062);
  path(-27,-596,-27,-501,6,0x717575,.09,.049);
  for(const [x,z,n]of [[-148,-371.78,7],[92,-319.79,7],[303,-391.86,9],[-103.5,-320,4]]){
    for(let i=0;i<n;i++)bollard(x+3.42*i,z);
  }
  for(let i=0;i<13;i++){
    const x=-176+5.19*i;
    if(i%3===1)blueLamp(x,-370.61,PI);
    tree(x,-382.43,rand(12.5,18.43));
    if(i%2)tree(x,-369,rand(14,19.7));
  }
  for(let j=0;j<7;j++){
    tree(-170.9,-446-j*18,rand(11,17));
    // The side gate reveals a courtyard. Do not plant a row inside the corner tower.
    tree(-166.4,-278-j*4.48,rand(9,14),0,true);
    tree(-91,-293+j*5.3,rand(11,15),0,true);
    tree(53+j*8.5,-15.8,rand(9,15));
  }
  for(let j=0;j<6;j++){
    const z=-32+j*6.37;
    for(const s of sides){
      tree(s*8.48,z+rand(-1,1),rand(13,19),0);
      if(j%2)blueLamp(s*5.72,z,s>0?-PI/2:PI/2);
    }
    palm(-162,-240+j*8.31,rand(13,17));
    // 063–065. The palms follow the ribbed east facade of the gallery.
    if(j!==1)palm(-119.78,-226.1+(j>1?j-1:j)*8.42,rand(11,15));
  }
  for(const [x,z] of [[-151,-263],[-125,-264],[151,-12],[175,-15],[248,3],[274,4],[368,-105],[393,-108],[83,-319],[60,-316],[259,-392],[292,-389],[340,-393],[365,-395],[-135,-245],[-159,-248],[-155,-262],[-14,-250],[29,-250],[-92,-385],[-44,-386],[-80.67,-369.61]]){
    tree(x,z,rand(11.9,17.8),0,true);
  }
  for(let i=0;i<6;i++)palm(362.61-.8525*[-24,-18,-12,12,18,24][i],-9.13+.5227*[-24,-18,-12,12,18,24][i],rand(10.62,14.76));
  for(let i=0;i<6;i++){
    hedge(27+3.7*i,-246,3.8,1.4,.97,true);
    hedge(-34+3.7*i,-246,3.8,1.4,.97,true);
    hedge((i<3?362:379)+i*3.22,-106,2.9,1.43,.65,false);
    hedge((i<3?244:258)+3.99*i,6.2,3.11,1.29,.65);
  }
  linearPark(-107,-585,-107,-454,6,10.5);
  linearPark(-107,-448,-107,-390,6,9.12);
  linearPark(-107,-367,-107,-321,6,8.08);
  linearPark(-107,-304,-107,-263,6,7.4);
  linearPark(43,-.71,155,-2.83,9,9.6);
  linearPark(214,-4,290,-4,9,11.66,'avenue');
  linearPark(218,-258,393,-272,9,19.77,'avenue');
  linearPark(322,-388,384,-390,9,9.07,'avenue');
  linearPark(-47,-251,-36,-251,9,9.32);
  linearPark(40,-251,102,-252,9,12.9);
  for(let j=0;j<7;j++){
    palm(-41+j*6.84,-593,rand(10,13));
    palm(322+j*4.87,-381,rand(8,10));
  }
  for(const [x,z] of [[-137,-258],[-133,-258],[-141,-258],[-145,-258],[-129,-258],[113,-260],[118,-260],[123,-260],[151,-261],[156,-261]]){
    instance('ball',x,.433,z,.73,.71,.73,0xa29f97);
    disk(x,.165,z,.269,.15,0x696967);
  }
  for(const [x,z] of [[-129,-265],[-146,-266],[-155,-259],[-150,-264],[-145,-264],[153,-260],[164,-260],[179,-258],[175,-281],[109,-278],[51,-9],[148,-14],[181,-16],[133,-88],[115,-86],[79,-266]]){
    tree(x,z,rand(10.6,16));
  }
  for(const [x,z] of [[-153,-258],[-101,-265],[137,-259],[178,-281],[112,-283],[367,-380],[317,-380],[-24,-587],[40,-8],[117,-8],[148,-8],[187,-8]]){
    hedge(x,z,5.6,1.69,.92);
  }
  for(let j=0;j<10;j++){
    if(j<5)box(-127.1+j*2.81,.163,-245.16,.072,.014,5.22,0xe3ded4,0,mat,false);
    box(128+j*.87,.133,-251,.45,.018,8.73,0xe9e8db,0,mat,false);
    if(j<5)blueLamp(j===1?120:115+j*16,-256.09,0);
    if(j<7)blueLamp(215+j*31,-252-j*2.66,PI);
  }
  for(let i=0;i<11;i++){
    const z=-223+i*3.34;
    path(-29,z,-26,z,.126,0x9c9e88,.067);
    for(const s of sides)hedge(s*37,z,2.67,3.2,.81);
  }
  path(0,-250,0,-180,4.6,0xcbbba6,.112,.086);
  path(-33,-215,33,-215,4.6,0xcbbba6,.111,.09);
  for(let i=0;i<80;i++)box(29*cos(i*PI/40),.064,-215+29*sin(i*PI/40),2.22,.095,2.42,0xd0c6b3,-i*PI/40,mat,false);
}
function walkway(){
  seed=19331105;
  bedding();parking();scooters();walkers();flowers();
  const oldSeed=seed;
  // Site photos 041, 068 and 078. Keep racks clear of the main doors.
  for(let j=0;j<6;j++)palm(-55.1,-276-j*6.55,12.5+j%3);
  for(const [x,z,n] of [[-94,-176.9,9],[-69,-176.9,6],[-163,-328.2,9],[-135,-328.2,6]]){
    for(let i=0;i<n;i++)ebike(x+i*.91,z+rand(-.2,.2),1.4+rand(-.2,.2),pick([0x25292d,0xeee3ca,0x539fa7,0xe8b730]));
    wall(x+(n-1)*.455,z,n*.91,1.42);
  }
  for(let i=0;i<4;i++)tree(-94+i*8,-174.43,11+i%3,0,true);
  seed=oldSeed;
  // Frame the entrances from the steps without blocking the mural or plaques.
  for(const s of sides){
    tree(156+s*11.1,-95,12.46);
    hedge(156+s*11.1,-95,2.37,1.76,1.19);
    tree(126+s*11.82,-257.68,12.67);
    tree(162+s*15.2,-11.67,12.93);
    tree(379+s*12.11,-114.86,12.6);
  }
  // The gold canopy faces Zijin Road. Keep a clear pedestrian aisle in front of it.
  box(354,.088,-258.55,63,.084,13.664,0x84817b,.084,asphalt,false);
  for(const x of [330.6,333.55,336.5,339.45,343,362.8,365.75,368.7,372,375.2,378.4]){
    const z=-259.9-(x-352)*.084+(x===339.45?1.42:0);
    streetCar(x,z,.084+(x<352?PI:0),pick([0xf1ebe2,0x384247,0xe3e6e2,0x4e5659]));
    box(x-1.45,.14,z,.07,.01,5.29,ivory,.084,mat,false);
  }
  for(const side of sides){
    bike(352+side*7.12,-256.99-side*.6,0x515359);
    tree(352+side*12.36,-263.7-side*1.12,13.4,0,false,true);
    hedge(352+side*15.8,-263.23-side*1.31,7.31,1.32,.719);
  }
  for(let j=0;j<8;j++)box(385.4+.081*j,.145,-277.2+j*.982,4.64,.021,.418,ivory,.083,mat,false);
  box(10,.063,-319,48,.095,10.76,0xa0a3a3,0,asphalt,false);
  box(156,.078,-98.12,38,.103,13.39,0x7a7a78,0,asphalt,false);
  box(161,.071,-17.47,59,.101,12.6,0x91908d,0,asphalt,false);
  streetCar(148.03,-98.5,.24,0x252e36);streetCar(164.55,-96.88,-.27,0xf8f6f1);
  ebike(151.2,-99.5,0,0x5d6765);
  for(let j=0;j<9;j++){
    tree(-171+rand(-.6,.6),-241+j*7.6,rand(12,18));
    hedge(-171,-241+j*7.6,2.8,6.6,.99);
  }
  lotusBed();
  zijinStorefrontVerge();
  seed=oldSeed;
}

function lotusBed(){
  // The leaves are cupped and radially veined. Unplanted water remains near the bridge.
  const verts=[],index=[],slices=18;
  for(let j=0;j<=slices;j++){
    const a=j/slices*(TAU-.14);
    for(const r of [0,.34,1])verts.push(r*cos(a)*.5,(r*r*.119+.035*r*sin(a*6))-.056,r*sin(a)*.5);
    if(j)for(const k of [0,1]){
      const base=j*3+k;
      index.push(base-3,base,base+1,base-3,base+1,base-2);
    }
  }
  const leaf=new T.BufferGeometry();
  leaf.setAttribute('position',new T.Float32BufferAttribute(verts,3));leaf.setIndex(index);leaf.computeVertexNormals();
  geos.lotus=leaf;
  const lamina=new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x131709});
  const greens=[0x729349,0x668741,0x507840,0x598442,0x82a954,0x4b7035];
  for(let i=0;i<2250;i++){
    const x=rand(552,597),z=rand(-371,-342);
    if(!onWater(x,z)||onBoardwalk(x,z,1.75)||z>-366&&z<-356&&x>566&&x<574&&rand()<.85)continue;
    const n=rand(.44,1.01),y=rand(.196,.523);
    instance('lotus',x,y,z,n,n,n*.86,pick(greens),rand(-.4,.4),rand(0,TAU),rand(-.28,.28),lamina,false);
    if(rand()>.032)continue;
    disk(x,.47,z,.021,.75,0x4f7138);
    for(let k=0;k<12;k++){
      const a=k*2.4,rad=k<7?.128:.064;
      instance('ball',x+rad*sin(a),.88+(k<7?0:.075),z+rad*cos(a),.11,.256,.091,k<7?0xda7886:0xffc4c4,k<7?.88:.44,a,0,mat,false);
    }
    disk(x,.99,z,.048,.075,0xf4c461);
  }
}
function flowers(){
  const yellow=[0xeac02c,0xd6a418,0xffd943,0xeaae11],greens=[0x4d751e,0x749331,0x66852b,0x587723];
  path(318,-375,370,-375,1.9,0xc3ac93,.127);
  for(let j=0;j<700;j++){
    const x=rand(323,369),z=rand(-371,-355);
    if(abs(x-348)<1.62||((x-346)/23)**2+((z+363)/8)**2>1)continue;
    const h=rand(.66,1.28),c=pick(greens);
    instance('box',x,h/2,z,.027,h,.027,c,0,0,0,mat,false);
    for(let i=0;i<4;i++){
      const a=i*2.4+j;
      instance('puff',x+.1*sin(a),h*(.36+i*.15),z+.1*cos(a),.18,.042,.35,c,.46,a,0,mat,false);
    }
    const b=j*.25,a=rand(-1.06,1.1),p=pick(yellow);
    for(let i=0;i<8;i++)instance('puff',x+.098*cos(i*.785)*cos(a),h+.098*sin(i*.785),z-.098*cos(i*.785)*sin(a),.109,.119,.056,p,-.2,a,b,mat,false);
    instance('ball',x,h,z,.158,.159,.093,0x5c3b17,-.3,a,0,mat,false);
  }
}
const pedestrians=[];
let streetStudent8;
function walkers(){
  // Walk past the two flanks of the main fountain, clear of the basin and the stone rim.
  // Segment lengths are in metres. Foot contact and the pelvis share a single gait phase.
  const legShape=new T.CylinderGeometry(.072,.051,1,8),shoeShape=new T.SphereGeometry(.5,8,6),coat=new T.CylinderGeometry(.198,.156,.51,10);
  const tones=[0xe0ae8c,0xc28c73,0xddaa88],tops=[0xf0eee7,0x2f404b,0x3b4b6b,0x98a7b8,0xf5eddc,0xa05342,0xb4c7cb],pants=[0x343945,0x465368,0x44433e,0x1b2429,0x897962];
  const cloth=new Map();
  for(const [x,z,x2,z2,groupPhase,groupSpeed] of [[769,-133,769,-124],[767,-152,767,-142],[771,-138,787,-138],[-162,-381.64,-119,-381.64],[-165,-371,-132,-371],[-111,-354,-111,-321],[-122,-258,-150,-258],[-123,-262,-112,-262],[-123,-255,-123,-270],[-148,-257,-142,-245],[-100,-247,-62,-247],[-41,-246,-15,-246],[26,-256,7,-256],[55,-8,101,-8],[177,-8,151,-8],[158,-261,123,-261],[115,-277,169,-277],[173,-285,120,-285],[74,-310,87,-310],[264,-257,321,-262],[313,-270,358,-274],[296,-383,349,-384],[83,-405,130,-412],[14.94,-68,14.94,-39.7],[-14.94,-39.7,-14.94,-63.5],[17,-86,54,-86],[33,-59,33,-23],[-148,-391,-112,-391],[-54,-589,-28,-589],[288,-317,327,-317],[15,-220,18,-193],[236,1,282,1],[180,-101,133,-101],[584,-287,613,-290],[565,10.7,606,10.7],[282,-14,259,-14],[92,-292,121,-292],
    // Shared phase and speed put these two walkers on the same lakeside path.
    [555,-331.15,578,-331.15,6,1.26],[556.1,-330.46,579.1,-330.46,6,1.26],
    [600,-332,581,-331.4],[559,-381.35,574,-382],
    [522,-276.9,499,-275.2,4,1.25],[523.6,-276.35,500.6,-274.65,4,1.25],
    [490,-273.9,473,-272.3],[477,-272.9,456,-271.1],
    [269,-255.7,278,-256.48],[17.82,-57,17.82,-76],
    [516.4,-273,516.46,-273.05,0,0],[517.1,-272.96,517.04,-272.91,0,0]]){
    const {root,legs,arms}=makeStudent(false);
    const size=rand(.93,1.083);
    root.scale.setScalar(size);scene.add(root);
    const d=hypot(x2-x,z2-z);
    pedestrians.push({root,x,z,x2,z2,d,
      phase:groupPhase??rand(0,d*2),speed:groupSpeed??rand(1.14,1.46),arms,legs});
  }
  function makeStudent(player){
    const root=new T.Group(),legs=[],arms=[],skin=player?0xe3ac83:pick(tones),shirt=player?0xf1e8d0:pick(tops),trousers=player?0x293c57:pick(pants),hair=player?0x211c1c:pick([0x241c1b,0x352922,0x1b1c1c]);
    const part=(geo,color,u,y,v,w=1,h=1,d=1,parent=root)=>{
      if(!cloth.has(color))cloth.set(color,new T.MeshLambertMaterial({color}));
      const o=new T.Mesh(geo,cloth.get(color));
      o.position.set(u,y,v);o.scale.set(w,h,d);o.receiveShadow=true;parent.add(o);return o;
    };
    const oval=(c,u,y,v,w,h,d,p)=>part(shoeShape,c,u,y,v,w,h,d,p);
    part(coat,shirt,0,1.161,0,1,1,.72);
    oval(shirt,0,1.365,0,.447,.191,.27);
    oval(trousers,0,.908,0,.341,.231,.26);
    oval(skin,0,1.447,0,.127,.191,.115);
    oval(skin,0,1.584,.016,.193,.249,.201);
    oval(hair,0,1.65,-.021,.214,.174,.231);
    oval(hair,0,1.592,-.053,.209,.203,.157);
    if(!player&&rand()<.43)oval(hair,0,1.484,-.122,.189,.29,.081);
    if(!player&&rand()<.67){
      oval(pick(pants),0,1.21,-.188,.355,.455,.219);
      for(const s of sides)oval(0x353333,.134*s,1.314,.093,.031,.321,.067).rotation.x=-.37;
    }
    for(const side of sides){
      const thigh=new T.Group(),calf=new T.Group(),arm=new T.Group(),elbow=new T.Group();
      root.add(thigh,arm);thigh.add(calf);arm.add(elbow);
      thigh.position.set(.092*side,.913,0);calf.position.y=-.429;arm.position.set(.2*side,1.366,0);elbow.position.y=-.274;
      part(legShape,trousers,0,-.21,0,1.23,.461,1.23,thigh);
      part(legShape,trousers,0,-.201,0,.95,.444,1,calf);
      oval(0xe1e0d6,0,-.411,.046,.13,.111,.238,calf);
      part(legShape,shirt,.012*side,-.09,0,.93,.219,.99,arm);
      part(legShape,skin,.013*side,-.223,0,.699,.154,.69,arm);
      part(legShape,skin,.014*side,-.124,0,.663,.26,.66,elbow);
      oval(skin,.014*side,-.272,.012,.068,.132,.08,elbow);
      elbow.rotation.x=-.265;
      legs.push([thigh,calf]);arms.push(arm);
    }
    const ao=new T.Mesh(geos.tile,blob);ao.scale.set(1.13,1.6,1);ao.rotation.x=-PI/2;ao.position.y=.036;root.add(ao);
    return {root,legs,arms,ao,part,oval};
  }
  streetStudent8=()=>makeStudent(false);
  if(!studioQuality)Student.init(makeStudent(true));
}
function zijinStorefrontVerge(){
  // 160722 13:25–14:56: intermittent brick parking aprons and low planting behind the tree line.
  const at=x=>-256.99-(x-208.11)*29.1/338.26;
  for(const [start,end] of [[455,468],[479,495],[505,523]]){
    const a=at(start),b=at(end);
    path(start,a+9.1,end,b+9.1,3.65,0x99877c,.17,.052);
    path(start,a+10.98,end,b+10.98,.16,0xb8afa1,.18,.047);
    for(const [x,offset,w] of [[start+1.8,6.4,2.6],[end-2.1,6.55,3.3]]){
      box(x,.111,at(x)+offset,w,.055,1.12,0xb1a48f,.086,mat,false);
      hedge(x,at(x)+offset,w-.2,.85,.35);
    }
    for(let x=start+2.6;x<end-1;x+=1.46)
      path(x,at(x)+8.57,x,at(x)+10.58,.039,0xb4a79a,.175,.007);
  }
}

;

'use strict';
function pose([x,y,z,a,b,c,fov]){
 camera.aspect=canvas.width/canvas.height;camera.fov=fov;camera.updateProjectionMatrix();
 camera.position.set(x,y,z);camera.lookAt(a,b,c);
}
// On-foot stills. The first 28 indices are also the photo roll.
const views=[
 [-196,1.71,-376,-180,4.01,-375,44],
 [-147.3,1.62,-371.84,-143.75,3.47,-364.55,55],
 [-52,1.72,-588.86,-57,4.46,-601,55],
 [-141,1.71,-258,-136,5.83,-273,54],
 [-136,1.72,-259,-139,6.33,-237,49],
 [14,1.71,-244,1,10.1,-272,53],
 [0,1.72,-29,0,15.1,-108,34],
 [-40,1.72,-48,-58,5.96,-51,48],
 [161.77,1.72,-11.71,161.4,3.41,-26,36],
 [156.37,1.72,-89.44,156.5,6.24,-109,48],
 [260,1.72,-5.6,261,5.8,13.4,45],
 [179,1.72,-6,170,17.6,32,69],
 [385,1.72,-117,379,5.2,-99,48],
 [352.47,1.72,-265.34,352.1,4.02,-252,44],
 [236,1.72,-259,349,2.7,-269,55],
 [217,1.72,-316.6,230,2.46,-318,38],
 [434,1.78,-354,546,2.66,-354,19],
 [349,1.72,-385,351,5.9,-401,49],
 [129.6,1.72,-271.5,126,6.41,-245,39],
 [138,1.72,-303,145,12.8,-334,53],
 [86,1.72,-310,78,4.55,-327,45],
 [12.572,1.72,-383.6,12.572,10.11,-365,59],
 [122,1.72,-470,43,6,-489,42],
 [347.25,1.72,-34.2,364.335,7.8,-6.315,44],
 [276,1.72,-378,271,5.29,-397,46],
 [780,1.72,-134,807,6.61,-158,49],
 [780,1.72,-150,769,6.62,-137,55],
 [-10,1.72,51,-1.75,5.81,23,41]
];

// Free-look destinations, independent of the 28 album slots.
const fieldViews=[
 {
  "title": "二课门厅",
  "pose": [
   -79,
   1.73,
   -175.81,
   -74.66,
   3.79,
   -182.3,
   57
  ],
  "station": 6,
  "note": "按实拍 069 的白瓷砖挑檐、校徽和深蓝题字建模。门头现为「第二教学楼」。"
 },
 {
  "title": "二课沿街",
  "pose": [
   -92,
   1.72,
   -178.92,
   -81,
   6.14,
   -184,
   63
  ],
  "station": 6,
  "note": "沿二课南侧看白柱、红砖窗带、浅色百叶机罩和顶层挑檐。机位方向按步行动线推定。"
 },
 {
  "title": "西门黄柜",
  "pose": [
   -189.51,
   1.72,
   -374.4,
   -180.93,
   3.73,
   -368.1,
   55
  ],
  "station": 0,
  "note": "红字按校门实拍的笔画轮廓建模。花池外侧两组外卖柜错开摆放，朝向与间距根据 093、097 和 098 的透视估计。"
 },
 {
  "title": "美食坊东端",
  "pose": [
   -122,
   1.72,
   -371.3,
   -119.56,
   2.64,
   -364,
   53
  ],
  "station": 1,
  "note": "早餐档旁是小门与灰砖门面。对照照片 037 和 038，红字为就业创业指导中心。"
 },
 {
  "title": "西六黄窗",
  "pose": [
   -104.1,
   1.72,
   -352.5,
   -113,
   5.78,
   -349,
   68
  ],
  "station": 1,
  "note": "东端三个黄框大窗前有宣传栏，楼上竖向白砖带穿过成排阳台。"
 },
 {
  "title": "绿棚后巷",
  "pose": [
   -119,
   1.72,
   -323.5,
   -138,
   3.306,
   -333,
   60
  ],
  "station": 1,
  "note": "从巷口看储物室、灰砖底座、明黄线脚和长绿棚。"
 },
 {
  "title": "西六天井",
  "pose": [
   -186,
   55,
   -345,
   -142,
   21,
   -347,
   50
  ],
  "station": 1,
  "note": "航拍 01:22 可见屋面斜板阵列和水箱，内院两侧为连续廊带。板阵数量和标高为估计值。"
 },
 {
  "title": "马院红门",
  "pose": [
   -107,
   1.72,
   -299.4,
   -119.8,
   5.29,
   -303.3,
   55
  ],
  "station": 3,
  "note": "从东侧看红色门框、院标和墙脚的 MARXISM。转向正门仍可穿过连桥。"
 },
 {
  "title": "美术楼",
  "pose": [
   -133.45,
   1.72,
   -257.1,
   -139,
   8.43,
   -234,
   63
  ],
  "station": 4,
  "note": "竖向金字、银球、院石和弧阶按 061、062 校准，临展图案为简化示意。"
 },
 {
  "title": "文科楼弧翼",
  "pose": [
   -20.6,
   1.72,
   -316.1,
   -9.95,
   12.01,
   -333,
   69
  ],
  "station": 21,
  "note": "从西侧看圆窗楼梯间和白色双檐，弧墙由连续分段构成。"
 },
 {
  "title": "图书馆西角",
  "pose": [
   -39.88,
   1.72,
   -251.19,
   -20.6,
   9.13,
   -274.1,
   61
  ],
  "station": 5,
  "note": "对照 075 至 078，从转角看白色水平带、绿色玻璃和架空红柱。"
 },
 {
  "title": "图书馆屋顶",
  "pose": [
   -69,
   64,
   -258,
   0,
   15,
   -292,
   47
  ],
  "station": 5,
  "note": "参考航拍 00:40 至 00:46 的中庭采光顶和绿化带。"
 },
 {
  "title": "沁园",
  "pose": [
   598.3,
   1.72,
   -293.08,
   597.5,
   8.3,
   -276,
   63
  ],
  "station": 16,
  "note": "从紫荆中路望向金色行书。两盏灯笼悬在银檐下，上面能看到宿舍的花格通风窗。",
  "alias": "沁园学生公寓 饭堂 食堂"
 },
 {
  "title": "东四学生公寓",
  "pose": [
   548,
   1.72,
   15,
   558,
   3.9,
   5.3,
   59
  ],
  "station": 25,
  "note": "沿毛石墙去东四，白色餐柜在上楼台阶左侧。组团位置依校园图，具体楼栋及朝向按照片推定。",
  "alias": "东四宿舍 东区第四学生公寓 白柜"
 },
 {
  "title": "校史文博馆",
  "pose": [
   268.3,
   1.72,
   -9.6,
   271.6,
   5.2,
   -24,
   53
  ],
  "station": 10,
  "note": "白色门楣上的五个字从右向左读。门廊深处有六扇木门，广场东侧有紫色展板。",
  "alias": "校史馆 展板"
 },
 {
  "title": "光电科学与工程学院",
  "pose": [
   183.4,
   1.72,
   -104.6,
   175.4,
   9.08,
   -87,
   67
  ],
  "station": 9,
  "note": "转角圆窗右侧有两行实验室题字。蓝字学院名下方的金字为生物光子学研究院。",
  "alias": "光电学院 生物光子学研究院 激光生命科学"
 },
 {
  "title": "一课北座花园",
  "pose": [
   -3.53,
   1.72,
   -220.75,
   0,
   2.53,
   -215,
   57
  ],
  "station": 6,
  "note": "北座前的小广场，四层石台上有一尊托腮沉思的铜像。",
  "alias": "思考者 思想者 坐像 智慧课堂"
 },
 {
  "title": "教信院门廊",
  "pose": [
   389.5,
   1.72,
   -115,
   378.6,
   5.48,
   -99,
   46
  ],
  "station": 12,
  "note": "从斜侧看双语院牌和白砖蓝线，门口有未亮的屏幕、资料架和黑白踏步。",
  "alias": "教育信息技术学院"
 },
 {
  "title": "心理学院拱顶",
  "pose": [
   156.6,
   1.72,
   -96,
   156.5,
   12.46,
   -110.56,
   76
  ],
  "station": 9,
  "note": "拱顶与白瓷砖窗台之间有银色百叶，门廊下有成组筒灯。",
  "alias": "心理学院"
 },
 {
  "title": "生科院双翼",
  "pose": [
   -35.24,
   1.72,
   -51.41,
   -58,
   10.36,
   -51,
   68
  ],
  "station": 7,
  "note": "门廊两侧有两对圆柱，上方的浅石色竖线把红砖窗带分成宽窄不一的几段。",
  "alias": "生命科学学院 生科院"
 },
 {
  "title": "情人桥侧拱",
  "pose": [
   481,
   1.72,
   -320.8,
   546,
   2.44,
   -354,
   22
  ],
  "station": 16,
  "note": "近水处能看见一座主拱、两侧各两道窄拱、放射状券石和镂空栏柱。",
  "alias": "情人桥 荷塘"
 },
 {
  "title": "数科院穿堂",
  "pose": [
   162.55,
   1.72,
   -14.2,
   162.55,
   2.6,
   -42,
   62
  ],
  "station": 8,
  "note": "正门右侧的玻璃门开着。沿着门厅直走，穿过楼梯旁的后门就到车棚。",
  "alias": "数学科学学院 数学学院 穿楼"
 },
 {
  "title": "数科院门厅",
  "pose": [
   162.55,
   2.44,
   -30,
   162.61,
   2.23,
   -44.9,
   68
  ],
  "station": 8,
  "note": "经过信箱、连椅和楼梯，从采光门看向绿色雨棚。",
  "alias": "数学科学学院 楼梯"
 },
 {
  "title": "数科院球场",
  "pose": [
   171.52,
   1.92,
   -50.02,
   171.88,
   2.32,
   -63,
   74
  ],
  "station": 8,
  "note": "回头穿过围网的小门，沿车棚下的小巷向西走到侧门。",
  "alias": "数科院后院 篮球场 数学科学学院"
 },
 {
  "title": "绿棚侧门",
  "pose": [
   128.6,
   1.72,
   -49.7,
   147,
   2.65,
   -52,
   58
  ],
  "station": 8,
  "note": "沿着单车旁的砖墙走进侧门，可以看见弧顶楼梯和两排停车棚。",
  "alias": "数科院 外梯 车棚 弧顶"
 },
 {
  "title": "三教美术学院",
  "pose": [
   361.78,
   1.72,
   -22.7,
   362.32,
   4.7,
   -13.1,
   68
  ],
  "station": 23,
  "note": "橙红色立体字在台阶一侧，另一侧是金属雕塑。",
  "alias": "美院 三教 第三教学大楼 橙字"
 },
 {
  "title": "涂鸦小径",
  "pose": [
   345.21,
   2.35,
   -36.98,
   352.96,
   1.865,
   -41.51,
   64
  ],
  "station": 23,
  "note": "下石阶到涂鸦设备房，沿双铁门前的白边路向北走到教信院。",
  "alias": "三教 美院 涂鸦"
 },
 {
  "title": "教信院金字门",
  "pose": [
   362,
   1.72,
   -60.3,
   368,
   4.4,
   -80.6,
   48
  ],
  "station": 12,
  "note": "沿树荫走到南侧石阶，抬头可见金色院名。蓝字门廊在楼的另一侧。",
  "alias": "教育信息技术学院 教信院南门"
 },
 {
  "title": "砺儒楼南庭",
  "pose": [
   252,
   1.72,
   -105.1,
   258,
   20.55,
   -141,
   76
  ],
  "station": 12,
  "note": "卓越教师学院（砺儒楼）。沿草坪间的石路去玻璃门，绕过楼角可以走进中庭。",
  "alias": "白色新楼 白色楼群 白楼 玻璃幕墙 卓越教师学院 卓越教师学院（砺儒楼） 教师教育楼 未来教育 未来教育楼 liru li ru 砺儒楼 白楼南庭"
 },
 {
  "title": "砺儒楼北廊",
  "pose": [
   264.4,
   1.72,
   -243.1,
   258,
   7.94,
   -221,
   67
  ],
  "station": 13,
  "note": "从折面玻璃下穿过去，经过连桥就能走进内庭。",
  "alias": "新楼 架空层 玻璃连廊 白色楼 卓越教师学院 卓越教师学院（砺儒楼） 教师教育楼 未来教育 未来教育楼 liru li ru 砺儒楼 白楼北廊"
 },
 {
  "title": "砺儒楼中庭",
  "pose": [
   259,
   1.72,
   -178,
   220,
   5.9,
   -178,
   68
  ],
  "station": 12,
  "note": "沿外廊穿行，向东走过路口就到陶园。",
  "alias": "新楼 连桥 白色楼 卓越教师学院 卓越教师学院（砺儒楼） 教师教育楼 未来教育 未来教育楼 liru li ru 砺儒楼 白楼中庭"
 },
 {
  "title": "陶园西门",
  "pose": [
   311.657,
   1.72,
   -205.329,
   325.217,
   4.68,
   -213.24,
   53
  ],
  "station": 13,
  "note": "银字下右侧是敞开的入口。往左沿停车带走过玻璃电梯，还能看到黑石门套和三级下阶。",
  "alias": "银字 饭堂 电梯 陶园西侧"
 },
 {
  "title": "东十一学生公寓",
  "pose": [
   483,
   1.73,
   -220,
   501,
   12.4,
   -205,
   70
  ],
  "station": 13,
  "note": "抬头找两列金色竖字。朝西走，经过陶园就是砺儒楼。",
  "alias": "东区宿舍 东十一 东十一楼"
 },
 {
  "title": "松下纪念像",
  "pose": [
   381.65,
   1.72,
   -122.4,
   383,
   2.28,
   -139,
   34
  ],
  "station": 12,
  "note": "松林前的三级石台，向西走可到红柱小亭。",
  "alias": "叶剑英 校长像 雕像 亭子"
 },
 {
  "title": "心理学院灯廊",
  "pose": [
   156.5,
   1.72,
   -96.2,
   156.5,
   5.46,
   -107.25,
   64
  ],
  "station": 9,
  "note": "雨棚下的灯排成方阵。抬头能看到拱顶两侧的银色百叶。",
  "alias": "心理学院入口"
 },
 {
  "title": "交叉研究中心",
  "pose": [
   98.56,
   1.72,
   -15.6,
   98.56,
   1.94,
   -20.25,
   51
  ],
  "station": 8,
  "note": "深色木门右侧挂着一列竖匾，透过门厅能看见楼梯。",
  "alias": "华南数学应用与交叉研究中心 木门"
 },
 {
  "title": "知行樂新",
  "pose": [
   86.6,
   1.57,
   -9.32,
   86.1,
   1.35,
   -14.2,
   46
  ],
  "station": 8,
  "note": "草坪上的题石，落款为旅游管理学院 2014 届毕业生。",
  "alias": "知行乐新 赠石 旅游管理学院"
 },
 {
  "title": "光电林荫巷",
  "pose": [
   115,
   1.72,
   -89.4,
   115,
   1.83,
   -48,
   62
  ],
  "station": 9,
  "note": "沿路走到蓝色单车旁，左转就能从侧门进去。",
  "alias": "光电学院 数科院 侧巷"
 },
 {
  "title": "华师大厦车道",
  "pose": [
   158.5,
   1.72,
   -6.5,
   167.42,
   3.72,
   14.15,
   57
  ],
  "station": 11,
  "note": "从林荫道往南看，斑马线另一边是大厦入口和岗亭。",
  "alias": "酒店 岗亭"
 },
 {
  "title": "弧顶外梯",
  "pose": [
   135.7,
   1.92,
   -49.92,
   146.13,
   2.89,
   -55.2,
   59
  ],
  "station": 8,
  "note": "从侧门进来，白瓷砖楼旁的弧形雨篷顺着阶梯向上。",
  "alias": "数科院 楼梯 绿棚"
 },
 {
  "title": "砺儒楼玻璃门",
  "pose": [
   252,
   1.72,
   -119.5,
   259,
   5.35,
   -141.7,
   54
  ],
  "station": 12,
  "note": "黄色网格线和雨棚后面是通高的玻璃幕墙。",
  "alias": "白楼南庭 玻璃大门 卓越教师学院 卓越教师学院（砺儒楼） 教师教育楼 未来教育 未来教育楼 liru li ru 砺儒楼 白楼玻璃门"
 },
 {
  "title": "未来科技研究院",
  "pose": [
   599,
   1.72,
   -104.8,
   601.48,
   4.5,
   -119,
   54
  ],
  "station": 13,
  "note": "沿街看灰石台上的深蓝题字，抬头找玻璃雨棚和一层层银灰色横格栅。",
  "alias": "未来科技 未来院 研究院"
 },
 {
  "title": "青松路研究中心",
  "pose": [
   315.5,
   1.72,
   -5.8,
   316.2,
   4.9,
   13,
   56
  ],
  "station": 10,
  "note": "棕榈后有两处蓝字门头，一侧是智慧学习工程技术研究中心，另一侧能看见粤教云标志。",
  "alias": "黄楼 广东省基础教育与信息化研究院 智慧学习工程技术研究中心 教育云服务工程技术研究中心 粤教云 广东高校计算机网络与信息系统工程技术研究中心"
 },
 {
  "title": "三教岔路",
  "pose": [
   338.61,
   1.72,
   -24.31,
   349.98,
   2.95,
   -22.24,
   55
  ],
  "station": 23,
  "note": "沿石墙转角找两块红色指路牌。顺着白边小径，能走到涂鸦设备房。",
  "alias": "设备维修中心 斜坡 红牌 三教美术学院"
 },
 {
  "title": "砺儒楼侧院",
  "pose": [
   308.37,
   1.72,
   -152.88,
   298.78,
   2.28,
   -155.13,
   53
  ],
  "station": 12,
  "note": "顺着金属栏杆走，穿过草阶能看见圆树池和架空廊道。",
  "alias": "卓越教师学院 liru 未来教育 侧廊 草阶 下沉平台"
 },
 {
  "title": "陶园取餐台",
  "pose": [
   315.078,
   1.72,
   -179.813,
   326.282,
   3.09,
   -189.799,
   51
  ],
  "station": 13,
  "note": "取餐柜在门外的白柱旁，顺着两段台阶上到平台，右侧可以绕向楼角。",
  "alias": "陶园侧门 陶园西侧 外卖柜 取餐柜"
 },
 {
  "title": "杏坛路指路牌",
  "pose": [
   203.65,
   1.72,
   -102.5,
   193.61,
   3.26,
   -102.29,
   43
  ],
  "station": 9,
  "note": "向西去一课，往南去正门，向北去文化广场。",
  "alias": "光电路口 青松西路 正门路牌"
 },
 {
  "title": "青松西路导览图",
  "pose": [
   119.26,
   1.72,
   -79.2,
   123.55,
   1.79,
   -85.14,
   45
  ],
  "station": 9,
  "note": "蓝牌两端标明桃李路和杏坛路，右侧立着一根求助柱。",
  "alias": "求助柱 青松西路 地图"
 },
 {
  "title": "信息光电子科技学院",
  "pose": [
   141.15,
   1.72,
   -173.6,
   142,
   3.94,
   -188.1,
   60
  ],
  "station": 18,
  "note": "粉色窗柱下是金字门楣，蓝顶宣传栏靠在车道边。",
  "alias": "光电子 红白路锥"
 },
 {
  "title": "计算机学院东门",
  "pose": [
   184.6,
   1.72,
   -236.7,
   170.6,
   4.46,
   -231.6,
   57
  ],
  "station": 18,
  "note": "沿外廊望向计算机学院东门，入口深处是闸机，楼外的梯段接着镂空平台。",
  "alias": "计院 东门 蓝玻璃"
 },
 {
  "title": "紫荆路转盘",
  "pose": [
   196.1,
   1.72,
   -229.8,
   188.4,
   2.48,
   -256.5,
   57
  ],
  "station": 14,
  "note": "黄花、紫叶和绿篱围成圆环，过斑马线就是文化广场。",
  "alias": "花坛 转盘"
 },
 {
  "title": "圆剧场上环",
  "pose": [
   330.634,
   4.82,
   -306.073,
   309.7,
   0.9,
   -322.45,
   62
  ],
  "station": 15,
  "note": "沿弧形步道绕行，从灰石台阶下到圆形舞台，也可以从西侧走回草地。",
  "alias": "文化广场 舞台 看台"
 },
 {
  "title": "林下曲廊",
  "pose": [
   367.7,
   1.72,
   -313.48,
   372.5,
   1.88,
   -327.8,
   59
  ],
  "station": 15,
  "note": "穿过草地汀步和健身平梯，白廊在林间转弯。",
  "alias": "健身 平梯 汀步 白廊"
 },
 {
  "title": "陶行知石像",
  "pose": [
   421.8,
   1.72,
   -286.45,
   422,
   3.58,
   -300,
   38
  ],
  "station": 15,
  "note": "站在像前看金色题词，绕到背面读竖排传略。西南方的圆形花坛旁，隔路就是陶园。",
  "alias": "陶行知 雕像 塑像 石雕 八角台"
 },
 {
  "title": "紫荆路沿街店铺",
  "pose": [
   493.75,
   1.73,
   -282.9,
   504.38,
   4.49,
   -269.22,
   56
  ],
  "station": 14,
  "note": "沿宿舍楼下经过建行、工行、瑞幸和易站。",
  "alias": "中国建设银行 工商银行 瑞幸 咖啡 易站"
 },
 {
  "title": "沁园教工餐厅",
  "pose": [
   541,
   1.73,
   -280.5,
   555.8,
   4.65,
   -272.4,
   56
  ],
  "station": 14,
  "note": "绿牌下的敞开楼梯通往教工餐厅，转角处连着咖啡店的红格外廊。",
  "alias": "沁园西口 KCOFFEE 肯德基"
 },
 {
  "title": "光电子材料与技术研究所",
  "pose": [
   658.8,
   1.73,
   -218.3,
   670.4,
   4.9,
   -210.1,
   59
  ],
  "station": 25,
  "note": "沿石基花台走到研究所，白色门楣和院牌顺着街角转弯。",
  "alias": "LED工业研究开发基地 材料所 施工"
 },
 {
  "title": "西亚兴安生活",
  "pose": [
   841.4,
   1.73,
   -199.35,
   854.4,
   4.04,
   -192.2,
   58
  ],
  "station": 25,
  "note": "橙色雨篷下是超市入口、饮品和快餐店，旁街通往洗衣店与乡村振兴研究院。",
  "alias": "超市 茶百道 乡村振兴 高校教师村"
 },
 {
  "title": "东湖网球场",
  "pose": [
   777,
   1.73,
   -325.6,
   777,
   1.42,
   -302.4,
   59
  ],
  "station": 16,
  "note": "透过路边围网能看到蓝色网球场，旁边是红边绿地的篮球场。",
  "alias": "东区球场 网球 篮球"
 },
 {
  "title": "华师社区卫生服务中心",
  "pose": [
   707,
   1.73,
   -324.8,
   699.4,
   3.66,
   -313.47,
   56
  ],
  "station": 16,
  "note": "临湖一侧是白瓷砖外墙、绿底招牌和车架。",
  "alias": "校医院 石牌街 卫生中心"
 },
 {
  "title": "教工俱乐部",
  "pose": [
   652.2,
   1.72,
   -307.35,
   661.8,
   5.82,
   -299.6,
   62
  ],
  "station": 13,
  "note": "弧窗下是五个金色大字，转过街角就能看到沁园。",
  "alias": "俱乐部 沁园 红砖花径"
 },
 {
  "title": "荷塘拼石桥",
  "pose": [
   587,
   2.23,
   -351,
   577,
   1.03,
   -349.63,
   60
  ],
  "station": 16,
  "note": "深浅拼石从栏杆之间折向岸边，栏板有浅凹的边框，方形望柱上开着圆孔。",
  "alias": "荷塘折桥 碎石 情人桥"
 },
 {
  "title": "湖西白廊",
  "pose": [
   435.4,
   1.72,
   -369.1,
   426.8,
   1.65,
   -373.3,
   60
  ],
  "station": 16,
  "note": "白廊顺着水边转弯，两级浅色石阶绕着大树围成圆台。",
  "alias": "白亭 湖边 凉亭 玉兰路"
 },
 {
  "title": "科学之光",
  "pose": [
   252.7,
   1.72,
   -320.9,
   247.3,
   1.78,
   -324.76,
   51
  ],
  "station": 15,
  "note": "走到三人像背后，沿棕榈寻找红褐钢板上的白字。",
  "alias": "文化广场 钢板 题字墙"
 },
 {
  "title": "手球馆西外梯",
  "pose": [
   165.7,
   1.72,
   -388.3,
   193.5,
   7.1,
   -413.7,
   51
  ],
  "station": 22,
  "note": "面向田径场的玻璃幕墙下，两道外梯从挑台向草坪伸出。沿檐下门廊向南走就是玉兰中路。",
  "alias": "手球馆 体育馆 西区 西侧挑台 外梯 田径场东侧 玉兰中路"
 },
 {
  "title": "西区蓝地车棚",
  "pose": [
   119.85,
   1.72,
   -387.5,
   123.55,
   1.84,
   -398.1,
   56
  ],
  "station": 22,
  "note": "红砖步道边的蓝色停车区，透过铁栏可以看到跑道。",
  "alias": "西区田径场 停车棚 球场"
 },
 {
  "title": "陶行知像背面",
  "station": 15,
  "pose": [
   421.8,
   1.72,
   -314.9,
   422,
   3.1,
   -300,
   39
  ],
  "note": "石像双手背在身后。沿石板路上台阶，可以读到石座背面的竖排传略。",
  "alias": "校景"
 },
 {
  "title": "像前花坛",
  "station": 15,
  "pose": [
   405.84,
   1.72,
   -297.9,
   369,
   3.8,
   -256,
   49
  ],
  "note": "八角台西南的路口有一圈紫叶，沿着红砖人行道过街就到陶园。",
  "alias": "校景"
 },
 {
  "title": "陶园北门",
  "station": 13,
  "pose": [
   352.47,
   1.72,
   -265.34,
   352.1,
   4.02,
   -252,
   44
  ],
  "note": "两层楼前是金字门，绕到西侧，可以找到银字门和玻璃电梯。",
  "alias": "校景"
 },
 {
  "title": "手球馆檐下",
  "station": 22,
  "pose": [
   189.11,
   1.72,
   -399.85,
   191.8,
   2.23,
   -419,
   67
  ],
  "note": "穿过外梯下的空隙，抬头看看支撑挑台的白色挑梁。",
  "alias": "校景"
 },
 {
  "title": "手球馆西面",
  "station": 22,
  "pose": [
   154.6,
   1.72,
   -413,
   195,
   7.32,
   -414,
   40
  ],
  "note": "站在跑道和球馆之间，两端的红色楼梯都通向二层。",
  "alias": "校景"
 },
 {
  "title": "南门",
  "station": 23,
  "pose": [
   414,
   1.72,
   135,
   415,
   4.2,
   114,
   49
  ],
  "note": "从门卫和白色门柱之间进校，右手边就是南区运动场。",
  "alias": "校景"
 },
 {
  "title": "南区看台",
  "station": 23,
  "pose": [
   449,
   1.72,
   -14,
   429,
   3.5,
   15,
   57
  ],
  "note": "沿场边找一排拱洞，西看台中央留着露天的横梁。",
  "alias": "校景"
 },
 {
  "title": "体育教学训练馆",
  "station": 23,
  "pose": [
   478.6,
   1.72,
   -45,
   478.6,
   4.8,
   -59,
   61
  ],
  "note": "从运动场北端看白色百叶与蓝色入口。",
  "alias": "校景"
 },
 {
  "title": "陶园西北侧门",
  "pose": [
   312.336,
   1.72,
   -230.296,
   323.815,
   3.286,
   -229.968,
   53
  ],
  "note": "玻璃电梯旁，黑石门框下是敞开的玻璃门。沿两段台阶走进门厅。",
  "alias": "陶园西侧 电梯旁 黑框门 西北门 侧门",
  "station": 13
 },
 {
  "title": "陶园玻璃电梯",
  "pose": [
   309.507,
   1.72,
   -221.276,
   323.339,
   5.116,
   -227.06,
   58
  ],
  "note": "三盆小树的左边是西北侧门，顺着不锈钢栏杆走向银字门。",
  "alias": "陶园西侧",
  "station": 13
 },
 {
  "title": "陶园取餐台转角",
  "pose": [
   318.946,
   1.72,
   -175.915,
   326.909,
   3.68,
   -186.68,
   57
  ],
  "note": "取餐柜外是能绕行的转角。",
  "alias": "陶园西侧 取餐柜",
  "station": 13
 },
 {
  "title": "陶园北侧小门",
  "pose": [
   328.071,
   1.72,
   -263.2,
   329.2,
   3.581,
   -250.08,
   47
  ],
  "note": "转过西北楼角，沿着两层楼寻找售货机。",
  "alias": "售货机",
  "station": 13
 },
 {
  "title": "东南门",
  "pose": [
   1031.95,
   1.72,
   -272.81,
   1045.11,
   2.03,
   -265.96,
   54
  ],
  "note": "沿紫荆东路走到尽头，看看铁栏怎样顺着校界转弯。",
  "alias": "校界 围栏 校门",
  "station": 16
 },
 {
  "title": "东北门",
  "pose": [
   1105.43,
   1.72,
   -434.47,
   1120.27,
   2.13,
   -432.21,
   51
  ],
  "note": "玉兰路东端，门外是校区东侧的道路。",
  "alias": "校界 围栏 校门",
  "station": 16
 },
 {
  "title": "五山路校界",
  "pose": [
   -173.1,
   1.72,
   -323.52,
   -181.4,
   1.854,
   -329.61,
   56
  ],
  "note": "朝南沿铁栏走，经过五山路的树荫就到西门。",
  "alias": "校界 围栏",
  "station": 0
 },
 {"title": "生科院西侧", "pose": [-116.16, 1.72, -89.35, -119, 5.25, -60.18, 68], "station": 7, "note": "沿围墙南行，经过生科院的红砖西墙，转到树荫下。", "alias": "西墙 生科院西路 生命科学学院西侧 西北弯道"},
 {"title": "生科院西墙回望", "pose": [-123.3, 1.72, -16.7, -110, 6, -48, 67], "station": 7, "note": "从南边回望窗下的蓝色雨篷和西北转角。", "alias": "生命科学学院西侧 蓝顶 南翼"},
 {"title":"数科院旧楼石阶","pose":[118.8,1.72,-77,126,2,-76.5,66],"station":8,"alias":"第四轮 沿线复核"},
 {"title":"数科院白砖平台","pose":[140.2,2.37,-54.699,149,5.7,-54.699,66],"station":8,"alias":"第四轮 沿线复核"},
 {"title":"弧顶外梯上层","pose":[150.22,6.04,-54.699,141,1.9,-54.699,66],"station":8,"alias":"第四轮 沿线复核"},
 {"title":"校史文博馆北面","pose":[272,1.72,-94.5,271,3,-89.5,66],"station":12,"alias":"第四轮 沿线复核"},
 {"title":"东十一侧巷","pose":[491,1.72,-191,493,2,-164,66],"station":12,"alias":"第四轮 沿线复核"},
 {"title":"圆剧场东南出口","pose":[323.46,4.97,-300.9,326.07,3.4,-295.5,66],"station":15,"alias":"第四轮 沿线复核"},
 {"title":"生活街路口","pose":[826,1.72,-186,853,3,-213,66],"station":25,"alias":"第四轮 沿线复核"},
 {"title":"东湖路树巷","pose":[908,1.72,-316,868,3,-331,66],"station":25,"alias":"第四轮 沿线复核"},
 {"title":"荷塘健身角","pose":[601,1.72,-314.9,603,1.38,-311,66],"station":16,"alias":"第四轮 沿线复核"},
 {"title":"湖西白廊圆台","pose":[427.22,2.07,-370,427,2.46,-374,66],"station":16,"alias":"第四轮 沿线复核"},
 {"title":"宿舍东侧砖道","pose":[-100.35,1.8,-431,-100.4,2.4,-408,66],"station":1,"alias":"第四轮 沿线复核"},
 {"title":"广场棕榈支路","pose":[260,1.77,-346.36,223,2.37,-346.36,66],"station":15,"alias":"第四轮 沿线复核"},
 {"title":"宿舍球场南门","pose":[-139.5,1.78,-444,-139.5,2,-469,67],"station":1,"alias":"第三轮 西三 西一 围网"},
 {"title":"西六蓝色小径","pose":[-177.3,1.78,-363,-176.82,1.94,-338,69],"station":1,"alias":"第三轮 蓝道 车棚 侧院"},
 {"title":"西六后巷","pose":[-167.6,1.8,-322.6,-148,2.4,-323.5,69],"station":1,"alias":"第三轮 绿棚"},
 {"title":"西门停车带","pose":[-171,1.76,-379.9,-137,1.8,-386,67],"station":0,"alias":"第三轮 美食坊"},
 {"title":"运动场红砖道","pose":[-9,1.76,-386.2,-33,2.15,-386,67],"station":1,"alias":"第三轮 看台 西区球场"},
 {"title":"教信院林下路","pose":[345.6,1.79,-68.86,321.7,2.49,-68.03,67],"station":12,"alias":"第三轮 金字门"},
 {"title":"校史馆交叉步道","pose":[324.19,1.78,-38.25,324.09,1.79,-65.24,64],"station":12,"alias":"第三轮 林下"},
 {"title":"三教岔路","pose":[346.95,1.77,-34.57,349.15,1.69,-22.98,64],"station":23,"alias":"第三轮 红牌 石墙"},
 {"title":"美术学院遮阳伞","pose":[354,1.74,-13.7,350.62,2.36,-4.53,63],"station":23,"alias":"第三轮 三教"},
 {"title":"砺儒楼消防栓","pose":[307.33,1.69,-195.38,305.12,1.06,-189.82,65],"station":12,"alias":"第三轮 草带"},
 {"title":"心理学院前庭","pose":[156.84,1.78,-90.73,156.54,2.66,-105.61,65],"station":9,"alias":"第三轮 粉车"},
 {"title":"东湖柳荫步道","pose":[758,1.85,-336.13,736,3.1,-343,69],"station":25,"alias":"第三轮 柳树 南岸"},
 {"title":"附小前庭","pose":[727,1.8,-403.4,743,4,-448,69],"station":25,"alias":"第三轮 入口 玉兰路"},
 {"title":"教工宿舍林荫路","pose":[860,1.85,-383.79,907,4,-383.79,63],"station":25,"alias":"第三轮 东湖停车场 住宅"},
 {"title":"教工生活区环路","pose":[930,1.8,-481,930,2,-464,61],"station":25,"alias":"第三轮 环形绿地"},
 {"title":"俱乐部后场","pose":[690.96,1.8,-240,678,2.6,-254,67],"station":25,"alias":"第三轮 教工 篮球场 校医院"},
 {"title":"西六楼梯","pose":[-161.84,3.34,-354.19,-156.68,1.75,-354.19,65],"station":1,"alias":"西六 首个平台 台阶"},
 {"title":"西六门厅","pose":[-156.86,1.98,-355.86,-156.86,1.56,-363.8,66],"station":1,"alias":"西六 门禁 翼闸 值班窗 美食坊"},
 {"title":"沁园林下步道","pose":[591,1.72,-311,580,2,-320,60],"station":16,"alias":"荷塘 南岸 红砖花径"},
 {"title":"附小运动场","pose":[800,1.72,-482,800,1.7,-518,64],"station":25,"alias":"附小 附幼 跑道"},
 {"title":"中区北巷","pose":[545,1.72,-542,593,4,-544,58],"station":16,"alias":"教工住宅"},
 {"title":"东湖球场外","pose":[778,1.72,-278.6,797,2.6,-280,64],"station":25,"alias":"东区 网球场"},
 {"title":"未来院上层平台","pose":[601.48,3.5,-117.17,601.48,4.1,-121,65],"station":25,"alias":"未来科技研究院 双梯"},
 {"title":"马院内院石阶","pose":[-135.513,3.54,-289.52,-135.51,2,-283,64],"station":3,"alias":"马院 阶梯"},
 {"title":"三教台阶","pose":[363.39,2.91,-7.85,359,2,-15,67],"station":23,"alias":"三教 美术学院"},
 {"title":"教信院台阶","pose":[368,2.92,-78,368,1.8,-67,66],"station":12,"alias":"教信院金字门"},
 {"title":"二课台阶","pose":[-74.48,2.2,-182.44,-74.48,2,-177,66],"station":6,"alias":"二课 南门"},
 {"title":"情人桥桥面","pose":[546,3.65,-367,546,3.2,-338,64],"station":16,"alias":"情人桥 第五轮"},
 {"title":"东十九 · 施工中","pose":[465.45,1.72,-107.7,465.45,1.75,-116.8,67],"station":13,"alias":"东19 东十九南 围挡 第五轮"},
 {"title":"美食坊牌匾","pose":[-143.5,1.72,-371,-143.5,4.2,-364,65],"station":1,"alias":"第五轮 06 门楣"},
 {"title":"西区场内看台","pose":[94,1.72,-483,42,4,-490,69],"station":22,"alias":"第五轮 西区田径场"},
 {"title":"南区场内西看台","pose":[480,1.72,-3,426,4,39,66],"station":23,"alias":"第五轮 南区田径场"}
];

// High viewpoints follow the aerial references independently of the on-foot album.
const aerialViews=[
 {
  "title": "一课中轴与圆池",
  "pose": [
   0,
   112,
   2,
   0,
   3,
   -117,
   69
  ],
  "station": 6,
  "note": "107 · 00:26",
  "alias": "一课南广场 方池"
 },
 {
  "title": "图书馆双庭",
  "pose": [
   3,
   89,
   -173,
   3,
   10,
   -292,
   50
  ],
  "station": 5,
  "note": "107 · 00:42",
  "alias": "会议厅 天窗"
 },
 {
  "title": "西区球场与泳池",
  "pose": [
   122,
   182,
   -442,
   119,
   0,
   -491,
   48
  ],
  "station": 22,
  "note": "03 · 01:20–01:30",
  "alias": "田径场 篮球场 游泳中心"
 },
 {
  "title": "西区宿舍天井",
  "pose": [
   -176,
   89,
   -349,
   -100,
   11,
   -434,
   53
  ],
  "station": 1,
  "note": "107 · 01:17–01:22",
  "alias": "西三 西四 西一 西二"
 },
 {
  "title": "马院与美术楼",
  "pose": [
   -170,
   65,
   -338,
   -130,
   6,
   -264,
   53
  ],
  "station": 3,
  "note": "107 · 01:32–01:34",
  "alias": "马院 美院 八角楼 红框 马克思主义学院"
 },
 {
  "title": "南区运动场",
  "pose": [
   386,
   102,
   121,
   482,
   2,
   26,
   49
  ],
  "station": 23,
  "note": "107 · 01:49",
  "alias": "南区 运动场"
 },
 {
  "title": "文化广场与圆剧场",
  "pose": [
   192,
   92,
   -320,
   319,
   2,
   -322,
   49
  ],
  "station": 15,
  "note": "107 · 02:54",
  "alias": "舞台 三人像"
 },
 {
  "title": "情人桥与荷塘折桥",
  "pose": [
   421,
   110,
   -351,
   556,
   1,
   -355,
   57
  ],
  "station": 16,
  "note": "107 · 03:09–03:15",
  "alias": "情人桥 湖岸 荷花"
 },
 {
  "title": "中区教工住宅",
  "pose": [
   718,
   147,
   -326,
   576,
   15,
   -474,
   71
  ],
  "station": 16,
  "note": "107 · 04:08",
  "alias": "中区宿舍 玉兰路"
 }
];

;

'use strict';
// Surface details are in world units so a doorway and a tower share the same brick size.
const surfaceCode=`
uniform sampler2D paving,turf;
varying vec3 localPt;
varying vec3 worldPt;
varying vec3 dims;
uniform float late;
float grain(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fieldDust(vec2 p){
  vec2 cell=floor(p),t=fract(p);t=t*t*(3.-2.*t);
  return mix(mix(grain(cell),grain(cell+vec2(1.,0.)),t.x),mix(grain(cell+vec2(0.,1.)),grain(cell+1.),t.x),t.y);
}
float filteredGrain17(vec2 p){
  vec2 footprint=fwidth(p);
  float a=1.-smoothstep(.36,1.38,max(footprint.x,footprint.y));
  return mix(.5,grain(floor(p)),a);
}
float grout(vec2 grid,float thickness){
  vec2 edge=abs(fract(grid-.5)-.5),aa=max(fwidth(grid),vec2(.0001));
  vec2 line=(1.-smoothstep(vec2(0.),aa+thickness,edge))*min(vec2(1.),thickness/aa);
  return max(line.x,line.y);
}
`;
function surface(material,code){
  material.customProgramCacheKey=()=>code;
  material.onBeforeCompile=shader=>{
    shader.uniforms.late=skyVars.uDusk;
    shader.uniforms.paving={value:maps.concrete_wall_007};
    shader.uniforms.turf={value:maps.leafy_grass};
    shader.vertexShader='varying vec3 localPt,worldPt,dims;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localPt=position;
    dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    worldPt=(instanceMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=surfaceCode+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code);
  };
}
function finishMaterials(){
  surface(mat,`
    vec3 axis=abs(localPt);
    vec2 uv=axis.z>.499?worldPt.xy:axis.x>.499?worldPt.zy:worldPt.xz;
    if(worldPt.y<.152&&axis.y>.48&&(abs(worldPt.x-95.)<48.&&abs(worldPt.z+490.)<94.||abs(worldPt.x-478.)<48.&&abs(worldPt.z-39.)<94.)&&diffuseColor.g>diffuseColor.r*1.2){
      vec3 sod=texture2D(turf,uv*.18).rgb;
      float wear=texture2D(paving,uv*.042).b;
      diffuseColor.rgb*=vec3(1.1,.97,.73)*(.33+1.29*sod+.18*wear);
    }else if(worldPt.y<.159&&diffuseColor.r>.42&&axis.y>.48){
      bool promenade=abs(worldPt.x)<12.7&&worldPt.z> -106.&&worldPt.z<37.;
      vec2 grid=promenade?uv*vec2(1.15,1.42):uv*vec2(1.45,2.85);
      if(!promenade)grid.x+=.5*mod(floor(grid.y),2.);
      float stoneDust=texture2D(paving,uv*.262).r;
      float stain=texture2D(paving,uv*.051).b;
      diffuseColor.rgb*=clamp(.52+.52*stoneDust+.27*stain,.45,1.2);
      diffuseColor.rgb*=(.76+.112*grain(floor(grid))-.57*grout(grid,.011)+.09*filteredGrain17(uv*67.));
    }else{
      diffuseColor.rgb*=.92+.114*filteredGrain17(uv*71.);
    }
  `);
  for(const m of sprays){
    surface(m,`
      float a=smoothstep(-.45,.45,localPt.y);
      diffuseColor.rgb*=mix(vec3(.43,.51,.47),vec3(1.31,1.29,1.12),a);
      totalEmissiveRadiance+=diffuseColor.rgb*(.081+.21*a);
    `);
  }
}
// A depth-aware contact pass gives weight to tiny details without baking screenshots.
const presentation=new T.Scene(),fullCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
const frameBuffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:renderer.capabilities.isWebGL2?(studioQuality?2:0):0});
const finishVars={near17:{value:.23},lens:{value:new T.Vector2()},screen:{value:frameBuffer.texture},zBuffer:{value:frameBuffer.depthTexture},
  texel:{value:new T.Vector2()},late:skyVars.uDusk,film:{value:0}};
const finishMat=new T.ShaderMaterial({uniforms:finishVars,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
    varying vec2 v;
    uniform sampler2D screen,zBuffer;
    uniform vec2 texel,lens;
    uniform float late,film;
    uniform float near17;
    float depth(vec2 p){return (near17*1450.)/(1450.-texture2D(zBuffer,p).x*(1450.-near17));}
    vec3 viewPoint(vec2 p){
      return vec3((p*2.-1.)*lens,-1.)*depth(p);
    }
    // Reconstruct slopes on the closer side of a discontinuity so a flat wall does
    // not occlude itself. Sample in metres for both wide-angle and telephoto views.
    float ambientContact(vec3 centre){
      float range=-centre.z;
      if(range>85.)return 1.;
      vec2 horizontal=vec2(texel.x,0.),vertical=vec2(0.,texel.y);
      vec3 east=viewPoint(v+horizontal)-centre,west=centre-viewPoint(v-horizontal);
      vec3 top=viewPoint(v+vertical)-centre,bottom=centre-viewPoint(v-vertical);
      vec3 normal=normalize(cross(abs(east.z)<abs(west.z)?east:west,abs(top.z)<abs(bottom.z)?top:bottom));
      vec2 dir=vec2(.846,.533);
      float sum=0.;
      float pixel=2.*range*lens.y*texel.y;
      for(int i=0;i<${studioQuality?20:12};i++){
        float t=(float(i)+.58)/${studioQuality?20:12}.;
        float reach=pixel*1.32+min(1.67,96.*pixel)*t*t;
        vec2 at=v+dir*texel*reach/pixel;
        vec3 ray=viewPoint(at)-centre;
        float d=max(length(ray),.0001);
        float occ=max(0.,dot(normal,ray)/d-.074-.002/d);
        sum+=occ*(1.-smoothstep(.03,1.88,d));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return 1.-min(.69,sum*${studioQuality?.144:.24})*(1.-smoothstep(49.,85.,range));
    }
    void main(){
      vec3 col=texture2D(screen,v).rgb;
      float ao=ambientContact(viewPoint(v));
      vec3 bloom=vec3(0.);
      for(int i=0;i<${studioQuality?12:7};i++){
        float n=float(i),a=n*2.39996;
        vec2 off=vec2(sin(a),cos(a))*texel;
        bloom+=max(vec3(0.),texture2D(screen,v+off*(2.+n*${studioQuality?1.65:2.8})).rgb-.56);
      }
      col*=ao;
      col+=bloom*${studioQuality?.016:.027};
      float y=dot(col,vec3(.22,.7,.08));
      col=mix(vec3(y),col,1.045);
      col*=mix(vec3(.94,1.,1.038),vec3(1.043,1.012,.986),smoothstep(.03,.71,y));
      col=pow(max(col,vec3(0.)),vec3(.486));
      col=col*1.153-vec3(.065,.064,.065);
      col-=max(col-.87,0.)*.408;
      col+=.07*(col-.25*(texture2D(screen,v+texel).rgb+texture2D(screen,v-texel).rgb+texture2D(screen,v+vec2(texel.x,-texel.y)).rgb+texture2D(screen,v+vec2(-texel.x,texel.y)).rgb));
      col=vec3(.017,.031,.051)+col*(1.035-.053*col);
      vec2 p=v*2.-1.;
      col*=1.-(.064+film*.046)*dot(p,p)*.69;
      col+=.011*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
      gl_FragColor=vec4(col,1.);
    }`
});
presentation.add(new T.Mesh(new T.PlaneGeometry(2,2),finishMat));
function renderFinish(source=scene){
  const w=canvas.width,h=canvas.height;
  if(frameBuffer.width!==w||frameBuffer.height!==h){
    frameBuffer.setSize(w,h);finishVars.texel.value.set(1/w,1/h);
  }
  finishVars.lens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
  renderer.setRenderTarget(frameBuffer);renderer.render(source,camera);
  renderer.setRenderTarget(null);renderer.render(presentation,fullCamera);
}

;

'use strict';
// Shot id, duration, eye path on the ground, gaze at entry/exit, lens, sunlight and optional caption.
const cuts=[
 [0,5,-198.4,-376.7,-191.1,-376.2, -180,3.65,-373.2,-180,3.42,-375.9,47,.09,'五山路  ·  西门'],
 [0,4,-182.4,-376.27,-175.7,-376.22, -157,4.23,-376.3,-148,2.27,-376.8,61,.08,''],
 [1,4,-148.83,-372.38,-146.94,-371.86, -144.24,3.37,-364.9,-143.72,3.49,-364.8,55,.06],
 [2,3,-48.8,-588.9,-52.88,-588.16, -56,3.68,-600,-57,5.44,-601,55,.05],
 [22,3,122,-468,121,-472.6, 42,5,-473,43,6,-493,42,.04],
 [21,4,10.6,-384.3,14.5,-384.4, 12.57,5.7,-365,12.57,12.8,-365,56,.04],
 [3,3,-143,-257.1,-138.5,-258.4, -135,4.2,-272,-136,6.44,-273,53,.02],
 [4,3,-134.4,-260,-138.5,-258.8, -142,5.4,-237,-138,7.03,-237,48,.02],
 [5,5,16.1,-241.7,9,-243.8, 4,8.7,-273,1.5,11.5,-273,54,.01],
 [5,3,-71.43,-314.87,-67.72,-315.09, -68.33,4.32,-324.5,-68,5.81,-324.5,73,.01,'国际会议厅'],
 [20,4,88.4,-309.6,82.6,-310.6, 80,4.53,-327,77,5.53,-327,46,.01],
 [19,3,137,-301.1,141.4,-302.6, 144,9.25,-334,145,14.7,-334,53,0],
 [18,4,131.4,-270.3,126.9,-268.6, 127,8.6,-245,126.4,4.79,-245,39,0],
 [14,5,233,-258.9,240.84,-259.4, 354,3.1,-266,351,6.2,-271,56,0],
 [15,3,216,-315.6,217.3,-318.4, 230,2.06,-318,230,2.57,-318,40,0],
 [24,3,277.9,-377.3,273.9,-378.2, 274,4.03,-397,271,6.5,-397,46,0],
 [17,3,347.1,-383.3,351.6,-384.4, 351,4.9,-401,351,6.7,-401,49,0],
 [16,5,433.2,-350.6,434.3,-357.2, 537,2.74,-361,546,2.34,-352,19,.02,'情人桥  ·  湖岸'],
 [16,3,548.21,-361.36,548.28,-360.7, 562,.86,-356,565,.72,-362,26,.03,'荷塘'],
 [13,3,355.8,-270.4,351.6,-269.3, 352.7,4.34,-252,351.7,5.38,-252,38,.05],
 [12,4,387.2,-118,381.8,-116.5, 380,4.32,-99,379,5.72,-99,48,.08],
 [23,3,346.8,-34.95,349.2,-31.13, 364,8.3,-6.315,364.5,5.77,-6.315,45,.09],
 [25,6,777.2,-132,784.4,-137.7, 807,4.49,-158,795,9.98,-149,55,.09,'东区  ·  异木棉花路'],
 [26,6,781.9,-150.36,776.3,-147.1, 767,5.21,-135,769,7.05,-137,57,.08,'水产养殖生物园  ·  白雪公主'],
 [26,4,774.4,-144,773.2,-140.1, 769,6.19,-137,767.51,9.1,-135,55,.07,''],
 [10,4,257.2,-6.4,262.78,-5.8, 261,5.01,13.4,261,7.87,13.4,48,.16],
 [11,3,181.6,-7,177.33,-6.91, 170,11.5,32,170,19,32,65,.2,'国际学术交流中心'],
 [8,4,158.13,-18.24,158.96,-18.85,158.83,4.78,-23.02,158.83,4.78,-23.02,15,.15,'华师校徽'],
 [8,4,161.88,-12.9,161.46,-15.57, 161.6,3.15,-26,161.4,3.47,-26,42,.19],
 [8,3,161.52,-19.42,161.31,-20.33, 161.46,2.54,-25.7,161.4,2.59,-25.7,32,.21,''],
 [9,4,154.2,-89.7,157.1,-93.11, 156.5,6.74,-109,156.5,5.49,-109,48,.27],
 [7,4,-38.6,-45.5,-40.31,-50.6, -58,7.3,-51,-58,5.51,-51,48,.3],
 [6,4,2.4,-81.2,4.1,-83.8, 15.64,6.81,-86,15.64,9.12,-86.2,62,.34,'一课南广场  ·  红木棉'],
 [6,3,11.53,-85.035,11.886,-84.986, 12.36,1.864,-85.303,12.36,1.864,-85.303,31,.16,''],
 [6,3,.65,-28.4,.12,-33.84, 0,12,-107,0,15.1,-107,36,.46,'第一课室大楼'],
 [6,4,.2,-103.0,.04,-109.1, 0,3.01,-114,0,2.55,-121,61,.17,'一课  ·  南座'],
 [6,3,.12,-110.12,.22,-115.12, -.74,2.36,-123,0,2.51,-130,71,.14,''],
 [6,4,-.42,-131.1,.1,-137.93, 1.86,2.72,-141.7,0,2.85,-149,68,.17,'南北座连廊'],
 [6,3,.16,-151.07,.1,-155.45,3.85,2.68,-156.36,1.88,2.63,-165.26,70,.17,'一课  ·  北座'],
 [6,4,.05,-168.91,.15,-174.84, 0,2.26,-182,.39,2.61,-201,63,.19,''],
 [6,4,-80.6,-176.1,-77.9,-176.8, -74.66,4.18,-182.3,-74.43,3.93,-182.3,58,.11,'二课  ·  第二教学楼'],
 [27,8,-12.1,55.1,-6.25,46.5, -3.2,5.17,23,0,5.54,23,42,.69,'正门']
];
let filmDuration=0;
const inpoints=cuts.map(c=>{const t=filmDuration;filmDuration+=c[1];return t});
function cutNumber(t){
  let i=cuts.length-1;
  while(i>0&&t<inpoints[i])--i;
  return i;
}
function cameraAt(t){
  const i=cutNumber(t),[id,d,x,z,X,Z,a,b,c,A,B,C,lens]=cuts[i],s=t-inpoints[i];
  // Macro and long-lens shots use a stabilised eye path.
  const stride=clamp(hypot(X-x,Z-z)/2.3,.035,1)*clamp(lens/34,.18,1);
  const u=clamp(s/d),stepAngle=TAU*(t*.925+.012*sin(t*1.31)),horiz=sin(stepAngle)*.025*stride;
  const k=u-.021*sin(TAU*u),q=u*u*(3-2*u),len=hypot(X-x,Z-z)||1;
  const dx=(Z-z)/len*horiz,dz=-(X-x)/len*horiz;
  const bridgeRise=id===16&&abs(x-546)<2.48?.18+3.08*(1-((mix(z,Z,k)+354)/20)**2):0;
  const eye=1.72+bridgeRise+stride*(-.018*cos(stepAngle*2)+.004*cos(stepAngle));
  const lift=stride*.003*hypot(x-a,z-c)*sin(stepAngle*2-.31);
  return [mix(x,X,k)+dx,eye+hallRise(mix(x,X,k),mix(z,Z,k)),mix(z,Z,k)+dz,mix(a,A,q)+.69*dx,mix(b,B,q)+lift,mix(c,C,q)+.69*dz,lens];
}
function filmPose(t){
  const d=cuts[cutNumber(t)][13];
  if(evening!==d)setTime(d);
  finishVars.film.value=1;
  WalkCam.hide();
  pose(cameraAt(t));drawWorld(t+4);
}
const filmCanvas=document.createElement('canvas'),ink=filmCanvas.getContext('2d',{alpha:false});
function filmOverlay(t){
  const i=cutNumber(t),cut=cuts[i],s=t-inpoints[i],left=cut[1]-s;
  const w=canvas.width,h=canvas.height;
  if(filmCanvas.width!==w||filmCanvas.height!==h){filmCanvas.width=w;filmCanvas.height=h}
  ink.save();ink.scale(w/1920,h/1080);ink.drawImage(canvas,0,0,1920,1080);
  function write(str,x,y,size,face='Microsoft YaHei',align='left',color='#fffbf2',weight=500){
    ink.font=weight+' '+size+'px "'+face+'", sans-serif';ink.fillStyle=color;
    ink.textAlign=align;ink.textBaseline='middle';ink.fillText(str,x,y);
  }
  function rect(x,y,w,h,color){ink.fillStyle=color;ink.fillRect(x,y,w,h)}
  const feather=u=>{let a=clamp(u);return a*a*(3-2*a)};
  let shade=ink.createLinearGradient(0,745,0,1080);
  shade.addColorStop(0,'#0a172300');shade.addColorStop(1,'#071d2ab5');
  rect(0,745,1920,335,shade);
  const end=i===cuts.length-1;
  const label=cut[14]??stations[cut[0]].name;
  if(!i){
    ink.globalAlpha=feather((s-.17)*1.61)*feather((left-.23)*1.65);
    const y=910+23*(1-ink.globalAlpha);
    ink.shadowColor='#152228a9';ink.shadowBlur=9;
    write('华南师范大学',94,y-22,82,'STXingkai');
    write('石 牌 校 园     /     第 一 视 角 漫 游',101,y+56,27);
    ink.shadowBlur=0;
  }else if(label){
    const visible=feather((s-.08)*2.7)*feather((min(3.46,cut[1])-s-.02)*2.55);
    const y=936+10*(1-visible);
    ink.globalAlpha=visible;
    ink.shadowColor='#14282eb0';ink.shadowBlur=7;
    write('SHIPAI    /    '+String(i+1).padStart(2,'0'),101,y-40,18,'Arial','left','#ffe6c7',600);
    write(label,98,y+12,47,'KaiTi','left','#fffdf5',700);
    rect(100,y+61,48,4,'#f3b99b');ink.shadowBlur=0;
  }
  if(end){
    ink.globalAlpha=feather((s-2.75)*.84);rect(0,0,1920,1080,'#081a25a6');
    ink.globalAlpha=feather((s-3.15)*1.3);
    const y=502+36*(1-ink.globalAlpha);
    write('石牌拾光',930,y,164,'STXingkai','center');
    rect(1282,y-86,52,93,'#b34534');
    write('华',1308,y-62,37,'KaiTi','center');write('师',1308,y-19,37,'KaiTi','center');
    write('华 南 师 范 大 学    ·    石 牌 校 园',960,y+143,33,'Microsoft YaHei','center');
    ink.globalAlpha=feather(s-3.9);
    write('校园探索游戏    /    Blender 建模    /    实机画面    /    非官方作品',960,935,23,'Microsoft YaHei','center');
    write('OpenFreeMap    ·    © OpenMapTiles    ·    © OpenStreetMap contributors    ·    www.openstreetmap.org/copyright    ·    Poly Haven',960,998,18,'Arial','center','#d5d7d3');
  }
  ink.globalAlpha=max(1-feather(t/.52),1-feather((filmDuration-t)/1.04));
  rect(0,0,1920,1080,'#08151b');ink.restore();
}
function filmFrame(t){
  filmPose(t);filmOverlay(t);
  return filmCanvas.toDataURL('image/jpeg',.956).split(',')[1];
}

;

'use strict';
const $=id=>document.getElementById(id),studio=location.search.includes('studio');
const stations=[
 ['西门','从五山路出发，面向蓝棚','地铁口出来，抬头又见那行红字。'],
 ['美食坊','西门内右手边的宿舍楼下','上课铃快响了，捎一份热腾腾的早餐。'],
 ['雍园','沿西区宿舍区向北，寻找长排绿窗','走过一排高高的棕榈，饭点就到了。'],
 ['马克思主义学院','在紫荆西路向北看连桥院牌','拍毕业照的那天，大家把楼前的台阶站满了。'],
 ['美术学院','从马院转身，面向美术楼的弧形台阶','展览换过好几轮，门口的车还是那么多。'],
 ['图书馆','在紫荆西路向北看拱窗和台阶','约好一起占座的人，后来也一起见过了闭馆的灯。'],
 ['一课南广场','校名墙前，抬头看一课','天晴的时候，玻璃幕墙会把蓝天也收进来。'],
 ['生命科学学院','正门西侧，水池后面的红砖楼','绕过水池，听见楼廊里有人下课。'],
 ['数学科学学院','沿蓝字下的台阶，穿过门厅去后院','草稿纸上还有一行没算完。等下次下课，再接着写。'],
 ['心理学院','沿青松西路回望北侧院门','走在树下，午后的风刚好。'],
 ['地理科学学院','在华师大厦东边找屋顶圆顶','进门前，先绕着地球走一圈。'],
 ['华师大厦','从院楼前的路口向南看','玻璃一层层，藏着十几层高的天空。'],
 ['教育信息技术学院','从青松路往南看学院门廊','玻璃门上有树叶的倒影。'],
 ['陶园','从文化广场过街，到北侧金字门','“今晚吃什么？”这道题，我们一起做了四年。'],
 ['紫荆中路','转盘向东，在路灯旁取景','这条路适合慢慢走。前提是，下一节没有课。'],
 ['文化广场','向三人石雕和校名装置取景','社团招新的时候，传单在手里翻了个面。'],
 ['情人桥','在湖岸等一道完整的倒影','有时是来看荷花，有时是为了陪你多走一座桥。'],
 ['国际文化学院','玉兰中路北侧，找弧窗和金字','下课铃一样，问候却有好多种。'],
 ['计算机学院','从行政楼前向南看深色横窗','实验室的灯还亮着，今晚终于跑通了。'],
 ['行政楼','从南面回望蓝色叠窗和大台阶','花展来过，沿路的人都放慢了脚步。'],
 ['教育科学学院','走到行政楼西边，看题字和玻璃门','第一次试讲前，我们在走廊里把开场白背了好多遍。'],
 ['文科楼','图书馆北面，沿弧形回廊绕一圈','下课一起走到西门，话题从课本聊到了远方。'],
 ['西区田径场','玉兰路以北，跑道旁望向看台','跑完最后一圈，夕阳正好落进了看台。'],
 ['第三教学大楼','从地科院往东，找棕榈下的橙红院名','下课后一起走过的那排棕榈，又长高了。'],
 ['教师教育学部','循玉兰中路，找红砖与玻璃的转角','由学生走向讲台，先在这栋楼练习。'],
 ['东区异木棉','从东区向生物园走，抬头看粉色树冠','到了十一月，书签里又多了几片粉色花瓣。'],
 ['白雪公主','水塘边的白花异木棉，找红砖树池','广州的冬天，也有一棵落雪的树。'],
 ['正门','从中山大道西回望石牌校园','再回头看一眼那六个字。']
].map(([name,hint,line],i)=>{
  const view=views[i];return {name,hint,line,view,i,x:view[0],z:view[2],aim:new V(...view.slice(3,6))};
});
const saved=Array(stations.length).fill(null),storageKey='shipai-walk-film-';
const two=n=>String(n).padStart(2,'0');
let current=0,noticeTimer,activePage='',started=false,watching=false,canStore=true,muted=false;
let fidelity=lightRestart ? .68 : 1,playingTime=3,clockStart=0;
const keys=new Set(),hero={x:0,z:40,yaw:0,tilt:0,fov:35,alt:0,eye:2.14};
const count=()=>saved.filter(Boolean).length;
function restore(){
  try{
    for(let i=0;i<stations.length;i++){
      const item=JSON.parse(localStorage.getItem(storageKey+i));
      if(item?.pic?.startsWith('data:image/jpeg;base64,'))saved[i]=item;
    }
  }catch{canStore=false}
  current=max(0,saved.indexOf(null));
  $('begin').textContent=count()?'继续探索　→':'开始探索　→';
  $('shelf').hidden=!count();
}
function toast(message){
  $('toast').textContent=message;$('toast').hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,2900);
}
function closePanel(){
  activePage='';$('modal').hidden=true;releaseMotion();$('inside').replaceChildren();
}
function panel(kind,title,sub,tag,html){
  if(document.pointerLockElement)document.exitPointerLock();
  $('toast').hidden=true;
  releaseMotion();activePage=kind;
  $('modal').className=kind;$('modal').hidden=false;
  $('title').textContent=title;$('kicker').textContent=tag;
  $('explain').textContent=sub;$('inside').innerHTML=html;
  $('modal').firstElementChild.scrollTop=0;
}
function assignGoal(index){
  fieldFocus=null;
  current=index;
}
function marker(ctx,x,y,index,r){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  const selected=cameraOpen?index===current:here?.i===index;
  ctx.fillStyle=selected?'#d8743c':(cameraOpen?saved[index]:visited.has(index))?'#218467':'#244b51';ctx.fill();
  ctx.strokeStyle='#fffce6';ctx.lineWidth=3;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+r*1.16+'px Arial';
  ctx.fillStyle='white';ctx.fillText(index+1,x,y+1);
}
// Offset close markers on the overview. Connect each marker to its actual destination.
const overviewSpots={
  0:[-211,-401],1:[-154,-369],3:[-166,-278],4:[-119,-248],7:[-58,-54],
  8:[146,-11],11:[204,3],12:[392,-108],13:[345,-252],
  15:[237,-318],18:[129,-269],19:[162,-307],20:[83,-312],24:[265,-392],
  25:[751,-112],26:[813,-156]
};
function pinCoord(p){
  if(p.i===16&&!cameraOpen)return [546,-367];
  return overviewSpots[p.i]||[p.x,p.z];
}
function paintMap(ctx,mini=false){
  const extraLabels=[];let secondLabel=null;
  const W=ctx.canvas.width,H=ctx.canvas.height;
  const sc=mini?1.46:W/1425,x0=mini?hero.x-160/sc:-244,z0=mini?hero.z-160/sc:-733;
  const X=x=>(x-x0)*sc,Y=z=>(z-z0)*sc;
  function rect(x,z,w,d,color){
    ctx.fillStyle=color;ctx.fillRect(X(x-w/2),Y(z-d/2),w*sc,d*sc);
  }
  const used=stations.map(p=>{
    const [x,z]=pinCoord(p);
    return [X(x)-20,Y(z)-20,X(x)+20,Y(z)+20];
  });
  function label(x,z,txt,size=19){
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold '+size+'px "Microsoft YaHei"';
    const w=ctx.measureText(txt).width/2+6,h=size/2+4;
    const field=({'二课':0,'沁园':12,'东四':13,'校史文博馆':14,'光电学院':15,'北座花园':16,'数科院后院':23,'涂鸦小径':26,'卓越教师学院（砺儒楼）':28,'砺儒楼北廊':29,'东十一':32,'纪念像':33,'未来科技研究院':41,'研究中心':42,'圆剧场':51,'陶行知像':53,'紫荆路商铺':54,'材料所':56,'西亚兴安':57,'网球场':58,'校医院':59,'教工俱乐部':60,'拼石桥':61,'手球馆':64,'蓝地车棚':65})[txt];
    const site=targetNames[txt],index=field??namedFields[txt];
    const slots=index!=null||site!=null;
    const offsets=[[0,0],[0,14],[0,-18],[0,27],[-19,0],[19,0],[0,-31]];
    if(field===15)offsets.unshift([48,-5]);
    if(field===16)offsets.unshift([23,13]);
    if(field===23)offsets.unshift([-46,-6],[-57,3]);
    if(slots)offsets.push([32,16],[34,30],[-40,-24],[49,-8],[-49,0],[2,41],[0,-45]);
    // Find the closest free label slot before dropping a clickable destination.
    if(slots)for(let r=30;r<=130;r+=5){
      for(let k=0;k<24;k++)offsets.push([Math.round(r*cos(k*TAU/24)),Math.round(r*sin(k*TAU/24))]);
    }
    for(const [a,b]of offsets){
      let l=X(x)+a,t=Y(z)+b;
      if(l-w<5||l+w>W-6||t-h<5||t+h>H-4)continue;
      if(used.some(([a,b,c,d])=>l+w>a&&l-w<c&&t+h>b&&t-h<d))continue;
      used.push([l-w,t-h,l+w,t+h]);
      if(hypot(a,b)>13){
        ctx.strokeStyle='#36564a';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(X(x),Y(z));ctx.lineTo(l,t);ctx.stroke();
      }
      ctx.strokeStyle='#f1f4dd';ctx.lineWidth=5;ctx.strokeText(txt,l,t);ctx.fillStyle='#2e5550';ctx.fillText(txt,l,t);
      if(txt!=='↑ 北')extraLabels.push({x:l,y:t,w,h,txt,site,field:index>=0?index:undefined,anchor:[x,z]});
      if(txt==='二课')secondLabel={x:l,y:t,w,h};
      return;
    }
  }
  ctx.fillStyle='#e3e0d6';ctx.fillRect(0,0,W,H);
  poly(perimeter.outline,'#c4dcb4');
  for(const [x,z,a,b,w] of avenues){
    ctx.beginPath();ctx.moveTo(X(x),Y(z));ctx.lineTo(X(a),Y(b));ctx.strokeStyle='#f8efda';
    ctx.lineCap='round';ctx.lineWidth=w*sc;ctx.stroke();
  }
  function poly(points,color){
    ctx.beginPath();
    points.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  for(const [id,o]of Object.entries(geo.forms)){
    if([8,9,12,14,15,112,113,155,23,24,25,116,127,19,21,16,18,123,22,26,128,135,137,17,115,28,10,131,130].includes(+id))continue;
    poly(o.outer,'#94afa4');
  }
  for(const p of atlas.walls)poly(p,'#b6997e');
  for(const p of geo.water)poly(p,'#669da4');
  ctx.beginPath();geo.boardwalk.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));
  ctx.strokeStyle='#fff4cd';ctx.lineWidth=max(1.45,2.4*sc);ctx.stroke();
  for(const [x,z] of [[95,-490],[478,39]]){
    ctx.strokeStyle=x===95?'#bb6f54':'#999387';ctx.lineWidth=8*sc;ctx.fillStyle='#82ae77';
    ctx.beginPath();ctx.roundRect(X(x-44),Y(z-90),88*sc,180*sc,44*sc);ctx.fill();ctx.stroke();
  }
  ctx.beginPath();ctx.roundRect(X(785),Y(-531.9),30*sc,47.8*sc,14.6*sc);ctx.fillStyle='#82ae77';ctx.fill();ctx.strokeStyle='#bb6f54';ctx.lineWidth=3.6*sc;ctx.stroke();
  Site17.onMap(ctx,X,Y,sc);
  rect(546,-354,7,42,'#f5f5de');
  poly(works19,'#c38348');ctx.lineWidth=2;ctx.strokeStyle='#7f471e';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
  // Warm grey outside, green inside. Gates are genuine gaps in both map scales.
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const [width,color] of [[mini?5:4.6,'#fff9e9'],[mini?2.8:2.3,'#325c54']]){
    ctx.beginPath();
    for(const [x,z,u,v] of perimeter.spans){ctx.moveTo(X(x),Y(z));ctx.lineTo(X(u),Y(v))}
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  for(const {a:[x,z],b:[u,v],name} of perimeter.gates){
    if(name==='东南门'||name==='东北门'){
      const cx=(x+u)/2,cz=(z+v)/2,len=hypot(u-x,v-z),dx=(z-v)/len,dz=(u-x)/len;
      ctx.lineWidth=8.5*sc;ctx.strokeStyle='#f8efda';
      ctx.beginPath();ctx.moveTo(X(cx-8.1*dx),Y(cz-8.1*dz));ctx.lineTo(X(cx+9*dx),Y(cz+9*dz));ctx.stroke();
    }
    for(const [j,k] of [[x,z],[u,v]]){
      ctx.beginPath();ctx.arc(X(j),Y(k),mini?3.3:2.9,0,TAU);
      ctx.fillStyle='#bf6038';ctx.fill();
    }
  }
  ctx.restore();
  if(!mini){
    for(const item of [[465,-141,'东十九 · 施工中',16],[-74,-200,'二课'],[1,-210,'北座花园'],[171,-78,'光电学院'],[604,-259,'沁园'],[261,-59,'校史文博馆'],[588,12,'东四'],[171,-59,'数科院后院',16],[353,-42,'涂鸦小径'],[258,-145,'卓越教师学院（砺儒楼）',15],[258,-216,'砺儒楼北廊'],[383,-138,'纪念像'],[601,-135,'未来科技研究院',16],
      [318,15,'研究中心',16],[315,-324,'圆剧场'],[422,-300,'陶行知像',17],[494,-268,'紫荆路商铺',16],
      [679,-206,'材料所'],[862,-194,'西亚兴安'],[771,-297,'网球场'],[705,-316,'校医院'],[664,-292,'教工俱乐部',17],
      [581,-347,'拼石桥',16],[219,-415,'手球馆'],[101,-399,'蓝地车棚',16],[0,-135,'一课'],[1,-292,'图书馆'],[-51,49,'正门',17],[143,-341,'行政楼'],[-188,-376,'西门'],[95,-491,'西区田径场'],[478,41,'南区田径场'],[287,-267,'紫荆中路'],[314,-322,'文化广场'],[546,-351,'情人桥'],[359,-224,'陶园'],[156,-46,'数科院'],[267,-382,'玉兰路'],[-78,-621,'雍园'],[667,-345,'小红楼'],[476,-492,'中区'],[913,-589,'北区'],[513,-211,'东十一'],[364,-10,'三教'],[236,59,'中山大道西',16],[749,-637,'↑ 北'],[1076,-428,'东北门',17],[1004,-278,'东南门',17],[417,128,'南门',17],[177,89,'车行口',15],[-82,-49,'生科院'],[142,-215,'计算机学院'],[9.6,-344,'文科楼'],[155,-124,'心理学院'],[82,-89,'青松路'],[-144,-299,'马院'],[-138,-219,'美院'],[77,-347,'教科院'],[260,19,'地科院'],[380,-75,'教信院'],[351,-429,'国文院'],[176,52,'华师大厦'],[280,-421,'教师教育学部'],[71,-42,'教学应用支持中心'],[146,-196,'光电子'],[-68,-345,'国际会议厅'],[703,-168,'水产养殖生物园'],[737,-63,'异木棉'],[883,-162,'白雪公主']])label(...item);
    ctx.textAlign='right';ctx.font='14px Arial';ctx.fillStyle='#354e45';
    ctx.fillText('OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors',W-25,H-18);
  }
  if(mini&&!cameraOpen){
    for(const {x,z,i} of stopsOnFoot){
      if(here?.i===i)continue;
      ctx.beginPath();ctx.arc(X(x),Y(z),7,0,TAU);
      ctx.fillStyle=visited.has(i)?'#167457':'#fffde7';ctx.fill();
      ctx.strokeStyle='#235244';ctx.lineWidth=2;ctx.stroke();
    }
  }else for(const item of stations){
    const [x,z]=mini?[item.x,item.z]:pinCoord(item);
    if((x!==item.x||z!==item.z)&&(item.i!==16||cameraOpen)){
      ctx.beginPath();ctx.moveTo(X(x),Y(z));ctx.lineTo(X(item.x),Y(item.z));
      ctx.strokeStyle='#2e5550';ctx.lineWidth=2.5;ctx.stroke();
      ctx.beginPath();ctx.arc(X(item.x),Y(item.z),3,0,TAU);ctx.fillStyle='#2e5550';ctx.fill();
    }
    marker(ctx,X(x),Y(z),item.i,mini?15:18);
  }
  CampusNav.paint(ctx,X,Y);
  ctx.save();ctx.translate(X(hero.x),Y(hero.z));ctx.rotate(hero.yaw);
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(11,11);ctx.lineTo(0,6);ctx.lineTo(-11,11);ctx.closePath();
  ctx.fillStyle='#2763ae';ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();ctx.fill();ctx.restore();
  if(mini){ctx.font='bold 19px Arial';ctx.fillStyle='#0e4b46';ctx.fillText('N',160,21)}
  if(!mini){
    ctx.canvas.fieldLabels=extraLabels;
    ctx.canvas.mapProjection={sc,x0,z0};
  }
  return secondLabel;
}

// Field views share the nearby album goal and do not consume album slots.
let fieldFocus=null;
const campusViews=fieldViews.concat(aerialViews,[
  {title:'西门街车',alias:'开车 轿车 汽车 驾驶',station:0,pose:[-165.34,1.72,-377.04,-165.66,.95,-379.27,70]},
  {title:'文科楼西阶',alias:'玉兰西路 西侧圆窗',station:21,pose:[-19.4,1.72,-350.18,-14.92,2.86,-348.439,66]},
  {title:'涂鸦小径石阶',alias:'三教 小屋 阶梯 设备房',station:23,pose:[343.055,1.72,-41.023,353.5,2.42,-24,65]},
  {title:'文科楼正门',station:21,pose:[12.572,1.72,-383.6,12.572,7.4,-365,57]},
  {title:'国际会议厅',station:5,pose:[-68,1.72,-314.4,-68,5.4,-323,67]},
  {title:'三教草院',station:23,pose:[342,1.72,39,392,3,39,64]},
  {title:'旧田径场',station:23,pose:[520,1.72,79,520,2,-11,55]},
  {title:'东区篮球场',station:25,pose:[663,1.72,-244,681,2.1,-246,62]},
  {title:'东区停车带',alias:'两车之间 蓝车 白车',station:25,pose:[845.75745,1.72,-218.06244,838.024,1.76,-224.404,63]},
  {title:'东湖球场南门',station:25,pose:[737.5,1.72,-268,737.5,2,-285,63]},
]);
function visitField(index){
  const {title,pose,station}=campusViews[index];
  const [x,y,z,a,b,c,fov]=pose;
  const flying=y>35,eye=flying?1.72:y-groundHeight(x,z);
  const alt=flying?max(y-eye,flightClearance(x,z)):0;
  if(alt>cruise.ceiling||(!flying&&blocked(x,z))){
    toast('这里暂时无法落脚，请换一个地点。');return;
  }
  travel(station,false);
  fieldFocus=campusViews[index];
  Object.assign(hero,{x,z,eye,alt,fov});
  point(a,b,c);syncMotion();drawPlayer();
  if(flying)toast('按 B 就近降落');
}
function fieldPicker(){
  const search=$('fieldSearch'),list=$('fieldSelect'),go=$('fieldGo');
  const options=campusViews.map(({title,pose},i)=>{
    const label=i===0?'二课门厅 · 第二教学楼':i===28?'卓越教师学院（砺儒楼）南庭':title;
    const aliases=i===0?'二教 二课 研究生院 第二教学楼 第二课室大楼':
      title==='绿棚侧门'?'数科院 车棚':title.includes('马院')?'马克思主义学院':title.includes('美术')?'美术学院':
      /西六|绿棚|美食坊/.test(title)?'西六 宿舍 美食坊':'';
    const mode=pose[1]>35?'航拍':'地面';
    return {label:mode+'　'+label,keywords:[title,aliases,i>=21&&i<42?'补拍':i>=42&&i<66?(i<48?'新路线 高清复核':'新路线 沿途寻迹'):'',campusViews[i].alias||'',mode].join(' '),i};
  });
  function filter(){
    const q=search.value.trim().toLowerCase();
    const hits=options.filter(o=>o.keywords.toLowerCase().includes(q));
    if(q)for(const {name,i} of stations){
      const alias=({0:'西大门',5:'图书馆',6:'第一课室大楼 一教',8:'数科院 数学学院',11:'国际学术交流中心',18:'计院',19:'办公楼',20:'教科院',23:'三教',27:'大门 南正门'})[i]||'';
      const site={label:'地标　'+name,i:'site-'+i};
      // A complete place name outranks a phrase on a nearby wayfinding board.
      if(name===q)hits.unshift(site);
      else if((name+' '+alias).includes(q))hits.push(site);
    }
    // In free exploration a direct place name targets the feature itself.
    // Camera mode keeps its more distant framing mark for album shots.
    if(q&&!cameraOpen){
      const id=namedFields[q]??({'东19':namedFields['东十九 · 施工中'],'东十九':namedFields['东十九 · 施工中']})[q];
      const selected=options.find(o=>o.i===id);
      if(selected){const k=hits.indexOf(selected);if(k>=0)hits.splice(k,1);hits.unshift(selected)}
    }
    list.replaceChildren(...hits.map(o=>new Option(o.label,o.i)));
    list.disabled=go.disabled=$('walkGo').disabled=hits.length===0;
    if(!hits.length)list.add(new Option('未找到地点',''));
  }
  filter();search.oninput=filter;
  $('secondHall').onclick=()=>visitField(0);
  go.onclick=()=>{
    if(list.value.startsWith('site-'))travel(Number(list.value.slice(5)));
    else if(list.value!=='')visitField(+list.value);
  };
  $('walkGo').onclick=()=>{
    if(list.value.startsWith('site-'))return walkTo(stations[+list.value.slice(5)]);
    if(list.value!=='')return walkField(+list.value);
  };
  search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)go.click()};
}
function walkTo(p){return CampusNav.start(p.x,p.z,p.name)}
function walkField(i){
  const p=campusViews[i];
  if(p.pose[1]>35){toast('航拍机位仅支持直达，请选地面地点');return}
  return CampusNav.start(p.pose[0],p.pose[2],p.title);
}
function mapPanel(){
  let route=!!CampusNav.active;
  const field=i=>route?walkField(i):visitField(i);
  const site=i=>i===16&&!cameraOpen?field(namedFields['情人桥']):route?walkTo(stations[i]):travel(i);
  const pins=stations.map(({name,i})=>'<button class="stop '+((cameraOpen?current:here?.i)===i?'active':'')+'" data-go="'+i+'"><span>'+two(i+1)+'　'+name+'</span><small>'+(cameraOpen?(saved[i]?'已拍':'前往'):(visited.has(i)?'已到':'前往'))+'</small></button>').join('');
  const walks=extraStops.map((field,i)=>'<button class="stop '+(here?.i===28+i?'active':'')+'" data-walk="'+field+'"><span>'+two(29+i)+'　'+fieldViews[field].title+'</span><small>'+(visited.has(28+i)?'已到':'前往')+'</small></button>').join('');
  panel('map','石牌校园','足迹 '+visited.size+' / '+stopsOnFoot.length+'　·　深绿线为校界，橙点为出入口','CAMPUS MAP',
    '<div id="fieldBar" role="group" aria-label="校园漫游地点">'+
    '<strong>校园漫游</strong><button id="secondHall">直达二课　→</button>'+
    '<input id="fieldSearch" type="search" placeholder="搜索地点、东十九或航拍" aria-label="搜索校园地点或别名" autocomplete="off">'+
    '<select id="fieldSelect" aria-label="校园漫游地点"></select><button id="fieldGo">直达</button><button id="walkGo">自动步行</button></div>'+
    '<div class="routeSwitch"><span>点地图或列表</span><button id="byFoot">自动步行</button><button id="byWarp">直接前往</button><small>点空地可自由选点</small></div>'+
    '<div id="mapNote" role="status">地名到入口，编号到取景点，点道路按原位落脚。蓝色三角是当前位置。</div><div class="mapgrid"><div class="chartFrame"><div class="chartZoom"><button id="zoomIn5" aria-label="放大地图">＋</button><button id="zoomOut5" aria-label="缩小地图">−</button><button id="fit5">全图</button></div><div id="chartClip"><canvas id="chart" width="1240" height="790"></canvas></div></div><div id="stops">'+pins+walks+'</div></div>');
  fieldPicker();
  const mode=on=>{
    route=on;
    $('byFoot').setAttribute('aria-pressed',String(on));$('byWarp').setAttribute('aria-pressed',String(!on));
    $('chart').style.cursor=on?'crosshair':'pointer';
  };
  mode(route);$('byFoot').onclick=()=>mode(true);$('byWarp').onclick=()=>mode(false);
  $('fieldSearch').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)$(route?'walkGo':'fieldGo').click()};
  document.querySelectorAll('[data-walk]').forEach(btn=>btn.onclick=()=>field(+btn.dataset.walk));
  if(visited.has(28))$('secondHall').textContent='直达二课　✓';
  const walks8=document.createElement('button');
  walks8.className='minor linkhall';walks8.id='newWalks';walks8.textContent='更多校园景点';
  walks8.onclick=()=>{
    const field=$('fieldSearch');
    field.value='新路线';field.oninput();$('fieldSelect').value='51';
    $('fieldSelect').focus();
  };
  $('explain').appendChild(walks8);
  const tunnel=document.createElement('button');
  tunnel.className='minor linkhall';tunnel.id='throughMath';tunnel.textContent='穿过数科院　→';
  tunnel.onclick=startCourtyard;
  $('explain').appendChild(tunnel);
  const passage=document.createElement('button');
  passage.id='firstHall';passage.className='minor linkhall';passage.textContent='穿过一课　→';
  passage.onclick=()=>{
    travel(5,false);
    Object.assign(hero,{x:0,z:-97.1,eye:1.72,alt:0,yaw:0,tilt:.062,fov:63});syncMotion();
    drawPlayer();toast('沿连廊直走，穿过北座就能望见图书馆。');
  };
  $('explain').appendChild(passage);
  const bloom=document.createElement('button');
  bloom.className='minor linkhall';bloom.id='kapok';bloom.textContent='看红木棉　→';
  bloom.onclick=()=>{
    travel(6,false);
    Object.assign(hero,{x:11.78,z:-85.004,eye:1.72,alt:0,fov:30});
    fieldFocus={title:'红木棉',pose:[11.78,1.72,-85.004,12.36,1.864,-85.303,30]};
    point(12.36,1.864,-85.303);syncMotion();drawPlayer();
    toast('红木棉　·　拖动看枝头，滚轮拉近花蕊。');
  };
  $('explain').appendChild(bloom);
  const chart=$('chart');paintMap(chart.getContext('2d'));
  const clip=$('chartClip');let zoom=1;
  function scaleTo(n){
    const x=(clip.scrollLeft+clip.clientWidth/2)/chart.clientWidth;
    const y=(clip.scrollTop+clip.clientHeight/2)/chart.clientHeight;
    zoom=clamp(n,1,5);chart.style.width=(zoom*100)+'%';
    clip.scrollLeft=x*chart.clientWidth-clip.clientWidth/2;clip.scrollTop=y*chart.clientHeight-clip.clientHeight/2;
    $('zoomIn5').disabled=zoom>=5;$('zoomOut5').disabled=zoom<=1;
  }
  $('zoomIn5').onclick=()=>scaleTo(zoom+1);$('zoomOut5').onclick=()=>scaleTo(zoom-1);
  $('fit5').onclick=()=>scaleTo(1);scaleTo(1);
  chart.onclick=e=>{
    const box=chart.getBoundingClientRect(),{sc,x0,z0}=chart.mapProjection;
    const u=(e.clientX-box.left)*chart.width/box.width,v=(e.clientY-box.top)*chart.height/box.height;
    const tag=chart.fieldLabels.find(p=>abs(u-p.x)<=p.w&&abs(v-p.y)<=p.h);
    if(tag){
      if(tag.field!=null)return field(tag.field);
      if(tag.site!=null)return site(tag.site);
      return mapPoint5(...tag.anchor,route,tag.txt);
    }
    const x=u/sc+x0,z=v/sc+z0;
    const distance=p=>{const [a,b]=pinCoord(p);return hypot(a-x,b-z)*sc};
    const hit=stations.slice().sort((a,b)=>distance(a)-distance(b))[0];
    if(distance(hit)<=18)return site(hit.i);
    mapPoint5(x,z,route);
  };
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>site(+b.dataset.go));
}
function still(){
  const view=document.createElement('canvas');view.width=792;view.height=Math.round(canvas.height/canvas.width*792);
  if(view.height>1200){view.width=Math.round(1200*canvas.width/canvas.height);view.height=1200}
  view.getContext('2d').drawImage(canvas,0,0,view.width,view.height);
  return view.toDataURL('image/jpeg',.735);
}
function shotReady(){
  const o=stations[current],d=hypot(o.x-hero.x,o.z-hero.z);
  const v=o.aim.clone().project(camera);
  return {d,near:d<=10.5&&!hero.alt,framed:abs(v.x)<.32&&abs(v.y)<.34&&v.z<1&&v.z>0};
}
const snapshots=[];
function shutter(){
  if(activePage||!started)return;
  const {near,framed}=shotReady();
  const entry={pic:still(),sun:evening===2?'夜晚':evening>.5?'黄昏':'日光'};
  $('flash').animate([{opacity:.95},{opacity:0}],{duration:360});
  snapSound();
  const hiRes=canvas.toDataURL('image/jpeg',.96);
  if(near&&framed){
    const existed=!!saved[current];saved[current]=entry;
    try{localStorage.setItem(storageKey+current,JSON.stringify(entry))}catch{canStore=false}
    assignGoal(current);
    photoPanel(current,entry,hiRes,existed?'更新取景':'收录成功');
    if(!canStore)toast('浏览器的存储空间不可用，请直接保存照片。');
  }else{
    entry.place=$('where').textContent;
    snapshots.unshift(entry);if(snapshots.length>24)snapshots.pop();
    photoPanel(-1,entry,hiRes,'自由拍摄');
  }
}
function download(url,title){
  const a=document.createElement('a');a.href=url;a.download='石牌拾光_'+title+'.jpg';a.click();
}
function photoPanel(index,entry,hiRes=null,tag='回看照片'){
  const item=stations[index],done=count()===stations.length;
  const title=item?item.name:entry.place||'随手拍';
  const tips='本次打开期间保留最近 24 张随手拍，关闭前请下载想留下的照片。';
  panel('photo',title+' · '+entry.sun,item?item.line:tips,item?tag+'　/　'+two(count())+' OF 28':tag,
    '<img id="postcard" alt="刚才拍下的校园照片"><div class="actions"><button class="cta" id="next">'+(hiRes?'继续探索':'返回相册')+'</button><button class="minor" id="save">保存照片</button>'+(item&&hiRes?'<button class="minor" id="again">重新取景</button>':'')+'</div>');
  $('postcard').src=entry.pic;
  $('save').onclick=()=>download(hiRes||entry.pic,title+'_'+entry.sun);
  if($('again'))$('again').onclick=closePanel;
  $('next').onclick=()=>{
    if(!hiRes){albumPanel();return}
    closePanel();
  };
}
async function exportGrid(){
  const cv=document.createElement('canvas');cv.width=3550;cv.height=4148;
  const ctx=cv.getContext('2d');ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,3550,4148);
  ctx.fillStyle='#204342';ctx.font='97px STXingkai,KaiTi';ctx.fillText('石牌拾光',91,136);
  ctx.font='32px Microsoft YaHei';ctx.fillText('华南师范大学  ·  石牌校园                                         S H I P A I     /     2 8',2292,119);
  await Promise.all(saved.map(async (item,i)=>{
    const image=new Image();image.src=item.pic;await image.decode();
    const x=90+i%4*850,y=199+floor(i/4)*557,s=min(817/image.width,457/image.height);
    ctx.save();ctx.beginPath();ctx.rect(x,y,817,457);ctx.clip();
    ctx.drawImage(image,x+(817-image.width*s)/2,y+(457-image.height*s)/2,image.width*s,image.height*s);ctx.restore();
    ctx.font='bold 37px KaiTi';ctx.fillText(two(i+1)+'   '+stations[i].name,x+1,y+513);
  }));
  download(cv.toDataURL('image/jpeg',.95),'二十八景纪念册');
}
function albumPanel(){
  const shots=saved.map((item,i)=>'<button class="shot" data-photo="'+i+'">'+(item?'<img alt="取景照片" src="'+item.pic+'">':'<div class="missing">'+two(i+1)+'</div>')+'<strong>'+stations[i].name+'　'+(item?'✓':'→')+'</strong></button>').join('');
  const done=count()===stations.length;
  const recent=snapshots.length?'<h3>随手拍 · 离开前请下载</h3><div class="gallery recent">'+snapshots.map((o,i)=>'<button class="shot" data-snap="'+i+'"><img alt="随手拍" src="'+o.pic+'"><strong>'+o.place+'</strong></button>').join('')+'</div><h3>校园相册</h3>':'';
  panel('album',done?'二十八张底片，毕业留念':'我的相册　'+count()+' / 28',done?'这一卷拍完了。把二十八个瞬间拼成一张纪念照，或者留在校园里继续逛。':'点击照片回看，点击空白底片直达取景点。每处保留最新的一张。','SHIPAI MEMORIES',
    recent+'<div class="gallery">'+shots+'</div><div class="actions">'+(done?'<button class="cta" id="collage">导出全景纪念照</button>':'')+'<button class="minor" id="restart">清空地标相册</button></div>');
  document.querySelectorAll('[data-photo]').forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.photo;if(saved[i])photoPanel(i,saved[i]);else travel(i);
  });
  document.querySelectorAll('[data-snap]').forEach(btn=>btn.onclick=()=>photoPanel(-1,snapshots[+btn.dataset.snap]));
  if(done)$('collage').onclick=()=>exportGrid().catch(()=>toast('拼图失败，请单独保存每张照片。'));
  $('restart').onclick=()=>{
    if(!confirm('将清除本机这二十八个取景点的照片和收集进度，确定重来吗？'))return;
    for(let i=0;i<stations.length;i++){
      saved[i]=null;try{localStorage.removeItem(storageKey+i)}catch{canStore=false}
    }
    travel(0);
  };
}

;

const fieldFrames=/*SHIPAI:fieldFrames*/null;
