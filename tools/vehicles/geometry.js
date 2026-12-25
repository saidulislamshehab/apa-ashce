import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const rubber = '#22242a', chrome = '#b8c5ca', glass = '#365463', black = '#17252c';
const finish = new T.MeshStandardMaterial({vertexColors:true, roughness:0.48, metalness:0.19, side:T.DoubleSide});
const v = a => new T.Vector3(...a);

// Bake individual painted panels into one indexed surface per moving assembly.
export class Metalwork {
  parts = [];
  put(geometry, color, position=[0,0,0], rotation=[0,0,0]) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    geo.deleteAttribute('uv');
    geo.applyMatrix4(new T.Matrix4().compose(v(position), new T.Quaternion().setFromEuler(new T.Euler(...rotation)), new T.Vector3(1,1,1)));
    const c = new T.Color(color), count = geo.attributes.position.count;
    const colors = new Uint8Array(count*3);
    for(let i=0;i<count;i++) {
      const xyz=geo.attributes.position;
      const sky=color===glass ? Math.max(.45, .57+(xyz.getY(i)-.85)*.63+xyz.getZ(i)*.035) : 1;
      colors.set([c.r,c.g,c.b].map(channel=>Math.min(255,Math.round(channel*sky*255))),3*i);
    }
    geo.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
    this.parts.push(geo);
  }
  box(size, pos, color, rot) { this.put(new T.BoxGeometry(...size),color,pos,rot); }
  oval(size, pos, color) { this.put(new T.SphereGeometry(1,16,10).scale(...size),color,pos); }
  rod(a,b,r,color,r2=r,n=10) {
    const delta=v(b).sub(v(a)), g=new T.CylinderGeometry(r2,r,delta.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
    this.put(g,color,v(a).lerp(v(b),0.5).toArray());
  }
  face(a,b,c,d,color) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));
    g.computeVertexNormals(); this.put(g,color);
  }
  loft(rings,color) {
    for(let i=1;i<rings.length;i++) for(let j=0;j<rings[i].length;j++) {
      const k=(j+1)%rings[i].length;
      this.face(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j],color);
    }
    for(const end of [rings[0],rings.at(-1)]) for(let i=1;i<end.length-1;i++)
      this.face(end[0],end[i],end[i+1],end[0],color);
  }
  mesh(name) {
    const mesh=new T.Mesh(mergeVertices(mergeGeometries(this.parts)),finish);
    mesh.name=name; return mesh;
  }
}

export function wheels(group,{radius:r,track,axles,bicycle=false,three=false,sport=false,steel=false}) {
  const w=new Metalwork(), width=bicycle?.07:sport?.25:.21;
  // Lathed tyre cross-section, crowned tread and inset sidewalls around an open rim.
  const profile=[[.65,-.37],[.69,-.52],[.86,-.54],[.96,-.45],[1,-.26],[1,.26],[.96,.45],[.86,.54],[.69,.52],[.65,.37],[.65,-.37]];
  w.put(new T.LatheGeometry(profile.map(([rad,x])=>new T.Vector2((bicycle?.91+.09*rad:rad)*r,x*width)),32).rotateZ(Math.PI/2),rubber);
  const rim=bicycle?.93:sport?.74:.66;
  if(bicycle) {
    w.put(new T.TorusGeometry(r*.935,.07*r,6,32).rotateY(Math.PI/2),rubber);
  }
  for(const side of [-1,1]) {
    const x=side*width*.5;
    w.put(new T.TorusGeometry(r*rim,bicycle?.014:.022,6,32).rotateY(Math.PI/2),chrome,[x,0,0]);
    if(!bicycle) w.rod([-x*.7,0,0],[x*.7,0,0],r*.65,black,r*.65,24);
    if(!bicycle){
      w.put(new T.TorusGeometry(r*.85,.008,4,28).rotateY(Math.PI/2),'#393b3a',[side*width*.535,0,0]);
    }
    const spokes=bicycle?18:sport?7:9;
    for(let i=0;i<spokes;i++){
      const a=i*Math.PI*2/spokes;
      if(!steel) w.rod([x,Math.sin(a-.22)*r*.16,Math.cos(a-.22)*r*.16],[x*.86,Math.sin(a)*r*rim,Math.cos(a)*r*rim],bicycle?.006:.018,chrome,bicycle?.006:.029,5);
    }
    w.rod([0,0,0],[x*1.15,0,0],r*.17,chrome,r*.19,12);
    if(steel){
      w.rod([x*.9,0,0],[x,0,0],r*.64,'#848e91',r*.59,24);
      for(let i=0;i<8;i++){
        const a=Math.PI*i/4,y=Math.sin(a)*r*.47,z=Math.cos(a)*r*.47;
        w.rod([x,y,z],[x*1.025,y,z],r*.083,'#33383b',r*.08,8);
      }
      w.rod([x,0,0],[x*1.22,0,0],r*.33,chrome,r*.25,18);
    }
  }
  const template=w.mesh('wheel');
  axles.forEach((z,i)=>{
    for(const x of three && i===0?[0]:[-track,track]){
      const pivot=new T.Group(); pivot.name=(i===0?'steer_':'axle_')+(x<0?'L':x>0?'R':'C')+i;
      pivot.position.set(x,r,z);
      const tire=template.clone(); tire.name='tire_'+pivot.name; pivot.add(tire); group.add(pivot);
    }
  });
}

