(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('sceneCanvas');
  const ctx = canvas.getContext('2d');
  const slider = $('buildSlider');
  const viewer = $('viewer');
  const pitchIntro = $('pitchIntro');
  const storyPanel = $('storyPanel');
  const stageRail = $('stageRail');
  const resultPanel = $('resultPanel');
  let viewW = Math.max(1, canvas.clientWidth || 1);
  let viewH = Math.max(1, canvas.clientHeight || 1);

  const sourceDefinitions = {
    incident: {
      views:['assets/views/incident-photo-a.png','assets/views/incident-photo-b.png','assets/views/incident-photo-c.png'], total:1428,
      matches:[
        {name:'Window frame corner',a:[.442708,.312963],b:[.678125,.329630]},
        {name:'Laptop display corner',a:[.227083,.335185],b:[.437500,.318519]},
        {name:'White desk item',a:[.347917,.405556],b:[.488542,.377778]},
        {name:'Evidence marker numeral',a:[.495833,.611111],b:[.298958,.553704]},
        {name:'Chair star-hub center',a:[.628125,.524074],b:[.558333,.592593]}
      ]
    },
    industrial: {
      views:['assets/views/industrial-photo-a.png','assets/views/industrial-photo-b.png','assets/views/industrial-photo-c.png'], total:2036,
      matches:[
        {name:'Yellow valve hub',a:[.471875,.324074],b:[.495833,.322222]},
        {name:'Motor shell track',a:[.354907,.469100],b:[.339538,.465087]},
        {name:'Skid deck edge',a:[.470397,.669090],b:[.459789,.682770]},
        {name:'Upper flange bolt',a:[.657873,.261769],b:[.717197,.263632]},
        {name:'Riser base joint',a:[.609956,.566193],b:[.642595,.588230]},
        {name:'Gauge face center',a:[.648958,.309259],b:[.716667,.318519]}
      ]
    },
    construction: {
      views:['assets/views/construction-photo-a.png','assets/views/construction-photo-b.png','assets/views/construction-photo-c.png'], total:2684,
      matches:[
        {name:'B14 plate center',a:[.241273,.384060],b:[.300398,.398609]},
        {name:'Board stack top corner',a:[.379167,.666667],b:[.417708,.687037]},
        {name:'Round service riser crown',a:[.465625,.212963],b:[.469792,.242593]},
        {name:'HVAC seam joint',a:[.350631,.112189],b:[.393059,.164713]},
        {name:'Guardrail top corner',a:[.920833,.531481],b:[.920833,.542593]}
      ]
    },
    accident: {
      views:['assets/views/accident-photo-a.png','assets/views/accident-photo-b.png','assets/views/accident-photo-c.png'], total:1782,
      matches:[
        {name:'Roadside pole cap',a:[.080208,.033333],b:[.540625,.037037]},
        {name:'Roadside sign center',a:[.080208,.118519],b:[.535417,.109259]},
        {name:'Rear-window center',a:[.750000,.494444],b:[.218750,.503704]},
        {name:'Rear license plate',a:[.827083,.605556],b:[.078125,.701852]},
        {name:'Rear-end contact center',a:[.475000,.509259],b:[.500000,.518519]}
      ]
    }
  };
  const sourceSheets = Object.fromEntries(Object.entries(sourceDefinitions).map(([id,definition])=>[
    id,
    definition.views.map(src=>{const image=new Image();image.src=src;image.addEventListener('load',()=>render());return image;})
  ]));

  const STORY_DURATION = 45;
  const STAGE_WINDOWS = [[0,7],[7,14],[14,21],[21,31],[31,39],[39,45]];
  const sessionColors = ['#4cd9ec','#9f8cff','#f7bd62'];
  const matchColors = ['#ff746d','#42ddb4','#f6bd4f','#6db8ff','#b58cff','#ff9f5a'];

  const genericPaths = [
    [[-4.7,1.55,3.4],[-3.5,1.55,2.8],[-2.1,1.52,2.1],[-.8,1.5,1.5],[.5,1.52,1.2]],
    [[4.45,1.6,3.15],[3.5,1.58,1.9],[3.1,1.55,.4],[2.5,1.55,-1.0],[1.25,1.52,-2.1],[-.3,1.5,-2.75],[-1.8,1.52,-2.35]],
    [[-4.0,1.35,-1.9],[-2.8,1.25,-1.3],[-1.6,1.2,-.65],[-.4,1.18,-.1],[.7,1.15,.2],[1.75,1.2,-.05]]
  ];

  // These paths terminate close to the calibrated A/B/C capture poses used by
  // tools/consistent-captures.js. They are deliberately scenario-specific so
  // the recovered-camera stage describes the same world shown in the sources.
  const capturePaths = {
    incident: [
      [[-5.15,2.0,6.0],[-4.92,1.92,5.15],[-4.55,1.82,4.15],[-3.92,1.68,3.05],[-3.15,1.55,2.25]],
      [[5.0,1.82,5.75],[4.72,1.76,4.9],[4.28,1.68,3.9],[3.68,1.58,2.85],[2.9,1.48,1.95]],
      [[.2,4.85,6.7],[.15,4.35,5.8],[.08,3.78,4.8],[0,3.18,3.75],[-.08,2.72,2.75]]
    ],
    industrial: [
      [[-6.15,2.35,5.8],[-5.35,2.2,4.8],[-4.35,2.0,3.7],[-3.1,1.8,2.65],[-1.9,1.62,1.85]],
      [[5.9,2.05,5.45],[5.2,1.96,4.45],[4.25,1.84,3.35],[3.05,1.7,2.3],[1.95,1.58,1.5]],
      [[-.8,5.4,7.35],[-.65,4.75,6.15],[-.35,4.1,4.95],[.05,3.5,3.75],[.45,3.0,2.65]]
    ],
    construction: [
      [[-6.45,2.25,6.9],[-5.72,2.18,5.72],[-4.75,2.08,4.45],[-3.58,1.92,3.25],[-2.25,1.78,2.15]],
      [[5.95,1.92,6.55],[5.28,1.88,5.38],[4.35,1.82,4.18],[3.18,1.7,3.02],[1.9,1.6,2.0]],
      [[.3,5.8,7.7],[.24,5.2,6.4],[.12,4.55,5.12],[-.05,3.92,3.82],[-.15,3.38,2.62]]
    ],
    accident: [
      [[-6.3,2.5,7.0],[-5.4,2.28,5.8],[-4.25,2.05,4.55],[-3.05,1.82,3.25],[-2.0,1.58,2.1]],
      [[6.0,2.25,6.35],[5.2,2.1,5.25],[4.15,1.94,4.1],[3.0,1.76,2.95],[1.95,1.6,1.9]],
      [[.15,6.65,8.7],[.12,5.9,7.3],[.08,5.15,5.9],[.04,4.42,4.45],[0,3.78,3.05]]
    ]
  };

  const scenarios = {
    incident: {
      icon:'⌖', accent:'#43e2b1', name:'Staged office incident', shortName:'incident', project:'Staged office incident / Case 04',
      tag:'STAGED SCENE · NO REAL EVIDENCE', disclaimer:'Staged scene · No real evidence',
      introTitle:'Office incident documentation',
      value:'Preserve a measurable, remotely reviewable record before a scene changes.',
      sessions:[['Responder doorway sweep',62],['Investigator evidence walk',78],['Supervisor perimeter pass',46]],
      health:[['Registration','0.61 px'],['Scale check','±1.8 cm'],['Weak coverage','Window recess']],
      pipeline:['186 / 5,420 frames retained','1,428 shared landmarks','3 paths aligned','2.7M source points','96% visible-area coverage','6 observations linked'],
      labels:[
        {name:'Window lower corner',position:[1.34,1.47,-4.18],confidence:.97},
        {name:'Evidence marker 03',position:[-1.5,.25,1.25],confidence:.96},
        {name:'Open cabinet drawer',position:[3.55,1.1,-2.39],confidence:.93},
        {name:'Overturned chair hub',position:[1.31,.16,.22],confidence:.92}
      ],
      measurements:[
        {a:[1.45,1.43,-4.18],b:[4.05,1.43,-4.18],label:'2.60 m glazed opening'},
        {a:[-3.525,.86,-1.71],b:[-.675,.86,-1.71],label:'2.85 m desk width'}
      ],
      paths:capturePaths.incident,
      story:[
        ['01 · CAPTURE','Three independent accounts. One scene.','Timestamped phone passes arrive from different entrances and viewing heights.','INPUT','3 independent passes'],
        ['02 · SELECT + MATCH','Useful frames and evidence anchors are isolated.','Blur falls away while window, cabinet, chair, and floor landmarks connect across videos.','MATCHED','186 keyframes · 1,428 anchors'],
        ['03 · RECOVER','Every operator route is reconstructed.','Camera frustums retrace the doorway, evidence, and perimeter passes while blind spots remain visible.','REGISTRATION','3 paths · 0.61 px residual'],
        ['04 · FUSE','Separate fragments lock into one measurable room.','Misaligned partial point clouds rotate, translate, and snap together around their shared landmarks.','OUTPUT','2.7M points · 96% coverage'],
        ['05 · DOCUMENT','Observations become measurable and traceable.','Window geometry, the marker, overturned chair, and open drawer link back to supporting source frames.','TRACEABILITY','6 source-linked observations'],
        ['06 · REVIEW','Preserve the scene before it changes.','A remote reviewer can inspect, measure, and verify what was directly observed without inventing unseen evidence.','VALUE','Fewer repeat site visits']
      ],
      result:{kicker:'SOURCE-LINKED OBSERVATION',title:'Room geometry and evidence context',description:'The window opening and visible staged objects are measured and linked to supporting frames from all three capture passes.',metrics:[['OPENING','2.60 m'],['CONFIDENCE','97%'],['SOURCES','3 passes']],action:'Open observation'},
      resultInspector:['SELECTED OBSERVATION','Evidence marker 03','Seen in 3 sessions · confidence 96%']
    },
    industrial: {
      icon:'⚙', accent:'#4cd9ec', name:'Industrial pump inspection', shortName:'inspection', project:'Pump skid inspection / Asset P-204',
      tag:'SIMULATED ASSET WALKDOWN', disclaimer:'Synthetic asset · Geometry demonstration',
      introTitle:'Industrial condition inspection',
      value:'Turn routine phone walkdowns into a measurable asset record and maintenance brief.',
      sessions:[['North catwalk walkdown',84],['Pump-side close inspection',101],['Mezzanine overview pass',56]],
      health:[['Registration','0.74 px'],['Asset coverage','92%'],['Weak coverage','Rear coupling']],
      pipeline:['241 / 6,110 frames retained','2,036 flange + edge matches','3 paths aligned','3.1M source points','92% line-of-sight coverage','8 asset tags linked'],
      labels:[
        {name:'Discharge elbow joint',position:[2.35,2.87,-.57],confidence:.94},
        {name:'Pump casing crown',position:[-.65,1.82,-.25],confidence:.95},
        {name:'Gauge PG-204',position:[2.35,2.20,.02],confidence:.97},
        {name:'Isolation valve handle',position:[-.15,2.06,-1.3],confidence:.93}
      ],
      measurements:[
        {a:[2.06,1.65,-.57],b:[2.64,1.65,-.57],label:'Ø 580 mm discharge'},
        {a:[-3,.48,1.05],b:[3,.48,1.05],label:'6.00 m skid length'}
      ],
      paths:capturePaths.industrial,
      story:[
        ['01 · WALKDOWN','Routine phone walkdowns enter the workspace.','Three operators capture the pump skid from catwalk, pump-side, and mezzanine views.','INPUT','3 operator walkdowns'],
        ['02 · RECOGNIZE','Assets persist across every viewpoint.','Gauge, flange, valve, casing, and pipe-edge landmarks survive exposure and angle changes.','MATCHED','241 keyframes · 2,036 matches'],
        ['03 · LOCATE','The complete inspection route is recovered.','Camera paths orbit the skid and expose strong overlap plus the rear-coupling blind spot.','REGISTRATION','3 paths · 92% line of sight'],
        ['04 · RECONSTRUCT','Pipework, pump, motor, and skid become measurable.','Colored fragments align at shared casing edges and flanges before dense equipment geometry resolves.','OUTPUT','3.1M source points'],
        ['05 · INSPECT','Visible equipment geometry is reviewed in context.','The discharge, pump casing, gauge, valve, and skid dimensions receive source-aware annotations.','FINDINGS','4 asset regions documented'],
        ['06 · PLAN','A source-backed maintenance brief is ready.','Teams can review the asset remotely and plan work before a shutdown or repeat walkdown.','VALUE','3 shared source views']
      ],
      result:{kicker:'SOURCE-LINKED ASSET REVIEW',title:'Discharge elbow documented',description:'The elbow location and visible surface variation are linked to the strongest source views without assigning an unsupported defect class.',metrics:[['LOCATION','E-04'],['CONFIDENCE','94%'],['STATUS','Visual review']],action:'Open asset view'},
      resultInspector:['SELECTED ASSET','Discharge elbow E-04','Observed in 3 sessions · confidence 92%']
    },
    construction: {
      icon:'▥', accent:'#f7bd62', name:'Construction progress', shortName:'progress', project:'Level 04 progress / Zone B',
      tag:'SIMULATED SITE CAPTURE', disclaimer:'Synthetic site · Illustrative progress',
      introTitle:'Construction progress verification',
      value:'Give owners and contractors a verifiable, remotely shareable record of installed progress.',
      sessions:[['Perimeter progress walk',73],['Interior corridor pass',91],['Elevated services sweep',68]],
      health:[['Registration','0.83 px'],['Scene footprint','154 m²'],['Weak coverage','Far framing bay']],
      pipeline:['232 / 7,080 frames retained','2,684 structural matches','3 paths aligned','4.2M source points','95% corridor coverage','4 visible systems linked'],
      labels:[
        {name:'Zone B14 marker',position:[-1.48,1.72,1.77],confidence:.98},
        {name:'Partition framing',position:[.45,1.35,-.35],confidence:.94},
        {name:'HVAC main',position:[0,2.93,-1.55],confidence:.97},
        {name:'Board stack',position:[-3.15,.25,2.55],confidence:.95}
      ],
      measurements:[
        {a:[-.8,.08,-.28],b:[1.0,.08,-.28],label:'1.80 m framed opening'},
        {a:[-3.9,2.93,-1.55],b:[3.9,2.93,-1.55],label:'7.80 m HVAC span'}
      ],
      paths:capturePaths.construction,
      story:[
        ['01 · CAPTURE','Today’s site is captured by ordinary crews.','Perimeter, corridor, and elevated-service passes cover structure from complementary heights.','INPUT','154 m² modeled footprint'],
        ['02 · STABILIZE','Shaky footage becomes a reliable keyframe set.','Stable views of columns, slab edges, framing, and hangers establish cross-video anchors.','MATCHED','232 keyframes · 2,684 matches'],
        ['03 · REGISTER','All crews share one site coordinate system.','Recovered paths reveal corridor coverage and where the far framing bay needs another capture pass.','REGISTRATION','95% corridor coverage'],
        ['04 · BUILD','The digital site assembles in construction order.','Columns rise first, then partitions and overhead services as partial fragments align and densify.','OUTPUT','4.2M source points'],
        ['05 · VERIFY','Installed elements become directly reviewable.','The B14 column, exposed studs, stacked boards, and overhead services receive measured callouts.','PROGRESS','4 visible systems linked'],
        ['06 · SHARE','A dated progress record is ready for stakeholders.','Element pins, dimensions, and source frames support remote review without inventing plan deviations.','VALUE','4 installed elements linked']
      ],
      result:{kicker:'SOURCE-LINKED PROGRESS RECORD',title:'B14 framing and services documented',description:'The zone marker, framing, board stack, and overhead HVAC run are traceable to the clearest supporting views.',metrics:[['OPENING','1.80 m'],['ZONE','B-14'],['STATUS','Documented']],action:'Open progress view'},
      resultInspector:['SELECTED ELEMENT','Zone B14 framing','3 supporting views · confidence 98%']
    },
    accident: {
      icon:'◇', accent:'#ff7d76', name:'Vehicle claim documentation', shortName:'claim', project:'Vehicle claim / Roadway capture',
      tag:'SIMULATED CLAIM SCENE', disclaimer:'Synthetic collision · No injured people',
      introTitle:'Vehicle and roadway documentation',
      value:'Create consistent, measurable claim documentation from ordinary customer or adjuster video.',
      sessions:[['Vehicle A walkaround',76],['Vehicle B walkaround',82],['Roadway evidence sweep',56]],
      health:[['Registration','0.69 px'],['Exterior coverage','94%'],['Weak coverage','Vehicle B underside']],
      pipeline:['214 / 5,930 frames retained','1,782 vehicle + road matches','3 paths aligned','3.5M source points','94% exterior coverage','4 visible regions linked'],
      labels:[
        {name:'Invariant rear-end contact',position:[.1,.58,.585],confidence:.97},
        {name:'Sedan crumpled hood',position:[.13,.84,.78],confidence:.95},
        {name:'SUV rear panel',position:[0,.82,.58],confidence:.94},
        {name:'Roadside sign reference',position:[-3.8,3.85,-5.35],confidence:.98}
      ],
      measurements:[
        {a:[-.96,.58,.575],b:[.96,.58,.575],label:'1.92 m SUV body width'},
        {a:[-.71,.50,2.65],b:[1.07,.50,2.65],label:'1.78 m sedan body width'}
      ],
      paths:capturePaths.accident,
      story:[
        ['01 · DOCUMENT','Separate phone videos capture one shared incident.','Two vehicle walkarounds and one roadway sweep record damage plus fixed scene references.','INPUT','3 independent recordings'],
        ['02 · FILTER + MATCH','Stable evidence frames survive blur and reflections.','The fixed sign, rooflines, lamp clusters, and contact-region edges connect across feeds.','MATCHED','214 keyframes · 1,782 matches'],
        ['03 · ALIGN','Vehicles and roadway share one coordinate system.','Recovered paths orbit both vehicles while preserving their inline rear-end relationship.','REGISTRATION','3 paths · 0.69 px residual'],
        ['04 · RECONSTRUCT','The road and inline vehicles resolve in 3D.','Misaligned fragments snap to the fixed pole and invariant body features before dense geometry grows.','OUTPUT','3.5M source points'],
        ['05 · MEASURE','Visible damage and vehicle geometry become reviewable.','The rear-end contact, both vehicle widths, and visible deformation regions receive source-linked annotations.','EVIDENCE','4 visible regions linked'],
        ['06 · ASSESS','A consistent remote claim package is assembled.','An adjuster can inspect visible damage and measurements without confusing estimates with direct observations.','VALUE','94% exterior coverage']
      ],
      result:{kicker:'SOURCE-LINKED DAMAGE REVIEW',title:'Rear-end contact and vehicle geometry',description:'The inline vehicle positions, visible deformation, and measured body widths are linked to the clearest supporting frames.',metrics:[['CONTACT','Rear-end'],['VEHICLES','2'],['COVERAGE','94%']],action:'Open claim view'},
      resultInspector:['SELECTED DAMAGE','SUV rear contact region','3 supporting views · confidence 97%']
    }
  };

  const state = {
    scenarioId:'incident', azimuth:-.68, elevation:.46, distance:13.4,
    progress:1, meshAlpha:.26, fragmentAlignment:1, mode:'combined',
    showPaths:true, showLabels:true, denseGrid:false, sessions:[true,true,true],
    dragging:false,lastX:0,lastY:0,storyActive:false,storyPlaying:false,
    storyTime:0,storyStage:-1,phaseLocal:0,lastFrame:0,storyRaf:null,
    manualCamera:false,resultClosed:false
  };

  let points=[];
  let lineSegments=[];
  let solidBoxes=[];
  let solidCylinders=[];
  let solidTubes=[];
  let solidLofts=[];

  function scenario(){ return scenarios[state.scenarioId]; }
  function rand(seed){const x=Math.sin(seed*999.31+78.233)*43758.5453;return x-Math.floor(x);}
  function clamp(value,min=0,max=1){return Math.max(min,Math.min(max,value));}
  function ease(t){t=clamp(t);return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}
  function normalize(v){const length=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/length,v[1]/length,v[2]/length];}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}

  function pointMask(x,z,seed){
    let mask=0;
    if(z>-.4||x<-1.3||rand(seed+2)>.72)mask|=1;
    if(x>-.8||z<.8||rand(seed+4)>.65)mask|=2;
    if(Math.abs(x)<2.8||z<.15||rand(seed+7)>.78)mask|=4;
    return mask||2;
  }

  function addPoint(x,y,z,color,seed,confidence=.88){
    const mask=pointMask(x,z,seed);
    const possible=[0,1,2].filter(index=>mask&(1<<index));
    const source=possible[Math.floor(rand(seed+13)*possible.length)]??1;
    points.push({x,y,z,color,seed:rand(seed),mask,source,confidence:clamp(confidence+(rand(seed+9)-.5)*.16,.2,1)});
  }

  function rotateXZ(x,z,rotation){return[x*Math.cos(rotation)-z*Math.sin(rotation),x*Math.sin(rotation)+z*Math.cos(rotation)];}

  function rotateXYZ(x,y,z,rotation=0){
    if(!Array.isArray(rotation)){const[rx,rz]=rotateXZ(x,z,rotation||0);return[rx,y,rz];}
    const[angleX=0,angleY=0,angleZ=0]=rotation;
    const cosX=Math.cos(angleX),sinX=Math.sin(angleX),cosY=Math.cos(angleY),sinY=Math.sin(angleY),cosZ=Math.cos(angleZ),sinZ=Math.sin(angleZ);
    return[
      cosY*cosZ*x-cosY*sinZ*y+sinY*z,
      (cosX*sinZ+sinX*cosZ*sinY)*x+(cosX*cosZ-sinX*sinZ*sinY)*y-sinX*cosY*z,
      (sinX*sinZ-cosX*cosZ*sinY)*x+(sinX*cosZ+cosX*sinZ*sinY)*y+cosX*cosY*z
    ];
  }

  function transformedPoint(origin,local,rotation){
    const rotated=rotateXYZ(local[0],local[1],local[2],rotation);
    return[origin[0]+rotated[0],origin[1]+rotated[1],origin[2]+rotated[2]];
  }

  function scatterBox(cx,cy,cz,sx,sy,sz,count,color,seed,rotation=0,solid=true){
    for(let i=0;i<count;i++){
      const face=i%6,u=rand(seed+i*2.17)-.5,v=rand(seed+i*3.73)-.5;
      let x=0,y=0,z=0;
      if(face===0||face===1){x=(face?1:-1)*sx/2;y=u*sy;z=v*sz;}
      if(face===2||face===3){x=u*sx;y=(face===3?1:-1)*sy/2;z=v*sz;}
      if(face===4||face===5){x=u*sx;y=v*sy;z=(face===5?1:-1)*sz/2;}
      const[rx,ry,rz]=rotateXYZ(x,y,z,rotation);
      addPoint(cx+rx,cy+ry,cz+rz,color,seed+i,.92);
    }
    if(solid)solidBoxes.push({cx,cy,cz,sx,sy,sz,color,rotation});
  }

  function scatterFloor(width,depth,count,color,seed,y=0){
    for(let i=0;i<count;i++)addPoint((rand(seed+i*2.1)-.5)*width,y+(rand(seed+i*7)-.5)*.018,(rand(seed+i*3.4)-.5)*depth,color,seed+i,.91);
    solidBoxes.push({cx:0,cy:y-.035,cz:0,sx:width,sy:.07,sz:depth,color,rotation:0});
  }

  function scatterWallZ(width,height,z,count,color,seed){
    for(let i=0;i<count;i++)addPoint((rand(seed+i*2.4)-.5)*width,rand(seed+i*3.2)*height,z+(rand(seed+i*5)-.5)*.018,color,seed+i,.76);
  }
  function scatterWallX(depth,height,x,count,color,seed){
    for(let i=0;i<count;i++)addPoint(x+(rand(seed+i*5)-.5)*.018,rand(seed+i*3.2)*height,(rand(seed+i*2.4)-.5)*depth,color,seed+i,.8);
  }

  function scatterCylinder(cx,cy,cz,radius,length,count,color,seed,axis='y',solid=false){
    for(let i=0;i<count;i++){
      const angle=rand(seed+i*2.9)*Math.PI*2;
      const along=(rand(seed+i*4.1)-.5)*length;
      const cap=i%7===0;
      const radial=cap?Math.sqrt(rand(seed+i*8.3))*radius:radius;
      let x,y,z;
      if(axis==='x'){x=cx+(cap?(i%2?.5:-.5)*length:along);y=cy+Math.cos(angle)*radial;z=cz+Math.sin(angle)*radial;}
      else if(axis==='z'){x=cx+Math.cos(angle)*radial;y=cy+Math.sin(angle)*radial;z=cz+(cap?(i%2?.5:-.5)*length:along);}
      else{x=cx+Math.cos(angle)*radial;y=cy+(cap?(i%2?.5:-.5)*length:along);z=cz+Math.sin(angle)*radial;}
      addPoint(x,y,z,color,seed+i,.9);
    }
    if(solid)solidCylinders.push({cx,cy,cz,radius,length,color,axis});
  }

  function tubeFrame(a,b){
    const direction=normalize([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),reference=Math.abs(direction[1])<.86?[0,1,0]:[1,0,0];
    const side=normalize(cross(direction,reference)),up=normalize(cross(direction,side));
    return{direction,side,up};
  }

  function scatterTube(a,b,radius,count,color,seed,solid=true){
    const frame=tubeFrame(a,b);
    for(let i=0;i<count;i++){
      const angle=rand(seed+i*2.93)*Math.PI*2,cap=i%8===0,t=cap?(i%2):rand(seed+i*4.31),radial=cap?Math.sqrt(rand(seed+i*7.17))*radius:radius;
      addPoint(
        a[0]+(b[0]-a[0])*t+frame.side[0]*Math.cos(angle)*radial+frame.up[0]*Math.sin(angle)*radial,
        a[1]+(b[1]-a[1])*t+frame.side[1]*Math.cos(angle)*radial+frame.up[1]*Math.sin(angle)*radial,
        a[2]+(b[2]-a[2])*t+frame.side[2]*Math.cos(angle)*radial+frame.up[2]*Math.sin(angle)*radial,
        color,seed+i,.93
      );
    }
    if(solid)solidTubes.push({a:[...a],b:[...b],radius,color});
  }

  function scatterSphere(cx,cy,cz,radius,count,color,seed){
    for(let i=0;i<count;i++){
      const y=rand(seed+i*2.41)*2-1,angle=rand(seed+i*4.73)*Math.PI*2,ring=Math.sqrt(Math.max(0,1-y*y));
      addPoint(cx+Math.cos(angle)*ring*radius,cy+y*radius,cz+Math.sin(angle)*ring*radius,color,seed+i,.94);
    }
  }

  function signedPower(value,power){return Math.sign(value)*Math.pow(Math.abs(value),power);}

  function loftRingPoint(station,angle,roundness,radial=1){
    return[
      signedPower(Math.cos(angle),roundness)*station.rx*radial,
      station.cy+signedPower(Math.sin(angle),roundness)*station.ry*radial,
      station.z
    ];
  }

  function scatterLoft(cx,cz,stations,count,color,seed,roundness=.72,solid=true){
    for(let i=0;i<count;i++){
      const cap=i%10===0,angle=rand(seed+i*2.67)*Math.PI*2;
      let station,radial=1;
      if(cap){station=stations[Math.floor(i/10)%2?stations.length-1:0];radial=Math.sqrt(rand(seed+i*8.31));}
      else{
        const segment=Math.min(stations.length-2,Math.floor(rand(seed+i*5.11)*(stations.length-1))),t=rand(seed+i*7.37),a=stations[segment],b=stations[segment+1];
        station={z:a.z+(b.z-a.z)*t,rx:a.rx+(b.rx-a.rx)*t,cy:a.cy+(b.cy-a.cy)*t,ry:a.ry+(b.ry-a.ry)*t};
      }
      const p=loftRingPoint(station,angle,roundness,radial);addPoint(cx+p[0],p[1],cz+p[2],color,seed+i,.94);
    }
    if(solid)solidLofts.push({cx,cz,stations:stations.map(station=>({...station})),color,roundness});
  }

  function scatterTorusQuarter(cx,cy,cz,majorRadius,tubeRadius,count,color,seed){
    for(let i=0;i<count;i++){
      const sweep=rand(seed+i*2.71)*Math.PI/2,around=rand(seed+i*4.13)*Math.PI*2;
      const ring=majorRadius+tubeRadius*Math.cos(around);
      const x=cx+tubeRadius*Math.sin(around);
      const y=cy+Math.sin(sweep)*ring;
      const z=cz-Math.cos(sweep)*ring;
      addPoint(x,y,z,color,seed+i,.9);
    }
  }

  function addRoom(seed=10,width=10,depth=8){
    scatterFloor(width,depth,5200,'#63756d',seed);
    scatterWallZ(width,3.2,-depth/2,2500,'#84918b',seed+2000);
    scatterWallX(depth,3.2,-width/2,1500,'#75867f',seed+4000);
    scatterWallX(depth,3.2,width/2,1500,'#75867f',seed+6000);
  }

  function buildIncident(){
    scatterFloor(11,9,4400,'#595d58',100);
    scatterBox(0,1.75,-4.45,11,3.5,.16,2500,'#aaa99f',900,0,true);
    scatterBox(-5.42,1.75,0,.16,3.5,9,1500,'#9b9b93',3500,0,true);
    scatterBox(5.42,1.75,0,.16,3.5,9,1500,'#9b9b93',5100,0,true);

    // Window and frame: identical dimensions and placement to the capture scene.
    scatterBox(2.75,2.18,-4.34,2.6,1.45,.04,520,'#83aeb0',6800,0,false);
    scatterBox(2.75,2.93,-4.28,2.88,.09,.13,260,'#65706c',7400,0,true);
    scatterBox(2.75,1.43,-4.28,2.88,.09,.13,260,'#65706c',7700,0,true);
    scatterBox(1.31,2.18,-4.28,.09,1.58,.13,260,'#65706c',8000,0,true);
    scatterBox(4.19,2.18,-4.28,.09,1.58,.13,260,'#65706c',8300,0,true);

    // Desk at (-2.1, 0, -2.3).
    scatterBox(-2.1,.83,-2.3,2.85,.15,1.18,920,'#765039',8700,0,true);
    scatterBox(-3.3,.4,-2.3,.14,.82,.95,310,'#462f25',9700,0,true);
    scatterBox(-.9,.4,-2.3,.14,.82,.95,310,'#462f25',10100,0,true);
    scatterBox(-2.4,1.17,-2.48,.72,.48,.08,360,'#253130',10500,0,true);
    scatterBox(-1.55,.95,-2.26,.42,.08,.3,180,'#dedbd3',10900,-.18,true);

    // Filing cabinet with the middle drawer extended toward the room.
    scatterBox(3.55,1.09,-3.55,1.18,2.18,.78,980,'#717b78',11200,0,true);
    scatterBox(3.55,.52,-3.16,1.02,.5,.68,340,'#7d8783',12300,0,true);
    scatterBox(3.55,1.10,-2.89,1.02,.5,.68,420,'#7d8783',12700,0,true);
    scatterBox(3.55,1.68,-3.16,1.02,.5,.68,340,'#7d8783',13200,0,true);
    scatterBox(3.55,1.10,-2.24,.35,.05,.05,120,'#3e332b',13600,0,true);

    // The chair uses the same full 3D tumble transform as the source scene.
    // Keeping the seat, back, post, hub and five spokes separate makes the
    // object readable from either side instead of collapsing into one blob.
    const chairOrigin=[.78,.43,.05],chairRotation=[.15,-.38,1.16],chairPoint=local=>transformedPoint(chairOrigin,local,chairRotation);
    const seatCenter=chairPoint([0,.08,0]),backCenter=chairPoint([0,.55,.42]);
    scatterBox(seatCenter[0],seatCenter[1],seatCenter[2],1.0,.18,.96,680,'#202827',13800,chairRotation,true);
    scatterBox(backCenter[0],backCenter[1],backCenter[2],1.0,.92,.14,640,'#252e2d',14500,[.03,-.38,1.16],true);
    const postTop=chairPoint([0,-.02,0]),hub=chairPoint([0,-.62,0]);
    scatterTube(postTop,hub,.10,420,'#909b98',15200,true);
    scatterSphere(hub[0],hub[1],hub[2],.14,230,'#788481',15700);
    for(let index=0;index<5;index++){
      const angle=index*Math.PI*2/5,spokeStart=chairPoint([Math.sin(angle)*.10,-.62,Math.cos(angle)*.10]),caster=chairPoint([Math.sin(angle)*.66,-.62,Math.cos(angle)*.66]);
      scatterTube(spokeStart,caster,.055,230,'#8b9693',16000+index*420,true);
      scatterSphere(caster[0],caster[1],caster[2],.11,150,'#101616',18200+index*190);
    }
    scatterBox(-1.5,.18,1.25,.38,.36,.18,250,'#e2ad27',16900,0,true);
    scatterBox(-.83,.055,1.05,.40,.06,.25,230,'#2879c7',17200,-.36,true);
    [[-.05,1.45,-.22],[.37,1.31,.18],[-.40,1.67,.34],[.13,1.80,-.36]].forEach((p,index)=>scatterBox(p[0],.025,p[1],.48,.018,.34,145,'#dedbd3',17600+index*180,p[2],true));
  }

  function buildIndustrial(){
    scatterFloor(13,10,4800,'#505a58',300);
    scatterBox(0,2.1,-4.82,13,4.2,.18,2300,'#697572',5400,0,true);
    [-5.2,0,5.2].forEach((x,index)=>scatterBox(x,2.25,-4.62,.25,4.5,.3,620,'#2c393b',7800+index*700,0,true));
    scatterBox(0,3.75,-4.52,10.8,.18,.25,850,'#2c393b',10000,0,true);

    scatterBox(0,.18,-.25,6,.28,3,1500,'#263538',11000,0,true);
    scatterBox(0,.39,-.25,5.6,.16,2.6,1300,'#287ea2',12600,0,true);
    [-2.45,2.45].forEach((x,index)=>scatterBox(x,.19,-.25,.24,.38,2.85,430,'#7d8988',14000+index*500,0,true));

    scatterCylinder(-.65,1.08,-.25,.78,1.55,1450,'#1678a5',15100,'x',true);
    scatterCylinder(.16,1.08,-.25,.91,.18,700,'#7d8988',16600,'x',true);
    scatterCylinder(-2.05,1.08,-.25,.55,1.72,1250,'#3b91ad',17400,'x',true);
    scatterCylinder(-1.15,1.08,-.25,.64,.16,520,'#263538',18700,'x',true);
    scatterBox(-1.2,.82,-.25,1.1,.7,1.15,720,'#214c60',19300,0,true);

    scatterCylinder(2.35,1.65,-.57,.29,2.7,1250,'#858f8e',20100,'y',true);
    scatterCylinder(2.35,2.87,-1.92,.29,3.05,1250,'#858f8e',21400,'z',true);
    scatterTorusQuarter(2.35,2.87,-.57,.46,.29,950,'#858f8e',22700);
    scatterCylinder(2.35,1.05,-.57,.46,.16,420,'#263538',23700,'y',true);
    scatterCylinder(2.35,2.52,-.57,.46,.16,420,'#263538',24200,'y',true);

    // PG-204 is radially mounted on the discharge riser, not suspended in space.
    scatterCylinder(2.35,2.20,-.275,.085,.22,300,'#7d8988',24700,'z',true);
    scatterCylinder(2.35,2.20,-.095,.38,.18,560,'#263538',25100,'z',true);
    scatterCylinder(2.35,2.20,.015,.31,.035,320,'#e3e4dc',25700,'z',false);
    scatterBox(2.405,2.25,.045,.035,.23,.025,140,'#cf554c',26100,[0,0,-.7],true);
    scatterSphere(2.35,2.20,.055,.045,90,'#263538',26300);

    scatterCylinder(-.15,1.62,-1.30,.18,.74,360,'#7d8988',26500,'y',true);
    for(let i=0;i<440;i++){
      const angle=rand(26600+i)*Math.PI*2,radial=.4+(rand(27100+i)-.5)*.10;
      addPoint(-.15+Math.cos(angle)*radial,2.06+(rand(27600+i)-.5)*.09,-1.30+Math.sin(angle)*radial,'#e0a72f',26600+i,.92);
    }
    for(let i=0;i<260;i++){
      const angle=rand(28100+i)*Math.PI*2;
      addPoint(2.35+Math.cos(angle)*.32,2.56+(rand(28600+i)-.5)*.18,-.27+Math.sin(angle)*.05,'#a85028',28100+i,.84);
    }
  }

  function buildConstruction(){
    scatterFloor(14,11,5400,'#77756c',500);
    const columns=[[-4.4,-2.9],[-1.5,-2.9],[1.5,-2.9],[4.4,-2.9],[-4.4,1.4],[-1.5,1.4],[1.5,1.4],[4.4,1.4]];
    columns.forEach((p,index)=>scatterBox(p[0],1.73,p[1],.62,3.45,.62,720,'#99978d',6100+index*780,0,true));
    scatterBox(0,3.35,-2.9,11.5,.42,.62,1100,'#99978d',12600,0,true);

    scatterBox(.45,.08,-.35,6.3,.10,.12,520,'#78817d',13800,0,true);
    scatterBox(.45,2.75,-.35,6.3,.10,.12,520,'#78817d',14400,0,true);
    [-3.05,-2.45,-1.85,-1.25,.55,1.15,1.75,2.35,2.95].forEach((x,index)=>scatterBox(.45+x,1.4,-.35,.09,2.7,.13,330,'#78817d',15000+index*380,0,true));
    scatterBox(-1.48,1.72,1.77,.72,.34,.04,220,'#c84c38',18500,0,true);

    for(let index=0;index<6;index++)scatterBox(-3.15,.08+index*.10,2.55,2.2,.09,.58,300,'#ad895c',18900+index*330,index%2?.02:-.02,true);

    scatterBox(0,2.93,-1.55,7.8,.56,.7,1450,'#8b9591',21000,0,true);
    [-2.6,0,2.6].forEach((x,index)=>scatterBox(x,2.93,-1.55,.06,.60,.74,220,'#737d79',22500+index*260,0,true));
    [-2.6,2.6].forEach((x,index)=>scatterCylinder(x,3.66,-1.55,.05,.9,230,'#737d79',23400+index*260,'y',true));

    scatterBox(-2.8,2.65,.58,4.8,.08,.08,460,'#8b9591',24000,0,true);
    scatterBox(-2.8,2.65,1.02,4.8,.08,.08,460,'#8b9591',24500,0,true);
    for(let index=-5;index<=5;index++)scatterBox(-2.8+index*.43,2.65,.8,.05,.05,.52,90,'#8b9591',25000+(index+5)*110,0,true);

    // The protected opening sits in the rear-right bay in every source view.
    scatterBox(3.65,.015,-2.05,1.8,.03,1.45,520,'#171b1a',26300,0,true);
    [-.9,0,.9].forEach((x,index)=>scatterCylinder(3.65+x,.59,-1.30,.045,1.18,230,'#dfa52c',26900+index*250,'y',true));
    scatterCylinder(3.65,1.13,-1.30,.045,1.8,300,'#dfa52c',27700,'x',true);
    scatterCylinder(3.65,.62,-1.30,.045,1.8,300,'#dfa52c',28100,'x',true);
  }

  function buildAccident(){
    scatterFloor(14,18,6500,'#414746',700);
    scatterBox(0,1.2,-8.65,14,2.4,.30,1800,'#77736a',7400,0,true);
    scatterBox(0,.11,-7.9,14,.22,.82,1000,'#9b9a91',9300,0,true);
    [-2.55,2.55].forEach((x,laneIndex)=>{
      for(let segment=-4;segment<=4;segment++)scatterBox(x,.018,segment*2,.13,.025,1.18,95,'#e4e1d6',10400+laneIndex*1000+(segment+4)*110,0,true);
    });

    function scatterVehicle(name,cx,cz,length,width,suv,bodyColor,seed){
      const halfWidth=width/2,cabinLength=length*(suv ? .70 : .56),cabinHalf=cabinLength/2,cabinZ=cz+(suv ? -.08 : .18);
      const bodyStations=suv?[
        {z:-.50*length,rx:.84*halfWidth,cy:.64,ry:.23},{z:-.45*length,rx:.97*halfWidth,cy:.67,ry:.32},
        {z:-.32*length,rx:halfWidth,cy:.69,ry:.35},{z:.35*length,rx:halfWidth,cy:.69,ry:.35},
        {z:.49*length,rx:halfWidth,cy:.67,ry:.31},{z:.50*length,rx:.99*halfWidth,cy:.66,ry:.28}
      ]:[
        {z:-.50*length,rx:.76*halfWidth,cy:.62,ry:.18},{z:-.45*length,rx:.96*halfWidth,cy:.65,ry:.27},
        {z:-.34*length,rx:halfWidth,cy:.68,ry:.30},{z:.30*length,rx:halfWidth,cy:.68,ry:.30},
        {z:.45*length,rx:.94*halfWidth,cy:.66,ry:.27},{z:.50*length,rx:.78*halfWidth,cy:.62,ry:.20}
      ];
      const underbody=bodyStations.map(station=>({z:station.z,rx:station.rx*.92,cy:.36,ry:.13}));
      scatterLoft(cx,cz,underbody,700,'#171c1d',seed,.68,true);
      scatterLoft(cx,cz,bodyStations,2500,bodyColor,seed+900,.62,true);

      const glassStations=suv?[
        {z:-cabinHalf,rx:.58*halfWidth,cy:1.08,ry:.08},{z:-cabinHalf*.76,rx:.78*halfWidth,cy:1.34,ry:.34},
        {z:cabinHalf*.72,rx:.79*halfWidth,cy:1.35,ry:.35},{z:cabinHalf,rx:.69*halfWidth,cy:1.16,ry:.13}
      ]:[
        {z:-cabinHalf,rx:.53*halfWidth,cy:.98,ry:.07},{z:-cabinHalf*.62,rx:.76*halfWidth,cy:1.18,ry:.28},
        {z:cabinHalf*.56,rx:.75*halfWidth,cy:1.19,ry:.29},{z:cabinHalf,rx:.52*halfWidth,cy:1.00,ry:.08}
      ];
      scatterLoft(cx,cabinZ,glassStations,1500,'#263b42',seed+3600,.90,true);
      const roofY=suv ? 1.70 : 1.48,roofHalf=cabinHalf*(suv ? .72 : .54);
      scatterLoft(cx,cabinZ,[{z:-roofHalf,rx:.61*halfWidth,cy:roofY,ry:.035},{z:roofHalf,rx:.62*halfWidth,cy:roofY,ry:.035}],300,bodyColor,seed+5200,.72,true);

      const pillarY=suv ? 1.34 : 1.18,pillarHeight=suv ? .53 : .40,pillarOffsets=suv ? [-.50,0,.52] : [-.47,.03,.48];
      [-1,1].forEach(side=>pillarOffsets.forEach((factor,index)=>scatterBox(cx+side*halfWidth*(suv ? .80 : .77),pillarY,cabinZ+factor*cabinHalf,.045,pillarHeight,.075,115,bodyColor,seed+5600+(side+1)*370+index*120,0,true)));
      scatterBox(cx,.43,cz-length/2-.055,width*.88,.13,.15,230,'#171c1d',seed+6800,0,true);
      scatterBox(cx,.43,cz+length/2+.055,width*.88,.13,.15,230,'#171c1d',seed+7100,0,true);
      const wheelZ=length*.31;
      [-1,1].forEach(side=>[-1,1].forEach(end=>{
        scatterCylinder(cx+side*(width/2+.025),.38,cz+end*wheelZ,suv ? .42 : .37,.24,390,'#101313',seed+7600+(side+1)*500+(end+1)*210,'x',true);
        scatterCylinder(cx+side*(width/2+.035),.38,cz+end*wheelZ,suv ? .22 : .20,.255,240,'#aeb8b8',seed+8800+(side+1)*500+(end+1)*210,'x',true);
      }));
      [-.55,.55].forEach((offset,index)=>{
        scatterBox(cx+offset,.68,cz-length/2-.105,.34,.17,.055,170,'#e7ecdd',seed+10000+index*200,0,true);
        scatterBox(cx+offset,.73,cz+length/2+.105,.34,.20,.055,170,'#a9242a',seed+10500+index*200,0,true);
      });
      [-1,1].forEach((side,index)=>scatterSphere(cx+side*(halfWidth+.10),suv?1.13:1.02,cabinZ-cabinHalf*.55,.11,95,'#182326',seed+10900+index*160));
    }

    scatterVehicle('blue-suv',0,-1.55,4.25,1.92,true,'#194a78',12400);
    scatterVehicle('silver-sedan',.18,2.65,4.10,1.78,false,'#b7bdbe',22000);

    scatterBox(.08,.62,.695,1.22,.34,.13,430,'#222728',31600,.04,true);
    scatterBox(-.28,.87,.765,.72,.12,.08,220,'#9c6c4e',32100,-.08,true);
    scatterBox(.13,.83,.80,1.26,.15,.54,470,'#222728',32400,.02,true);
    scatterBox(.43,.61,.48,.75,.20,.10,250,'#9c6c4e',32900,.10,true);

    const fragments=[[-.9,.4,.28],[-.55,-.18,-.16],[-.18,.26,.12],[.38,.12,-.24],[.7,-.32,.18],[1.02,.22,-.08],[.2,.68,.22]];
    fragments.forEach((entry,index)=>scatterBox(.12+entry[0],.055,.82+entry[1],.22+index*.012,.045,.12+(index%2)*.07,105,index%3===0?'#78a5aa':'#303738',33300+index*130,entry[2]*3,true));

    scatterCylinder(-3.8,2.3,-5.5,.09,4.6,620,'#727d7b',34300,'y',true);
    scatterBox(-3.8,3.85,-5.35,.70,.54,.06,300,'#435653',35000,0,true);
  }

  function buildGeometry(){
    points=[];lineSegments=[];solidBoxes=[];solidCylinders=[];solidTubes=[];solidLofts=[];
    if(state.scenarioId==='incident')buildIncident();
    if(state.scenarioId==='industrial')buildIndustrial();
    if(state.scenarioId==='construction')buildConstruction();
    if(state.scenarioId==='accident')buildAccident();
    const extents={incident:[11,9],industrial:[13,10],construction:[14,11],accident:[14,18]}[state.scenarioId],halfW=extents[0]/2,halfD=extents[1]/2;
    for(let x=Math.ceil(-halfW);x<=halfW+.01;x+=1)lineSegments.push({a:[x,.002,-halfD],b:[x,.002,halfD],color:'rgba(122,177,163,.055)'});
    for(let z=Math.ceil(-halfD);z<=halfD+.01;z+=1)lineSegments.push({a:[-halfW,.002,z],b:[halfW,.002,z],color:'rgba(122,177,163,.055)'});
  }

  function sceneTarget(){return{incident:[0,.85,-.45],industrial:[.2,1.05,-.15],construction:[0,1.25,-.4],accident:[.05,.72,.2]}[state.scenarioId];}

  function cameraBasis(){
    const target=sceneTarget();
    const eye=[target[0]+state.distance*Math.cos(state.elevation)*Math.sin(state.azimuth),target[1]+state.distance*Math.sin(state.elevation),target[2]+state.distance*Math.cos(state.elevation)*Math.cos(state.azimuth)];
    const forward=normalize([target[0]-eye[0],target[1]-eye[1],target[2]-eye[2]]);
    const right=normalize(cross(forward,[0,1,0]));
    const up=cross(right,forward);
    return{eye,forward,right,up};
  }

  function project(position,basis){
    const relative=[position[0]-basis.eye[0],position[1]-basis.eye[1],position[2]-basis.eye[2]];
    const depth=dot(relative,basis.forward);if(depth<=.1)return null;
    const focal=Math.min(viewW,viewH)*.98;
    return{x:viewW/2+dot(relative,basis.right)*focal/depth,y:viewH/2-dot(relative,basis.up)*focal/depth,depth};
  }

  function resize(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);viewW=Math.max(1,rect.width);viewH=Math.max(1,rect.height);canvas.width=Math.max(1,Math.round(viewW*dpr));canvas.height=Math.max(1,Math.round(viewH*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);render();}
  function hexToRgb(hex){const value=parseInt(hex.slice(1),16);return[(value>>16)&255,(value>>8)&255,value&255];}
  function rgba(hex,alpha){const[r,g,b]=hexToRgb(hex);return`rgba(${r},${g},${b},${alpha})`;}
  const splatCache=new Map();
  function splatFor(color){
    if(splatCache.has(color))return splatCache.get(color);
    const sprite=document.createElement('canvas'),size=18; sprite.width=size;sprite.height=size;
    const spriteContext=sprite.getContext('2d'),gradient=spriteContext.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    gradient.addColorStop(0,color);gradient.addColorStop(.24,color);gradient.addColorStop(.58,color);gradient.addColorStop(1,'rgba(0,0,0,0)');
    spriteContext.fillStyle=gradient;spriteContext.fillRect(0,0,size,size);splatCache.set(color,sprite);return sprite;
  }

  function setMode(mode){if(state.mode===mode)return;state.mode=mode;document.querySelectorAll('#viewModes button').forEach(button=>button.classList.toggle('active',button.dataset.mode===mode));}
  function pointColor(point){
    if(state.mode==='confidence'){const t=Math.round(point.confidence*12)/12;return`rgb(${Math.round(238*(1-t)+67*t)},${Math.round(96*(1-t)+226*t)},${Math.round(82*(1-t)+177*t)})`;}
    if(state.mode==='sources')return sessionColors[point.source];
    return point.color;
  }
  function visibleBySession(point){return state.sessions.some((enabled,index)=>enabled&&(point.mask&(1<<index)));}

  function renderPointPosition(point){
    if(!(state.storyActive&&state.storyStage===3))return[point.x,point.y,point.z];
    const offsets=[[-2.7,.2,1.7],[2.8,.55,1.25],[.15,1.0,-2.8]];
    const rotations=[-.34,.28,.42];
    const remaining=1-state.fragmentAlignment;
    const angle=rotations[point.source]*remaining;
    const[x,z]=rotateXZ(point.x,point.z,angle);
    return[x+offsets[point.source][0]*remaining,point.y+offsets[point.source][1]*remaining,z+offsets[point.source][2]*remaining];
  }

  function drawLine3d(a,b,color,width,basis,dash=[]){const pa=project(a,basis),pb=project(b,basis);if(!pa||!pb)return;ctx.save();ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.restore();}

  function boxCorners(box){
    const corners=[];
    for(const x of[-.5,.5])for(const y of[-.5,.5])for(const z of[-.5,.5]){const[rx,ry,rz]=rotateXYZ(x*box.sx,y*box.sy,z*box.sz,box.rotation||0);corners.push([box.cx+rx,box.cy+ry,box.cz+rz]);}
    return corners;
  }

  function drawMesh(basis){
    if(state.meshAlpha<=0)return;
    const faces=[];
    const faceIndices=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
    solidBoxes.forEach((box,boxIndex)=>{
      const corners=boxCorners(box).map(c=>project(c,basis));if(corners.some(c=>!c))return;
      faceIndices.forEach((indices,faceIndex)=>faces.push({points:indices.map(index=>corners[index]),depth:indices.reduce((sum,index)=>sum+corners[index].depth,0)/4,color:box.color,shade:[.32,.22,.27,.36,.2,.4][faceIndex],key:boxIndex}));
    });
    solidCylinders.forEach((cylinder,cylinderIndex)=>{
      const segments=12,rings=[[],[]];
      for(let end=0;end<2;end++)for(let segment=0;segment<segments;segment++){
        const angle=segment/segments*Math.PI*2,along=(end?1:-1)*cylinder.length/2;
        let point;
        if(cylinder.axis==='x')point=[cylinder.cx+along,cylinder.cy+Math.cos(angle)*cylinder.radius,cylinder.cz+Math.sin(angle)*cylinder.radius];
        else if(cylinder.axis==='z')point=[cylinder.cx+Math.cos(angle)*cylinder.radius,cylinder.cy+Math.sin(angle)*cylinder.radius,cylinder.cz+along];
        else point=[cylinder.cx+Math.cos(angle)*cylinder.radius,cylinder.cy+along,cylinder.cz+Math.sin(angle)*cylinder.radius];
        rings[end].push(project(point,basis));
      }
      if(rings.some(ring=>ring.some(point=>!point)))return;
      for(let segment=0;segment<segments;segment++){
        const next=(segment+1)%segments,polygon=[rings[0][segment],rings[0][next],rings[1][next],rings[1][segment]];
        faces.push({points:polygon,depth:polygon.reduce((sum,point)=>sum+point.depth,0)/4,color:cylinder.color,shade:.24+(segment%4)*.035,key:`c${cylinderIndex}`});
      }
      rings.forEach((ring,end)=>faces.push({points:ring,depth:ring.reduce((sum,point)=>sum+point.depth,0)/ring.length,color:cylinder.color,shade:end?.34:.2,key:`c${cylinderIndex}` }));
    });
    solidTubes.forEach((tube,tubeIndex)=>{
      const segments=12,frame=tubeFrame(tube.a,tube.b),rings=[[],[]];
      [tube.a,tube.b].forEach((center,end)=>{
        for(let segment=0;segment<segments;segment++){
          const angle=segment/segments*Math.PI*2,point=[
            center[0]+frame.side[0]*Math.cos(angle)*tube.radius+frame.up[0]*Math.sin(angle)*tube.radius,
            center[1]+frame.side[1]*Math.cos(angle)*tube.radius+frame.up[1]*Math.sin(angle)*tube.radius,
            center[2]+frame.side[2]*Math.cos(angle)*tube.radius+frame.up[2]*Math.sin(angle)*tube.radius
          ];
          rings[end].push(project(point,basis));
        }
      });
      if(rings.some(ring=>ring.some(point=>!point)))return;
      for(let segment=0;segment<segments;segment++){
        const next=(segment+1)%segments,polygon=[rings[0][segment],rings[0][next],rings[1][next],rings[1][segment]];
        faces.push({points:polygon,depth:polygon.reduce((sum,point)=>sum+point.depth,0)/4,color:tube.color,shade:.27+(segment%4)*.03,key:`t${tubeIndex}`});
      }
      rings.forEach((ring,end)=>faces.push({points:ring,depth:ring.reduce((sum,point)=>sum+point.depth,0)/ring.length,color:tube.color,shade:end?.36:.22,key:`t${tubeIndex}`}));
    });
    solidLofts.forEach((loft,loftIndex)=>{
      const segments=18,rings=loft.stations.map(station=>{
        const ring=[];
        for(let segment=0;segment<segments;segment++){
          const p=loftRingPoint(station,segment/segments*Math.PI*2,loft.roundness);
          ring.push(project([loft.cx+p[0],p[1],loft.cz+p[2]],basis));
        }
        return ring;
      });
      if(rings.some(ring=>ring.some(point=>!point)))return;
      for(let ringIndex=0;ringIndex<rings.length-1;ringIndex++)for(let segment=0;segment<segments;segment++){
        const next=(segment+1)%segments,polygon=[rings[ringIndex][segment],rings[ringIndex][next],rings[ringIndex+1][next],rings[ringIndex+1][segment]];
        faces.push({points:polygon,depth:polygon.reduce((sum,point)=>sum+point.depth,0)/4,color:loft.color,shade:.24+(segment%6)*.025,key:`l${loftIndex}`});
      }
      [rings[0],rings[rings.length-1]].forEach((ring,end)=>faces.push({points:ring,depth:ring.reduce((sum,point)=>sum+point.depth,0)/ring.length,color:loft.color,shade:end?.36:.22,key:`l${loftIndex}`}));
    });
    faces.sort((a,b)=>b.depth-a.depth);
    faces.forEach(face=>{ctx.save();ctx.beginPath();face.points.forEach((p,index)=>index?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=rgba(face.color,state.meshAlpha*face.shade);ctx.strokeStyle=rgba(scenario().accent,state.meshAlpha*.16);ctx.lineWidth=.45;ctx.fill();ctx.stroke();ctx.restore();});
  }

  function pointAlongPath(path,t){const scaled=clamp(t,0,.9999)*(path.length-1),index=Math.floor(scaled),local=scaled-index,a=path[index],b=path[Math.min(index+1,path.length-1)];return[a[0]+(b[0]-a[0])*local,a[1]+(b[1]-a[1])*local,a[2]+(b[2]-a[2])*local];}
  function drawCamera(position,color,basis,index,scale=1){const p=project(position,basis);if(!p)return;const size=Math.max(4,15-p.depth*.4)*scale;ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle=color;ctx.fillStyle='rgba(5,14,12,.92)';ctx.lineWidth=1.3;ctx.shadowColor=color;ctx.shadowBlur=scale>1?12:0;ctx.beginPath();ctx.moveTo(-size,-size*.55);ctx.lineTo(size*.55,-size*.55);ctx.lineTo(size*.55,size*.55);ctx.lineTo(-size,size*.55);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(size*.55,-size*.34);ctx.lineTo(size*1.2,-size*.7);ctx.lineTo(size*1.2,size*.7);ctx.lineTo(size*.55,size*.34);ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle=color;ctx.font=`700 ${Math.max(7,size*.55)}px system-ui`;ctx.fillText(String.fromCharCode(65+index),-size*.45,size*.25);ctx.restore();}
  function drawPartialPath(path,amount,color,basis,index){const scaled=clamp(amount)*(path.length-1),full=Math.floor(scaled);for(let i=1;i<=full;i++)drawLine3d(path[i-1],path[i],color,1.7,basis,[5,4]);if(full<path.length-1)drawLine3d(path[full],pointAlongPath(path,amount),color,1.7,basis,[5,4]);const moving=pointAlongPath(path,amount);drawCamera(moving,color,basis,index,1.25);return moving;}
  function drawViewCone(position,target,color,basis){const direction=[target[0]-position[0],target[1]-position[1],target[2]-position[2]],side=.42,end=[position[0]+direction[0]*.68,position[1]+direction[1]*.68,position[2]+direction[2]*.68];drawLine3d(position,[end[0]-side,end[1],end[2]+side],rgba(color,.25),.8,basis);drawLine3d(position,[end[0]+side,end[1],end[2]-side],rgba(color,.25),.8,basis);drawLine3d(position,end,rgba(color,.65),1,basis,[3,5]);}

  function drawImageCover(image,source,destination){
    const scale=Math.max(destination.w/source.w,destination.h/source.h);
    const visibleW=destination.w/scale,visibleH=destination.h/scale;
    const cropX=source.x+(source.w-visibleW)/2,cropY=source.y+(source.h-visibleH)/2;
    ctx.drawImage(image,cropX,cropY,visibleW,visibleH,destination.x,destination.y,destination.w,destination.h);
    return {map(u,v){return[destination.x+(source.x+u*source.w-cropX)*scale,destination.y+(source.y+v*source.h-cropY)*scale];}};
  }

  function drawSourceImage(x,y,w,h,variant=0){
    const image=sourceSheets[state.scenarioId]?.[variant%3];
    if(!image?.complete||!image.naturalWidth){ctx.fillStyle='#14231f';ctx.fillRect(x,y,w,h);return{map:(u,v)=>[x+u*w,y+v*h]};}
    return drawImageCover(image,{x:0,y:0,w:image.naturalWidth,h:image.naturalHeight},{x,y,w,h});
  }

  function drawCaptureCards(local){
    ctx.fillStyle='rgba(2,8,7,.34)';ctx.fillRect(0,0,viewW,viewH);
    const gap=14,width=Math.min(380,(viewW-100-gap*2)/3),imageH=Math.round((width-12)*.5625),height=imageH+40,total=width*3+gap*2,startX=viewW/2-total/2+viewW*.025,baseY=Math.max(228,viewH*.38);
    scenario().sessions.forEach((session,index)=>{
      const appear=clamp((local-index*.1)*2.6),wobble=Math.sin(state.storyTime*3.1+index*2.2)*2.2;
      const x=startX+index*(width+gap),y=baseY+(1-appear)*24+wobble;
      ctx.save();ctx.globalAlpha=appear;ctx.fillStyle='rgba(4,12,11,.96)';ctx.strokeStyle=sessionColors[index];ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x,y,width,height,10);ctx.fill();ctx.stroke();
      ctx.save();ctx.beginPath();ctx.roundRect(x+6,y+6,width-12,imageH,6);ctx.clip();drawSourceImage(x+6,y+6,width-12,imageH,index);ctx.restore();
      ctx.fillStyle='rgba(3,10,9,.76)';ctx.fillRect(x+6,y+6,width-12,25);ctx.fillStyle='#ff6c67';ctx.beginPath();ctx.arc(x+17,y+18,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='750 9px system-ui';ctx.fillText('REC',x+26,y+21);ctx.fillStyle='#d9e8e4';ctx.textAlign='right';ctx.fillText(`00:00:${String(Math.floor(state.storyTime*8+index*13)).padStart(2,'0')}`,x+width-14,y+21);ctx.textAlign='left';
      ctx.fillStyle='#d7e8e3';ctx.font='750 9.5px system-ui';ctx.fillText(session[0].toUpperCase(),x+11,y+height-15);
      ctx.fillStyle=sessionColors[index];ctx.fillRect(x+width-53,y+height-25,42,15);ctx.fillStyle='#07110f';ctx.font='850 8px system-ui';ctx.fillText(`${session[1]} KF`,x+width-48,y+height-15);ctx.restore();
    });
    const railY=baseY+height+18,thumbW=31,thumbH=20,railTotal=18*thumbW+17*4,railX=viewW/2-railTotal/2+viewW*.025;
    for(let i=0;i<18;i++){const selected=i%3!==1,x=railX+i*(thumbW+4);ctx.fillStyle=selected?rgba(scenario().accent,.16):'rgba(240,93,84,.08)';ctx.strokeStyle=selected?rgba(scenario().accent,.55):'rgba(240,93,84,.45)';ctx.fillRect(x,railY,thumbW,thumbH);ctx.strokeRect(x+.5,railY+.5,thumbW-1,thumbH-1);if(!selected){ctx.strokeStyle='#ef6f68';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+10,railY+6);ctx.lineTo(x+21,railY+15);ctx.moveTo(x+21,railY+6);ctx.lineTo(x+10,railY+15);ctx.stroke();}}
    ctx.fillStyle='#829a94';ctx.font='750 9px system-ui';ctx.textAlign='center';ctx.fillText('SHARP KEYFRAMES RETAINED  /  BLUR + DUPLICATES REJECTED',viewW/2+viewW*.025,railY+36);ctx.textAlign='left';
  }

  function drawFeatureStoryboard(local){
    ctx.fillStyle='rgba(2,8,7,.42)';ctx.fillRect(0,0,viewW,viewH);
    const gap=42,width=Math.min(500,(viewW-130-gap)/2),imageH=Math.round((width-14)*.5625),height=imageH+39,startX=viewW/2-(width*2+gap)/2+viewW*.025,y=Math.max(220,viewH*.31);
    const frames=[[startX,y],[startX+width+gap,y]];
    const transforms=[];
    frames.forEach((pos,index)=>{ctx.save();ctx.fillStyle='rgba(4,12,11,.97)';ctx.strokeStyle=sessionColors[index];ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(pos[0],pos[1],width,height,10);ctx.fill();ctx.stroke();ctx.save();ctx.beginPath();ctx.roundRect(pos[0]+7,pos[1]+7,width-14,imageH,6);ctx.clip();transforms[index]=drawSourceImage(pos[0]+7,pos[1]+7,width-14,imageH,index);ctx.restore();ctx.fillStyle='#dceae6';ctx.font='750 10px system-ui';ctx.fillText(`PHONE ${String.fromCharCode(65+index)}  ·  SELECTED KEYFRAME`,pos[0]+12,pos[1]+height-14);ctx.restore();});
    const definition=sourceDefinitions[state.scenarioId],matches=definition.matches,count=Math.max(1,Math.floor(matches.length*clamp(local*1.45)));
    for(let i=0;i<count;i++){
      const match=matches[i],p1=transforms[0].map(match.a[0],match.a[1]),p2=transforms[1].map(match.b[0],match.b[1]),baseColor=matchColors[i%matchColors.length],isNewest=i===count-1;
      ctx.save();ctx.strokeStyle=rgba(baseColor,isNewest?.98:.76);ctx.lineWidth=isNewest?2.25:1.45;ctx.shadowColor=isNewest?baseColor:'transparent';ctx.shadowBlur=isNewest?8:0;ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.bezierCurveTo(p1[0]+gap*.72,p1[1],p2[0]-gap*.72,p2[1],p2[0],p2[1]);ctx.stroke();
      [p1,p2].forEach(p=>{ctx.shadowBlur=0;ctx.fillStyle='#07110f';ctx.strokeStyle=baseColor;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(p[0],p[1],7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=baseColor;ctx.font='850 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p[0],p[1]+.5);});ctx.restore();
    }
    const badgeW=344,badgeX=viewW/2-badgeW/2+viewW*.025;
    ctx.fillStyle='rgba(5,15,13,.94)';ctx.strokeStyle=rgba(scenario().accent,.35);ctx.beginPath();ctx.roundRect(badgeX,y-43,badgeW,30,15);ctx.fill();ctx.stroke();ctx.fillStyle=scenario().accent;ctx.font='850 9.5px system-ui';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(`VISIBLE IN BOTH FRAMES  ·  ${count} / ${matches.length} REVIEWED TRACKS`,badgeX+badgeW/2,y-24);ctx.textAlign='left';
    const legendY=y+height+17,legendWidth=Math.min(width*2+gap,920),itemW=legendWidth/4,legendX=viewW/2-legendWidth/2+viewW*.025;
    matches.slice(0,count).forEach((match,index)=>{const column=index%4,row=Math.floor(index/4),x=legendX+column*itemW,yPos=legendY+row*22,color=matchColors[index%matchColors.length];ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+6,yPos,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#06100e';ctx.font='850 7.5px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(index+1),x+6,yPos+.5);ctx.fillStyle='#a9bfba';ctx.font='700 9px system-ui';ctx.textAlign='left';ctx.fillText(match.name,x+17,yPos+3);});ctx.textBaseline='alphabetic';
  }

  function drawAlignmentHUD(){
    const error=18.4-(18.4-.61)*state.fragmentAlignment,x=viewW-212,y=viewH*.69;
    ctx.fillStyle='rgba(4,13,11,.88)';ctx.strokeStyle=rgba(scenario().accent,.25);ctx.beginPath();ctx.roundRect(x,y,183,60,8);ctx.fill();ctx.stroke();
    ctx.fillStyle='#607b74';ctx.font='700 6px system-ui';ctx.fillText('GLOBAL REGISTRATION ERROR',x+11,y+15);ctx.fillStyle=scenario().accent;ctx.font='650 19px system-ui';ctx.fillText(`${error.toFixed(2)} px`,x+11,y+38);ctx.fillStyle='#78918a';ctx.font='7px system-ui';ctx.fillText(state.fragmentAlignment>.92?'FRAGMENTS ALIGNED':'SOLVING TRANSFORM…',x+94,y+37);
  }

  function drawAnalysis(basis){
    scenario().measurements.forEach((measurement,index)=>{
      const a=project(measurement.a,basis),b=project(measurement.b,basis);if(!a||!b)return;
      const color=index===0?scenario().accent:'#f7bd62',mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.25;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,nx=-dy/length*5,ny=dx/length*5;[a,b].forEach(p=>{ctx.beginPath();ctx.moveTo(p.x-nx,p.y-ny);ctx.lineTo(p.x+nx,p.y+ny);ctx.stroke();});ctx.font='700 7px system-ui';const width=ctx.measureText(measurement.label).width+14;ctx.fillStyle='rgba(4,13,11,.9)';ctx.fillRect(mx-width/2,my-18,width,15);ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(measurement.label,mx,my-8);ctx.textAlign='left';ctx.restore();
    });
  }

  function drawLabels(basis){
    const placed=[];ctx.font='650 7px system-ui';
    scenario().labels.map((label,index)=>({label,index,p:project(label.position,basis)})).filter(item=>item.p).sort((a,b)=>a.p.y-b.p.y).forEach(item=>{
      const {label,p}=item,color=label.confidence<.86?'#f7bd62':scenario().accent,pulse=1+Math.sin(state.storyTime*5+label.confidence*9)*.16;
      const width=Math.max(78,ctx.measureText(label.name).width+14),placeLeft=p.x+width+34>viewW,boxX=placeLeft?p.x-width-18:p.x+18;
      let boxY=p.y-25;
      for(let attempt=0;attempt<placed.length+2;attempt++){
        const collision=placed.find(rect=>boxX<rect.x+rect.w+5&&boxX+width+5>rect.x&&boxY<rect.y+rect.h+4&&boxY+18+4>rect.y);
        if(!collision)break;boxY=collision.y+collision.h+5;
      }
      boxY=clamp(boxY,10,viewH-80);placed.push({x:boxX,y:boxY,w:width,h:18});
      const edgeX=placeLeft?boxX+width:boxX,edgeY=boxY+9;
      ctx.strokeStyle=color;ctx.globalAlpha=.76;ctx.beginPath();ctx.arc(p.x,p.y,4*pulse,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(p.x+(placeLeft?-4:4),p.y-4);ctx.lineTo(p.x+(placeLeft?-12:12),edgeY);ctx.lineTo(edgeX,edgeY);ctx.stroke();
      ctx.globalAlpha=.92;ctx.fillStyle='rgba(4,13,11,.9)';ctx.fillRect(boxX,boxY,width,18);ctx.fillStyle=color;ctx.fillText(label.name,boxX+6,boxY+12);ctx.globalAlpha=1;
    });
  }

  function drawStoryEffects(basis){
    if(!state.storyActive)return;
    if(state.storyStage===0)drawCaptureCards(state.phaseLocal);
    if(state.storyStage===1)drawFeatureStoryboard(state.phaseLocal);
    if(state.storyStage===2)scenario().paths.forEach((path,index)=>{const amount=clamp(state.phaseLocal*1.14-index*.05,.03,1),camera=drawPartialPath(path,amount,sessionColors[index],basis,index);drawViewCone(camera,sceneTarget(),sessionColors[index],basis);});
    if(state.storyStage===3)drawAlignmentHUD();
    if(state.storyStage>=4)drawAnalysis(basis);
  }

  function render(){
    if(!viewW||!viewH)return;
    ctx.clearRect(0,0,viewW,viewH);const basis=cameraBasis();
    const glow=ctx.createRadialGradient(viewW*.52,viewH*.5,0,viewW*.52,viewH*.5,viewW*.55);glow.addColorStop(0,rgba(scenario().accent,.07));glow.addColorStop(1,'rgba(3,9,8,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,viewW,viewH);
    lineSegments.forEach(line=>drawLine3d(line.a,line.b,line.color,state.denseGrid?1.15:.65,basis));
    drawMesh(basis);
    const projected=[];let visible=0,threshold=Math.max(.002,state.progress);
    for(const point of points){if(point.seed>threshold||!visibleBySession(point))continue;const position=renderPointPosition(point),p=project(position,basis);if(!p)continue;projected.push({p,point});visible++;}
    projected.sort((a,b)=>b.p.depth-a.p.depth);
    const budget=state.denseGrid?18000:13000,stride=Math.max(state.denseGrid?1:(viewW<1200?2:1),Math.ceil(projected.length/budget));
    for(let i=0;i<projected.length;i+=stride){
      const item=projected[i],alpha=state.mode==='confidence'?.7:.38+item.point.confidence*.3;
      const diameter=Math.max(2.2,Math.min(5.6,7.1-item.p.depth*.25))*(state.denseGrid?1.12:1),color=pointColor(item.point);
      ctx.globalAlpha=alpha;ctx.drawImage(splatFor(color),item.p.x-diameter/2,item.p.y-diameter/2,diameter,diameter);
    }
    ctx.globalAlpha=1;
    const specialized=state.storyActive&&state.storyStage<=2;
    if(state.showPaths&&!specialized)scenario().paths.forEach((path,index)=>{if(!state.sessions[index])return;for(let i=1;i<path.length;i++)drawLine3d(path[i-1],path[i],sessionColors[index],1.4,basis,[5,5]);path.forEach((position,i)=>{if(i===0||i===path.length-1||i%2===0)drawCamera(position,sessionColors[index],basis,index);});});
    drawStoryEffects(basis);
    if(state.showLabels&&state.progress>.72)drawLabels(basis);
    const active=state.sessions.filter(Boolean).length,baseCoverage=[.48,.66,.39].reduce((sum,value,index)=>sum+(state.sessions[index]?value:0),0),combined=Math.min(state.scenarioId==='incident'?.96:state.scenarioId==='construction'?.95:.94,baseCoverage-Math.max(0,active-1)*.24);
    $('pointCount').textContent=Math.round(visible*1.33).toLocaleString();$('coverageValue').textContent=`${Math.max(0,Math.round(combined*state.progress*100))}%`;$('sourceCount').textContent=`${active} / 3`;
  }

  function syncPipeline(progress){document.querySelectorAll('.pipeline-step').forEach(step=>{const threshold=Number(step.dataset.threshold);step.classList.toggle('complete',progress>=threshold);step.classList.toggle('running',progress<threshold&&progress>=threshold-.14);});}
  function stageAt(time){const index=STAGE_WINDOWS.findIndex(window=>time<window[1]);return index===-1?5:index;}
  function updateStoryPanel(index){
    const data=scenario().story[index];storyPanel.classList.remove('updating');void storyPanel.offsetWidth;
    $('storyIndex').textContent=`${String(index+1).padStart(2,'0')} / 06`;$('storyKicker').textContent=data[0];$('storyTitle').textContent=data[1];$('storyDescription').textContent=data[2];$('storyMetricLabel').textContent=data[3];$('storyMetric').textContent=data[4];storyPanel.classList.add('updating');
    document.querySelectorAll('#stageRail button').forEach((button,i)=>{button.classList.toggle('active',i===index);button.classList.toggle('complete',i<index);});
    if(index===5)state.resultClosed=false;
  }

  function applyStageVisuals(index,local,overall){
    viewer.dataset.storyStage=String(index);
    state.meshAlpha=0;state.fragmentAlignment=1;
    if(index===0){state.progress=.004+.008*local;setMode('sources');state.showPaths=false;state.showLabels=false;}
    if(index===1){state.progress=.012+.018*local;setMode('sources');state.showPaths=false;state.showLabels=false;}
    if(index===2){state.progress=.035+.09*local;setMode('sources');state.showPaths=true;state.showLabels=false;}
    if(index===3){state.progress=.13+.87*ease(local);state.fragmentAlignment=ease(clamp(local*1.28));state.meshAlpha=clamp((local-.58)*1.7)*.32;setMode(local<.76?'sources':'combined');state.showPaths=local>.72;state.showLabels=false;}
    if(index===4){state.progress=1;state.meshAlpha=.3;setMode(local<.34?'confidence':'combined');state.showPaths=local<.55;state.showLabels=true;}
    if(index===5){state.progress=1;state.meshAlpha=.42;setMode('combined');state.showPaths=false;state.showLabels=true;}
    if(!state.manualCamera){const cuts=[[-.92,.42,14],[-.3,.38,13.7],[.25,.68,14.5],[-.76,.44,13.3],[.68,.48,12.6],[-.45,.36,12.1]],target=cuts[index],next=cuts[Math.min(5,index+1)],distanceBonus={incident:0,industrial:.45,construction:.8,accident:2.2}[state.scenarioId];state.azimuth=target[0]+(next[0]-target[0])*ease(local)*.22;state.elevation=target[1]+(next[1]-target[1])*ease(local)*.2;state.distance=target[2]+(next[2]-target[2])*ease(local)*.25+distanceBonus;}
    syncPipeline(state.progress);
  }

  function formatTime(seconds){return`00:${String(Math.floor(seconds)).padStart(2,'0')}`;}
  function updateResultVisibility(){const visible=state.storyActive&&state.storyStage===5&&state.phaseLocal>.12&&!state.resultClosed;resultPanel.classList.toggle('visible',visible);}
  function setStoryTime(time){
    state.storyTime=clamp(time,0,STORY_DURATION);const index=stageAt(state.storyTime),window=STAGE_WINDOWS[index],local=clamp((state.storyTime-window[0])/(window[1]-window[0])),overall=state.storyTime/STORY_DURATION;state.phaseLocal=local;
    if(index!==state.storyStage){state.storyStage=index;updateStoryPanel(index);}applyStageVisuals(index,local,overall);slider.value=Math.round(overall*100);slider.style.setProperty('--progress',`${overall*100}%`);$('elapsedTime').textContent=formatTime(state.storyTime);$('buildCaption').textContent=scenario().story[index][1];updateResultVisibility();render();
  }

  function updatePlayButton(){$('playIcon').textContent=state.storyPlaying?'Ⅱ':'▶';$('playLabel').textContent=state.storyPlaying?'Pause demo':(state.storyTime>=STORY_DURATION?'Replay guided demo':'Play guided demo');}
  function storyTick(timestamp){if(!state.storyPlaying)return;if(!state.lastFrame)state.lastFrame=timestamp;const delta=Math.min(.08,(timestamp-state.lastFrame)/1000);state.lastFrame=timestamp;setStoryTime(state.storyTime+delta);if(state.storyTime>=STORY_DURATION){state.storyPlaying=false;state.lastFrame=0;updatePlayButton();showToast('Demonstration complete — the reconstructed scene remains interactive.');return;}state.storyRaf=requestAnimationFrame(storyTick);}
  function revealStoryUI(){pitchIntro.classList.add('hidden');storyPanel.classList.add('visible');stageRail.classList.add('visible');viewer.classList.add('story-active');state.storyActive=true;}
  function startStory(restart=false){revealStoryUI();if(restart||state.storyTime>=STORY_DURATION)setStoryTime(0);state.storyPlaying=true;state.lastFrame=0;state.manualCamera=false;updatePlayButton();if(state.storyRaf)cancelAnimationFrame(state.storyRaf);state.storyRaf=requestAnimationFrame(storyTick);}
  function pauseStory(){state.storyPlaying=false;state.lastFrame=0;if(state.storyRaf)cancelAnimationFrame(state.storyRaf);state.storyRaf=null;updatePlayButton();}
  function toggleStory(){if(!state.storyActive){startStory(true);return;}if(state.storyPlaying)pauseStory();else startStory(state.storyTime>=STORY_DURATION);}
  function jumpToStage(index,autoplay=false){revealStoryUI();pauseStory();state.manualCamera=false;index=Math.max(0,Math.min(5,index));setStoryTime(STAGE_WINDOWS[index][0]+.04);if(autoplay)startStory(false);}
  function exploreManually(){pitchIntro.classList.add('hidden');storyPanel.classList.remove('visible');stageRail.classList.remove('visible');viewer.classList.remove('story-active');delete viewer.dataset.storyStage;pauseStory();state.storyActive=false;state.progress=1;state.meshAlpha=.4;state.fragmentAlignment=1;state.showPaths=true;state.showLabels=true;setMode('combined');syncPipeline(1);resultPanel.classList.remove('visible');slider.value=100;slider.style.setProperty('--progress','100%');$('buildCaption').textContent='Manual exploration · drag to orbit and compare source coverage';render();}

  function updateSourceStrip(){const definition=sourceDefinitions[state.scenarioId];document.querySelectorAll('#sourceStrip i').forEach((item,index)=>{item.style.backgroundImage=`url('${definition.views[index]}')`;item.style.backgroundSize='cover';item.style.backgroundPosition='center';item.style.filter='none';});}
  function updateResultContent(){const result=scenario().result;$('resultKicker').textContent=result.kicker;$('resultTitle').textContent=result.title;$('resultDescription').textContent=result.description;$('resultMetrics').innerHTML=result.metrics.map(metric=>`<div><small>${metric[0]}</small><strong>${metric[1]}</strong></div>`).join('');$('resultAction').textContent=result.action;updateSourceStrip();const inspector=scenario().resultInspector;$('inspectorKicker').textContent=inspector[0];$('inspectorTitle').textContent=inspector[1];$('inspectorDetail').textContent=inspector[2];}

  function updateScenarioUI(){
    const data=scenario();document.documentElement.style.setProperty('--scenario-accent',data.accent);$('projectTitle').textContent=data.project;$('scenarioPickerIcon').textContent=data.icon;$('scenarioPickerName').textContent=data.name;$('scenarioDisclaimer').textContent=data.disclaimer;$('selectedDemoTag').textContent=data.tag;$('selectedDemoTitle').textContent=data.introTitle;$('selectedDemoValue').textContent=data.value;$('startPitchLabel').textContent=`Run ${data.shortName} demonstration`;
    document.querySelectorAll('.scenario-tile,.scenario-menu button').forEach(button=>{button.classList.toggle('selected',button.dataset.scenario===state.scenarioId);button.classList.toggle('active',button.dataset.scenario===state.scenarioId);});
    document.querySelectorAll('.session-card').forEach((card,index)=>{const info=data.sessions[index];card.querySelector('strong').textContent=info[0];card.querySelector('small').textContent=`Phone ${String.fromCharCode(65+index)} · ${info[1]} selected frames`;card.classList.add('active');});
    document.querySelectorAll('.pipeline-step small').forEach((small,index)=>small.textContent=data.pipeline[index]);
    data.health.forEach((row,index)=>{$(`healthLabel${index+1}`).textContent=row[0];$(`healthValue${index+1}`).textContent=row[1];});
    $('healthValue2').className='good';$('healthValue3').className='warning';state.sessions=[true,true,true];updateResultContent();
  }

  function selectScenario(id,{intro=false,autoplay=false}={}){
    if(!scenarios[id])return;pauseStory();state.scenarioId=id;state.storyTime=0;state.storyStage=-1;state.resultClosed=false;state.azimuth=-.68;state.elevation=.46;state.distance=13.4;state.manualCamera=false;buildGeometry();updateScenarioUI();resultPanel.classList.remove('visible');
    if(intro){render();return;}
    revealStoryUI();setStoryTime(0);if(autoplay)startStory(false);else pauseStory();
  }

  function showToast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$('toast').classList.remove('visible'),3300);}

  canvas.addEventListener('pointerdown',event=>{state.dragging=true;state.manualCamera=true;state.lastX=event.clientX;state.lastY=event.clientY;canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{if(!state.dragging)return;state.azimuth-=(event.clientX-state.lastX)*.006;state.elevation=clamp(state.elevation+(event.clientY-state.lastY)*.005,.08,1.25);state.lastX=event.clientX;state.lastY=event.clientY;render();});
  canvas.addEventListener('pointerup',()=>state.dragging=false);canvas.addEventListener('pointercancel',()=>state.dragging=false);
  canvas.addEventListener('wheel',event=>{event.preventDefault();state.manualCamera=true;state.distance=clamp(state.distance+event.deltaY*.012,7,24);render();},{passive:false});

  slider.addEventListener('input',()=>{revealStoryUI();pauseStory();state.manualCamera=false;setStoryTime(Number(slider.value)/100*STORY_DURATION);updatePlayButton();});
  $('startPitch').addEventListener('click',()=>startStory(true));$('pitchButton').addEventListener('click',()=>startStory(true));$('skipIntro').addEventListener('click',exploreManually);$('replayButton').addEventListener('click',toggleStory);$('previousStage').addEventListener('click',()=>jumpToStage(state.storyStage-1));$('nextStage').addEventListener('click',()=>jumpToStage(state.storyStage+1));
  document.querySelectorAll('#stageRail button').forEach(button=>button.addEventListener('click',()=>jumpToStage(Number(button.dataset.stage),true)));
  document.querySelectorAll('.scenario-tile').forEach(button=>button.addEventListener('click',()=>selectScenario(button.dataset.scenario,{intro:true})));
  $('scenarioPickerButton').addEventListener('click',event=>{event.stopPropagation();const open=$('scenarioMenu').classList.toggle('open');$('scenarioPickerButton').setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('.scenario-menu button').forEach(button=>button.addEventListener('click',()=>{$('scenarioMenu').classList.remove('open');$('scenarioPickerButton').setAttribute('aria-expanded','false');selectScenario(button.dataset.scenario,{autoplay:true});}));
  document.addEventListener('click',event=>{if(!event.target.closest('.scenario-picker')){$('scenarioMenu').classList.remove('open');$('scenarioPickerButton').setAttribute('aria-expanded','false');}});

  $('resetView').addEventListener('click',()=>{state.azimuth=-.68;state.elevation=.46;state.distance=13.4;state.manualCamera=true;render();});
  $('pathsToggle').addEventListener('click',event=>{state.showPaths=!state.showPaths;event.currentTarget.classList.toggle('active',state.showPaths);render();});
  $('labelsToggle').addEventListener('click',event=>{state.showLabels=!state.showLabels;event.currentTarget.classList.toggle('active',state.showLabels);render();});
  $('gridToggle').addEventListener('click',event=>{state.denseGrid=!state.denseGrid;event.currentTarget.classList.toggle('active',state.denseGrid);render();});
  $('closeInspector').addEventListener('click',()=>$('objectInspector').classList.add('hidden'));
  $('closeResult').addEventListener('click',()=>{state.resultClosed=true;resultPanel.classList.remove('visible');});
  $('resultAction').addEventListener('click',()=>showToast('Source trace opened: three supporting frames are linked to this finding.'));
  $('fullscreenButton').addEventListener('click',()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();});
  document.querySelectorAll('#viewModes button').forEach(button=>button.addEventListener('click',()=>{setMode(button.dataset.mode);render();}));
  document.querySelectorAll('.session-card').forEach(card=>card.addEventListener('click',()=>{const index=Number(card.dataset.session);state.sessions[index]=!state.sessions[index];card.classList.toggle('active',state.sessions[index]);render();}));

  $('videoUpload').addEventListener('change',event=>{const files=[...event.target.files];if(!files.length)return;const list=$('sessionList');files.slice(0,4).forEach((file,index)=>{const item=document.createElement('div');item.className='session-card active staged';item.innerHTML=`<span class="session-swatch ${['cyan','violet','amber'][index%3]}"></span><span class="session-info"><strong></strong><small>Staged raw footage · prototype</small></span><span class="session-check">…</span>`;item.querySelector('strong').textContent=file.name;list.appendChild(item);});$('sessionCount').textContent=3+Math.min(files.length,4);showToast(`${files.length} video${files.length===1?'':'s'} staged. A reconstruction backend would process them next.`);event.target.value='';});

  new ResizeObserver(resize).observe(viewer);
  window.addEventListener('keydown',event=>{if(event.code==='Space'){event.preventDefault();toggleStory();}if(event.key==='ArrowRight')jumpToStage(state.storyStage+1,true);if(event.key==='ArrowLeft')jumpToStage(state.storyStage-1,true);if(event.key==='Escape'){$('objectInspector').classList.add('hidden');$('scenarioMenu').classList.remove('open');}});

  buildGeometry();updateScenarioUI();slider.value=0;slider.style.setProperty('--progress','0%');syncPipeline(1);render();
})();
