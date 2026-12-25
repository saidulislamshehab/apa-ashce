import * as T from 'three';
import {Metalwork, black, chrome, rubber, glass, wheels, plate, panel, sign, folkArt, riverMural} from './geometry.js';
const ivory='#fff2c9', amber='#ff9827', red='#cc2534';

// Cross-sections follow the wheel openings, bumper taper and beltline of each body.
function shell(b,{w,l,axles,r,y,paint,nose=.07,base=.31}) {
  const arch=r+.055, zs=new Set([-l,-l+.09,-l+.2,l-.2,l-.09,l]);
  for(const axle of axles) for(let i=0;i<=12;i++) zs.add(axle+arch*Math.cos(i*Math.PI/12));
  const stations=[...zs].filter(z=>Math.abs(z)<=l).sort((a,b)=>a-b);
  const rings=stations.map(z=>{
    const edge=Math.max(0,(Math.abs(z)-l+.22)/.22);
    const top=y-(z<0?nose:.035)*Math.pow(Math.abs(z)/l,3);
    const half=w-.085*edge;
    let low=base;
    for(const axle of axles) if(Math.abs(z-axle)<=arch+.00001) low=Math.max(low,r+Math.sqrt(Math.max(0,arch**2-(z-axle)**2)));
    return [[-half+.09,low,z],[-half,low+.024,z],[-half,top-.074,z],[-half+.066,top,z],[-half*.73,top+.023,z],[half*.73,top+.023,z],[half-.066,top,z],[half,top-.074,z],[half,low+.024,z],[half-.09,low,z]];
  });
  b.loft(rings,paint);
  b.box([w*1.5,.14,l*1.88],[0,base+.045,0],rubber);
}

