import * as THREE from "three";

const PALETTE = [
  new THREE.Color("#e8b4d4"),
  new THREE.Color("#d4a5ff"),
  new THREE.Color("#ffb8c9"),
  new THREE.Color("#c9b8ff"),
  new THREE.Color("#ffc8dc"),
  new THREE.Color("#e0c4ff"),
  new THREE.Color("#ffb3d1"),
];

function makePetalShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.14, 0.06, 0.26, 0.32, 0.04, 0.62);
  s.bezierCurveTo(0.12, 0.88, 0.06, 1.02, 0, 1.12);
  s.bezierCurveTo(-0.08, 0.98, -0.46, 0.58, -0.18, 0.3);
  s.bezierCurveTo(-0.28, 0.16, -0.12, 0.04, 0, 0);
  return s;
}

let _petalGeo;
function getPetalGeometry() {
  if (!_petalGeo) {
    _petalGeo = new THREE.ExtrudeGeometry(makePetalShape(), {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 20,
    });
    _petalGeo.rotateX(-Math.PI / 2);
    _petalGeo.translate(0, 0.58, 0);
  }
  return _petalGeo;
}

function petalMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    metalness: 0.02,
    transmission: 0.22,
    thickness: 0.42,
    ior: 1.47,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
    sheen: 0.42,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color("#fff5fb"),
    anisotropy: 0.22,
    side: THREE.DoubleSide,
  });
}

function stemMaterial() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color("#142f1f"),
    roughness: 0.68,
    metalness: 0.04,
  });
}

function leafMaterial() {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color("#2a5c3a"),
    roughness: 0.5,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
}

function createGrassBladeGeometry(totalHeight = 0.52, verticalSegs = 9) {
  const vRows = verticalSegs + 1;
  const positions = new Float32Array(vRows * 2 * 3);
  const uvs = new Float32Array(vRows * 2 * 2);
  const colors = new Float32Array(vRows * 2 * 3);
  const indices = [];

  const c0 = new THREE.Color("#040d08");
  const c1 = new THREE.Color("#132a1a");
  const c2 = new THREE.Color("#2d5c36");
  const c3 = new THREE.Color("#6a8f4f");

  for (let i = 0; i <= verticalSegs; i++) {
    const t = i / verticalSegs;
    const y = t * totalHeight;
    const taper = 1 - t;
    const halfW = 0.02 * taper * taper + 0.0024;
    const sway = Math.sin(t * Math.PI) * 0.016;
    const z = Math.sin(t * Math.PI * 0.9) * 0.026;

    const li = i * 2;
    const ri = i * 2 + 1;

    positions[li * 3] = -halfW + sway * 0.35;
    positions[li * 3 + 1] = y;
    positions[li * 3 + 2] = z;
    positions[ri * 3] = halfW + sway * 0.35;
    positions[ri * 3 + 1] = y;
    positions[ri * 3 + 2] = z;

    uvs[li * 2] = 0;
    uvs[li * 2 + 1] = t;
    uvs[ri * 2] = 1;
    uvs[ri * 2 + 1] = t;

    let c = new THREE.Color();
    if (t < 0.28) c.copy(c0).lerp(c1, t / 0.28);
    else if (t < 0.72) c.copy(c1).lerp(c2, (t - 0.28) / 0.44);
    else c.copy(c2).lerp(c3, (t - 0.72) / 0.28);

    for (const k of [li, ri]) {
      colors[k * 3] = c.r;
      colors[k * 3 + 1] = c.g;
      colors[k * 3 + 2] = c.b;
    }
  }

  for (let i = 0; i < verticalSegs; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafMesh() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.14, 0.05, 0.34, 0.22);
  shape.quadraticCurveTo(0.54, 0.38, 0.52, 0.52);
  shape.quadraticCurveTo(0.36, 0.62, 0.12, 0.42);
  shape.quadraticCurveTo(-0.02, 0.22, 0, 0);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  g.rotateX(-Math.PI / 2);
  g.scale(0.88, 0.88, 0.88);
  return new THREE.Mesh(g, leafMaterial());
}

