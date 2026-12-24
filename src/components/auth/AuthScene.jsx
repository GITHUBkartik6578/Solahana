import React, { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import emblemUrl from '../../assets/solahana-o.png';

const FLOOR = -1.75;
const STACK_SCALE = 0.5;
const COIN_HEIGHT = 0.2 * STACK_SCALE;
const GRAVITY = 16;
// Three stacks that rise from left to right, like savings growing.
const STACKS = [
  { x: -1.2, z: 0.25, count: 5 },
  { x: 0.05, z: -0.05, count: 9 },
  { x: 1.3, z: 0.2, count: 14 },
];

/** Draws the face design (rim, beads and ₹). The same drawing is used for colour and for relief. */
function faceTexture({ field, raised, soft }) {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, size, size);

  ctx.filter = `blur(${soft}px)`;
  ctx.strokeStyle = raised;
  ctx.fillStyle = raised;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * size * 0.445, c + Math.sin(a) * size * 0.445, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 280px "Segoe UI", "Noto Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹', c, c + 14);
  return new CanvasTexture(canvas);
}

/** The "O" of the SOLAHANA logo on a cream face. The background is drawn at once, the emblem when it has loaded. */
function emblemTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const background = ctx.createRadialGradient(size * 0.4, size * 0.35, 0, size / 2, size / 2, size * 0.55);
  background.addColorStop(0, '#ffffff');
  background.addColorStop(1, '#f3ead6');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  const image = new Image();
  image.onload = () => {
    const height = size * 0.74;
    const width = height * (image.width / image.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
    texture.needsUpdate = true;
    texture.userData.onReady?.();
  };
  image.src = emblemUrl;
  return texture;
}

/** A coin's edge with real milled ridges, facing +z with radius 1. */
function edgeGeometry() {
  const ridges = 90;
  const geometry = new CylinderGeometry(1, 1, 0.2, ridges * 4, 1, true);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const k = 1 + 0.016 * Math.sign(Math.sin(Math.atan2(z, x) * ridges + 0.01));
    position.setX(i, x * k);
    position.setZ(i, z * k);
  }
  geometry.computeVertexNormals();
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/**
 * The 3D panel of the sign-in window: gold coins fall, bounce and settle into rising stacks while a medallion with the
 * logo's "O" turns above them. `turn` changes when the person switches between Log In and Register, which drops the coins again.
 * If WebGL is not available the canvas simply stays empty over the panel's gradient.
 */
