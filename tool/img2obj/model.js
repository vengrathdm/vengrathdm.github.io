import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const mount = document.querySelector('#viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#17211b');
const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 100);
camera.position.set(0.3, 2.6, 10.8);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('#fff0d6', '#29342d', 2.1));
const key = new THREE.DirectionalLight('#fff1db', 4.1); key.position.set(-3.8, 7, 5); scene.add(key);
const fill = new THREE.DirectionalLight('#a9c7bc', 2.2); fill.position.set(4, 3, -3); scene.add(fill);
const rim = new THREE.PointLight('#c7a263', 30, 8); rim.position.set(-3, 3.2, 1.5); scene.add(rim);

const mat = (color, roughness=.72, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const M = {
  skin:mat('#d98e70'), skinLight:mat('#e5a181'), skinShade:mat('#a75d50'), hair:mat('#d9b477',.62), hairLight:mat('#f0d39a',.58), hairShade:mat('#896344'),
  blouse:mat('#eee8dd',.88), blouseShade:mat('#c9c1b6'), teal:mat('#13352f',.75), tealLight:mat('#1d4b42',.7), cape:mat('#102a25',.88), capeCheck:mat('#41634a',.9),
  leather:mat('#50342e',.58), leatherLight:mat('#704a3b',.52), leatherDark:mat('#302321',.62), gold:mat('#c7a04e',.3,.72), goldDark:mat('#80632e',.38,.55), lens:mat('#102b28',.23,.25), glove:mat('#102824',.5), lip:mat('#873b40',.48), eye:mat('#382824',.45)
};
const figure = new THREE.Group(); scene.add(figure);
const smooth = (geo, material, parent=figure) => {const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
function ellipsoid(name, p, s, material, parent=figure){const m=smooth(new THREE.SphereGeometry(1,32,24),material,parent);m.name=name;m.position.set(...p);m.scale.set(...s);return m;}
function link(name,a,b,r1,r2,material,parent=figure,radial=18){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const mesh=smooth(new THREE.CylinderGeometry(r2,r1,d.length(),radial,1),material,parent);mesh.name=name;mesh.position.copy(A.add(B).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return mesh;}
function curve(name,pts,r,material,parent=figure,tubular=48){const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const mesh=smooth(new THREE.TubeGeometry(path,tubular,r,8,false),material,parent);mesh.name=name;return mesh;}
function panel(name,coords,z,depth,material,parent=figure,bevel=.045){const shape=new THREE.Shape();shape.moveTo(coords[0][0],coords[0][1]);for(let i=1;i<coords.length;i++)shape.lineTo(coords[i][0],coords[i][1]);shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:8});const m=smooth(g,material,parent);m.name=name;m.position.z=z;return m;}
function torus(name,p,R,r,material,rx=Math.PI/2){const m=smooth(new THREE.TorusGeometry(R,r,10,40),material);m.name=name;m.position.set(...p);m.rotation.x=rx;return m;}

// Cape: a broad split mantle, with a second dark lining that gives the silhouette depth.
panel('cape.outer.left',[[-.3,4.35],[-1.02,4.22],[-1.28,3.54],[-1.55,2.38],[-1.35,1.55],[-1.08,.72],[-1.18,.36],[-.92,.1],[-.75,.34],[-.82,.85],[-.71,1.48],[-.69,2.48],[-.56,3.52]],-.52,.18,M.cape);
panel('cape.outer.right',[[.31,4.36],[.95,4.18],[1.14,3.42],[1.34,2.58],[1.52,1.96],[1.19,1.46],[1.32,.93],[1.08,.55],[.98,.17],[.75,.03],[.72,.59],[.83,1.21],[.75,2.1],[.62,3.45]],-.5,.16,M.cape);
panel('cape.plaid.left',[[-.99,4.2],[-1.22,3.53],[-1.47,2.42],[-1.28,1.63],[-1.04,.8],[-1.13,.45],[-.95,.28],[-.88,.75],[-.94,1.45],[-.87,2.45],[-.74,3.52],[-.48,4.11]],-.71,.045,M.capeCheck);
panel('cape.plaid.right',[[.91,4.13],[1.08,3.42],[1.28,2.59],[1.43,1.98],[1.15,1.49],[1.26,.96],[1.03,.62],[.93,.31],[.82,.26],[.84,.85],[.95,1.45],[.86,2.17],[.7,3.5],[.48,4.1]],-.69,.04,M.capeCheck);
// Restrained crossed tartan threads on both visible outer cape panels.
for(let i=0;i<8;i++){const y=.68+i*.43;curve('cape.plaid.warp.left',[[-1.39,y],[-1.16,y+.12],[-.91,y+.14],[-.76,y+.2]],.012,M.goldDark);curve('cape.plaid.weft.left',[[-1.2,y-.12],[-1.1,y+.14],[-.96,y+.35],[-.84,y+.48]],.012,M.capeLight||M.capeCheck);curve('cape.plaid.warp.right',[[.86,y+.2],[1.02,y+.12],[1.22,y+.07],[1.38,y-.02]],.011,M.goldDark);}
curve('cape.left.gold.edge',[[-1.0,4.18],[-1.2,3.47],[-1.42,2.42],[-1.24,1.62],[-1.02,.82],[-1.1,.48],[-.94,.3]],.026,M.gold);
curve('cape.right.gold.edge',[[.94,4.13],[1.08,3.4],[1.28,2.58],[1.43,1.98],[1.16,1.48],[1.25,.98],[1.02,.61],[.92,.3]],.025,M.gold);

// Skirt and torso core, with the blouse built as overlapping soft volumes.
ellipsoid('skirt.full', [0,2.05,-.03],[.65,.98,.38],M.teal);
panel('skirt.left.front',[[-.58,2.82],[-.12,2.78],[-.08,1.64],[-.4,1.78],[-.62,2.02]],.43,.055,M.tealLight);
panel('skirt.right.front',[[.08,2.78],[.57,2.82],[.62,2.02],[.39,1.78],[.12,1.64]],.44,.055,M.teal);
curve('skirt.center pleat',[[0,2.75],[.01,2.2],[0,1.67]],.012,M.tealLight);
ellipsoid('waist blouse', [0,3.65,0],[.48,.78,.31],M.blouse);
ellipsoid('blouse shoulder left',[-.37,4.02,0],[.3,.32,.32],M.blouse);
ellipsoid('blouse shoulder right',[.37,4.02,0],[.3,.32,.32],M.blouse);
// Neck, collar, tie.
link('neck',[0,4.16,0],[0,4.6,0],.18,.16,M.skin);
panel('collar.left',[[-.25,4.28],[-.02,4.38],[.01,4.06],[-.2,4.12]],.32,.06,M.blouse);
panel('collar.right',[[.25,4.28],[.02,4.38],[-.01,4.06],[.2,4.12]],.32,.06,M.blouse);
panel('tie',[[-.1,4.18],[.1,4.18],[.14,3.84],[0,3.61],[-.14,3.84]],.4,.08,M.teal);
ellipsoid('tie knot',[0,4.2,.43],[.105,.12,.07],M.teal);

// Arms: far sleeve bends up to the gloved hand; near sleeve crosses toward the cuff.
link('left upper arm',[-.38,4.0,.03],[-.52,3.52,.14],.19,.17,M.blouse);
ellipsoid('left elbow',[-.52,3.5,.15],[.19,.2,.2],M.blouse);
link('left forearm',[-.52,3.5,.16],[-.05,3.82,.45],.145,.125,M.skinLight);
link('left rolled cuff',[-.47,3.48,.17],[-.38,3.67,.24],.2,.19,M.blouse);
ellipsoid('left hand',[-.03,3.84,.46],[.16,.19,.12],M.skinLight);
link('right upper sleeve',[.38,4.0,.02],[.52,3.48,.12],.19,.17,M.blouse);
ellipsoid('right elbow',[.53,3.48,.12],[.2,.22,.2],M.blouse);
link('right forearm',[.53,3.48,.15],[.45,4.04,.35],.14,.12,M.skinLight);
link('right rolled cuff',[.54,3.39,.16],[.52,3.61,.2],.2,.18,M.blouse);
ellipsoid('right hand',[.43,4.12,.4],[.16,.18,.12],M.skinLight);
// Glove and individual raised fingers form the distinctive gesture.
ellipsoid('gloved palm',[.57,4.48,.43],[.17,.23,.13],M.glove);
link('glove cuff',[.55,4.27,.42],[.58,4.38,.42],.15,.16,M.glove);
link('index finger',[.62,4.61,.44],[.67,4.98,.42],.055,.042,M.glove);
link('middle finger',[.51,4.62,.45],[.43,4.85,.44],.055,.05,M.glove);
link('ring finger',[.49,4.54,.46],[.39,4.68,.46],.05,.043,M.glove);
link('little finger',[.49,4.47,.47],[.42,4.54,.48],.045,.04,M.glove);
link('glove thumb',[.69,4.49,.47],[.76,4.65,.45],.06,.05,M.glove);

// Corset: shaped shell, center busk, seams and four brass lacing bars.
panel('corset shell',[[-.38,3.48],[-.45,3.11],[-.35,2.94],[-.18,2.91],[0,2.86],[.18,2.91],[.35,2.94],[.45,3.11],[.38,3.48],[.2,3.57],[0,3.53],[-.2,3.57]],.51,.13,M.leather);
curve('corset left seam',[[-.34,3.48],[-.29,3.25],[-.33,3.04],[-.18,2.95]],.014,M.leatherLight);
curve('corset right seam',[[.34,3.48],[.29,3.25],[.33,3.04],[.18,2.95]],.014,M.leatherLight);
for(let i=0;i<4;i++){const y=3.38-i*.13;curve(`corset lace ${i+1}`,[[-.15,y,.67],[0,y+.018,.68],[.15,y,.67]],.022,M.gold);}
for(const side of [-1,1]){torus('skirt chain ring',[side*.38,2.89,.57],.075,.017,M.gold);curve('suspended hip chain',[[side*.38,2.88,.6],[side*.48,2.57,.62],[side*.26,2.32,.63],[side*.15,2.39,.62]],.017,M.gold);link('hip strap',[side*.34,2.86,.55],[side*.57,2.5,.5],.045,.035,M.leatherLight);}

// Face and bobbed hair with side bun, long swept fringe, glasses and earrings.
ellipsoid('face',[0,4.93,.1],[.34,.48,.29],M.skinLight);
ellipsoid('jaw',[0,4.73,.14],[.27,.27,.25],M.skin);
ellipsoid('ear left',[-.34,4.9,.05],[.09,.14,.08],M.skinLight);
ellipsoid('ear right',[.34,4.9,.05],[.09,.14,.08],M.skinLight);
ellipsoid('hair bob',[0,5.19,-.015],[.4,.46,.34],M.hair);
ellipsoid('hair crown',[-.03,5.39,.03],[.39,.3,.34],M.hairLight);
ellipsoid('hair nape',[.06,4.94,-.08],[.38,.34,.28],M.hair);
ellipsoid('side bun',[-.49,4.74,-.08],[.27,.27,.27],M.hair);
for(let i=0;i<4;i++)curve('bun curl '+i,[[-.68,4.78+i*.035,.12],[-.53,4.62+i*.015,.16],[-.36,4.78-i*.03,.14]],.018,i%2?M.hairLight:M.hairShade,figure,24);
// Swept fringe as a sculpted golden lock crossing the upper forehead.
panel('swept fringe',[[-.35,5.36],[-.12,5.61],[.24,5.57],[.36,5.35],[.25,5.18],[.05,5.28],[-.2,5.16],[-.37,5.2]],.29,.1,M.hairLight);
curve('fringe strand one',[[-.26,5.49,.4],[-.05,5.56,.42],[.17,5.45,.42],[.3,5.25,.4]],.013,M.hair);
curve('fringe strand two',[[-.2,5.4,.41],[.01,5.46,.43],[.2,5.34,.42]],.012,M.hairShade);
for(const side of [-1,1]){
  const x=side*.16;ellipsoid('sunglasses lens',[x,5.02,.385],[.18,.15,.07],M.lens);
  torus('sunglasses rim',[x,5.02,.415],.16,.022,M.leatherDark,0);
  link('sunglasses arm',[side*.29,5.06,.35],[side*.43,5.11,.12],.022,.016,M.leatherDark);
  torus('earring drop',[side*.35,4.68,.13],.075,.018,M.gold,0);
  panel('earring stone',[[side*.38,4.79],[side*.31,4.79],[side*.31,4.62],[side*.38,4.62]],.2,.05,M.lip);
}
curve('nose bridge',[[0,5.02,.4],[.02,4.94,.44],[.07,4.91,.42]],.018,M.skin);
curve('upper lip',[[-.09,4.82,.39],[0,4.84,.4],[.09,4.82,.39]],.022,M.lip);
curve('lower lip',[[-.07,4.8,.4],[0,4.78,.41],[.07,4.8,.4]],.017,M.skinShade);

// Trouser legs, tall cuffed boots, heels and small brass buckle hardware.
link('left trouser',[-.28,1.74,0],[-.39,.72,.03],.25,.19,M.leatherDark);
link('right trouser',[.27,1.74,0],[.39,.72,.02],.25,.19,M.leatherDark);
ellipsoid('left knee',[-.34,1.47,.12],[.24,.22,.23],M.leatherDark);
ellipsoid('right knee',[.34,1.47,.12],[.24,.22,.23],M.leatherDark);
for(const [x,side] of [[-.4,'left'],[.4,'right']]){
  link(side+' boot shaft',[x,.93,.05],[x,.27,.12],.21,.17,M.leather);
  ellipsoid(side+' boot cuff',[x,.84,.06],[.25,.21,.23],M.leatherLight);
  ellipsoid(side+' boot foot',[x,.15,.25],[.22,.16,.42],M.leather);
  ellipsoid(side+' boot toe',[x,.12,.52],[.21,.13,.24],M.leather);
  link(side+' heel',[x,.05,.02],[x,.32,.02],.12,.105,M.leatherDark);
  curve(side+' ankle seam',[[x-.17,.42,.25],[x,.38,.32],[x+.17,.42,.25]],.013,M.leatherDark);
  for(let j=0;j<2;j++){
    const y=.65-j*.28;curve(side+' boot strap '+j,[[x-.19,y,.21],[x,y-.025,.29],[x+.19,y,.21]],.035,M.leatherDark);
    const bx=x+(x<0?-.2:.2);panel(side+' buckle '+j,[[bx-.055,y-.065],[bx+.055,y-.065],[bx+.055,y+.065],[bx-.055,y+.065]],.27,.035,M.gold,figure,.012);
    panel(side+' buckle inset '+j,[[bx-.031,y-.04],[bx+.031,y-.04],[bx+.031,y+.04],[bx-.031,y+.04]],.31,.02,M.leather,figure,0);
  }
}

// Blouse jewelry: chain, small brooch and sleeve bands.
for(let i=0;i<17;i++){const t=i/16;const x=-.27+t*.54;const y=4.02-.17*Math.sin(Math.PI*t);ellipsoid('necklace link',[x,y,.48],[.026,.035,.022],M.gold);}
ellipsoid('brooch',[-.24,4.2,.43],[.07,.07,.035],M.gold);
torus('upper sleeve band',[-.53,3.74,.19],.19,.025,M.gold,0);
for(let i=0;i<3;i++)torus('bracelet '+i,[.04+i*.06,3.82+i*.02,.54],.15,.022,M.gold,0);

// Ground shadow and a quiet studio plinth line.
const ground=smooth(new THREE.CircleGeometry(1.7,64),mat('#101713',.94));ground.rotation.x=-Math.PI/2;ground.position.y=-.015;ground.scale.set(1,.52,1);ground.receiveShadow=true;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-3;key.shadow.camera.right=3;key.shadow.camera.top=7;key.shadow.camera.bottom=-1;

const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,2.7,0);controls.enablePan=false;controls.minDistance=7.6;controls.maxDistance=14;controls.minPolarAngle=.38;controls.maxPolarAngle=2.15;controls.enableDamping=true;controls.dampingFactor=.065;
const initial={position:camera.position.clone(),target:controls.target.clone()};
function resize(){const w=mount.clientWidth,h=mount.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(mount);resize();
let auto=false;const turn=document.querySelector('#turn');turn.addEventListener('click',()=>{auto=!auto;turn.setAttribute('aria-pressed',String(auto));});
document.querySelector('#reset').addEventListener('click',()=>{camera.position.copy(initial.position);controls.target.copy(initial.target);figure.rotation.y=0;controls.update();});
renderer.setAnimationLoop(()=>{if(auto)figure.rotation.y+=.004;controls.update();renderer.render(scene,camera);});