/**
 * @param {object} memory
 * @param {number} paletteIndex
 * @returns {{ group: THREE.Group; memory: object; collider: THREE.Mesh }}
 */
export function createFlower(memory, paletteIndex) {
  const baseColor = PALETTE[paletteIndex % PALETTE.length].clone();
  const scale = typeof memory.size === "number" ? memory.size : 1;

  const group = new THREE.Group();
  group.userData.memory = memory;
  group.userData.isFlower = true;

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 0.36, 0.022),
    new THREE.Vector3(-0.038, 0.76, 0.03),
    new THREE.Vector3(0.024, 1.1, -0.016),
    new THREE.Vector3(0, 1.32, 0),
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 36, 0.036, 10, false),
    stemMaterial()
  );
  stem.castShadow = true;
  group.add(stem);

  const head = new THREE.Group();
  head.position.y = 1.32;
  group.add(head);

  const sepalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#173d27"),
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const sepalGeo = new THREE.ConeGeometry(0.085, 0.15, 3, 1);
  for (let s = 0; s < 5; s++) {
    const se = new THREE.Mesh(sepalGeo, sepalMat);
    const a = (s / 5) * Math.PI * 2 + 0.35;
    se.position.set(Math.cos(a) * 0.07, -0.045, Math.sin(a) * 0.07);
    se.rotation.order = "YXZ";
    se.rotation.y = a + Math.PI;
    se.rotation.x = 1.02;
    se.scale.set(0.78, 0.52, 0.78);
    se.castShadow = true;
    se.userData.isFlower = true;
    se.userData.memory = memory;
    head.add(se);
  }

  const receptacle = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 20, 14),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#274d24"),
      roughness: 0.72,
      metalness: 0.03,
    })
  );
  receptacle.position.y = -0.03;
  receptacle.scale.set(1, 0.4, 1);
  receptacle.castShadow = true;
  receptacle.userData.isFlower = true;
  receptacle.userData.memory = memory;
  head.add(receptacle);

  const petalGeo = getPetalGeometry();
  const matOuter = petalMaterial(baseColor);
  const matInner = petalMaterial(baseColor.clone().multiplyScalar(1.1));
  const matMicro = petalMaterial(baseColor.clone().multiplyScalar(1.2));

  const outerCount = 9;
  for (let i = 0; i < outerCount; i++) {
    const m = new THREE.Mesh(petalGeo, matOuter);
    const a = (i / outerCount) * Math.PI * 2;
    m.rotation.order = "YXZ";
    m.rotation.y = a;
    m.rotation.x = 0.5 + Math.sin(i * 1.9) * 0.055;
    m.rotation.z = Math.sin(i * 2.1) * 0.04;
    m.scale.set(0.96 + (i % 3) * 0.02, 0.94, 0.98);
    m.castShadow = true;
    m.userData.isFlower = true;
    m.userData.memory = memory;
    head.add(m);
  }

  const innerCount = 7;
  for (let i = 0; i < innerCount; i++) {
    const m = new THREE.Mesh(petalGeo, matInner);
    const a = (i / innerCount) * Math.PI * 2 + 0.28;
    m.rotation.order = "YXZ";
    m.rotation.y = a;
    m.rotation.x = 0.26;
    m.scale.setScalar(0.56);
    m.position.y = 0.07;
    m.castShadow = true;
    m.userData.isFlower = true;
    m.userData.memory = memory;
    head.add(m);
  }

  const microCount = 5;
  for (let i = 0; i < microCount; i++) {
    const m = new THREE.Mesh(petalGeo, matMicro);
    const a = (i / microCount) * Math.PI * 2 + 0.62;
    m.rotation.order = "YXZ";
    m.rotation.y = a;
    m.rotation.x = 0.12;
    m.scale.setScalar(0.36);
    m.position.y = 0.11;
    m.castShadow = true;
    m.userData.isFlower = true;
    m.userData.memory = memory;
    head.add(m);
  }

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 22, 18),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#5c3d12"),
      roughness: 0.45,
      metalness: 0.1,
      clearcoat: 0.4,
    })
  );
  center.position.y = 0.06;
  center.castShadow = true;
  center.userData.isFlower = true;
  center.userData.memory = memory;
  head.add(center);

  const stamenGeo = new THREE.CylinderGeometry(0.012, 0.006, 0.22, 6);
  const stamenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f5d76e"),
    emissive: new THREE.Color("#6a5210"),
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  for (let i = 0; i < 14; i++) {
    const st = new THREE.Mesh(stamenGeo, stamenMat);
    const phi = Math.acos(-1 + (2 * i) / 14);
    const theta = Math.sqrt(14 * Math.PI) * phi;
    st.position.setFromSphericalCoords(0.11, phi, theta);
    st.lookAt(0, 0.06, 0);
    st.rotateX(Math.PI / 2);
    st.castShadow = true;
    st.userData.isFlower = true;
    st.userData.memory = memory;
    head.add(st);
  }

  const leafA = createLeafMesh();
  leafA.position.set(0.12, 0.55, 0.08);
  leafA.rotation.set(0.15, 0.4, -0.35);
  leafA.castShadow = true;
  leafA.userData.isFlower = true;
  leafA.userData.memory = memory;
  group.add(leafA);

  const leafB = createLeafMesh();
  leafB.position.set(-0.14, 0.38, -0.02);
  leafB.rotation.set(-0.1, -0.55, 0.42);
  leafB.scale.setScalar(0.78);
  leafB.castShadow = true;
  leafB.userData.isFlower = true;
  leafB.userData.memory = memory;
  group.add(leafB);

  const collider = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.55, 1.65, 12),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  collider.position.y = 0.82;
  collider.userData.isFlower = true;
  collider.userData.memory = memory;
  group.add(collider);

  group.scale.setScalar(scale * 0.72);
  group.userData.memory = memory;

  return { group, memory, collider };
}

