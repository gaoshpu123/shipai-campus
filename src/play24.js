
'use strict';
const works19=[[437.6,-161.25],[493.3,-164.1],[493.3,-116.8],[437.6,-116.8]];
const targetNames={'一课':6,'图书馆':5,'正门':27,'行政楼':19,'西门':0,'西区田径场':22,'紫荆中路':14,'文化广场':15,'陶园':13,'数科院':8,'雍园':2,'三教':23,'生科院':7,'计算机学院':18,'文科楼':21,'心理学院':9,'马院':3,'美院':4,'教科院':20,'地科院':10,'教信院':12,'国文院':17,'华师大厦':11,'教师教育学部':24,'异木棉':25,'白雪公主':26};
const namedFields={'情人桥':fieldViews.findIndex(p=>p.title==='情人桥桥面'),'东南门':fieldViews.findIndex(p=>p.title==='东南门'),'东北门':fieldViews.findIndex(p=>p.title==='东北门'),'南门':fieldViews.findIndex(p=>p.title==='南门'),'光电子':48,'南区田径场':fieldViews.findIndex(p=>p.title==='南区场内西看台'),'东十九 · 施工中':fieldViews.findIndex(p=>p.title.includes('东十九'))};
function nearestStop5(x,z){
  let d=Infinity,which=0;
  for(const p of stations){const q=(p.x-x)**2+(p.z-z)**2;if(q<d){d=q;which=p.i}}
  return which;
}
function mapPoint5(x,z,route,label){
  const note=$('mapNote');
  const explain=t=>{if(note){note.textContent=t;note.classList.add('issue')}};
  if(inside(x,z,works19)){explain('东十九施工中，可点围挡外的道路。');return}
  if(groundZone(x,z)===0){explain('这里在开放校区外，请点校内道路。');return}
  if(groundZone(x,z)===2&&blocked(x,z)){explain('水面不能落脚，请点桥面或岸边。');return}
  const origin=[x,z];let found=!blocked(x,z)&&!residenceGate.blocks(x,z);
  // Only correct short picking errors. Never jump to an unrelated station.
  for(let radius=.38;!found&&radius<=7.65;radius+=.38){
    for(let j=0;j<40;j++){
      const a=origin[0]+cos(j*TAU/40)*radius,b=origin[1]+sin(j*TAU/40)*radius;
      if(!blocked(a,b,.036)&&!residenceGate.blocks(a,b)&&!inside(a,b,works19)){x=a;z=b;found=true;break}
    }
  }
  if(!found){explain('此处是建筑或封闭区域，请点门口的道路或地名。');return}
  const name=label||'地图标记';
  if(route){if(!CampusNav.start(x,z,name))explain('未找到可达步道，请换到附近路口，或先降落。');return}
  const yaw=hero.yaw;
  travel(nearestStop5(x,z),false);
  Object.assign(hero,{x,z,yaw,eye:1.72,alt:0,tilt:0,fov:63});
  syncMotion();drawPlayer();
  const diff=hypot(origin[0]-x,origin[1]-z);
  toast(diff>.01?'已移到旁边 '+diff.toFixed(1)+' 米的空地':'已到达 · '+(label||districtName(x,z)));
}
const extraFrames5={
  153:[634.95,-287.51,633.78,-282.62,-.16],
  155:[657,-251,660,-268,.03],
  157:[688.5,-215.2,683.7,-224.6,.05],
  158:[796.1,-182.5,829,-168,.04],
  159:[822.4,-179.5,834.4,-176,.05],
  167:[811.68,-325.15,817.2,-326.5,.02],
  173:[637,-296,626,-277,.06],
  197:[116.35,-392.06,110,-423,.025],
  236:[480,-3,426,39,.04],
  245:[94,-483,42,-490,.045],
  261:[-133.45,-257.1,-139,-236,.185],
  270:[218,-318,230,-318,.09],
  287:[-143.5,-371,-143.5,-364,.38]
};
function nearestFrame(){
  let d=Infinity,which=0;
  fieldFrames.forEach(([,s,x,z],i)=>{const t=(x-hero.x)**2+(z-hero.z)**2;if(t<d){d=t;which=i}});
  return which;
}
const corrected6={45:'白边支路',46:'设备房双门',47:'涂鸦转角',48:'三教门前',51:'林下小径回望',52:'石阶与矮墙',53:'双门雨棚',
  155:'沁园东翼',157:'材料所斜向围挡',167:'水马路口',173:'沁园东侧红道',191:'石铭背面',197:'蓝棚东侧',
  199:'运动场侧北入口',212:'西六翼闸',213:'西六值班窗附近 · 推定',214:'西六楼梯 · 首跑近似',224:'球场旁宿舍 · 楼号待核',227:'马院连桥下',
  261:'紫荆西路望美术楼',264:'西六北侧',285:'材料所东侧门楼',286:'材料所东端回望'};

