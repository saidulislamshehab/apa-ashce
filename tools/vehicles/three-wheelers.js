import * as T from 'three';
import {Metalwork,black,chrome,glass,rubber,wheels,plate,panel,sign,riverMural} from './geometry.js';

function bench(b,y,z,w,paint){
  b.oval([w,.095,.25],[0,y,z],paint);
  b.oval([w,.255,.09],[0,y+.18,z+.19],paint);
  for(const x of [-.35,0,.35]) b.rod([x,y+.07,z+.12],[x,y+.33,z+.13],.012,'#e7aa57');
}
export function cng(){
  const g=new T.Group(),b=new Metalwork(),paint='#178450',trim='#ffcd56';
  const ring=(z,w,low,high)=>[[-w*.85,low,z],[-w,low+.09,z],[-w,high-.07,z],[-w*.88,high,z],[w*.88,high,z],[w,high-.07,z],[w,low+.09,z],[w*.85,low,z]];
  // Rounded scooter nose narrows around a single fork and opens behind the windscreen.
  b.loft([ring(-1.20,.28,.66,.84),ring(-1.13,.49,.57,1.04),ring(-.88,.60,.40,1.12),ring(-.60,.65,.38,1.08)],paint);
  b.loft([ring(-.69,.65,.36,.51),ring(.58,.70,.34,.54),ring(1.20,.65,.39,.60)],paint);
  b.loft([ring(.54,.66,.42,1.02),ring(1.10,.69,.42,1.18),ring(1.30,.58,.51,1.13)],paint);
  // Black vinyl roof with rounded shoulders and a weather flap on the back.
  b.loft([ring(-.80,.49,1.72,1.78),ring(-.68,.66,1.67,1.88),ring(.85,.72,1.67,1.92),ring(1.21,.64,1.61,1.84),ring(1.29,.53,1.53,1.70)],'#303735');
  b.face([-.60,1.13,1.25],[.60,1.13,1.25],[.57,1.70,1.25],[-.57,1.70,1.25],'#333e38');
  panel(g,'rear_window',[.72,.23],[0,1.44,1.258],[0,0,0],sign('ঢাকা','#314b55','#ddd7b0'));
  b.face([-.56,1.06,-.94],[.56,1.06,-.94],[.50,1.72,-.75],[-.50,1.72,-.75],glass);
  for(const s of [-1,1]){
    b.face([s*.65,1.05,.81],[s*.61,1.10,1.24],[s*.64,1.78,1.17],[s*.70,1.77,.64],'#343e38');
    b.rod([s*.70,1.68,-.67],[s*.70,1.68,.89],.022,'#c4af78');
    b.rod([s*.56,1.04,-.95],[s*.51,1.74,-.76],.042,paint);
    b.rod([s*.66,.54,-.24],[s*.66,1.70,-.24],.027,chrome);
    b.rod([s*.69,.56,.94],[s*.65,1.72,1.12],.033,chrome);
    b.rod([s*.70,.75,-.19],[s*.70,.75,.90],.032,trim);
    for(let i=0;i<7;i++) b.rod([s*.70,.76,-.17+i*.15],[s*.70,1.4,-.17+i*.15],.009,chrome);
    for(let i=0;i<5;i++) b.rod([s*.70,.86+i*.115,-.18],[s*.70,.86+i*.115,.85],.009,chrome);
    b.rod([s*.49,1.15,-.90],[s*.70,1.34,-.91],.019,chrome);
    b.oval([.079,.085,.033],[s*.71,1.36,-.91],black);
    b.box([.10,.18,.044],[s*.51,.87,1.27],'#da3940');
    b.box([.10,.069,.045],[s*.51,.989,1.267],trim);
    b.rod([s*.11,.272,-1.15],[s*.14,.72,-.93],.036,chrome);
  }
  b.rod([-.53,1.065,-.954],[.53,1.065,-.954],.027,trim);
  b.rod([-.31,1.13,-.93],[.14,1.19,-.914],.015,black);
  b.rod([0,.89,-1.14],[0,.89,-1.238],.137,chrome,.134,20);
  b.rod([0,.89,-1.239],[0,.89,-1.249],.11,'#fff1c5',.11,20);
  b.oval([.153,.095,.32],[0,.555,-1.15],paint);
  for(const s of [-1,1]) b.oval([.068,.031,.031],[s*.35,.93,-1.16],'#ffaa37');
  bench(b,.78,.66,.56,'#953e35');bench(b,.70,-.30,.29,'#613c31');
  for(let i=0;i<4;i++) b.box([.41,.021,.025],[0,.52+i*.062,1.298],black);
  plate(g,1.309,.92,'থ১৩–৭৬৪৮',true);
  wheels(g,{radius:.27,track:.62,axles:[-1.15,.83],three:true,steel:true});g.add(b.mesh('coachwork'));return g;
}
export function rickshaw(){
  const g=new T.Group(),b=new Metalwork(),pink='#bc3449',green='#1d9380',gold='#ffbc45';
  const axle=.70,r=.394,front=-1.12;
  wheels(g,{radius:r,track:.62,axles:[front,axle],bicycle:true,three:true});
  const crank=[0,.39,-.38],saddle=[0,.99,-.34],head=[0,1.02,-.91];
  const link=(a,z,rad=.032,col=green)=>b.rod(a,z,rad,col,rad,8);
  link(crank,saddle);link(saddle,head);link(head,crank);link(crank,[0,.42,.72]);
  for(const s of [-1,1]){
    link([s*.053,r,front],head,.022,chrome);
    link(crank,[s*.53,r,axle]);link(saddle,[s*.53,r,axle]);
    link(head,[s*.27,1.15,-.84],.022,chrome);
    link([s*.27,1.15,-.84],[s*.29,1.15,-.73],.027,black);
  }
  b.oval([.135,.057,.19],[0,1.015,-.31],black);
  b.box([1.10,.10,1.08],[0,.71,.50],pink);
  bench(b,.95,.53,.54,'#bf363e');
  for(const s of [-1,1]){
    b.rod([s*.54,.79,.13],[s*.54,1.16,.30],.03,chrome);
    b.rod([s*.54,1.16,.30],[s*.54,1.16,.84],.035,chrome);
    // Curved rear mudguards follow the tyre.
    for(let i=0;i<10;i++){
      const pt=a=>[s*.62,r+Math.sin(a)*.45,axle+Math.cos(a)*.45];
      link(pt(.15+i*.28),pt(.15+(i+1)*.28),.046,gold);
    }
  }
  // Folding hood: transverse ribs fan from two hinges behind the passenger.
  const hingeY=1.05,hingeZ=.78,width=.65;
  const edges=[[.11,1.94],[.26,2.07],[.49,2.11],[.73,2.09],[.95,2.00],[1.11,1.86],[1.22,1.66],[1.26,1.43],[1.23,1.24]];
  for(let i=0;i<edges.length-1;i++){
    const [z1,y1]=edges[i],[z2,y2]=edges[i+1],col=[pink,'#ed9443','#23a89a','#daa537','#a43b68'][i%5];
    const a=[-width,y1-.14,z1],m=[0,y1,z1-.035],d=[width,y1-.14,z1];
    const aa=[-width,y2-.14,z2],mm=[0,y2,z2-.035],dd=[width,y2-.14,z2];
    b.face(a,m,mm,aa,col);b.face(m,d,dd,mm,col);
    link(a,m,.012,gold);link(m,d,.012,gold);
    for(const s of [-1,1]){
      const h=[s*.56,hingeY,hingeZ],e=[s*width,y1-.14,z1],f=[s*width,y2-.14,z2];
      b.face(h,e,f,h,col);link(h,e,.013,gold);
    }
  }
  for(let i=-5;i<=5;i++) b.oval([.061,.064,.024],[i*.116,1.89-Math.abs(i)*.021,.103],gold);
  b.box([1.18,.40,.085],[0,.92,1.04],green);
  panel(g,'painted_tail',[1.13,.34],[0,.93,1.09],[0,0,0],riverMural,384,128);
  // Twin flared booster nozzles and a small pressure cylinder under the painted tail.
  for(const s of [-1,1]){
    b.rod([s*.35,.55,.54],[s*.35,.55,1.19],.10,chrome,.14);
    b.rod([s*.35,.55,1.19],[s*.35,.55,1.24],.12,black,.116);
    b.rod([s*.35,.55,1.242],[s*.35,.55,1.25],.07,'#369bac');
  }
  b.oval([.33,.12,.12],[0,.57,.37],'#319dba');
  // Driver in a cotton shirt and checked lungi, seated with hands on the grips.
  b.oval([.157,.247,.124],[0,1.27,-.37],'#e1dbc3');
  b.oval([.15,.13,.17],[0,1.07,-.35],'#2d8780');
  b.oval([.108,.137,.112],[0,1.596,-.445],'#9e6848');
  b.oval([.11,.067,.11],[0,1.696,-.44],'#243137');
  for(const s of [-1,1]){
    link([s*.135,1.44,-.39],[s*.20,1.27,-.52],.061,'#e1dbc3');
    link([s*.20,1.27,-.52],[s*.275,1.16,-.76],.043,'#9e6848');
    link([s*.094,1.05,-.34],[s*.11,.77,-.55+s*.09],.083,'#2e8179');
    link([s*.11,.77,-.55+s*.09],[s*.12,.44+s*.11,-.37],.045,'#986345');
    b.box([.113,.042,.18],[s*.12,.415+s*.11,-.40],black);
  }
  b.oval([.041,.035,.041],[.21,1.18,-.85],gold);
  g.add(b.mesh('cycle_and_hood'));return g;
}