// Canvas lettering and hand-drawn panels get embedded in the GLB at export time.
export function panel(group,name,size,pos,rot,draw,width=256,height=96) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  draw(c.getContext('2d'),width,height);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(...size),new T.MeshStandardMaterial({map:tex,roughness:.62,side:T.DoubleSide}));
  m.name=name;m.position.set(...pos);m.rotation.set(...rot);group.add(m);return m;
}
export function sign(text,bg,fg,secondary='') {
  return (c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(4,4,w-8,h-8);
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+(secondary?h*.37:h*.66)+'px "Hind Siliguri"';
    c.fillText(text,w/2,h*(secondary?.30:.51),w*.92);
    if(secondary){c.font='bold '+h*.46+'px "Hind Siliguri"';c.fillText(secondary,w/2,h*.72,w*.92);}
  };
}
export function plate(group,z,y,code,commercial=false) {
  const face=sign('ঢাকা মেট্রো–'+code[0],commercial?'#18663e':'#eeefe4',commercial?'#fffbea':'#1e2729',code.slice(1));
  panel(group,'registration',[.52,.23],[0,y,z],[0,z<0?Math.PI:0,0],face);
}
export function folkArt(c,w,h) {
  c.fillStyle='#0c615b';c.fillRect(0,0,w,h);
  for(const [y,color] of [[0,'#ffac24'],[.07,'#fd5147'],[.88,'#f97d20'],[.95,'#ffdf63']]){
    c.fillStyle=color;c.fillRect(0,h*y,w,h*.055);
  }
  for(let i=0;i<5;i++){
    const x=(i+.5)*w/5,y=h*.48;
    c.save();c.translate(x,y);
    for(let j=0;j<8;j++){c.rotate(Math.PI/4);c.fillStyle=i%2?'#eb3e68':'#ffa229';c.beginPath();c.ellipse(0,-h*.2,h*.086,h*.16,0,0,Math.PI*2);c.fill();}
    c.fillStyle='#ffed98';c.beginPath();c.arc(0,0,h*.095,0,7);c.fill();c.restore();
  }
}

// Painted launch, river and sunrise panels on Dhaka-style rickshaw backs.
export function riverMural(c,w,h) {
  c.save();c.scale(w/400,h/140);
  c.fillStyle='#ffd575';c.fillRect(0,0,400,140);
  c.fillStyle='#e85e38';c.beginPath();c.arc(288,42,22,0,7);c.fill();
  function fill(color,points){c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();}
  fill('#397862',[[0,66],[38,41],[77,60],[118,27],[173,62],[230,43],[313,60],[355,33],[400,59],[400,110],[0,110]]);
  fill('#21a6ab',[[0,78],[99,62],[174,71],[243,59],[400,68],[400,140],[0,140]]);
  for(let i=0;i<26;i++){c.fillStyle=i%2?'#95d9be':'#188690';c.fillRect((i*83)%385,78+(i*17)%48,13+i%22,2);}
  fill('#5a303b',[[94,89],[112,97],[188,96],[215,84],[192,104],[119,105]]);
  fill('#fff2ad',[[152,37],[151,91],[112,87]]);fill('#d94c4f',[[156,43],[181,84],[156,89]]);
  c.fillStyle='#5c3c32';c.fillRect(152,34,2,61);
  c.strokeStyle='#fff1a4';c.lineWidth=4;c.strokeRect(6,6,388,128);c.strokeStyle='#c44158';c.lineWidth=7;c.strokeRect(2,2,396,136);
  c.restore();
}

