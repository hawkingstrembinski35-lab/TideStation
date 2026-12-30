// Local skinning space is the original 1586 × 992 painting. Coordinates remain
// in painting pixels regardless of monitor scale. Neighbouring weights overlap
// in the cloth and hair; the wing, free lock and tail have independent topology.
function tideRig(ink,plate) {
  'use strict';
  const {min,max}=Math, sat=v=>max(0,min(1,v));
  function smooth(v){v=sat(v);return v*v*(3-2*v)}
  function ramp(v,a,b){return smooth((v-a)/(b-a))}
  function surface(x,y,w,h) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.translate(-x,-y);
    return {canvas:c,g,x,y,w,h};
  }
  const base=surface(480,0,1106,992);
  base.g.drawImage(ink,480,0);
  function cut(layer,path,under,repair=path){
    const contour=new Path2D(path),g=layer.g;
    g.save();g.clip(contour);g.drawImage(ink,480,0);g.restore();
    const b=base.g;
    b.save();
    // The occlusion repair is restricted to the exposed side of each hinge.
    b.clip(new Path2D(under));
    b.clip(new Path2D(repair));
    b.drawImage(plate,977,278);
    b.restore();
    return layer;
  }
  const tail=cut(surface(1360,605,195,300),
    'M1377 656L1479 649Q1520 679 1529 725L1524 717Q1537 742 1540 779L1535 770Q1537 797 1529 821L1530 813Q1503 893 1431 900L1405 891L1409 871C1459 848 1473 778 1455 752Q1435 715 1382 709Z',
    'M1401 689H1550V887H1411Z');
  const wing=cut(surface(1300,301,280,349),
    'M1309 441 C1375 438 1413 373 1404 354 Q1387 341 1414 327 L1421 315 Q1424 328 1414 341 C1474 384 1516 448 1542 506 C1563 555 1583 626 1563 639 L1559 639 C1573 606 1525 528 1494 530 Q1473 530 1471 551 Q1469 569 1461 572 C1469 535 1437 492 1410 506 L1399 527 C1381 476 1344 475 1321 488Z',
    'M1401 311H1583V648H1454L1417 490Z',
    'M1391 326Q1408 330 1421 315L1416 340C1506 400 1583 555 1574 640L1548 642L1532 580L1492 541L1478 549L1465 579L1456 570L1447 532Q1439 506 1412 500L1390 492Z');
  // A separate lock in front of the sunset. The fringe roots stay stitched to
  // the head mesh; this portion is free to trail across the horizon.
  const curl=cut(surface(1008,288,115,176),
    'M1095 293 Q1076 330 1060 342 Q1039 375 1070 365 L1032 398 Q1022 438 1065 416 Q1033 450 1072 445 L1084 420 Q1052 406 1090 385 Q1108 350 1116 310Z',
    'M1014 314H1090L1080 371 1069 413 1073 451H1014Z');

  // Parts that meet along a seam keep their edge vertices welded to the torso.
  // The additional local bones below act on the interior of each transparent
  // patch only. These are also the editable masks shown in art/layers.html.
  const pieces=[];
  function part(name,rect,d,driver,centres){
    const layer=surface(...rect),g=layer.g;
    g.save();g.clip(new Path2D(d));g.drawImage(ink,480,0);g.restore();
    function bind(x,y,v){
      body(x,y,v);
      let u=0;
      for(const [cx,cy,rx,ry,a] of centres)
        u+=a*smooth(1-((x-cx)/rx)**2-((y-cy)/ry)**2);
      v[driver]+=u;v[driver+1]-=.36*u;
    }
    pieces.push({...layer,name,step:3,bind});
  }
  part('backHair',[1200,190,260,544],
    'M1250 200Q1294 235 1337 253Q1367 277 1322 294Q1415 296 1391 363L1342 428Q1328 455 1362 477Q1424 506 1403 552Q1474 576 1433 622L1372 657Q1399 716 1349 725L1267 669L1234 553Q1200 472 1217 424L1247 371L1225 300Z',
    10,[[1280,355,28,62,1.7],[1261,453,29,48,2.6],[1333,529,41,47,2.9],[1323,634,38,39,2.2]]);
  part('sideHair',[990,397,113,184],
    'M1088 402Q1060 444 1012 462Q983 490 1020 513Q1038 568 1072 541L1012 565L1073 578L1099 527L1073 473Z',
    8,[[1057,483,15,22,1.74],[1034,494,17,14,1.6]]);
  part('bangs',[1070,114,132,134],
    'M1119 119Q1154 130 1187 211L1161 203L1126 167L1139 228L1150 243L1118 236L1095 223L1075 246Q1076 152 1119 119Z',
    6,[[1115,206,12,25,1.22],[1097,199,8,17,.76]]);
  part('shoulder',[1120,300,121,162],
    'M1134 410Q1127 315 1164 308Q1203 298 1226 348Q1236 373 1196 454L1162 410L1145 423Z',
    0,[[1172,355,32,38,-.23]]);
  part('sleeve',[1096,413,198,296],
    'M1145 421L1181 448L1242 551L1289 691Q1268 669 1247 681L1201 658L1153 589L1100 567L1121 496Z',
    12,[[1170,527,30,41,1.5],[1210,579,15,31,1.04]]);
  part('ribbon',[1035,568,80,175],
    'M1092 574L1111 626L1091 668L1100 738L1047 736L1060 668L1039 641Z',
    14,[[1067,717,10,16,1.03],[1088,714,7,17,1.32]]);
  part('frontSkirt',[505,742,316,222],
    'M511 916Q601 874 700 747L802 760L727 806L751 922Q648 977 604 935L559 945Z',
    14,[[688,862,36,44,1.42],[608,909,41,23,1.54]]);
  part('backSkirt',[1200,718,386,274],
    'M1248 735L1350 738Q1393 762 1391 829L1416 901L1495 931L1586 923V992L1270 968L1210 915L1240 828Z',
    12,[[1346,854,31,64,1.64],[1311,929,51,23,1.6]]);

  // Rig channels: each pair is a signed XY delta for one unit of the driver.
  // Bind once. At run time these small, independent bone transforms are combined
  // by the vertex shader before rasterisation, without stretching the full still.
  function body(x,y,v){
    const bell=(cx,cy,rx,ry)=>{const d=((x-cx)/rx)**2+((y-cy)/ry)**2;return smooth(1-d)};
    const zone=(a,b,c,d,pad)=>ramp(x,a-pad,a)*ramp(x,c+pad,c)*ramp(y,b-pad,b)*ramp(y,d+pad,d);
    const head=zone(1064,92,1260,280,55)*ramp(y,27,75);
    const chest=bell(1151,378,149,188);
    const shoulder=bell(1178,338,105,119);
    const upper=bell(1187,390,202,289);
    const front=bell(1087,439,80,108);
    const far=bell(1300,440,142,270);
    // Translate the shoulder girdle on an inhale; attenuate toward elbow,
    // palm and seated pelvis. The face has one rigid parent up to the hairline.
    const breath=max(.98*head,2.65*chest,1.95*upper,1.4*far);
    v[0]=-.28*breath-.88*front;
    v[1]=-breath-.32*shoulder;
    // Small nod about the neck, not a face scale. Pin the collar and horn roots.
    v[2]=head*((y-290)*.036-1.55)-upper*.48;
    v[3]=head*(2.9-(x-1190)*.036)+upper*.92;
    // Bangs, the loose crown filament and the pair of face-framing locks.
    const fringe=bell(1121,211,35,40)*ramp(y,236,219);
    const sprout=bell(1136,78,55,36);
    const side=bell(1058,268,56,85);
    v[4]=1.85*fringe+5.6*sprout+3.45*side;v[5]=-.62*fringe-1.22*sprout+.9*side;
    const cascade=bell(1072,347,71,96);
    const lock=bell(1046,494,82,93);
    const loose=bell(1031,559,99,49);
    v[6]=3.25*cascade+5.8*lock+3.7*loose;
    v[7]=1.07*cascade-2*lock+.87*loose;
    const arc=bell(1330,260,83,85);
    const wave=bell(1324,360,98,125);
    const curlEnd=bell(1431,582,51,80);
    v[8]=6.9*arc+3.4*wave+4.1*curlEnd;
    v[9]=-2.45*arc+1.58*wave-2.9*curlEnd;
    const back1=bell(1275,455,72,124),back2=bell(1306,560,89,123);
    const back3=bell(1342,676,78,82);
    v[10]=3.36*back1+4.85*back2+5.14*back3;
    v[11]=-1.2*back1+1.68*back2-2.3*back3;
    // Pinned rosettes, loose bow ends and the two pearl tassels.
    const bow=bell(1183,533,86,94)*ramp(y,443,510);
    const ribbon=bell(1067,723,36,76)*ramp(y,649,718);
    const cuff=bell(1240,654,56,85);
    v[12]=4.86*bow+4.4*ribbon+3.72*cuff;
    v[13]=-1.76*bow+.44*ribbon-1.63*cuff;
    const hem=bell(631,903,133,61)*ramp(y,943,912)*ramp(x,541,613);
    const folds=bell(853,714,103,63)*ramp(y,758,720);
    const train=(bell(1397,911,177,82)+.57*bell(1327,813,93,94))*ramp(x,1218,1260);
    v[14]=3.43*hem+1.66*folds+4.34*train;
    v[15]=-2.3*hem-1.82*folds-3.08*train;
    // Local cheek and lip-corner anchors, independent of blink and gaze.
    v[22]=.96*bell(1159,274,9,7)-.3*bell(1142,282,6,5);
    v[23]=-1.85*bell(1159,274,10,8)-.62*bell(1142,282,6,5)+.54*bell(1151,279,7,5);
    // Protect the hand, foreground bench, vertical posts and floorboards.
    const pinned=max(ramp(x,1352,1400)*ramp(y,632,660)*ramp(y,905,875),
      ramp(x,1460,1490)*ramp(y,918,890),ramp(x,703,730)*ramp(x,1240,1210)*ramp(y,736,766));
    if(pinned>0)for(let i=0;i<v.length;i++)v[i]*=1-pinned;
  }
  function tailBone(x,y,v){
    // Anchor both the seat and the painted end; only the arc between them sways.
    const middle=ramp(y,696,777)*ramp(y,881,786)*ramp(x,1412,1455);
    v[18]=8.4*middle;v[19]=-1.92*middle;
  }
  function wingBone(x,y,v){
    body(x,y,v);
    const k=ramp(x,1352,1442);
    for(let i=0;i<16;i++)v[i]*=1-k;
    const f=ramp(x,1410,1512);
    v[16]=k*(y-448)*.035;v[17]=-k*(x-1365)*.033-4.6*f;
    v[8]+=k*1.34;v[9]-=k*2.05;
  }
  function curlBone(x,y,v){
    body(x,y,v);
    const f=ramp(y,315,418)*ramp(x,1087,1058);
    v[8]+=3.92*f;v[9]-=1.47*f;
  }
  return [
    {...base,name:'body',bind:body,step:5},
    {...tail,name:'tail',bind:tailBone,step:5},
    ...pieces,
    {...curl,name:'curl',bind:curlBone,step:3},
    {...wing,name:'wing',bind:wingBone,step:4}
  ];
}