;

// Three.js r160 and camera-controls 2.8.5, MIT. See lib/*.txt.
const CampusControls = (() => {
'use strict';
const {Euler, EventDispatcher, Vector3} = THREE;
const _euler = new Euler( 0, 0, 0, 'YXZ' );
const _vector = new Vector3();

const _changeEvent = { type: 'change' };
const _lockEvent = { type: 'lock' };
const _unlockEvent = { type: 'unlock' };

const _PI_2 = Math.PI / 2;

class PointerLockControls extends EventDispatcher {

	constructor( camera, domElement ) {

		super();

		this.camera = camera;
		this.domElement = domElement;

		this.isLocked = false;

		// Set to constrain the pitch of the camera
		// Range is 0 to Math.PI radians
		this.minPolarAngle = 0; // radians
		this.maxPolarAngle = Math.PI; // radians

		this.pointerSpeed = 1.0;

		this._onMouseMove = onMouseMove.bind( this );
		this._onPointerlockChange = onPointerlockChange.bind( this );
		this._onPointerlockError = onPointerlockError.bind( this );

		this.connect();

	}

	connect() {

		this.domElement.ownerDocument.addEventListener( 'mousemove', this._onMouseMove );
		this.domElement.ownerDocument.addEventListener( 'pointerlockchange', this._onPointerlockChange );
		this.domElement.ownerDocument.addEventListener( 'pointerlockerror', this._onPointerlockError );

	}

	disconnect() {

		this.domElement.ownerDocument.removeEventListener( 'mousemove', this._onMouseMove );
		this.domElement.ownerDocument.removeEventListener( 'pointerlockchange', this._onPointerlockChange );
		this.domElement.ownerDocument.removeEventListener( 'pointerlockerror', this._onPointerlockError );

	}

	dispose() {

		this.disconnect();

	}

	getObject() { // retaining this method for backward compatibility

		return this.camera;

	}

	getDirection( v ) {

		return v.set( 0, 0, - 1 ).applyQuaternion( this.camera.quaternion );

	}

	moveForward( distance ) {

		// move forward parallel to the xz-plane
		// assumes camera.up is y-up

		const camera = this.camera;

		_vector.setFromMatrixColumn( camera.matrix, 0 );

		_vector.crossVectors( camera.up, _vector );

		camera.position.addScaledVector( _vector, distance );

	}

	moveRight( distance ) {

		const camera = this.camera;

		_vector.setFromMatrixColumn( camera.matrix, 0 );

		camera.position.addScaledVector( _vector, distance );

	}

	lock() {

		this.domElement.requestPointerLock();

	}

	unlock() {

		this.domElement.ownerDocument.exitPointerLock();

	}

}

// event listeners

function onMouseMove( event ) {

	if ( this.isLocked === false ) return;

	const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
	const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;

	const camera = this.camera;
	_euler.setFromQuaternion( camera.quaternion );

	_euler.y -= movementX * 0.002 * this.pointerSpeed;
	_euler.x -= movementY * 0.002 * this.pointerSpeed;

	_euler.x = Math.max( _PI_2 - this.maxPolarAngle, Math.min( _PI_2 - this.minPolarAngle, _euler.x ) );

	camera.quaternion.setFromEuler( _euler );

	this.dispatchEvent( _changeEvent );

}

function onPointerlockChange() {

	if ( this.domElement.ownerDocument.pointerLockElement === this.domElement ) {

		this.dispatchEvent( _lockEvent );

		this.isLocked = true;

	} else {

		this.dispatchEvent( _unlockEvent );

		this.isLocked = false;

	}

}

function onPointerlockError() {

	console.error( 'THREE.PointerLockControls: Unable to use Pointer Lock API' );

}

function smoothDamp(current, target, currentVelocityRef, smoothTime, maxSpeed = Infinity, deltaTime) {
    // Based on Game Programming Gems 4 Chapter 1.10
    smoothTime = Math.max(0.0001, smoothTime);
    const omega = 2 / smoothTime;
    const x = omega * deltaTime;
    const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    let change = current - target;
    const originalTo = target;
    // Clamp maximum speed
    const maxChange = maxSpeed * smoothTime;
    change = clamp(change, -maxChange, maxChange);
    target = current - change;
    const temp = (currentVelocityRef.value + omega * change) * deltaTime;
    currentVelocityRef.value = (currentVelocityRef.value - omega * temp) * exp;
    let output = target + (change + temp) * exp;
    // Prevent overshooting
    if (originalTo - current > 0.0 === output > originalTo) {
        output = originalTo;
        currentVelocityRef.value = (output - originalTo) / deltaTime;
    }
    return output;
}
// https://docs.unity3d.com/ScriptReference/Vector3.SmoothDamp.html
// https://github.com/Unity-Technologies/UnityCsReference/blob/a2bdfe9b3c4cd4476f44bf52f848063bfaf7b6b9/Runtime/Export/Math/Vector3.cs#L97
function smoothDampVec3(current, target, currentVelocityRef, smoothTime, maxSpeed = Infinity, deltaTime, out) {
    // Based on Game Programming Gems 4 Chapter 1.10
    smoothTime = Math.max(0.0001, smoothTime);
    const omega = 2 / smoothTime;
    const x = omega * deltaTime;
    const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    let targetX = target.x;
    let targetY = target.y;
    let targetZ = target.z;
    let changeX = current.x - targetX;
    let changeY = current.y - targetY;
    let changeZ = current.z - targetZ;
    const originalToX = targetX;
    const originalToY = targetY;
    const originalToZ = targetZ;
    // Clamp maximum speed
    const maxChange = maxSpeed * smoothTime;
    const maxChangeSq = maxChange * maxChange;
    const magnitudeSq = changeX * changeX + changeY * changeY + changeZ * changeZ;
    if (magnitudeSq > maxChangeSq) {
        const magnitude = Math.sqrt(magnitudeSq);
        changeX = changeX / magnitude * maxChange;
        changeY = changeY / magnitude * maxChange;
        changeZ = changeZ / magnitude * maxChange;
    }
    targetX = current.x - changeX;
    targetY = current.y - changeY;
    targetZ = current.z - changeZ;
    const tempX = (currentVelocityRef.x + omega * changeX) * deltaTime;
    const tempY = (currentVelocityRef.y + omega * changeY) * deltaTime;
    const tempZ = (currentVelocityRef.z + omega * changeZ) * deltaTime;
    currentVelocityRef.x = (currentVelocityRef.x - omega * tempX) * exp;
    currentVelocityRef.y = (currentVelocityRef.y - omega * tempY) * exp;
    currentVelocityRef.z = (currentVelocityRef.z - omega * tempZ) * exp;
    out.x = targetX + (changeX + tempX) * exp;
    out.y = targetY + (changeY + tempY) * exp;
    out.z = targetZ + (changeZ + tempZ) * exp;
    // Prevent overshooting
    const origMinusCurrentX = originalToX - current.x;
    const origMinusCurrentY = originalToY - current.y;
    const origMinusCurrentZ = originalToZ - current.z;
    const outMinusOrigX = out.x - originalToX;
    const outMinusOrigY = out.y - originalToY;
    const outMinusOrigZ = out.z - originalToZ;
    if (origMinusCurrentX * outMinusOrigX + origMinusCurrentY * outMinusOrigY + origMinusCurrentZ * outMinusOrigZ > 0) {
        out.x = originalToX;
        out.y = originalToY;
        out.z = originalToZ;
        currentVelocityRef.x = (out.x - originalToX) / deltaTime;
        currentVelocityRef.y = (out.y - originalToY) / deltaTime;
        currentVelocityRef.z = (out.z - originalToZ) / deltaTime;
    }
    return out;
}


return {PointerLockControls, smoothDamp, smoothDampVec3};
})();

