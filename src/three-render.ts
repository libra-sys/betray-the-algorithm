import * as THREE from 'three';
import { Combat, CONFIG } from './engine';
import { loadModelActor, type ModelActor, type ModelState } from './model-adapter';
import zeroIdleUrl from './assets/zero-idle.png?inline';
import zeroAttackUrl from './assets/zero-attack.png?inline';
import oracleIdleUrl from './assets/oracle-idle.png?inline';
import oracleCastUrl from './assets/oracle-cast.png?inline';

const WIDTH = 1200, HEIGHT = 570, GROUND = 80;
const CYAN = '#78e8df', CORAL = '#ff718e';
export interface ThreeView { render(game: Combat, menu: boolean, reduced: boolean): void; resize(): void; dispose(): void }
type Pose = { texture: THREE.Texture; geometry: THREE.PlaneGeometry; ready: boolean };
type Actor = { group: THREE.Group; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; flash: { value: number }; poses: Pose[]; current: number };

/** Orthographic x projection is 1:1 with the simulation: no parallax or camera shake can move a hit zone. */
export function createThreeView(canvas: HTMLCanvasElement): ThreeView {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#101c2c');
  const camera = new THREE.OrthographicCamera(-WIDTH / 2, WIDTH / 2, HEIGHT / 2, -HEIGHT / 2, 1, 2600);
  // Slight downward angle reveals the depth of the platform; x projection remains exact.
  camera.position.set(600, 470, 1400); camera.lookAt(600, 285, 0);
  scene.add(new THREE.HemisphereLight('#b9dce7', '#172535', 2.0));
  const key = new THREE.DirectionalLight('#d7edff', 3.0); key.position.set(370, 820, 630); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -850; key.shadow.camera.right = 850; key.shadow.camera.top = 600; key.shadow.camera.bottom = -650; key.shadow.camera.near = 1; key.shadow.camera.far = 1800; key.shadow.normalBias = 1.5; key.shadow.bias = -.0005;
  key.target.position.set(600, 180, -40); scene.add(key, key.target);
  const rim = new THREE.PointLight('#5ed8df', 75, 1000, 1); rim.position.set(580, 300, 80); scene.add(rim);
  const coralLight = new THREE.PointLight('#e36e89', 45, 650, 1); coralLight.position.set(1050, 200, 120); scene.add(coralLight);
  const resources: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(resource: T) => { resources.push(resource); return resource; };
  const materials = {
    wall: keep(new THREE.MeshStandardMaterial({ color: '#202f43', roughness: .82, metalness: .18 })),
    panel: keep(new THREE.MeshStandardMaterial({ color: '#33445a', roughness: .64, metalness: .44 })),
    edge: keep(new THREE.MeshStandardMaterial({ color: '#65798b', roughness: .44, metalness: .7 })),
    dark: keep(new THREE.MeshStandardMaterial({ color: '#101b2c', roughness: .9, metalness: .2 })),
    floor: keep(new THREE.MeshStandardMaterial({ color: '#344857', roughness: .66, metalness: .5 })),
    glass: keep(new THREE.MeshStandardMaterial({ color: '#294c63', roughness: .18, metalness: .54 })),
    cyan: keep(new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false })),
    coral: keep(new THREE.MeshBasicMaterial({ color: CORAL, toneMapped: false })),
    dim: keep(new THREE.MeshBasicMaterial({ color: '#407585', toneMapped: false })),
    amber: keep(new THREE.MeshBasicMaterial({ color: '#d6c49a', toneMapped: false })),
  };
  const unitBox = keep(new THREE.BoxGeometry(1, 1, 1));
  const batches = new Map<THREE.Material, THREE.Matrix4[]>();
  const dummy = new THREE.Object3D();
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, angle = 0) {
    dummy.position.set(x, y, z); dummy.rotation.set(0, 0, angle); dummy.scale.set(w, h, d); dummy.updateMatrix();
    const list = batches.get(material) ?? []; list.push(dummy.matrix.clone()); batches.set(material, list);
  }
  function cylinder(x: number, y: number, z: number, radius: number, length: number, material: THREE.Material, rotationZ = 0) {
    const geometry = keep(new THREE.CylinderGeometry(radius, radius, length, 18));
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.z = rotationZ; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  }
  // A physically lit observation station, assembled into material batches rather than hundreds of draw calls.
  box(600, 300, -260, 1320, 650, 40, materials.wall);
  box(600, 520, -160, 1240, 50, 120, materials.dark);
  box(600, 493, -112, 1180, 6, 20, materials.edge);
  box(600, 480, -104, 1115, 3, 5, materials.cyan);
  for (let i = 0; i < 5; i++) {
    const x = 130 + i * 235;
    box(x, 322, -221, 216, 270, 18, materials.dark);
    box(x, 325, -209, 198, 244, 8, materials.glass);
    box(x - 105, 325, -190, 12, 290, 45, materials.panel);
    box(x + 105, 325, -190, 12, 290, 45, materials.panel);
    box(x, 460, -186, 216, 13, 53, materials.edge);
    box(x, 188, -186, 216, 16, 53, materials.panel);
    box(x - 94, 327, -182, 3, 244, 3, materials.dim);
    for (let j = 0; j < 3; j++) {
      const bx = x - 58 + j * 53, height = 35 + ((i * 37 + j * 19) % 75);
      box(bx, 205 + height / 2, -200, 27, height, 7, materials.dark);
      box(bx, 210 + height, -195, 14, 2, 2, materials.dim);
    }
  }
  // Ceiling braces, tactile wall seams, junction plates, vents and cable conduits.
  for (let i = 0; i < 8; i++) {
    const x = 30 + i * 165;
    box(x, 435, -125, 18, 160, 45, materials.panel, -.1);
    box(x, 350, -110, 36, 17, 24, materials.edge);
    box(x + 6, 414, -97, 3, 98, 3, materials.dim);
    for (let j = 0; j < 3; j++) box(x - 9 + j * 9, 348, -94, 3, 3, 2, materials.dark);
  }
  for (const x of [49, 1151]) {
    cylinder(x, 279, -75, 10, 325, materials.edge);
    cylinder(x, 279, -73, 5, 315, materials.dark);
    for (const y of [150, 245, 350, 420]) box(x, y, -58, 30, 12, 16, materials.panel);
    box(x, 110, -34, 68, 54, 50, materials.panel);
    for (let j = 0; j < 6; j++) box(x - 23 + j * 9, 111, -7, 4, 26, 3, materials.dark);
  }
  // Two control banks and slim inset monitors, set behind the playable lane.
  for (const x of [205, 995]) {
    box(x, 126, -104, 165, 72, 76, materials.dark);
    box(x, 157, -82, 173, 12, 98, materials.panel);
    box(x, 196, -128, 120, 63, 16, materials.panel);
    box(x, 197, -116, 106, 49, 4, materials.dark);
    for (let j = 0; j < 5; j++) box(x - 41 + j * 16, 188 + j % 2 * 7, -112, 10, 2 + j * 4, 2, materials.dim);
    box(x, 216, -112, 86, 2, 2, materials.cyan);
    for (let j = 0; j < 8; j++) box(x - 61 + j * 17, 146, -29, 9, 3, 3, j === 6 ? materials.coral : materials.dim);
  }
  // Central reactor gives the arena an identifiable landmark and visible cylindrical depth.
  cylinder(600, 264, -141, 62, 266, materials.dark);
  cylinder(600, 264, -133, 43, 226, materials.glass);
  cylinder(600, 264, -127, 17, 203, materials.cyan);
  for (const y of [141, 170, 360, 389]) cylinder(600, y, -133, 66, 12, materials.panel);
  for (const x of [546, 654]) box(x, 264, -102, 10, 222, 18, materials.edge);
  for (let y = 183; y < 350; y += 29) box(600, y, -80, 82, 2, 4, materials.dim);
  box(600, 118, -134, 185, 28, 124, materials.panel);
  // Ground top is always GROUND; all telegraphs share its x coordinates with the engine.
  box(600, 47, 3, 1250, 66, 208, materials.floor);
  box(600, 12, 104, 1260, 18, 12, materials.dark);
  box(600, 74, 107, 1240, 5, 6, materials.cyan);
  for (let i = 0; i < 16; i++) {
    const x = i * 80;
    box(x, 81, 0, 2, 1, 190, materials.dark);
    box(x + 40, 36, 110, 67, 35, 5, materials.panel);
    box(x + 40, 30, 115, 42, 3, 2, materials.dark);
    box(x + 40, 48, 115, 28, 2, 2, i % 3 === 0 ? materials.dim : materials.edge);
  }
  for (const z of [-75, 0, 75]) box(600, 81, z, 1200, 1, 1.5, materials.edge);
  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(unitBox, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = material instanceof THREE.MeshStandardMaterial; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  const reactorRing = new THREE.Mesh(keep(new THREE.TorusGeometry(80, 2, 8, 64)), materials.dim);
  reactorRing.position.set(600, 273, -72); reactorRing.rotation.x = .18; scene.add(reactorRing);

  function radialMaterial(color: string, opacity: number) {
    return keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(color) }, strength: { value: opacity } }, vertexShader: 'varying vec2 uvLocal; void main(){uvLocal=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 uvLocal;uniform vec3 tint;uniform float strength;void main(){float r=length((uvLocal-.5)*2.);float a=pow(max(0.,1.-r),2.)*strength;gl_FragColor=vec4(tint,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  }
  function groundGlow(color: string, width: number, depth: number, strength: number) {
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(width, depth)), radialMaterial(color, strength));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = GROUND + 1.5; mesh.renderOrder = 1; scene.add(mesh); return mesh;
  }
  const zeroShadow = groundGlow('#000000', 160, 92, .7), oracleShadow = groundGlow('#000000', 180, 110, .65);
  const zeroAura = groundGlow(CYAN, 180, 100, .18), oracleAura = groundGlow(CORAL, 210, 118, .2);

  const loader = new THREE.TextureLoader(); let disposed = false;
  function loadPose(url: string, height: number): Pose {
    const geometry = keep(new THREE.PlaneGeometry(height * .62, height)); geometry.translate(0, height / 2, 0);
    const pose: Pose = { texture: new THREE.Texture(), geometry, ready: false };
    pose.texture = keep(loader.load(url, texture => {
      if (disposed) return;
      texture.colorSpace = THREE.SRGBColorSpace; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      // Crop UVs only; preserve the original transparent PNG and align the visible feet to the simulation anchor.
      const image = texture.image as HTMLImageElement;
      const scratch = document.createElement('canvas'); scratch.width = image.width; scratch.height = image.height;
      const context = scratch.getContext('2d', { willReadFrequently: true });
      let minX = 0, minY = 0, maxX = image.width - 1, maxY = image.height - 1, footX = image.width / 2;
      if (context) {
        context.drawImage(image, 0, 0); const { data } = context.getImageData(0, 0, image.width, image.height);
        let loX = image.width, loY = image.height, hiX = 0, hiY = 0;
        for (let y = 0; y < image.height; y += 2) for (let x = 0; x < image.width; x += 2) if (data[(y * image.width + x) * 4 + 3] > 170) { loX = Math.min(loX, x); hiX = Math.max(hiX, x); loY = Math.min(loY, y); hiY = Math.max(hiY, y); }
        if (hiY > loY) {
          minX = Math.max(0, loX - 8); maxX = Math.min(image.width - 1, hiX + 8); minY = Math.max(0, loY - 6); maxY = Math.min(image.height - 1, hiY + 4);
          let total = 0, sum = 0;
          for (let y = Math.floor(hiY - (hiY - loY) * .1); y <= hiY; y += 2) for (let x = loX; x <= hiX; x += 2) if (data[(y * image.width + x) * 4 + 3] > 170) { sum += x; total++; }
          if (total) footX = sum / total;
        }
      }
      const pixelHeight = maxY - minY, scale = height / pixelHeight, width = (maxX - minX) * scale;
      const next = keep(new THREE.PlaneGeometry(width, height)); next.translate(((minX + maxX) / 2 - footX) * scale, height / 2, 0);
      const uv = next.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (minX + uv.getX(i) * (maxX - minX)) / image.width, 1 - (maxY - uv.getY(i) * (maxY - minY)) / image.height);
      pose.geometry = next; pose.ready = true;
    }));
    pose.texture.colorSpace = THREE.SRGBColorSpace; return pose;
  }
  function actor(urls: string[], height: number): Actor {
    const flash = { value: 0 };
    const material = keep(new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .035, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    material.onBeforeCompile = shader => { shader.uniforms.uFlash = flash; shader.fragmentShader = 'uniform float uFlash;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0),uFlash);'); };
    const poses = urls.map(url => loadPose(url, height));
    const mesh = new THREE.Mesh(poses[0].geometry, material); mesh.renderOrder = 5;
    const group = new THREE.Group(); group.quaternion.copy(camera.quaternion); group.add(mesh); scene.add(group);
    return { group, mesh, flash, poses, current: -1 };
  }
  const zero = actor([zeroIdleUrl, zeroAttackUrl], 212), oracle = actor([oracleIdleUrl, oracleCastUrl], 233);
  const models: { zero: ModelActor | null; oracle: ModelActor | null } = { zero: null, oracle: null };
  for (const [name, url, height] of [
    ['zero', import.meta.env.VITE_ZERO_MODEL_URL, 212],
    ['oracle', import.meta.env.VITE_ORACLE_MODEL_URL, 233],
  ] as const) {
    if (typeof url !== 'string' || !url.trim()) continue;
    void loadModelActor(url, height).then(model => {
      if (disposed) { model.dispose(); return; }
      model.group.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; } });
      models[name] = model; scene.add(model.group);
    }).catch(() => { /* The playable sprite remains when a user-supplied model cannot load. */ });
  }
  let previousModelTime = 0;
  function applyPose(target: Actor, index: number) {
    const pose = target.poses[index].ready ? target.poses[index] : target.poses[0];
    target.mesh.visible = pose.ready;
    if (target.mesh.geometry !== pose.geometry) target.mesh.geometry = pose.geometry;
    if (target.mesh.material.map !== pose.texture) { target.mesh.material.map = pose.texture; target.mesh.material.needsUpdate = true; }
    target.current = index;
  }
  const ghosts = [0, 1, 2].map(() => {
    const material = keep(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, depthWrite: false, alphaTest: .02, side: THREE.DoubleSide, toneMapped: false }));
    const mesh = new THREE.Mesh(zero.poses[0].geometry, material); mesh.renderOrder = 3; mesh.quaternion.copy(camera.quaternion); scene.add(mesh); return mesh;
  });
  const warningMaterial = keep(new THREE.MeshBasicMaterial({ color: CORAL, transparent: true, opacity: .08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const hazard = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 350)), warningMaterial); hazard.renderOrder = 2; scene.add(hazard);
  const hazardFloor = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 125)), keep(new THREE.MeshBasicMaterial({ color: CORAL, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })));
  hazardFloor.rotation.x = -Math.PI / 2; hazardFloor.position.y = GROUND + 2.5; hazardFloor.renderOrder = 2; scene.add(hazardFloor);
  const hazardFrame = new THREE.LineSegments(keep(new THREE.EdgesGeometry(keep(new THREE.BoxGeometry(1, 350, 2)))), keep(new THREE.LineBasicMaterial({ color: CORAL, transparent: true, opacity: .9, toneMapped: false })));
  hazardFrame.renderOrder = 4; scene.add(hazardFrame);
  const beam = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 380)), keep(new THREE.MeshBasicMaterial({ color: '#ffd4d6', transparent: true, opacity: .7, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
  beam.renderOrder = 6; scene.add(beam);
  const exposedRing = new THREE.Mesh(keep(new THREE.RingGeometry(88, 90, 72)), keep(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })));
  exposedRing.renderOrder = 4; exposedRing.quaternion.copy(camera.quaternion); scene.add(exposedRing);
  const slash = new THREE.Mesh(keep(new THREE.RingGeometry(65, 73, 40, 1, -.95, 2.1)), keep(new THREE.MeshBasicMaterial({ color: '#c9fff1', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })));
  slash.renderOrder = 7; slash.quaternion.copy(camera.quaternion); scene.add(slash);
  const feintPoints = Array.from({ length: 40 }, (_, i) => { const angle = -1.1 + i / 39 * 2.2; return new THREE.Vector3(Math.cos(angle) * 55, Math.sin(angle) * 55, 0); });
  const feintLine = new THREE.Line(keep(new THREE.BufferGeometry().setFromPoints(feintPoints)), keep(new THREE.LineDashedMaterial({ color: CYAN, dashSize: 5, gapSize: 5, transparent: true, opacity: .75, toneMapped: false })));
  feintLine.computeLineDistances(); feintLine.renderOrder = 7; feintLine.quaternion.copy(camera.quaternion); scene.add(feintLine);

  function label(text: string, color: string, width = 170, height = 35) {
    const element = document.createElement('canvas'); element.width = 512; element.height = 112;
    const context = element.getContext('2d')!; const texture = keep(new THREE.CanvasTexture(element)); texture.colorSpace = THREE.SRGBColorSpace;
    const material = keep(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
    const sprite = new THREE.Sprite(material); sprite.scale.set(width, height, 1); sprite.renderOrder = 10; scene.add(sprite);
    let previous = '\u0000';
    const set = (value: string) => { if (value === previous) return; previous = value; context.clearRect(0, 0, element.width, element.height); context.font = '500 35px "Microsoft YaHei", sans-serif'; context.textAlign = 'center'; context.fillStyle = color; context.shadowColor = '#071522'; context.shadowBlur = 8; context.fillText(value, 256, 65); texture.needsUpdate = true; };
    set(text); return { sprite, set };
  }
  const zeroName = label('零 / ZERO', '#b8e9e1', 132, 29), oracleName = label('先知 / ORACLE', '#f2b9c4', 154, 29);
  const lockLabel = label('LOCKED', '#ffc3c9', 190, 38), damageLabel = label('', '#b8fff1', 130, 48);
  let previousDamage = 0, damageAt = -100, damageX = 0, previousTick = -1;
  const dustPositions = new Float32Array(90 * 3);
  for (let i = 0; i < 90; i++) { dustPositions[i * 3] = ((i * 397) % 1199); dustPositions[i * 3 + 1] = 110 + ((i * 71) % 340); dustPositions[i * 3 + 2] = -50 - ((i * 31) % 150); }
  const dustGeometry = keep(new THREE.BufferGeometry()); dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, keep(new THREE.PointsMaterial({ color: '#98d9df', size: 1.7, transparent: true, opacity: .45, depthWrite: false, sizeAttenuation: false, toneMapped: false }))); scene.add(dust);

  function resize() {
    const width = Math.max(1, Math.round(canvas.clientWidth || 1200));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(width, Math.round(width * HEIGHT / WIDTH), false);
  }
  resize();
  return {
    resize,
    render(game, menu, reduced) {
      if (disposed) return;
      const t = reduced ? 0 : game.elapsed, walking = game.moving && !reduced;
      const x = game.playerX, bossX = game.bossX, bossDirection = x >= bossX ? 1 : -1;
      applyPose(zero, game.attackFlash > 0 ? 1 : 0); applyPose(oracle, game.phase === 'warning' || game.phase === 'strike' ? 1 : 0);
      zero.group.position.set(x, GROUND + (walking ? Math.abs(Math.sin(t * 17)) * 3.5 : Math.sin(t * 2) * 1.2), 54);
      oracle.group.position.set(bossX, GROUND + 3 + Math.sin(t * 2.1) * 2.5, 30);
      // ZERO's source faces right; ORACLE's source faces left.
      zero.group.scale.set(game.facing, game.dodgeTime > 0 ? .91 : 1, 1); oracle.group.scale.set(-bossDirection, 1, 1);
      zero.mesh.rotation.z = reduced ? 0 : game.dodgeTime > 0 ? -.12 : walking ? Math.sin(t * 17) * .017 : Math.sin(t * 2) * .008;
      oracle.mesh.rotation.z = Math.sin(t * 1.6) * .012;
      zero.flash.value = game.hurtFlash > 0 ? .78 : 0; oracle.flash.value = game.bossFlash > 0 ? .86 : 0;
      const modelDelta = Math.max(0, Math.min(.1, game.elapsed - previousModelTime)); previousModelTime = game.elapsed;
      if (models.zero) {
        zero.mesh.visible = false; models.zero.group.position.set(x, GROUND, 54);
        const state: ModelState = game.result ? (game.result === 'win' ? 'victory' : 'defeat') : game.hurtFlash > 0 ? 'hit' : game.dodgeTime > 0 ? 'dodge' : game.attackFlash > 0 ? 'attack' : game.feintFlash > 0 ? 'feint' : game.moving ? 'run' : 'idle';
        models.zero.setState(state, game.facing); models.zero.update(modelDelta);
      }
      if (models.oracle) {
        oracle.mesh.visible = false; models.oracle.group.position.set(bossX, GROUND, 30);
        const state: ModelState = game.result === 'win' ? 'defeat' : game.bossFlash > 0 ? 'hit' : game.exposed && game.phase === 'recover' ? 'exposed' : game.phase === 'warning' || game.phase === 'strike' ? 'cast' : 'idle';
        models.oracle.setState(state, bossDirection); models.oracle.update(modelDelta);
      }
      zeroShadow.position.x = zeroAura.position.x = x; oracleShadow.position.x = oracleAura.position.x = bossX;
      zeroShadow.position.z = zeroAura.position.z = 44; oracleShadow.position.z = oracleAura.position.z = 20;
      zeroAura.visible = !menu; oracleAura.visible = !menu;
      ghosts.forEach((ghost, i) => {
        ghost.visible = !models.zero && !reduced && game.dodgeTime > 0 && zero.poses[0].ready;
        ghost.geometry = zero.poses[0].geometry; ghost.material.map = zero.poses[0].texture;
        ghost.material.opacity = ghost.visible ? .21 - i * .05 : 0;
        ghost.position.set(x - game.facing * (i + 1) * 29, GROUND, 40 - i); ghost.scale.set(game.facing, .94, 1);
      });
      const locked = !menu && (game.phase === 'warning' || game.phase === 'strike');
      hazard.visible = hazardFloor.visible = hazardFrame.visible = lockLabel.sprite.visible = locked;
      const dangerWidth = (game.radius + CONFIG.PLAYER_HALF_WIDTH) * 2;
      hazard.position.set(game.lockedX, GROUND + 175, 78); hazard.scale.x = dangerWidth;
      hazardFrame.position.copy(hazard.position); hazardFrame.scale.x = dangerWidth;
      hazardFloor.position.x = game.lockedX; hazardFloor.position.z = 36; hazardFloor.scale.x = dangerWidth;
      warningMaterial.opacity = game.phase === 'strike' ? .3 : .06 + (reduced ? 0 : (Math.sin(t * 12) + 1) * .018);
      lockLabel.sprite.position.set(game.lockedX, 432, 82);
      lockLabel.set(game.phase === 'warning' ? `锁定 ${Math.max(0, game.phaseTime).toFixed(1)}s` : '反制执行');
      beam.visible = !menu && game.phase === 'strike'; beam.position.set(game.lockedX, GROUND + 190, 82); beam.scale.x = dangerWidth;
      beam.material.opacity = Math.min(.7, game.phaseTime * 3.5);
      exposedRing.visible = !menu && game.exposed && game.phase === 'recover'; exposedRing.position.set(bossX, GROUND + 112, 64);
      exposedRing.scale.setScalar(1 + (reduced ? 0 : Math.sin(t * 8) * .025)); exposedRing.material.opacity = game.bonusSpent ? .35 : .8;
      slash.visible = game.attackFlash > 0 && !menu; slash.position.set(x + game.facing * 65, GROUND + 100, 89); slash.scale.x = game.facing;
      slash.rotation.z = game.facing * (.18 - game.attackFlash) * 3.5;
      feintLine.visible = game.feintFlash > 0 && !menu; feintLine.position.set(x + game.facing * 45, GROUND + 96, 88); feintLine.scale.x = game.facing;
      zeroName.sprite.visible = oracleName.sprite.visible = !menu; zeroName.sprite.position.set(x, 44, 118); oracleName.sprite.position.set(bossX, 44, 118);
      if (game.tick < previousTick) { previousDamage = 0; damageAt = -100; }
      if (game.damageDealt > previousDamage) { damageAt = game.elapsed; damageX = bossX; damageLabel.set(`−${game.lastDamage}`); previousDamage = game.damageDealt; }
      previousTick = game.tick;
      const damageAge = game.elapsed - damageAt; damageLabel.sprite.visible = !menu && damageAge >= 0 && damageAge < .8;
      damageLabel.sprite.position.set(damageX + 30, GROUND + 210 + (reduced ? 0 : damageAge * 35), 130); damageLabel.sprite.material.opacity = Math.max(0, 1 - damageAge / .8);
      if (!reduced) { reactorRing.rotation.z = t * .12; dust.position.y = Math.sin(t * .23) * 6; }
      renderer.render(scene, camera);
    },
    dispose() { disposed = true; models.zero?.dispose(); models.oracle?.dispose(); resources.forEach(resource => resource.dispose()); renderer.dispose(); scene.clear(); }
  };
}
