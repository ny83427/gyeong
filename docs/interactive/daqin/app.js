import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {SVGRenderer} from './vendor/SVGRenderer.js';
import {places} from './data.js';

const $=id=>document.getElementById(id),host=$('scene');
const scene=new THREE.Scene();scene.background=new THREE.Color('#cdd2bd');
const camera=new THREE.PerspectiveCamera(42,1,.1,500);camera.position.set(73,65,88);
let renderer,software=false;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;}catch{software=true;renderer=new SVGRenderer();renderer.setQuality('low');$('renderer-note').textContent='当前为兼容三维模式；支持WebGL的浏览器会显示更细致的光影。';}
host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','可旋转的大秦寺三维院落');
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.maxPolarAngle=Math.PI*.485;controls.minDistance=9;controls.maxDistance=180;controls.enableDamping=!software;controls.dampingFactor=.065;
const ambient=new THREE.AmbientLight(0xffffff,1.5);scene.add(ambient);
const sun=new THREE.DirectionalLight('#fff2d1',2.3);sun.position.set(-25,60,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:150});sun.shadow.bias=-.0005;scene.add(sun);
const roofParts=[],cutWalls=[],poiObjects=[],tags=[],activityGroups={morning:new THREE.Group(),day:new THREE.Group(),evening:new THREE.Group()};Object.values(activityGroups).forEach(g=>scene.add(g));
const mats={};const mat=(color)=>mats[color]||(mats[color]=new THREE.MeshLambertMaterial({color}));
const C={soil:'#b5ac8e',earth:'#c5b898',stone:'#b5b5a1',wall:'#ddd1ad',wood:'#76513a',dark:'#423c30',roof:'#59685e',edge:'#49594f',red:'#934d3b',gold:'#b99758',floor:'#d5c8a5'};
function box(w,h,d,x,y,z,color,parent=scene){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cyl(rt,rb,h,x,y,z,color,parent=scene,sides=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,sides),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function ball(r,x,y,z,color,parent=scene){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),mat(color));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
function rod(a,b,r,color,parent=scene){const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));const m=cyl(r,r,v.length(),...(new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5).toArray()),color,parent,6);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}
function hipRoof(w,d,x,y,z,parent=scene){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);const a=w/2+.8,b=d/2+.8,r=w*.31,h=Math.min(3.2,d*.3);const coords=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-r,h,0],[r,h,0]];const faces=[[0,5,1],[0,4,5],[1,5,2],[2,4,3],[2,5,4],[3,4,0]];faces.forEach((f,i)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(f.flatMap(n=>coords[n]),3));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat(i%2?C.roof:'#667365'));mesh.castShadow=true;g.add(mesh)});box(w+1.6,.28,d+1.6,0,-.08,0,C.edge,g);cyl(.17,.17,r*2,0,h+.12,0,C.edge,g).rotation.z=Math.PI/2;roofParts.push(g);return g;}
function room({x,z,w,d,h=4.1,divisions=2,front=true}){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(w+.7,.5,d+.7,0,.25,0,C.stone,g);box(w,.16,d,0,.59,0,C.floor,g);for(const sign of [-1,1]){box(w,.35,.2,0,4.5,sign*d/2,C.wood,g);box(.2,.35,d,sign*w/2,4.5,0,C.wood,g)}const back=box(w,h,.24,0,h/2+.65,-d/2,C.wall,g);cutWalls.push(back);for(const side of [-1,1]){const wall=box(.24,h,d,side*w/2,h/2+.65,0,C.wall,g);cutWalls.push(wall)}for(let n=0;n<=divisions;n++){const xx=-w/2+n*w/divisions;cyl(.13,.16,h,xx,h/2+.6,d/2-.25,C.red,g);cyl(.13,.16,h,xx,h/2+.6,-d/2+.25,C.red,g)}if(front){for(let n=0;n<divisions;n++){const xx=-w/2+(n+.5)*w/divisions;if(n!==Math.floor(divisions/2)){const panel=box(w/divisions-.3,h*.64,.16,xx,h*.32+.7,d/2-.2,C.wall,g);cutWalls.push(panel);const lattice=new THREE.Group();g.add(lattice);box(w/divisions-.7,.8,.2,xx,3.2,d/2-.08,C.dark,lattice);for(let j=-1;j<=1;j++)box(.065,.8,.23,xx+j*.35,3.2,d/2+.03,C.wood,lattice);cutWalls.push(lattice)}}}hipRoof(w,d,x,4.8,z);for(let n=0;n<2;n++)box(w*.5,.2,d*.09,0,.15+n*.15,d/2+.5+n*.4,C.stone,g);return g;}
function cross(x,y,z,s,parent=scene){box(.16*s,1.5*s,.14*s,x,y,z,C.wood,parent);box(.9*s,.16*s,.14*s,x,y+.25*s,z,C.wood,parent);}
function desk(x,z,w=2.7,d=1.1,parent=scene){box(w,.14,d,x,1.45,z,C.wood,parent);for(const a of [-1,1])for(const b of [-1,1])box(.1,1.1,.1,x+a*(w/2-.15),.88,z+b*(d/2-.12),C.wood,parent);box(.62,.04,.42,x-.4,1.55,z,'#e9ddbd',parent);cyl(.09,.1,.14,x+.7,1.58,z,'#35382d',parent);}
function stool(x,z,parent=scene){box(.75,.15,.65,x,.7,z,C.wood,parent);for(const a of [-1,1])box(.1,.6,.5,x+a*.22,.35,z,C.wood,parent);}
function jar(x,y,z,s=1,parent=scene){cyl(.24*s,.34*s,.65*s,x,y+.32*s,z,'#a67d55',parent);cyl(.19*s,.22*s,.13*s,x,y+.7*s,z,'#5f5744',parent);}
function lamp(x,y,z,parent=scene){cyl(.24,.12,.15,x,y,z,'#a28352',parent);ball(.085,x,y+.14,z,'#ffcc68',parent);}
function human(x,z,color='#e7e1cd',parent=scene,seated=false){const g=new THREE.Group();g.position.set(x,.65,z);parent.add(g);cyl(.25,.4,seated?.8:1.1,0,seated?.5:.8,0,color,g,6);ball(.25,0,seated?1.12:1.58,0,'#b99370',g);if(!seated){box(.15,.36,.2,-.13,.15,0,C.dark,g);box(.15,.36,.2,.13,.15,0,C.dark,g)}return g;}
function tree(x,z,s=1,type='green'){cyl(.24*s,.38*s,3*s,x,1.5*s,z,'#76634b');rod([x,2*s,z],[x-1*s,4*s,z],.14*s,'#76634b');for(const [dx,dy,dz,r]of [[0,5,0,2.1],[-1.4,4.4,.2,1.7],[1.3,4.5,.3,1.9],[0,4.1,1.5,1.5]])ball(r*s,x+dx*s,dy*s,z+dz*s,type==='jujube'?'#83915b':'#758c63');}
function poi(mesh,id){mesh.userData.place=id;poiObjects.push(mesh);}
// A compact courtyard compound, deliberately presented as a literary model.
box(82,1.1,91,0,-.7,0,'#8e9677').renderOrder=-1003;box(80,.35,89,0,0,0,C.soil).renderOrder=-1002;box(57,.12,58,0,.25,0,C.earth).renderOrder=-1001;
box(80,.07,9,0,.23,36,'#bfb396').renderOrder=-1000;for(let i=-4;i<=4;i++)box(7.6,.02,.045,i*9,.28,36,'#ac9e80').renderOrder=-999;
// Perimeter: north at negative Z; southern gate leaves the street accessible.
box(58,2.8,.6,0,1.7,-29,C.wall);box(.6,2.8,57,-29,1.7,-.5,C.wall);box(.6,2.8,57,29,1.7,-.5,C.wall);
for(const x of [-17,17]){const m=box(24,2.8,.6,x,1.7,28,C.wall);cutWalls.push(m);box(24,.22,.85,x,3.2,28,C.edge)}
box(58,.22,.85,0,3.2,-29,C.edge);box(.85,.22,57,-29,3.2,-.5,C.edge);box(.85,.22,57,29,3.2,-.5,C.edge);
// Main paths and hall platform.
box(4,.06,44,0,.4,5,'#c7c1a8').renderOrder=-998;box(50,.04,2.3,0,.4,5,'#c7c1a8').renderOrder=-998;box(49,.04,2.3,0,.4,-15,'#c7c1a8').renderOrder=-998;
const hall=room({x:0,z:-2,w:19,d:11,divisions:5,front:false});poi(hall,'hall');
box(4.4,.7,1.5,0,.98,-5,C.wood);box(4.6,.08,1.7,0,1.38,-5,'#e9e0c5');cross(0,3,-6.5,1.7);cyl(.4,.4,.1,-.9,1.5,-5,'#b8a470');cyl(.2,.2,.4,.9,1.6,-5,'#c2b58d');lamp(-1.6,1.52,-5);lamp(1.6,1.52,-5);
for(let row=0;row<3;row++)for(let col=0;col<5;col++)box(1.1,.04,.9,-6+col*3,.72,-2+row*1.9,'#b19e77');
// West study.
const study=room({x:-20,z:-3,w:9,d:12,divisions:3});poi(study,'study');desk(-20,-3,4,1.5);stool(-20,-1.5);stool(-20,-4.7);lamp(-18.6,1.7,-3);
for(const zz of [-7,-5,-3]){box(.85,2.5,1.6,-23.8,1.9,zz,C.wood);for(let y=1;y<3;y+=.6)for(let k=0;k<3;k++)cyl(.12,.12,.48,-23.25,y,zz-.5+k*.5,k%2?'#c8b184':'#d8c7a0').rotation.z=Math.PI/2;}
box(1.4,1.6,.15,-17.2,1.6,-7.6,C.dark);for(let n=0;n<4;n++)box(.7,.12,.12,-17.2,1+n*.24,-7.48,'#c6b68e');
// Eastern kitchen and shared table.
const kitchen=room({x:20,z:-3,w:9,d:12,divisions:3});poi(kitchen,'kitchen');
for(const zz of [-7,-4]){box(1.6,1.1,1.5,23,1.15,zz,'#988369');cyl(.65,.45,.6,23,1.9,zz,'#454b42');cyl(.54,.54,.03,23,2.22,zz,'#ccb88b');}
desk(19,-1,3,1.2);stool(19,.5);for(let i=0;i<3;i++)jar(17+i*.7,.7,-7,.7);for(let i=0;i<6;i++)rod([23.5,.8,1+i*.15],[25,.8,1+i*.15],.1,C.wood);
// Rear sleeping quarters: four rooms suggested rather than assigned to individuals.
const quarters=room({x:0,z:-23,w:20,d:8,divisions:4});poi(quarters,'quarters');
for(const xx of [-7.4,-2.5,2.5,7.4]){box(2.6,.45,4,xx,.95,-23,'#a8885e');box(2.45,.12,2.7,xx,1.25,-22.5,'#a4a98d');box(1.4,.22,.65,xx,1.4,-24.3,'#d4cbb3');box(1.4,.9,1.1,xx+1.2,1.1,-25.6,C.wood);}
for(const xx of [-5,0,5]){const m=box(.16,3.5,7.6,xx,2.35,-23,C.wall);cutWalls.push(m)}
// Small side lodgings and stores.
const guest=room({x:-21,z:-22,w:8,d:9,divisions:2});poi(guest,'yard');box(3,.35,4,-21,.85,-22,'#b59f7b');box(2.7,.12,2.8,-21,1.1,-21.6,'#b7b49a');
const store=room({x:21,z:-22,w:8,d:9,divisions:2});poi(store,'yard');for(let i=0;i<3;i++)jar(19.2+i*1.3,.65,-24,1.2);for(let i=0;i<3;i++)box(1.1,.8,1.3,19.3+i*1.3,1,-21,'#b7a77d');
// Back garden with a jujube tree and drying rail.
tree(11,-14,.83,'jujube');for(const xx of [-13,-7])cyl(.1,.1,2.8,xx,1.7,-16,C.wood);rod([-13,3,-16],[-7,3,-16],.04,C.wood);for(let i=0;i<3;i++)box(1.2,1.5,.025,-12+i*1.8,2.2,-16,'#d4cbb1');
// Medical rooms near the front court. Exact positions are a simulation choice.
const pharmacy=room({x:-20,z:13,w:9,d:9,divisions:3});poi(pharmacy,'pharmacy');
box(6.6,2.8,1.05,-20,2.05,9.5,C.wood);
for(let row=0;row<4;row++)for(let col=0;col<6;col++){
const xx=-22.75+col*1.1,yy=1.1+row*.62;
box(.97,.51,.1,xx,yy,10.08,(row+col)%2?'#9a7750':'#a6845b');
box(.38,.16,.02,xx,yy+.08,10.15,'#dfd1ad');
box(.15,.045,.07,xx,yy-.1,10.17,C.dark);
}
desk(-20,13.4,4.8,1.5);stool(-20,15);box(.7,.08,.5,-20,1.58,13.4,'#d9c99f');
// Small balance, bowls, medicine jars and bundles; no modern pharmacy symbol.
rod([-21.4,1.55,13.4],[-21.4,2.3,13.4],.04,C.dark);rod([-22,2.25,13.4],[-20.8,2.25,13.4],.035,C.dark);
for(const xx of [-22,-20.8]){rod([xx,2.25,13.4],[xx,1.9,13.4],.015,C.dark);cyl(.22,.1,.1,xx,1.87,13.4,'#a08b61');}
for(let i=0;i<3;i++)jar(-17.2,.65,10+i*1.1,.85);
box(1.5,.8,1,-22.8,1.05,15,C.wood);box(1.6,.08,1.1,-22.8,1.48,15,'#a6895f');
const clinic=room({x:20,z:14,w:9,d:9,divisions:3});poi(clinic,'clinic');
desk(18,15,2.5,1.4);stool(18,16.5);stool(18,13.3);
box(2.1,.6,4.3,22.5,.95,13.6,'#a78b63');box(1.95,.12,4.1,22.5,1.31,13.6,'#b6b99e');box(1.25,.19,.6,22.5,1.45,12,'#d9cfb5');
box(1.4,.8,1.1,16.6,1.05,10.7,C.wood);cyl(.48,.32,.23,16.6,1.58,10.7,'#afa78d');cyl(.39,.39,.02,16.6,1.71,10.7,'#788b81');
for(let i=0;i<3;i++)box(.4,.1,.65,20.5+i*.5,1.58,10.7,'#ddd5bd');box(2,.16,1.1,21.2,1.45,10.7,C.wood);jar(23.1,.65,10.4,.8);
// Front courtyard stele with a rounded crown and square base.
const stele=new THREE.Group();stele.position.set(0,.4,13);scene.add(stele);box(2.5,.55,1.7,0,.3,0,'#898b7b',stele);box(1.65,3.05,.42,0,2.05,0,'#5f6a62',stele);cyl(.82,.82,.42,0,3.52,0,'#5f6a62',stele,10).rotation.x=Math.PI/2;cross(0,3.5,.24,.4,stele);for(let c=0;c<7;c++)for(let r=0;r<11;r++)box(.035,.06,.015,-.57+c*.18,2.95-r*.19,.222,'#b9bbaa',stele);poi(stele,'stele');
// Southern gate: open doors, stone lamp support, no European tower or Buddhist icon.
const gate=new THREE.Group();scene.add(gate);for(const xx of [-3.7,3.7]){cyl(.24,.3,5.5,xx,3,28,C.red,gate);box(.22,3.8,1.6,xx+Math.sign(xx)*.45,2.2,27.2,C.wood,gate)}box(8,.7,.6,0,4.8,28,C.wood,gate);hipRoof(8,4,0,5.3,28);poi(gate,'gate');box(2.8,.7,.16,0,4.75,29.4,'#473e2e',gate);
// Actual lettering fixed to the south-facing plaque, not placeholder blocks.
const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=1024;plaqueCanvas.height=256;
const plaqueContext=plaqueCanvas.getContext('2d');plaqueContext.fillStyle='#29251b';plaqueContext.fillRect(0,0,1024,256);plaqueContext.textAlign='center';plaqueContext.textBaseline='middle';plaqueContext.font='bold 196px "Noto Serif CJK SC", "Songti SC", SimSun, serif';plaqueContext.fillStyle='#e3c078';plaqueContext.fillText('大秦寺',512,137,890);
const plaqueTexture=new THREE.CanvasTexture(plaqueCanvas);plaqueTexture.colorSpace=THREE.SRGBColorSpace;
const plaqueLettering=new THREE.Mesh(new THREE.PlaneGeometry(2.64,.62),new THREE.MeshBasicMaterial({map:plaqueTexture}));plaqueLettering.position.set(0,4.75,29.49);gate.add(plaqueLettering);plaqueLettering.userData.place='gate';
// SVG compatibility rendering cannot draw texture maps; project a real text label.
let plaqueFallback=null;if(software){plaqueLettering.visible=false;plaqueFallback=document.createElement('div');plaqueFallback.textContent='大秦寺';plaqueFallback.setAttribute('aria-label','正门匾额：大秦寺');plaqueFallback.style.cssText='position:absolute;left:0;top:0;transform-origin:0 50%;color:#e3c078;font:bold 24px/1 serif;white-space:nowrap;pointer-events:none;text-align:center;';host.append(plaqueFallback);}
box(.9,.8,.9,4.8,.8,29.2,C.stone);lamp(4.8,1.25,29.2);
tree(-11,23,1.15);cyl(.85,.85,.75,-14.5,.9,23,'#9a9c87');cyl(.6,.6,.04,-14.5,1.3,23,'#343f35');for(const xx of [-15.3,-13.7])cyl(.07,.07,1.9,xx,2,23,C.wood);rod([-15.3,2.9,23],[-13.7,2.9,23],.09,C.wood);jar(-13,.4,24,.8);const wellHit=box(2,1.7,2,-14.5,1.2,23,C.stone);wellHit.visible=false;poiObjects.push(Object.assign(wellHit,{userData:{place:'well'}}));
// Soup stall on the street, outside the gate (post-788 arrangement).
const soup=new THREE.Group();soup.position.set(-17,0,35);scene.add(soup);for(const xx of [-4,4])for(const zz of [-2,2])cyl(.09,.11,3,xx,1.8,zz,C.wood,soup);box(9,.13,5,0,3.4,0,'#a49672',soup);box(7,.6,1.2,0,1.2,.6,C.wood,soup);for(const xx of [-2,1.5]){cyl(.7,.45,.6,xx,1.8,.6,'#4d5145',soup);cyl(.6,.6,.04,xx,2.12,.6,'#c2ae7e',soup)}for(let i=0;i<5;i++)cyl(.14,.12,.12,-3+i*.5,1.6,1.1,'#d1c4a3',soup);poi(soup,'soup');
// Small contextual planting, without a monumental royal garden.
for(const [x,z]of [[-34,-25],[34,-15],[33,23],[-33,11]])tree(x,z,.7);
// Characters are anonymous silhouettes illustrating activities, not a dated group portrait.
for(let row=0;row<3;row++)for(let col=0;col<4;col++)human(-4.5+col*3,-1+row*1.8,col%2?'#d9d5be':'#dddccf',activityGroups.morning,true);human(0,-5,'#e7e6d5',activityGroups.morning);human(-2,7,'#bfc7ae',activityGroups.morning);human(3,23,'#89775a',activityGroups.morning);
human(-20,-1.5,'#d6d6c0',activityGroups.day,true);human(-20,-4.7,'#c5ccb7',activityGroups.day,true);human(21,-4,'#95836b',activityGroups.day);human(-18,34.5,'#c4b594',activityGroups.day);human(-15,37.5,'#87967d',activityGroups.day);human(-16.5,39,'#b49a7c',activityGroups.day);human(-13.5,21.5,'#9b9e80',activityGroups.day);human(10,-16,'#c2c4ac',activityGroups.day);human(0,-14,'#8e9984',activityGroups.day);
human(-20,15,'#bac2a7',activityGroups.day,true);human(18,13.3,'#d9d4bd',activityGroups.day,true);human(18,16.5,'#9eaa91',activityGroups.day,true);human(20.8,20.7,'#ad9b7c',activityGroups.day);
ball(.24,22.5,1.66,12.25,'#b99370',activityGroups.day);box(1,.3,2.6,22.5,1.61,13.95,'#c9c5ae',activityGroups.day);
human(4,29,'#9ba08d',activityGroups.evening,true);human(-20,-1.5,'#cdcdb4',activityGroups.evening,true);human(1,-21,'#c1c6b3',activityGroups.evening);
const glowLights=[];for(const [x,y,z]of [[4.8,1.7,29.2],[-18.6,2,-3],[0,3,-4]]){const l=new THREE.PointLight('#ffd28b',0,18,1.5);l.position.set(x,y,z);scene.add(l);glowLights.push(l)}