function worldPositionFromPercent(left, bottom) {
  const lx = (left / 100 - 0.5) * 7.2;
  const b = bottom / 100;
  const lz = -1.1 + b * 3.4;
  return new THREE.Vector3(lx, 0, lz);
}

/**
 * @param {HTMLElement} mountEl
 * @param {object[]} memories
 * @param {(memory: object) => void} onSelectMemory
 */
export function initGarden(mountEl, memories, onSelectMemory) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8eef8, 0.02);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(mountEl.clientWidth, mountEl.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  mountEl.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(
    42,
    mountEl.clientWidth / mountEl.clientHeight,
    0.1,
    80
  );
  camera.position.set(0, 2.35, 6.2);
  camera.lookAt(0, 1.1, 0.2);

  scene.background = new THREE.Color(0xb9e3ff);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x4a8a5c, 0.78);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff3e0, 1.38);
  sun.position.set(-4.2, 11.5, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.00015;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xe8f6ff, 0.42);
  fill.position.set(4.5, 6.5, 2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xb8d9ff, 0.22);
  rim.position.set(5, 5, -4);
  scene.add(rim);

  const groundGeo = new THREE.CircleGeometry(14, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#2f6a45"),
    roughness: 0.88,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const bgTexUrl = `${import.meta.env.BASE_URL}sakura-bg.jpg`;
  new THREE.TextureLoader().load(
    bgTexUrl,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      const iw = tex.image && tex.image.width ? tex.image.width : 1600;
      const ih = tex.image && tex.image.height ? tex.image.height : 1000;
      const planeW = 30;
      const planeH = (planeW * ih) / iw;
      const bgGeo = new THREE.PlaneGeometry(planeW, planeH);
      const bgMat = new THREE.MeshBasicMaterial({
        map: tex,
        fog: true,
      });
      const bgMesh = new THREE.Mesh(bgGeo, bgMat);
      bgMesh.position.set(0, 2.85 + planeH * 0.12, -11.2);
      bgMesh.rotation.x = 0.035;
      scene.add(bgMesh);
    },
    undefined,
    () => {}
  );

  const grassTimeUniform = { value: 0 };
  const grassMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.52,
    metalness: 0.02,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassTimeUniform;
    shader.vertexShader =
      "uniform float uTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float h = clamp(transformed.y / 0.58, 0.0, 1.0);
        float ph = transformed.x * 9.0 + transformed.z * 5.5;
        float w = sin(uTime * 1.22 + ph) * 0.068 * h * h;
        float wz = cos(uTime * 0.92 + ph * 1.28) * 0.052 * h * h;
        transformed.x += w;
        transformed.z += wz;
        `
      );
  };

  const grassBladeTall = createGrassBladeGeometry(0.54, 10);
  const grassBladeShort = createGrassBladeGeometry(0.38, 7);
  const grassCountA = 700;
  const grassCountB = 520;
  const grassA = new THREE.InstancedMesh(grassBladeTall, grassMat, grassCountA);
  const grassB = new THREE.InstancedMesh(grassBladeShort, grassMat, grassCountB);
  const dummy = new THREE.Object3D();
  const gTint = new THREE.Color();

  function scatterGrass(instanced, count, heightBias) {
    for (let i = 0; i < count; i++) {
      const r = 1.05 + Math.random() * 6.35;
      const ang = Math.random() * Math.PI * 2;
      dummy.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.42,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.32
      );
      const sy = (0.78 + Math.random() * 0.95) * heightBias;
      const sx = (0.82 + Math.random() * 0.35) * (0.9 + Math.random() * 0.2);
      dummy.scale.set(sx, sy, 0.85 + Math.random() * 0.35);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
      gTint.setRGB(
        0.88 + Math.random() * 0.12,
        0.9 + Math.random() * 0.1,
        0.84 + Math.random() * 0.12
      );
      instanced.setColorAt(i, gTint);
    }
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }

  scatterGrass(grassA, grassCountA, 1);
  scatterGrass(grassB, grassCountB, 0.72);

  grassA.receiveShadow = true;
  grassB.receiveShadow = true;
  scene.add(grassA, grassB);

  const flowersRoot = new THREE.Group();
  scene.add(flowersRoot);

  const flowerEntries = [];
  memories.forEach((m, i) => {
    const { group } = createFlower(m, i);
    const pos = worldPositionFromPercent(m.left ?? 50, m.bottom ?? 22);
    group.position.copy(pos);
    group.rotation.y = (i * 0.73) % (Math.PI * 2);
    group.userData.phase = Math.random() * Math.PI * 2;
    group.userData.baseY = pos.y;
    flowersRoot.add(group);
    flowerEntries.push(group);
  });

  const petalCount = 36;
  const petalFallGeo = new THREE.PlaneGeometry(0.12, 0.18, 1, 1);
  const petalFallMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ffb8d8"),
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fallingPetals = new THREE.InstancedMesh(petalFallGeo, petalFallMat, petalCount);
  const pDummy = new THREE.Object3D();
  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    petalData.push({
      x: (Math.random() - 0.5) * 10,
      y: 1.2 + Math.random() * 4.5,
      z: (Math.random() - 0.5) * 6,
      vy: 0.55 + Math.random() * 0.75,
      rx: Math.random() * 3,
      ry: Math.random() * 3,
      rz: Math.random() * 3,
      spin: 0.8 + Math.random() * 1.4,
      phase: Math.random() * 10,
    });
  }
  scene.add(fallingPetals);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickList = [];

  function rebuildPickList() {
    pickList.length = 0;
    flowersRoot.traverse((obj) => {
      if (obj.isMesh && obj.userData && obj.userData.memory) {
        pickList.push(obj);
      }
    });
  }
  rebuildPickList();

  function setPointerFromEvent(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function flowerRootFromObject(obj) {
    let o = obj;
    while (o.parent && o.parent !== flowersRoot) {
      o = o.parent;
    }
    return o.parent === flowersRoot ? o : null;
  }

  function tryPick(clientX, clientY) {
    setPointerFromEvent(clientX, clientY);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickList, false);
    if (!hits.length) return null;
    const mem = hits[0].object.userData.memory;
    const root = flowerRootFromObject(hits[0].object);
    return { memory: mem, root };
  }

  function pulseFlower(rootGroup) {
    if (!rootGroup || !rootGroup.scale) return;
    const s0 = rootGroup.userData._baseScale || rootGroup.scale.x;
    rootGroup.userData._baseScale = s0;
    const t0 = performance.now();
    const dur = 420;
    function tick(now) {
      const t = Math.min(1, (now - t0) / dur);
      const k = 1 + 0.12 * Math.sin(t * Math.PI);
      rootGroup.scale.setScalar(s0 * k);
      if (t < 1) requestAnimationFrame(tick);
      else rootGroup.scale.setScalar(s0);
    }
    requestAnimationFrame(tick);
  }

  function onTap(ev) {
    const hit = tryPick(ev.clientX, ev.clientY);
    if (hit && hit.memory) {
      pulseFlower(hit.root);
      onSelectMemory(hit.memory, null);
    }
  }

  renderer.domElement.addEventListener("pointerdown", onTap, { passive: true });

  let timePrev = performance.now() / 1000;

  function animate() {
    const timeNow = performance.now() / 1000;
    const dt = Math.min(timeNow - timePrev, 0.08);
    timePrev = timeNow;
    const t = timeNow;

    flowerEntries.forEach((g) => {
      const ph = g.userData.phase || 0;
      g.rotation.z = Math.sin(t * 1.1 + ph) * 0.04;
      g.rotation.x = Math.sin(t * 0.9 + ph * 1.3) * 0.025;
      const head = g.children[1];
      if (head && head.isGroup) {
        head.rotation.y = Math.sin(t * 0.65 + ph) * 0.12;
        head.rotation.x = Math.sin(t * 0.5 + ph) * 0.05;
      }
    });

    camera.position.x = Math.sin(t * 0.12) * 0.35;
    camera.position.y = 2.35 + Math.sin(t * 0.18) * 0.08;
    camera.lookAt(0, 1.05 + Math.sin(t * 0.09) * 0.04, 0.15 + Math.cos(t * 0.11) * 0.06);

    for (let i = 0; i < petalCount; i++) {
      const d = petalData[i];
      d.y -= d.vy * dt;
      if (d.y < 0.15) {
        d.y = 3.8 + Math.random() * 2.4;
        d.x = (Math.random() - 0.5) * 10;
        d.z = (Math.random() - 0.5) * 6;
      }
      const x = d.x + Math.sin(t * d.spin + d.phase) * 0.35;
      const z = d.z + Math.cos(t * 0.6 + d.phase) * 0.22;
      pDummy.position.set(x, d.y, z);
      pDummy.rotation.set(t * d.rx, t * d.ry, t * d.rz);
      pDummy.scale.setScalar(0.85);
      pDummy.updateMatrix();
      fallingPetals.setMatrixAt(i, pDummy.matrix);
    }
    fallingPetals.instanceMatrix.needsUpdate = true;

    grassTimeUniform.value = t;

    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(animate);

  function onResize() {
    const w = mountEl.clientWidth;
    const h = mountEl.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", onResize);

  function dispose() {
    window.removeEventListener("resize", onResize);
    renderer.domElement.removeEventListener("pointerdown", onTap);
    renderer.setAnimationLoop(null);
    renderer.dispose();
    mountEl.removeChild(renderer.domElement);
  }

  return { dispose, onResize };
}
