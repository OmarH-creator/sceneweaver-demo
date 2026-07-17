(async () => {
  const THREE = await import('https://unpkg.com/three@0.185.1/build/three.module.js');

  const WIDTH = 960;
  const HEIGHT = 540;
  const ASPECT = WIDTH / HEIGHT;
  const VIEW_IDS = ['a', 'b', 'c'];

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoiseTexture(base, fleck, seed, repeatX = 4, repeatY = 4) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const random = seededRandom(seed);
    context.fillStyle = base;
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let index = 0; index < 3400; index += 1) {
      const alpha = 0.035 + random() * 0.12;
      const size = random() > 0.94 ? 2 : 1;
      context.globalAlpha = alpha;
      context.fillStyle = random() > 0.42 ? fleck : '#ffffff';
      context.fillRect(
        Math.floor(random() * canvas.width),
        Math.floor(random() * canvas.height),
        size,
        size
      );
    }

    context.globalAlpha = 0.09;
    context.strokeStyle = fleck;
    context.lineWidth = 1;
    for (let index = 0; index < 16; index += 1) {
      const y = random() * canvas.height;
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(70, y + random() * 7, 180, y - random() * 8, 256, y + random() * 5);
      context.stroke();
    }
    context.globalAlpha = 1;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    return texture;
  }

  function standardMaterial(color, options = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.68,
      metalness: options.metalness ?? 0.04,
      map: options.map ?? null,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: options.side ?? THREE.FrontSide,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 0
    });
  }

  function physicalPaint(color) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.28,
      metalness: 0.42,
      clearcoat: 0.86,
      clearcoatRoughness: 0.2
    });
  }

  function addMesh(parent, geometry, material, position, rotation = [0, 0, 0], name = '') {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.fromArray(position);
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }

  function addBox(parent, size, position, material, rotation = [0, 0, 0], name = '') {
    return addMesh(parent, new THREE.BoxGeometry(size[0], size[1], size[2]), material, position, rotation, name);
  }

  function addCylinder(parent, radius, length, position, material, axis = 'y', name = '', radialSegments = 32) {
    const rotation = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    return addMesh(parent, new THREE.CylinderGeometry(radius, radius, length, radialSegments), material, position, rotation, name);
  }

  function addPlane(parent, size, position, material, rotation = [-Math.PI / 2, 0, 0], name = '') {
    const mesh = addMesh(parent, new THREE.PlaneGeometry(size[0], size[1]), material, position, rotation, name);
    mesh.castShadow = false;
    return mesh;
  }

  function makeTextSprite(text, foreground, background, scale = [0.7, 0.34]) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 150;
    const context = canvas.getContext('2d');
    context.fillStyle = background;
    context.fillRect(8, 8, 304, 134);
    context.strokeStyle = foreground;
    context.lineWidth = 8;
    context.strokeRect(8, 8, 304, 134);
    context.fillStyle = foreground;
    context.font = '900 72px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 160, 78);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale[0], scale[1], 1);
    return sprite;
  }

  function addLandmark(bundle, parent, id, name, localPosition) {
    const anchor = new THREE.Object3D();
    anchor.name = `landmark:${id}`;
    anchor.position.fromArray(localPosition);
    parent.add(anchor);
    bundle.landmarks.push({ id, name, anchor });
    return anchor;
  }

  function createStage(id, options) {
    const scene = new THREE.Scene();
    scene.name = `${id}-shared-world`;
    scene.background = new THREE.Color(options.background);
    scene.fog = new THREE.Fog(options.background, options.fogNear ?? 17, options.fogFar ?? 34);

    const bundle = {
      id,
      scene,
      landmarks: [],
      cameras: options.cameras,
      focusByView: options.focusByView
    };

    const hemisphere = new THREE.HemisphereLight(options.sky ?? 0xd9f2ec, options.groundBounce ?? 0x29302e, 1.42);
    scene.add(hemisphere);

    const key = new THREE.DirectionalLight(options.keyColor ?? 0xfff2da, 3.25);
    key.position.set(-5.5, 10.5, 6.8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -11;
    key.shadow.camera.right = 11;
    key.shadow.camera.top = 11;
    key.shadow.camera.bottom = -11;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    key.shadow.bias = -0.00018;
    key.shadow.normalBias = 0.018;
    scene.add(key);

    const rim = new THREE.DirectionalLight(options.rimColor ?? 0x7fd5ff, 1.05);
    rim.position.set(6, 5, -7);
    scene.add(rim);

    const floorTexture = makeNoiseTexture(options.floorBase, options.floorFleck, options.floorSeed, 5, 5);
    const floorMaterial = standardMaterial(0xffffff, { map: floorTexture, roughness: 0.94, metalness: 0 });
    addPlane(scene, options.floorSize ?? [14, 12], [0, 0, 0], floorMaterial, [-Math.PI / 2, 0, 0], `${id}-floor`);
    return bundle;
  }

  function cameraSpecs(specs) {
    return Object.fromEntries(specs.map(spec => [spec.id, spec]));
  }

  function createCamera(spec) {
    const camera = new THREE.PerspectiveCamera(spec.fov, ASPECT, 0.08, 80);
    camera.position.fromArray(spec.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(new THREE.Vector3().fromArray(spec.target));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    camera.userData.target = spec.target.slice();
    camera.name = spec.name;
    return camera;
  }

  function buildIncident() {
    const bundle = createStage('incident', {
      background: 0x17211e,
      floorBase: '#565a55',
      floorFleck: '#202824',
      floorSeed: 11,
      floorSize: [11, 9],
      fogNear: 18,
      fogFar: 30,
      cameras: cameraSpecs([
        { id: 'a', name: 'Doorway left', position: [-5.15, 2.0, 6.0], target: [0, 0.72, -0.55], fov: 50 },
        { id: 'b', name: 'Doorway right', position: [5.0, 1.82, 5.75], target: [0, 0.68, -0.65], fov: 50 },
        { id: 'c', name: 'Elevated overview', position: [0.2, 4.85, 6.7], target: [0, 0.48, -0.6], fov: 48 }
      ]),
      focusByView: { a: 'marker_03', b: 'chair_hub', c: 'open_drawer' }
    });

    const { scene } = bundle;
    const wallTexture = makeNoiseTexture('#bab7ac', '#655f55', 18, 5, 2);
    const wallMaterial = standardMaterial(0xffffff, { map: wallTexture, roughness: 0.95 });
    const wood = standardMaterial(0x6c3f27, { roughness: 0.66 });
    const darkWood = standardMaterial(0x3e271d, { roughness: 0.72 });
    const metal = standardMaterial(0x65706c, { roughness: 0.48, metalness: 0.48 });
    const paper = standardMaterial(0xe3e0d7, { roughness: 0.86 });
    const chairMaterial = standardMaterial(0x171d1c, { roughness: 0.78 });
    const glass = standardMaterial(0xa8d6db, { transparent: true, opacity: 0.34, roughness: 0.18, metalness: 0.08, side: THREE.DoubleSide });

    addBox(scene, [11, 3.5, 0.16], [0, 1.75, -4.45], wallMaterial, [0, 0, 0], 'back-wall');
    addBox(scene, [0.16, 3.5, 9], [-5.42, 1.75, 0], wallMaterial, [0, 0, 0], 'left-wall');
    addBox(scene, [0.16, 3.5, 9], [5.42, 1.75, 0], wallMaterial, [0, 0, 0], 'right-wall');

    addBox(scene, [2.6, 1.45, 0.04], [2.75, 2.18, -4.34], glass, [0, 0, 0], 'window-glass');
    addBox(scene, [2.88, 0.09, 0.13], [2.75, 2.93, -4.28], metal, [0, 0, 0], 'window-top-frame');
    addBox(scene, [2.88, 0.09, 0.13], [2.75, 1.43, -4.28], metal, [0, 0, 0], 'window-sill');
    addBox(scene, [0.09, 1.58, 0.13], [1.31, 2.18, -4.28], metal, [0, 0, 0], 'window-left-frame');
    addBox(scene, [0.09, 1.58, 0.13], [4.19, 2.18, -4.28], metal, [0, 0, 0], 'window-right-frame');
    addLandmark(bundle, scene, 'window_lower_corner', 'Window lower corner', [1.34, 1.47, -4.18]);

    const desk = new THREE.Group();
    desk.name = 'desk';
    desk.position.set(-2.1, 0, -2.3);
    scene.add(desk);
    addBox(desk, [2.85, 0.15, 1.18], [0, 0.83, 0], wood, [0, 0, 0], 'desk-top');
    addBox(desk, [0.14, 0.82, 0.95], [-1.2, 0.4, 0], darkWood, [0, 0, 0], 'desk-left-leg');
    addBox(desk, [0.14, 0.82, 0.95], [1.2, 0.4, 0], darkWood, [0, 0, 0], 'desk-right-leg');
    addBox(desk, [0.72, 0.48, 0.08], [-0.3, 1.17, -0.18], standardMaterial(0x202828, { roughness: 0.34, metalness: 0.15 }), [-0.12, 0, 0], 'monitor');
    addBox(desk, [0.42, 0.08, 0.3], [0.55, 0.95, 0.04], paper, [0, -0.18, 0], 'desk-paper');
    addLandmark(bundle, desk, 'desk_corner', 'Desk front corner', [1.42, 0.86, 0.58]);

    const cabinet = new THREE.Group();
    cabinet.name = 'filing-cabinet';
    cabinet.position.set(3.55, 0, -3.55);
    scene.add(cabinet);
    addBox(cabinet, [1.18, 2.18, 0.78], [0, 1.09, 0], metal, [0, 0, 0], 'cabinet-body');
    [-0.58, 0.0, 0.58].forEach((y, index) => {
      const extension = index === 1 ? 0.56 : 0.02;
      addBox(cabinet, [1.02, 0.5, 0.68], [0, 1.1 + y, 0.38 + extension / 2], metal, [0, 0, 0], `drawer-${index}`);
      addBox(cabinet, [0.35, 0.05, 0.05], [0, 1.1 + y, 0.75 + extension], darkWood, [0, 0, 0], `drawer-handle-${index}`);
    });
    addLandmark(bundle, cabinet, 'open_drawer', 'Open cabinet drawer', [0, 1.1, 1.16]);

    const chair = new THREE.Group();
    chair.name = 'overturned-chair';
    chair.position.set(0.78, 0.43, 0.05);
    chair.rotation.set(0.15, -0.38, 1.16);
    scene.add(chair);
    addBox(chair, [1.0, 0.18, 0.96], [0, 0.08, 0], chairMaterial, [0, 0, 0], 'chair-seat');
    addBox(chair, [1.0, 0.92, 0.14], [0, 0.55, 0.42], chairMaterial, [-0.12, 0, 0], 'chair-back');
    addCylinder(chair, 0.1, 0.62, [0, -0.31, 0], metal, 'y', 'chair-post');
    for (let index = 0; index < 5; index += 1) {
      const angle = index * Math.PI * 2 / 5;
      addBox(chair, [0.08, 0.08, 0.72], [Math.sin(angle) * 0.3, -0.62, Math.cos(angle) * 0.3], metal, [0, angle, 0], `chair-leg-${index}`);
      addMesh(chair, new THREE.SphereGeometry(0.1, 16, 10), chairMaterial, [Math.sin(angle) * 0.66, -0.62, Math.cos(angle) * 0.66], [0, 0, 0], `chair-caster-${index}`);
    }
    addLandmark(bundle, chair, 'chair_hub', 'Chair central hub', [0, -0.44, 0]);
    addLandmark(bundle, chair, 'chair_caster', 'Chair outer caster', [0.66, -0.62, 0]);

    const marker = new THREE.Group();
    marker.name = 'evidence-marker-03';
    marker.position.set(-1.5, 0, 1.25);
    scene.add(marker);
    addMesh(marker, new THREE.ConeGeometry(0.23, 0.48, 3), standardMaterial(0xf3be24, { roughness: 0.54 }), [0, 0.24, 0], [0, Math.PI, 0], 'marker-cone');
    const markerLabel = makeTextSprite('3', '#16150c', '#f3be24', [0.38, 0.2]);
    markerLabel.position.set(0, 0.37, 0.13);
    marker.add(markerLabel);
    addLandmark(bundle, marker, 'marker_03', 'Evidence marker 03', [0, 0.25, 0]);

    const glove = new THREE.Group();
    glove.name = 'blue-glove';
    glove.position.set(-0.83, 0.05, 1.05);
    glove.rotation.y = -0.36;
    scene.add(glove);
    const gloveMaterial = standardMaterial(0x237bd5, { roughness: 0.64 });
    const palm = addMesh(glove, new THREE.SphereGeometry(0.18, 22, 12), gloveMaterial, [0, 0.03, 0], [0, 0, 0], 'glove-palm');
    palm.scale.set(1.25, 0.24, 0.88);
    for (let index = 0; index < 5; index += 1) {
      const finger = addCylinder(glove, 0.034, 0.28 - index * 0.018, [-0.16 + index * 0.08, 0.035, -0.17], gloveMaterial, 'z', `glove-finger-${index}`, 12);
      finger.rotation.x = Math.PI / 2 + (index - 2) * 0.07;
    }
    addLandmark(bundle, glove, 'blue_glove', 'Blue glove', [0, 0.06, 0]);

    const papers = new THREE.Group();
    papers.name = 'paper-cluster';
    papers.position.set(-0.05, 0.016, 1.45);
    scene.add(papers);
    [[0, 0, 0, -0.22], [.42, .02, -.14, .18], [-.35, .01, .22, .34], [.18, .03, .35, -.36]].forEach((entry, index) => {
      addBox(papers, [0.48, 0.012, 0.34], [entry[0], entry[1], entry[2]], paper, [0, entry[3], 0], `paper-${index}`);
    });
    addLandmark(bundle, papers, 'paper_cluster', 'Scattered paper cluster', [0.05, 0.05, 0.05]);

    return bundle;
  }

  function buildIndustrial() {
    const bundle = createStage('industrial', {
      background: 0x122129,
      floorBase: '#4b5452',
      floorFleck: '#202a2d',
      floorSeed: 31,
      floorSize: [13, 10],
      sky: 0xcce8ef,
      rimColor: 0x78bfff,
      cameras: cameraSpecs([
        { id: 'a', name: 'North walkdown', position: [-6.15, 2.35, 5.8], target: [0.2, 1.05, -0.15], fov: 48 },
        { id: 'b', name: 'Pump-side pass', position: [5.9, 2.05, 5.45], target: [0.1, 1.0, -0.1], fov: 48 },
        { id: 'c', name: 'Mezzanine view', position: [-0.8, 5.4, 7.35], target: [0.25, 1.0, -0.2], fov: 47 }
      ]),
      focusByView: { a: 'gauge_center', b: 'elbow_joint', c: 'skid_corner' }
    });

    const { scene } = bundle;
    const wall = standardMaterial(0x66716f, { map: makeNoiseTexture('#717b77', '#2d3a3a', 39, 5, 2), roughness: 0.9 });
    const steel = standardMaterial(0x7d8988, { roughness: 0.38, metalness: 0.72 });
    const darkSteel = standardMaterial(0x263538, { roughness: 0.44, metalness: 0.64 });
    const blue = physicalPaint(0x1678a5);
    const paleBlue = physicalPaint(0x3b91ad);
    const rust = standardMaterial(0xa84f22, { roughness: 0.95, metalness: 0.05 });
    const warning = standardMaterial(0xf2b72f, { roughness: 0.5 });

    addBox(scene, [13, 4.2, 0.18], [0, 2.1, -4.82], wall, [0, 0, 0], 'factory-back-wall');
    [-5.2, 0, 5.2].forEach((x, index) => addBox(scene, [0.25, 4.5, 0.3], [x, 2.25, -4.62], darkSteel, [0, 0, 0], `factory-column-${index}`));
    addBox(scene, [10.8, 0.18, 0.25], [0, 3.75, -4.52], darkSteel, [0, 0, 0], 'factory-beam');

    const skid = new THREE.Group();
    skid.name = 'pump-skid-P204';
    skid.position.set(0, 0, -0.25);
    scene.add(skid);
    addBox(skid, [6.0, 0.28, 3.0], [0, 0.18, 0], darkSteel, [0, 0, 0], 'skid-base');
    addBox(skid, [5.6, 0.16, 2.6], [0, 0.39, 0], blue, [0, 0, 0], 'skid-deck');
    [-2.45, 2.45].forEach((x, index) => addBox(skid, [0.24, 0.38, 2.85], [x, 0.08, 0], steel, [0, 0, 0], `skid-rail-${index}`));

    addCylinder(skid, 0.78, 1.55, [-0.65, 1.08, 0], blue, 'x', 'pump-casing');
    addCylinder(skid, 0.91, 0.18, [0.16, 1.08, 0], steel, 'x', 'pump-flange');
    addCylinder(skid, 0.55, 1.72, [-2.05, 1.08, 0], paleBlue, 'x', 'motor-body');
    addCylinder(skid, 0.64, 0.16, [-1.15, 1.08, 0], darkSteel, 'x', 'coupling-guard');
    addBox(skid, [1.1, 0.7, 1.15], [-1.2, 0.82, 0], standardMaterial(0x214c60, { roughness: 0.48, metalness: 0.38 }), [0, 0, 0], 'coupling-shell');

    addCylinder(skid, 0.29, 2.7, [2.35, 1.65, -0.32], steel, 'y', 'vertical-discharge');
    addCylinder(skid, 0.29, 3.05, [2.35, 2.87, -1.67], steel, 'z', 'overhead-discharge');
    const elbow = addMesh(skid, new THREE.TorusGeometry(0.46, 0.29, 22, 48, Math.PI / 2), steel, [2.35, 2.87, -0.32], [0, Math.PI / 2, 0], 'pipe-elbow');
    elbow.castShadow = true;
    addCylinder(skid, 0.46, 0.16, [2.35, 1.05, -0.32], darkSteel, 'y', 'lower-flange');
    addCylinder(skid, 0.46, 0.16, [2.35, 2.52, -0.32], darkSteel, 'y', 'upper-flange');

    for (let index = 0; index < 10; index += 1) {
      const angle = index / 10 * Math.PI * 2;
      addMesh(skid, new THREE.SphereGeometry(0.055, 12, 8), rust, [2.35 + Math.cos(angle) * 0.32, 2.56 + Math.sin(angle) * 0.1, -0.02], [0, 0, 0], `rust-patch-${index}`);
    }

    const gauge = new THREE.Group();
    gauge.name = 'pressure-gauge-PG204';
    gauge.position.set(1.12, 2.25, 0.78);
    skid.add(gauge);
    addCylinder(gauge, 0.38, 0.18, [0, 0, 0], darkSteel, 'z', 'gauge-bezel');
    addMesh(gauge, new THREE.CircleGeometry(0.31, 48), standardMaterial(0xe8eadf, { roughness: 0.62, side: THREE.DoubleSide }), [0, 0, 0.1], [0, 0, 0], 'gauge-face');
    addBox(gauge, [0.035, 0.23, 0.025], [0.055, 0.05, 0.125], standardMaterial(0xd14c3f, { emissive: 0x4f0804, emissiveIntensity: 0.24 }), [0, 0, -0.7], 'gauge-needle');
    addCylinder(gauge, 0.07, 0.6, [0, -0.65, -0.02], steel, 'y', 'gauge-stem');

    const valve = new THREE.Group();
    valve.name = 'isolation-valve';
    valve.position.set(-0.15, 1.62, -1.05);
    skid.add(valve);
    addCylinder(valve, 0.18, 0.74, [0, 0, 0], steel, 'y', 'valve-stem');
    addMesh(valve, new THREE.TorusGeometry(0.4, 0.055, 12, 36), warning, [0, 0.44, 0], [Math.PI / 2, 0, 0], 'valve-wheel');
    for (let index = 0; index < 4; index += 1) {
      addBox(valve, [0.05, 0.05, 0.72], [0, 0.44, 0], warning, [0, index * Math.PI / 2, 0], `valve-spoke-${index}`);
    }

    addLandmark(bundle, gauge, 'gauge_center', 'Gauge PG-204 center', [0, 0, 0.13]);
    addLandmark(bundle, skid, 'pump_cap', 'Pump casing crown', [-0.65, 1.82, 0]);
    addLandmark(bundle, skid, 'elbow_joint', 'Discharge elbow joint', [2.35, 2.87, -0.32]);
    addLandmark(bundle, skid, 'upper_flange', 'Upper discharge flange', [2.35, 2.52, -0.02]);
    addLandmark(bundle, skid, 'coupling_guard', 'Coupling guard center', [-1.2, 0.86, 0.58]);
    addLandmark(bundle, skid, 'pump_flange', 'Pump flange center', [0.24, 1.08, 0]);
    addLandmark(bundle, valve, 'valve_handle', 'Isolation valve handle', [0, 0.44, 0]);
    addLandmark(bundle, skid, 'skid_corner', 'Skid front corner', [2.78, 0.48, 1.3]);

    return bundle;
  }

  function buildConstruction() {
    const bundle = createStage('construction', {
      background: 0x27302e,
      floorBase: '#77756c',
      floorFleck: '#403f3a',
      floorSeed: 54,
      floorSize: [14, 11],
      sky: 0xf0e7d1,
      rimColor: 0xb8d6f3,
      cameras: cameraSpecs([
        { id: 'a', name: 'Perimeter pass', position: [-6.45, 2.25, 6.9], target: [0, 1.25, -0.4], fov: 50 },
        { id: 'b', name: 'Interior pass', position: [5.95, 1.92, 6.55], target: [0, 1.18, -0.5], fov: 50 },
        { id: 'c', name: 'Elevated services', position: [0.3, 5.8, 7.7], target: [0, 1.45, -0.6], fov: 48 }
      ]),
      focusByView: { a: 'b14_tag', b: 'stud_opening', c: 'hvac_seam' }
    });

    const { scene } = bundle;
    const concrete = standardMaterial(0x98978d, { map: makeNoiseTexture('#99978c', '#4e514c', 58, 3, 4), roughness: 0.97 });
    const galvanized = standardMaterial(0x8b9591, { roughness: 0.35, metalness: 0.75 });
    const studMaterial = standardMaterial(0x78817d, { roughness: 0.42, metalness: 0.66 });
    const timber = standardMaterial(0xb28b58, { roughness: 0.78 });
    const safety = standardMaterial(0xe3a82b, { roughness: 0.52 });
    const openingMaterial = standardMaterial(0x171b1a, { roughness: 0.98, side: THREE.DoubleSide });

    const columns = [[-4.4, -2.9], [-1.5, -2.9], [1.5, -2.9], [4.4, -2.9], [-4.4, 1.4], [-1.5, 1.4], [1.5, 1.4], [4.4, 1.4]];
    columns.forEach((position, index) => {
      addBox(scene, [0.62, 3.45, 0.62], [position[0], 1.73, position[1]], concrete, [0, 0, 0], `column-${index + 1}`);
    });
    addBox(scene, [11.5, 0.42, 0.62], [0, 3.35, -2.9], concrete, [0, 0, 0], 'rear-beam');

    const studWall = new THREE.Group();
    studWall.name = 'partition-B14';
    studWall.position.set(0.45, 0, -0.35);
    scene.add(studWall);
    addBox(studWall, [6.3, 0.1, 0.12], [0, 0.08, 0], studMaterial, [0, 0, 0], 'bottom-track');
    addBox(studWall, [6.3, 0.1, 0.12], [0, 2.75, 0], studMaterial, [0, 0, 0], 'top-track');
    [-3.05, -2.45, -1.85, -1.25, 0.55, 1.15, 1.75, 2.35, 2.95].forEach((x, index) => {
      addBox(studWall, [0.09, 2.7, 0.13], [x, 1.4, 0], studMaterial, [0, 0, 0], `stud-${index}`);
    });

    const tag = makeTextSprite('B14', '#ffffff', '#e05338', [0.72, 0.34]);
    tag.position.set(-1.48, 1.72, 1.77);
    scene.add(tag);

    const boards = new THREE.Group();
    boards.name = 'board-stack';
    boards.position.set(-3.15, 0.08, 2.55);
    scene.add(boards);
    for (let index = 0; index < 6; index += 1) {
      addBox(boards, [2.2, 0.09, 0.58], [0, index * 0.1, 0], timber, [0, index % 2 ? 0.02 : -0.02, 0], `board-${index}`);
    }

    const duct = new THREE.Group();
    duct.name = 'overhead-HVAC';
    duct.position.set(0, 2.93, -1.55);
    scene.add(duct);
    addBox(duct, [7.8, 0.56, 0.7], [0, 0, 0], galvanized, [0, 0, 0], 'main-duct');
    [-2.6, 0, 2.6].forEach((x, index) => addBox(duct, [0.06, 0.6, 0.74], [x, 0, 0], studMaterial, [0, 0, 0], `duct-seam-${index}`));
    [-2.6, 2.6].forEach((x, index) => addCylinder(duct, 0.05, 0.9, [x, 0.73, 0], studMaterial, 'y', `duct-hanger-${index}`, 12));

    const cableTray = new THREE.Group();
    cableTray.name = 'cable-tray';
    cableTray.position.set(-2.8, 2.65, 0.8);
    scene.add(cableTray);
    addBox(cableTray, [4.8, 0.08, 0.08], [0, 0, -0.22], galvanized, [0, 0, 0], 'tray-rail-a');
    addBox(cableTray, [4.8, 0.08, 0.08], [0, 0, 0.22], galvanized, [0, 0, 0], 'tray-rail-b');
    for (let index = -5; index <= 5; index += 1) addBox(cableTray, [0.05, 0.05, 0.52], [index * 0.43, 0, 0], galvanized, [0, 0, 0], `tray-rung-${index + 5}`);

    addPlane(scene, [1.8, 1.45], [3.65, 0.012, 2.35], openingMaterial, [-Math.PI / 2, 0, 0], 'floor-opening');
    const guardrail = new THREE.Group();
    guardrail.name = 'opening-guardrail';
    guardrail.position.set(3.65, 0, 1.55);
    scene.add(guardrail);
    [-0.9, 0, 0.9].forEach((x, index) => addCylinder(guardrail, 0.045, 1.18, [x, 0.59, 0], safety, 'y', `guard-post-${index}`, 12));
    addCylinder(guardrail, 0.045, 1.8, [0, 1.13, 0], safety, 'x', 'guard-top-rail', 12);
    addCylinder(guardrail, 0.045, 1.8, [0, 0.62, 0], safety, 'x', 'guard-mid-rail', 12);

    addLandmark(bundle, scene, 'column_top', 'Column 06 top corner', [-1.19, 3.42, 1.09]);
    addLandmark(bundle, scene, 'column_base', 'Column 07 base corner', [1.81, 0.08, 1.71]);
    addLandmark(bundle, guardrail, 'rail_post', 'Opening guardrail post', [0.9, 1.13, 0]);
    addLandmark(bundle, scene, 'floor_opening', 'Floor opening near corner', [3.0, 0.04, 1.82]);
    addLandmark(bundle, boards, 'board_stack', 'Board stack corner', [1.05, 0.58, 0.28]);
    addLandmark(bundle, studWall, 'stud_opening', 'Partition doorway opening', [-0.35, 1.35, 0.05]);
    addLandmark(bundle, duct, 'hvac_seam', 'HVAC seam', [0, 0.28, 0.36]);
    addLandmark(bundle, cableTray, 'cable_tray', 'Cable tray junction', [1.72, 0, 0.22]);
    addLandmark(bundle, scene, 'b14_tag', 'Partition tag B14', [-1.48, 1.72, 1.77]);

    return bundle;
  }

  function makeVehicle(parent, options) {
    const group = new THREE.Group();
    group.name = options.name;
    group.position.fromArray(options.position);
    group.rotation.y = options.heading ?? 0;
    parent.add(group);

    const length = options.length;
    const width = options.width;
    const bodyHeight = options.suv ? 0.62 : 0.5;
    const paint = physicalPaint(options.color);
    const trim = standardMaterial(0x171c1d, { roughness: 0.52, metalness: 0.45 });
    const glass = standardMaterial(0x263b42, { transparent: true, opacity: 0.82, roughness: 0.18, metalness: 0.32 });
    const chrome = standardMaterial(0xbec8c8, { roughness: 0.2, metalness: 0.88 });
    const tire = standardMaterial(0x101313, { roughness: 0.92 });
    const headlamp = standardMaterial(0xf0f5df, { emissive: 0xb9d8c6, emissiveIntensity: 0.55, roughness: 0.22 });
    const taillight = standardMaterial(0xba1e25, { emissive: 0x5c0204, emissiveIntensity: 0.55, roughness: 0.26 });

    addBox(group, [width, bodyHeight, length], [0, 0.58, 0], paint, [0, 0, 0], `${options.name}-body`);
    addBox(group, [width * 0.96, 0.28, length * 1.015], [0, 0.34, 0], trim, [0, 0, 0], `${options.name}-lower-body`);
    const cabinLength = length * (options.suv ? 0.56 : 0.48);
    addBox(group, [width * 0.78, options.suv ? 0.82 : 0.64, cabinLength], [0, options.suv ? 1.16 : 1.02, options.suv ? -0.08 : 0.16], paint, [0, 0, 0], `${options.name}-cabin`);
    addBox(group, [width * 0.70, options.suv ? 0.56 : 0.46, cabinLength + 0.035], [0, options.suv ? 1.22 : 1.08, options.suv ? -0.08 : 0.16], glass, [0, 0, 0], `${options.name}-windows`);
    addBox(group, [width * 0.68, 0.04, cabinLength * 0.98], [0, options.suv ? 1.63 : 1.36, options.suv ? -0.08 : 0.16], paint, [0, 0, 0], `${options.name}-roof`);
    addBox(group, [width * 1.03, 0.14, 0.16], [0, 0.43, -length / 2 - 0.04], trim, [0, 0, 0], `${options.name}-front-bumper`);
    addBox(group, [width * 1.03, 0.14, 0.16], [0, 0.43, length / 2 + 0.04], trim, [0, 0, 0], `${options.name}-rear-bumper`);

    const wheelZ = length * 0.31;
    [-1, 1].forEach(side => {
      [-1, 1].forEach(end => {
        addCylinder(group, options.suv ? 0.42 : 0.37, 0.26, [side * (width / 2 + 0.045), 0.38, end * wheelZ], tire, 'x', `${options.name}-wheel-${side}-${end}`, 32);
        addCylinder(group, options.suv ? 0.22 : 0.2, 0.275, [side * (width / 2 + 0.052), 0.38, end * wheelZ], chrome, 'x', `${options.name}-rim-${side}-${end}`, 24);
      });
    });

    [-0.55, 0.55].forEach((x, index) => {
      addBox(group, [0.36, 0.19, 0.055], [x, 0.68, -length / 2 - 0.105], headlamp, [0, 0, 0], `${options.name}-headlamp-${index}`);
      addBox(group, [0.38, 0.22, 0.055], [x, 0.73, length / 2 + 0.105], taillight, [0, 0, 0], `${options.name}-taillight-${index}`);
    });

    addBox(group, [0.72, 0.18, 0.04], [0, 0.48, -length / 2 - 0.14], chrome, [0, 0, 0], `${options.name}-front-plate`);
    addBox(group, [0.72, 0.18, 0.04], [0, 0.48, length / 2 + 0.14], chrome, [0, 0, 0], `${options.name}-rear-plate`);
    return group;
  }

  function buildAccident() {
    const bundle = createStage('accident', {
      background: 0x263333,
      floorBase: '#3f4443',
      floorFleck: '#161d1c',
      floorSeed: 74,
      floorSize: [14, 18],
      sky: 0xd9e2df,
      groundBounce: 0x2b2e2e,
      rimColor: 0xaecbd6,
      fogNear: 23,
      fogFar: 40,
      cameras: cameraSpecs([
        { id: 'a', name: 'Rear-left walkaround', position: [-6.3, 2.5, 7.0], target: [0.05, 0.72, 0.2], fov: 47 },
        { id: 'b', name: 'Rear-right walkaround', position: [6.0, 2.25, 6.35], target: [0.05, 0.7, 0.1], fov: 47 },
        { id: 'c', name: 'Roadway overview', position: [0.15, 6.65, 8.7], target: [0.05, 0.42, 0.15], fov: 45 }
      ]),
      focusByView: { a: 'contact_point', b: 'suv_rear_damage', c: 'debris_cluster' }
    });

    const { scene } = bundle;
    const lanePaint = standardMaterial(0xe9e7d9, { roughness: 0.84 });
    const curb = standardMaterial(0x9b9a91, { roughness: 0.9 });
    const wall = standardMaterial(0x77746c, { map: makeNoiseTexture('#77736a', '#373730', 78, 6, 2), roughness: 0.96 });
    const damage = standardMaterial(0x222728, { roughness: 0.88, metalness: 0.24 });
    const exposedMetal = standardMaterial(0x9c6c4e, { roughness: 0.82, metalness: 0.38 });

    addBox(scene, [14, 2.4, 0.3], [0, 1.2, -8.65], wall, [0, 0, 0], 'roadside-wall');
    addBox(scene, [14, 0.22, 0.82], [0, 0.11, -7.9], curb, [0, 0, 0], 'road-curb');
    [-2.55, 2.55].forEach((x, laneIndex) => {
      for (let segment = -4; segment <= 4; segment += 1) {
        addBox(scene, [0.13, 0.025, 1.18], [x, 0.018, segment * 2.0], lanePaint, [0, 0, 0], `lane-${laneIndex}-${segment}`);
      }
    });

    const suvLength = 4.25;
    const sedanLength = 4.10;
    const suv = makeVehicle(scene, {
      name: 'blue-suv', color: 0x123f70, position: [0, 0, -1.55], length: suvLength, width: 1.92, suv: true, heading: 0
    });
    const sedan = makeVehicle(scene, {
      name: 'silver-sedan', color: 0xb7bdbe, position: [0.18, 0, 2.65], length: sedanLength, width: 1.78, suv: false, heading: 0
    });

    addBox(suv, [1.22, 0.34, 0.13], [0.08, 0.62, suvLength / 2 + 0.12], damage, [0.08, 0.04, -0.02], 'suv-invariant-rear-dent');
    addBox(suv, [0.72, 0.12, 0.08], [-0.28, 0.87, suvLength / 2 + 0.19], exposedMetal, [0.12, -0.08, 0.04], 'suv-exposed-rear-metal');
    addBox(sedan, [1.26, 0.15, 0.54], [-0.05, 0.83, -sedanLength / 2 + 0.2], damage, [-0.18, 0.02, 0], 'sedan-invariant-crumpled-hood');
    addBox(sedan, [0.75, 0.2, 0.1], [0.25, 0.61, -sedanLength / 2 - 0.12], exposedMetal, [0.03, 0.1, 0.08], 'sedan-bent-front-bumper');

    const contact = new THREE.Group();
    contact.name = 'rear-end-contact-zone';
    contact.position.set(0.1, 0.58, 0.585);
    scene.add(contact);

    const debris = new THREE.Group();
    debris.name = 'fixed-debris-field';
    debris.position.set(0.12, 0.035, 0.82);
    scene.add(debris);
    const debrisMaterial = standardMaterial(0x303738, { roughness: 0.86, metalness: 0.22 });
    const glassMaterial = standardMaterial(0x78a5aa, { transparent: true, opacity: 0.62, roughness: 0.18, metalness: 0.1, side: THREE.DoubleSide });
    const fragments = [[-0.9, .4, .28], [-.55, -.18, -.16], [-.18, .26, .12], [.38, .12, -.24], [.7, -.32, .18], [1.02, .22, -.08], [.2, .68, .22]];
    fragments.forEach((entry, index) => {
      const material = index % 3 === 0 ? glassMaterial : debrisMaterial;
      addBox(debris, [0.22 + index * 0.012, 0.045, 0.12 + (index % 2) * 0.07], [entry[0], 0, entry[1]], material, [0, entry[2] * 3, entry[2]], `debris-${index}`);
    });

    const poleMaterial = standardMaterial(0x727d7b, { roughness: 0.38, metalness: 0.68 });
    addCylinder(scene, 0.09, 4.6, [-3.8, 2.3, -5.5], poleMaterial, 'y', 'reference-pole', 18);
    addBox(scene, [0.7, 0.54, 0.06], [-3.8, 3.85, -5.35], standardMaterial(0x435653, { roughness: 0.48, metalness: 0.38 }), [0, 0, 0], 'reference-sign');

    addLandmark(bundle, sedan, 'sedan_left_lamp', 'Sedan front-left lamp', [-0.55, 0.68, -sedanLength / 2 - 0.12]);
    addLandmark(bundle, sedan, 'sedan_right_lamp', 'Sedan front-right lamp', [0.55, 0.68, -sedanLength / 2 - 0.12]);
    addLandmark(bundle, sedan, 'sedan_front_damage', 'Sedan crumpled hood', [-0.05, 0.84, -sedanLength / 2 + 0.18]);
    addLandmark(bundle, sedan, 'sedan_front_wheel', 'Sedan front-left wheel', [-0.94, 0.38, -sedanLength * 0.31]);
    addLandmark(bundle, sedan, 'sedan_rear_lamp', 'Sedan rear-left lamp', [-0.55, 0.68, sedanLength / 2 + 0.12]);
    addLandmark(bundle, sedan, 'sedan_roof', 'Sedan roof center', [0, 1.38, 0.16]);
    addLandmark(bundle, suv, 'suv_rear_damage', 'SUV rear deformation', [0.08, 0.64, suvLength / 2 + 0.18]);
    addLandmark(bundle, suv, 'suv_left_tail', 'SUV rear-left lamp', [-0.55, 0.74, suvLength / 2 + 0.12]);
    addLandmark(bundle, suv, 'suv_rear_wheel', 'SUV rear-right wheel', [1.0, 0.42, suvLength * 0.31]);
    addLandmark(bundle, suv, 'suv_front_wheel', 'SUV front-left wheel', [-1.0, 0.42, -suvLength * 0.31]);
    addLandmark(bundle, suv, 'suv_roof', 'SUV roof center', [0, 1.65, -0.08]);
    addLandmark(bundle, contact, 'contact_point', 'Invariant rear-end contact point', [0, 0, 0]);
    addLandmark(bundle, debris, 'debris_cluster', 'Fixed debris cluster', [0.2, 0.04, 0.22]);
    addLandmark(bundle, scene, 'lane_reference', 'Lane marking reference corner', [-2.48, 0.03, 2.55]);
    addLandmark(bundle, scene, 'pole_base', 'Fixed roadside pole base', [-3.8, 0.05, -5.5]);
    addLandmark(bundle, scene, 'sign_center', 'Fixed roadside sign center', [-3.8, 3.85, -5.35]);

    bundle.invariant = {
      collisionType: 'rear-end',
      leadingVehicle: 'blue-suv',
      followingVehicle: 'silver-sedan',
      contactWorld: [0.1, 0.58, 0.585],
      suvTransform: { position: [0, 0, -1.55], heading: 0 },
      sedanTransform: { position: [0.18, 0, 2.65], heading: 0 },
      debrisTransform: { position: [0.12, 0.035, 0.82] }
    };
    return bundle;
  }

  function worldPosition(landmark) {
    return landmark.anchor.getWorldPosition(new THREE.Vector3());
  }

  function projectionFor(camera, point) {
    const ndc = point.clone().project(camera);
    const u = (ndc.x + 1) / 2;
    const v = (1 - ndc.y) / 2;
    return {
      uv: [u, v],
      pixel: [u * WIDTH, v * HEIGHT],
      ndcDepth: ndc.z,
      inFrame: ndc.x >= -1 && ndc.x <= 1 && ndc.y >= -1 && ndc.y <= 1 && ndc.z >= -1 && ndc.z <= 1
    };
  }

  function cameraMetadata(camera, spec) {
    return {
      name: spec.name,
      position: camera.position.toArray(),
      target: spec.target.slice(),
      up: camera.up.toArray(),
      fov: camera.fov,
      aspect: camera.aspect,
      near: camera.near,
      far: camera.far,
      projectionMatrix: camera.projectionMatrix.toArray(),
      viewMatrix: camera.matrixWorldInverse.toArray()
    };
  }

  function namedTransformSnapshot(scene) {
    const transforms = {};
    scene.updateMatrixWorld(true);
    scene.traverse(object => {
      if (!object.name || (!object.isGroup && !object.isMesh)) return;
      if (object.name.startsWith('landmark:')) return;
      transforms[object.name] = object.matrixWorld.toArray();
    });
    return transforms;
  }

  const builders = {
    incident: buildIncident,
    industrial: buildIndustrial,
    construction: buildConstruction,
    accident: buildAccident
  };

  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = WIDTH;
  renderCanvas.height = HEIGHT;
  const renderer = new THREE.WebGLRenderer({ canvas: renderCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const metadata = {
    generator: 'SceneWeaver deterministic Three.js capture builder',
    threeVersion: THREE.REVISION,
    dimensions: { width: WIDTH, height: HEIGHT, aspect: ASPECT },
    coordinateSystem: 'right-handed; +Y up; metres',
    scenarios: {}
  };

  const bundles = {};
  Object.entries(builders).forEach(([id, build]) => {
    bundles[id] = build();
  });
  window.captureScenes = bundles;

  for (const [scenarioId, bundle] of Object.entries(bundles)) {
    bundle.scene.updateMatrixWorld(true);
    const transformSnapshot = namedTransformSnapshot(bundle.scene);
    const cameras = {};

    for (const viewId of VIEW_IDS) {
      const spec = bundle.cameras[viewId];
      cameras[viewId] = createCamera(spec);
      renderer.render(bundle.scene, cameras[viewId]);
      renderer.render(bundle.scene, cameras[viewId]);

      const destination = document.getElementById(`${scenarioId}-${viewId}`);
      const context = destination.getContext('2d', { alpha: false });
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.drawImage(renderer.domElement, 0, 0, WIDTH, HEIGHT);
    }

    const landmarks = {};
    const matchesAB = [];
    bundle.landmarks.forEach(landmark => {
      const point = worldPosition(landmark);
      const projections = Object.fromEntries(VIEW_IDS.map(viewId => [viewId, projectionFor(cameras[viewId], point)]));
      landmarks[landmark.id] = {
        id: landmark.id,
        name: landmark.name,
        world: point.toArray(),
        projections
      };
      matchesAB.push({
        id: landmark.id,
        name: landmark.name,
        world: point.toArray(),
        a: projections.a.uv.slice(),
        b: projections.b.uv.slice(),
        aPixel: projections.a.pixel.slice(),
        bPixel: projections.b.pixel.slice(),
        inFrameA: projections.a.inFrame,
        inFrameB: projections.b.inFrame
      });
    });

    metadata.scenarios[scenarioId] = {
      sceneName: bundle.scene.name,
      sceneBuiltOnce: true,
      meshCount: Object.values(transformSnapshot).length,
      immutableWorldTransforms: transformSnapshot,
      cameras: Object.fromEntries(VIEW_IDS.map(viewId => [viewId, cameraMetadata(cameras[viewId], bundle.cameras[viewId])])),
      focusByView: { ...bundle.focusByView },
      landmarks,
      matchesAB,
      invariant: bundle.invariant ?? null
    };
  }

  window.captureMetadata = metadata;
  window.captureReady = true;
  document.getElementById('readyState').textContent = '12 captures ready';
  document.documentElement.dataset.captureReady = 'true';
  window.dispatchEvent(new CustomEvent('capture-ready', { detail: metadata }));
})().catch(error => {
  window.captureError = String(error?.stack || error);
  window.captureReady = false;
  const state = document.getElementById('readyState');
  if (state) state.textContent = 'Render failed';
  console.error(error);
});