let selected='gate',roofsOff=false,labelsVisible=true,tween=null,tourTimer=null,tourIndex=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
for(const p of places){const b=document.createElement('button');b.textContent=p.name;b.dataset.id=p.id;b.onclick=()=>choose(p.id);$('place-nav').append(b);const tag=document.createElement('button');tag.className='tag';tag.textContent=p.name;tag.setAttribute('aria-label','查看'+p.name);tag.onclick=()=>choose(p.id);$('labels').append(tag);tags.push({p,el:tag});}
function stopTour(){clearInterval(tourTimer);tourTimer=null;$('tour').textContent='开始空间导览';}
function fly(pos,target){const start=camera.position.clone(),from=controls.target.clone();tween={start,from,end:new THREE.Vector3(...pos),to:new THREE.Vector3(...target),at:performance.now(),duration:reduced?1:1300};}
function setRoofs(off){roofsOff=off;roofParts.forEach(r=>r.visible=!off);cutWalls.forEach(m=>m.visible=!off);$('roof').textContent=off?'恢复屋顶':'揭去屋顶';$('roof').setAttribute('aria-pressed',off);dirty=true;}
function choose(id,{tour=false,inside=false}={}){if(!tour)stopTour();selected=id;const p=places.find(v=>v.id===id);document.querySelectorAll('#place-nav button').forEach(b=>b.classList.toggle('active',b.dataset.id===id));tags.forEach(t=>t.el.classList.toggle('active',t.p.id===id));$('detail').innerHTML=`<div class="kicker">${p.kind}</div><h2>${p.title}</h2><p class="lead">${p.desc}</p><h3>在这里的人</h3><div class="people">${p.people.map(v=>`<span>${v}</span>`).join('')}</div><h3>在这里做什么</h3><ul>${p.uses.map(v=>`<li>${v}</li>`).join('')}</ul><blockquote>${p.quote}</blockquote><div class="basis">${p.basis}</div><a class="chapter" href="https://ny83427.github.io/jing/${String(p.chapter).padStart(3,'0')}.html" target="_blank" rel="noopener">阅读第${p.chapter}章 ↗</a>${p.inside?'<button class="inside" id="inside">揭顶查看室内</button>':''}`;if(p.inside)$('inside').onclick=()=>{setRoofs(true);fly(p.inside,p.target)};if(inside&&p.inside){setRoofs(true);fly(p.inside,p.target)}else fly(p.camera,p.target);if(!tour&&innerWidth<700)$('detail').scrollIntoView({behavior:reduced?'instant':'smooth',block:'nearest'});dirty=true;}
function timeMode(mode){document.body.classList.toggle('evening',mode==='evening');document.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===mode));Object.entries(activityGroups).forEach(([key,g])=>g.visible=key===mode);scene.background.set(mode==='evening'?'#4e6158':'#cdd2bd');ambient.intensity=mode==='evening'?.5:.9;sun.intensity=mode==='evening'?.35:1.1;sun.color.set(mode==='evening'?'#c6c9c8':'#fff2d1');sun.position.set(mode==='morning'?-25:mode==='day'?15:-40,mode==='evening'?18:60,35);glowLights.forEach(l=>l.intensity=mode==='evening'?3:0);dirty=true;}
$('roof').onclick=()=>setRoofs(!roofsOff);$('label-toggle').onclick=()=>{labelsVisible=!labelsVisible;$('labels').hidden=!labelsVisible;$('label-toggle').setAttribute('aria-pressed',labelsVisible);};$('overview').onclick=()=>{stopTour();fly([73,65,88],[0,0,0]);};document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>timeMode(b.dataset.time));$('tour').onclick=()=>{if(tourTimer){stopTour();return}tourIndex=0;choose(places[0].id,{tour:true});$('tour').textContent='暂停导览';tourTimer=setInterval(()=>{tourIndex++;if(tourIndex>=places.length){stopTour();return}const p=places[tourIndex];choose(p.id,{tour:true,inside:!!p.inside});},6500)};
// Clicking buildings selects the same place as the labelled navigation.
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(poiObjects,true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.place)o=o.parent;if(o?.userData.place){choose(o.userData.place);break}}});
controls.addEventListener('start',()=>{tween=null;stopTour()});let dirty=true;controls.addEventListener('change',()=>dirty=true);
function resize(){const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);dirty=true;}new ResizeObserver(resize).observe(host);resize();
function updateLabels(){const r=host.getBoundingClientRect();const dist=camera.position.distanceTo(controls.target);for(const t of tags){const v=new THREE.Vector3(...t.p.pos).project(camera);const x=(v.x+1)*.5*r.width,y=(1-v.y)*.5*r.height;const hide=v.z>1||v.z< -1||x<0||x>r.width||y<0||y>r.height||(dist<24&&t.p.id!==selected);t.el.style.display=hide?'none':'block';t.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;}if(plaqueFallback){const a=new THREE.Vector3(-1.18,4.75,29.5).project(camera),b=new THREE.Vector3(1.18,4.75,29.5).project(camera);const x=(a.x+1)*r.width/2,y=(1-a.y)*r.height/2,dx=(b.x-a.x)*r.width/2,dy=(a.y-b.y)*r.height/2,w=Math.hypot(dx,dy);plaqueFallback.hidden=camera.position.z<29.5||a.z>1||a.z< -1||w<8;plaqueFallback.style.width=w+'px';plaqueFallback.style.fontSize=(w*.25)+'px';plaqueFallback.style.transform=`translate(${x}px,${y}px) rotate(${Math.atan2(dy,dx)}rad) translateY(-50%)`;}}
let previous=0;function animate(now){requestAnimationFrame(animate);if(software&&now-previous<70)return;previous=now;if(tween){const t=Math.min(1,(now-tween.at)/tween.duration),s=t*t*(3-2*t);camera.position.lerpVectors(tween.start,tween.end,s);controls.target.lerpVectors(tween.from,tween.to,s);dirty=true;if(t===1)tween=null;}controls.update();if(dirty||!software){renderer.render(scene,camera);updateLabels();dirty=false;}}
timeMode('morning');choose('gate',{tour:true});tween=null;camera.position.set(73,65,88);controls.target.set(0,0,0);$('status').hidden=true;requestAnimationFrame(animate);
// Keep large horizontal surfaces behind small furnishings in the SVG painter.
if(software)scene.traverse(o=>{if(o.isMesh&&o.geometry?.type==='BoxGeometry'){const p=o.geometry.parameters;if(p.height<=.55&&p.width>5&&p.depth>5&&o.renderOrder===0)o.renderOrder=-900;}});
// Dispose graphics if this document is navigated away from.
window.addEventListener('pagehide',()=>{stopTour();controls.dispose();renderer.dispose?.();});