// A glazed cabin with sloped screens, painted window pillars, inset quarter lights and wipers.
function cabin(b,{w,y,h,front,rear,topFront,topRear,roof,paint,split=[.5],inset=.13}) {
  const corners=(width,level,f,r)=>[[-width,level,f],[width,level,f],[width,level,r],[-width,level,r]];
  const base=corners(w,y,front,rear),top=corners(w-inset,y+h,topFront,topRear);
  b.loft([base,top],glass);
  const lip=corners(w-inset+.026,y+h+.015,topFront-.035,topRear+.035);
  b.loft([lip,corners(w-inset-.015,y+h+.072,topFront,topRear)],roof);
  for(let i=0;i<4;i++) b.rod(base[i],top[i],.046,paint,.042,6);
  const lerp=T.MathUtils.lerp;
  const wind=(u,t)=>[u*lerp(w,w-inset,t),y+t*h,lerp(front,topFront,t)-.003];
  b.face(wind(-.88,.95),wind(.90,.95),wind(.90,.80),wind(-.88,.80),'#304955');
  for(const side of [-1,1]) {
    const windowPoint=(t,k)=>[side*(lerp(w,w-inset,k)+.004),y+h*k,lerp(lerp(front,rear,t),lerp(topFront,topRear,t),k)];
    for(const t of [.18,.71]) b.face(windowPoint(t,.10),windowPoint(t+.035,.10),windowPoint(t+.102,.88),windowPoint(t+.067,.88),'#42606d');
  }
  for(const s of [-1,1]){
    b.rod([s*w,y+.01,front],[s*w,y+.01,rear],.025,chrome);
    for(const t of split) b.rod([s*(w+.004),y,lerp(front,rear,t)],[s*(w-inset+.005),y+h,lerp(topFront,topRear,t)],.043,black,.045,6);
    b.rod([s*w,y+.08,front+.17],[s*(w+.11),y+.105,front+.10],.02,chrome);
    b.oval([.102,.065,.099],[s*(w+.13),y+.14,front+.1],black);
  }
  for(const s of [-1,1]){
    const z=lerp(front,topFront,.09)-.012;
    b.rod([s*w*.48,y+h*.09,z],[s*w*.48+.29,y+h*.135,lerp(front,topFront,.135)-.012],.012,black);
  }
}
function fascia(b,w,l,y,{round=false,deep=false}={}) {
  const z=-l-.016;
  b.box([w*1.83,.24,.045],[0,y,z],black);
  for(let i=0;i<4;i++) b.box([w*.85,.012,.025],[0,y-.079+i*.05,z-.03],chrome);
  for(const s of [-1,1]){
    if(round) for(const offset of [.56,.78]) {
      b.rod([s*w*offset,y,z],[s*w*offset,y,z-.04],.10,chrome);
      b.rod([s*w*offset,y,z-.04],[s*w*offset,y,z-.056],.079,ivory);
    } else {
      b.box([w*.42,.145,.053],[s*w*.70,y+.015,z-.02],ivory);
      b.box([.07,.14,.055],[s*w*.883,y+.015,z-.023],amber);
    }
    b.box([.42,.17,.055],[s*w*.67,y,l+.012],red);
    b.box([.098,.17,.06],[s*w*.84,y,l+.016],amber);
  }
  for(const s of [-1,1]){
    b.box([w*1.93,deep?.18:.115,.13],[0,y-.232,s*l],deep?black:chrome);
    b.box([w*1.77,.045,.04],[0,y-.23,s*(l+.068)],rubber);
  }
}
function doors(b,w,base,belt,ends,paint){
  for(const s of [-1,1]) for(const z of ends){
    b.rod([s*(w+.002),base,z+.018],[s*(w+.002),belt-.09,z],.008,paint,.008,4);
    b.box([.028,.034,.165],[s*w,belt-.115,z-.13],chrome);
  }
}
function spoiler(b,w,y,z,color) {
  for(const s of [-1,1]) b.box([.065,.19,.18],[s*w*.62,y-.10,z],black);
  b.box([w*2,.063,.28],[0,y,z],color,[-.08,0,0]);
}
export function motorCar(id) {
  const g=new T.Group(),b=new Metalwork();
  const sedan=id==='old_sedan', suv=id==='patrol_car',sport=id==='sports_car';
  const w=suv?1.01:sport?1:.94,l=suv?2.13:sport?2.08:2.04,r=suv?.40:sport?.338:.325;
  const axles=[-l*.637,l*.633],belt=suv?1.28:sport?.875:1.01;
  const paint=sedan?'#e9ad31':suv?'#243644':'#cd2638';
  shell(b,{w,l,axles,r,y:belt,paint,nose:sport?.13:.043,base:suv?.43:sport?.22:.31});
  if(sedan){
    cabin(b,{w:w-.055,y:belt,h:.535,front:-.94,rear:1.23,topFront:-.58,topRear:.84,roof:paint,paint,split:[.46,.82]});
    for(const s of [-1,1]){
      b.box([.025,.042,3.79],[s*w,.82,0],black);
      b.box([.028,.012,3.80],[s*w,.845,0],chrome);
      b.box([.15,.12,.14],[s*.65,.49,l+.009],rubber);
    }
    doors(b,w,.46,belt,[.07,1.0],'#996b23');
    b.box([.13,.12,.15],[-.76,.52,-l-.005],'#525659');
    fascia(b,w,l,.75,{round:true});
  } else if(sport){
    cabin(b,{w:.915,y:belt,h:.475,front:-1.03,rear:1.53,topFront:-.39,topRear:.64,roof:paint,paint,split:[.62],inset:.18});
    spoiler(b,1.0,1.16,1.76,black);
    for(const s of [-1,1]){
      b.box([.12,.115,1.76],[s*.96,.245,0],paint);
      b.box([.24,.065,.10],[s*.60,.74,l+.024],ivory);
      b.box([.24,.052,.39],[s*.55,.85,-1.32],black,[-.07,0,0]);
      b.rod([s*.65,.32,l-.09],[s*.65,.32,l+.09],.084,chrome);
    }
    doors(b,w,.38,belt,[.77],'#932638');
    for(const side of [-1,1]){
      const lamp=(x,y,z)=>[side*x,y,z];
      b.face(lamp(.44,.592,-l-.009),lamp(.84,.60,-l-.009),lamp(.89,.718,-l-.009),lamp(.53,.702,-l-.009),black);
      b.face(lamp(.49,.61,-l-.013),lamp(.82,.618,-l-.013),lamp(.855,.694,-l-.013),lamp(.56,.681,-l-.013),ivory);
      b.box([.48,.18,.04],[side*.63,.685,l+.006],'#38272f');
      for(const x of [.53,.72]){
        b.rod([side*x,.686,l+.027],[side*x,.686,l+.043],.075,'#e13243',.075,16);
        b.rod([side*x,.686,l+.044],[side*x,.686,l+.048],.034,'#ff6e59',.034,12);
      }
    }
    b.box([1.35,.14,.04],[0,.398,-l-.01],black);
    for(let j=-3;j<=3;j++) b.box([.022,.13,.043],[j*.18,.398,-l-.016],'#4a4b50');
    b.box([1.94,.05,.3],[0,.27,-1.97],black);
  } else {
    cabin(b,{w:.95,y:belt,h:.60,front:-1.13,rear:1.87,topFront:-.78,topRear:1.76,roof:paint,paint,split:[.34,.67]});
    for(const s of [-1,1]){
      b.rod([s*.68,2.03,-.58],[s*.68,2.03,1.54],.033,chrome);
      for(const z of [-.55,1.5]) b.box([.08,.10,.14],[s*.68,1.979,z],black);
      b.box([.13,.08,1.72],[s*1.002,.45,0],chrome);
      b.box([.025,.11,2.46],[s*1.014,1.015,.09],'#dddccf');
      b.box([.39,.133,.225],[s*.22,2.04,-.42],s<0?'#ed3046':'#398df4');
    }
    doors(b,w,.53,belt,[-.10,1.04],black);fascia(b,w,l,.96,{deep:true});
    for(const side of [-1,1]){
      panel(g,'patrol_mark',[.74,.17],[side*1.031,1.024,-.44],[0,side*Math.PI/2,0],sign('টহল বিভাগ','#dcdace','#263946'));
      b.rod([side*.39,.66,-l-.11],[side*.39,1.13,-l-.11],.045,black);
    }
    b.rod([-.45,1.08,-l-.11],[.45,1.08,-l-.11],.035,black);
    b.rod([0,1.14,l],[0,1.14,l+.14],.31,rubber,.31,24);
    b.rod([0,1.14,l+.13],[0,1.14,l+.155],.235,paint,.235,20);
  }
  plate(g,-l-.095,sedan?.52:suv?.725:.44,sedan?'গ১২–৪৫৭৬':suv?'ঘ১৮–৬৪১৫':'গ২৩–৭৮৩২');
  plate(g,l+.095,suv?.69:sedan?.55:.46,sedan?'গ১২–৪৫৭৬':suv?'ঘ১৮–৬৪১৫':'গ২৩–৭৮৩২');
  wheels(g,{radius:r,track:w-.09,axles,sport,steel:sedan});g.add(b.mesh('coachwork'));return g;
}
export function commercial(id){
  const g=new T.Group(),b=new Metalwork();
  const van=id==='microbus',truck=id==='local_truck';
  const w=truck?1.16:van?1.015:.88,l=truck?2.62:van?2.24:2.08,r=truck?.448:van?.35:.316;
  const axles=[-l*.65,l*.64],paint=van?'#ebe9dd':truck?'#edac29':'#1682bf',belt=truck?1.57:van?1.19:1.15;
  if(van){
    shell(b,{w,l,axles,r,y:belt,paint,nose:.05});
    cabin(b,{w:w-.035,y:belt,h:.82,front:-2.12,rear:2.15,topFront:-1.69,topRear:2.06,roof:paint,paint,split:[.265,.565,.80],inset:.073});
    for(const s of [-1,1]){
      b.box([.026,.096,4.05],[s*w,.91,.014],'#236962');
      b.box([.028,.025,4.05],[s*w,.83,.014],'#b28d45');
      b.box([.031,.028,1.42],[s*w,1.09,.98],black);
      b.box([.065,.055,3.1],[s*.66,2.12,.1],black);
    }
    doors(b,w,.49,belt,[-.87,.61],'#959991');
    spoiler(b,.86,2.13,1.99,paint);
  } else {
    const cabRear=truck?-.60:-.63, front=-l, depth=cabRear-front;
    const cab=new Metalwork();
    shell(cab,{w,l:depth/2,axles:[axles[0]-(cabRear+front)/2],r,y:belt,paint,nose:.05,base:truck?.56:.33});
    const cabMesh=cab.mesh('cab_panels');cabMesh.position.z=(cabRear+front)/2;
    g.add(cabMesh);
    cabin(b,{w:w-.05,y:belt,h:truck?.76:.69,front:front+.095,rear:cabRear-.015,topFront:front+.38,topRear:cabRear-.045,roof:paint,paint,split:[.80],inset:.055});
    const floor=truck?1.14:.84,bedFront=cabRear+.08,bedRear=l-.035,bedLen=bedRear-bedFront,mid=(bedFront+bedRear)/2;
    b.box([w*1.45,.18,l*1.9],[0,r+.085,0],black);
    b.box([w*2,.14,bedLen],[0,floor,mid],truck?'#315e50':'#738591');
    const wall=truck?.93:.38;
    for(const s of [-1,1]){
      b.box([.074,wall,bedLen],[s*(w-.04),floor+wall/2,mid],truck?'#0e7271':paint);
      b.box([.085,.052,bedLen],[s*(w-.04),floor+wall,mid],truck?'#ffc846':chrome);
      for(let i=0;i<6;i++){
        const z=bedFront+(i+.5)*bedLen/6;
        b.box([.07,wall+.055,.051],[s*w,floor+wall/2,z],truck?'#f6b633':'#69a8cb');
      }
      for(let j=1;j<4;j++) b.box([.018,.023,bedLen],[s*(w+.002),floor+wall*j/4,mid],truck?'#ef9756':'#4a93b6');
      b.box([.095,.37,.11],[s*(w-.15),r,axles[1]+r+.11],rubber);
      b.box([.18,.064,.62],[s*(w-.04),r+.08,cabRear-.32],chrome);
      b.box([.055,.045,.19],[s*w,belt-.16,cabRear-.24],black);
      if(truck) panel(g,'floral_side',[bedLen-.1,.37],[s*(w+.043),floor+wall*.61,mid],[0,s*Math.PI/2,0],folkArt,512,96);
    }
    b.box([w*1.93,wall,.075],[0,floor+wall/2,bedRear],truck?'#137476':paint);
    b.box([w*1.93,wall,.075],[0,floor+wall/2,bedFront],paint);
    for(let i=-3;i<=3;i++) b.box([.021,.012,bedLen-.08],[i*w*.22,floor+.077,mid],chrome);
    // High headboard and open steel stake extensions form the cargo silhouette.
    const railH=truck?2.58:1.95;
    for(const s of [-1,1]) b.rod([s*(w-.095),floor,bedFront],[s*(w-.095),railH,bedFront],.035,truck?'#d04946':chrome);
    for(let j=0;j<3;j++) b.rod([-w+.095,railH-j*.16,bedFront],[w-.095,railH-j*.16,bedFront],.026,truck?'#ebb345':chrome);
    if(truck){
      for(const s of [-1,1]){
        for(let i=0;i<5;i++) b.rod([s*w,2.04,bedFront+i*bedLen/4],[s*w,2.42,bedFront+i*bedLen/4],.028,'#ef743f');
        b.rod([s*w,2.42,bedFront],[s*w,2.42,bedRear],.035,'#ffc34d');
      }
      b.box([w*2,.22,.49],[0,2.49,-l+.55],'#195e62');
      panel(g,'crown',[w*1.94,.20],[0,2.49,-l+.296],[0,Math.PI,0],sign('দোয়া চাই','#07585c','#ffe197'));
      panel(g,'tail_mural',[w*1.88,.52],[0,floor+wall*.6,bedRear+.041],[0,0,0],riverMural,512,128);
    }
  }
  // Cargo tail lights sit below the loading deck, independently of the tall cab.
  fascia(b,w,l,van?.87:truck?1.17:.84,{deep:truck});
  if(truck) {
    const front=-l-.065;
    b.box([1.04,.39,.045],[0,1.25,front],'#205c5d');
    for(let j=0;j<5;j++) b.box([.94,.025,.025],[0,1.10+j*.069,front-.03],chrome);
    for(const side of [-1,1]){
      b.rod([side*.89,2.38,-l+.52],[side*.89,2.38,-l+.28],.072,chrome,.11);
      b.rod([side*.89,2.38,-l+.28],[side*.89,2.38,-l+.265],.094,black);
    }
  }
  const code=van?'চ১৬–৮৩৫২':truck?'ট১১–২৪৫৮':'ন১৪–৫৮৬২';
  plate(g,-l-.09,truck?.93:.62,code,true);plate(g,l+.09,truck?.88:.60,code,true);
  wheels(g,{radius:r,track:w-.09,axles,steel:!van});g.add(b.mesh('coachwork'));return g;
}