export default function AuthScene({ turn = 0 }) {
  const mountRef = useRef(null);
  const turnRef = useRef(turn);

  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    mount.appendChild(renderer.domElement);

    const disposables = [];
    const keep = (item) => {
      disposables.push(item);
      return item;
    };

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 60);

    // Studio-like surroundings, which is what makes polished metal look like metal.
    const pmrem = keep(new PMREMGenerator(renderer));
    scene.environment = keep(pmrem.fromScene(new RoomEnvironment(), 0.03)).texture;
    scene.environmentIntensity = 0.75;

    const key = new DirectionalLight(0xfff0d0, 2.4);
    key.position.set(-3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0006;
    Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 });
    scene.add(key);
    const rimLight = new PointLight(0x6f97ff, 22, 14);
    rimLight.position.set(3, 1, -1.5);
    scene.add(rimLight);

    const floorGeometry = keep(new PlaneGeometry(14, 8));
    const floor = new Mesh(floorGeometry, keep(new ShadowMaterial({ opacity: 0.45 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR;
    floor.receiveShadow = true;
    scene.add(floor);

    const relief = keep(faceTexture({ field: '#5a5a5a', raised: '#ffffff', soft: 2 }));
    const colour = keep(faceTexture({ field: '#c9963a', raised: '#ffe2a0', soft: 1 }));
    colour.colorSpace = SRGBColorSpace;
    colour.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const metal = { metalness: 1, clearcoat: 0.35, clearcoatRoughness: 0.2 };
    const edgeMaterial = keep(new MeshPhysicalMaterial({ ...metal, color: 0xd6a241, roughness: 0.3 }));
    const faceMaterial = keep(new MeshPhysicalMaterial({ ...metal, map: colour, bumpMap: relief, bumpScale: 5, roughness: 0.27 }));
    const lipMaterial = keep(new MeshPhysicalMaterial({ ...metal, color: 0xf0c468, roughness: 0.2 }));

    const edge = keep(edgeGeometry());
    const disc = keep(new CircleGeometry(0.995, 96));
    const lip = keep(new TorusGeometry(0.955, 0.045, 12, 128));

    const makeCoin = () => {
      const coin = new Group();
      const front = new Mesh(disc, faceMaterial);
      front.position.z = 0.092;
      const back = new Mesh(disc, faceMaterial);
      back.position.z = -0.092;
      back.rotation.y = Math.PI;
      const frontLip = new Mesh(lip, lipMaterial);
      frontLip.position.z = 0.09;
      const backLip = new Mesh(lip, lipMaterial);
      backLip.position.z = -0.09;
      coin.add(new Mesh(edge, edgeMaterial), front, back, frontLip, backLip);
      coin.traverse((part) => {
        part.castShadow = true;
        part.receiveShadow = true;
      });
      return coin;
    };

    // The large medallion above the stacks carries the logo's "O", in its own colours (no lighting or tone mapping).
    const emblem = keep(emblemTexture());
    emblem.anisotropy = colour.anisotropy;
    const emblemMaterial = keep(new MeshBasicMaterial({ map: emblem, toneMapped: false }));
    const hero = makeCoin();
    hero.children.filter((part) => part.geometry === disc).forEach((face) => {
      face.material = emblemMaterial;
    });
    hero.scale.setScalar(0.98);
    scene.add(hero);

    // Coins in the stacks: lying flat inside a holder, so the holder can rock when it lands.
    const falling = [];
    STACKS.forEach((stack, column) => {
      for (let level = 0; level < stack.count; level += 1) {
        const holder = new Group();
        const coin = makeCoin();
        coin.rotation.x = -Math.PI / 2;
        coin.rotation.z = Math.random() * Math.PI * 2;
        coin.scale.setScalar(STACK_SCALE);
        holder.add(coin);
        holder.position.set(stack.x + (Math.random() - 0.5) * 0.07, 0, stack.z + (Math.random() - 0.5) * 0.07);
        scene.add(holder);
        falling.push({
          holder,
          rest: FLOOR + COIN_HEIGHT * (level + 0.5),
          delay: 0.25 + level * 0.14 + column * 0.06,
        });
      }
    });

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const drop = () => {
      falling.forEach((item) => {
        item.wait = item.delay;
        item.y = still ? item.rest : item.rest + 5.5;
        item.velocity = 0;
        item.wobble = 0;
        item.done = still;
        item.holder.visible = still;
        item.holder.position.y = item.y;
        item.holder.rotation.set(0, 0, 0);
      });
    };
    drop();

    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1.5;
    }
    const dustGeometry = keep(new BufferGeometry());
    dustGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    const dust = new Points(dustGeometry, keep(new PointsMaterial({ color: 0xf4d58d, size: 0.03, transparent: true, opacity: 0.6 })));
    scene.add(dust);

    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    const onPointerMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove);

    let distance = 10;
    let lastTime = 0;
    let lastTurn = turnRef.current;
    let spin = 0;

    const frame = (time) => {
      const t = time / 1000;
      const dt = Math.min(t - lastTime, 0.033);
      lastTime = t;

      if (turnRef.current !== lastTurn) {
        lastTurn = turnRef.current;
        spin += Math.PI * 2;
        drop();
      }

      falling.forEach((item) => {
        if (item.done && item.wobble < 0.001) return;
        if (item.wait > 0) {
          item.wait -= dt;
          return;
        }
        item.holder.visible = true;
        if (!item.done) {
          item.velocity -= GRAVITY * dt;
          item.y += item.velocity * dt;
          if (item.y <= item.rest) {
            item.y = item.rest;
            item.wobble = Math.min(Math.abs(item.velocity) * 0.022, 0.16);
            item.velocity = -item.velocity * 0.24;
            if (item.velocity < 0.7) item.done = true;
          }
          item.holder.position.y = item.y;
        }
        // A landed coin rocks on its edge and settles.
        item.wobble *= 0.9;
        item.holder.rotation.x = Math.sin(t * 26) * item.wobble;
        item.holder.rotation.z = Math.cos(t * 26) * item.wobble;
      });

      spin *= 0.94;
      hero.position.set(-0.62, 0.95 + (still ? 0 : Math.sin(t * 1.2) * 0.08), 0);
      hero.rotation.set(-0.06, still ? -0.2 : Math.sin(t * 0.7) * 0.42 - spin, 0);

      eased.x += (pointer.x - eased.x) * 0.04;
      eased.y += (pointer.y - eased.y) * 0.04;
      camera.position.set(eased.x * 1.1, distance * 0.22 - eased.y * 0.6, distance);
      camera.lookAt(0, -0.1, 0);
      dust.rotation.y = still ? 0 : Math.sin(t * 0.15) * 0.25;

      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Tall panel (desktop): leave the lower part for the headline. Short strip (phone): fill it.
      const tall = height > 260;
      distance = Math.max(tall ? 11 : 8, 7.6 / camera.aspect);
      if (tall) camera.setViewOffset(width, height, 0, height * 0.12, width, height);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      if (still) frame(0);
    };
    // With motion turned off nothing redraws by itself, so draw again once the emblem arrives.
    if (still) emblem.userData.onReady = () => frame(0);
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();
    if (!still) renderer.setAnimationLoop(frame);

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      key.dispose();
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />;
}
