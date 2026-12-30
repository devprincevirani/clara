import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type SceneOptions = {
  /** Larger than 1 brings it closer. */
  fit: number;
  /** Radians each second. */
  spin: number;
  /** Less movement: it only turns when somebody drags it. */
  calm: boolean;
  /** This device cannot draw it fast enough. Stop it and show the photo. */
  onSlow: () => void;
};

/** After this many pictures we know whether the device is fast enough. */
const trial = 24;
/** More milliseconds than this for one picture, and turning is not smooth. */
const slowest = 50;

/**
 * The real croissant, a 3D scan. This file and "three" are loaded only after
 * the page can be used, see croissant.tsx. Returns how to stop it.
 */
export async function showCroissant(
  canvas: HTMLCanvasElement,
  { fit, spin, calm, onSlow }: SceneOptions,
  signal: AbortSignal,
) {
  const { scene: model } = await new GLTFLoader().loadAsync(
    "/pictures/croissant/croissant.gltf",
  );
  signal.throwIfAborted();

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0.9, 6.4);
  camera.lookAt(0, 0, 0);

  const surroundings = new PMREMGenerator(renderer);
  scene.environment = surroundings.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;
  surroundings.dispose();

  // Warm light like a kitchen from the front, cool light on the back edge.
  const front = new DirectionalLight(0xffe2bd, 3.6);
  front.position.set(-3, 4.2, 3);
  front.castShadow = true;
  front.shadow.mapSize.set(1024, 1024);
  front.shadow.bias = -0.0006;
  front.shadow.normalBias = 0.02;
  Object.assign(front.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  const edge = new DirectionalLight(0xbfd4ff, 2.2);
  edge.position.set(3.4, 1.5, -3.2);
  scene.add(front, edge);

  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  model.position.sub(box.getCenter(new Vector3()));
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.castShadow = part.receiveShadow = true;
    if (!(part.material instanceof MeshStandardMaterial)) return;
    for (const texture of [part.material.map, part.material.normalMap]) {
      if (texture) texture.anisotropy = 8;
    }
  });

  const turning = new Group();
  turning.add(model);
  turning.scale.setScalar(2.7 / Math.max(size.x, size.y, size.z));
  const lying = size.z > size.x ? Math.PI / 2 : 0;
  const tilting = new Group();
  tilting.add(turning);
  tilting.rotation.z = -0.16;
  scene.add(tilting);

  let angle = -0.5;
  let tilt = 0;
  let speed = 0;
  let drag: { x: number; y: number } | null = null;
  let seen = true;
  let frame = 0;
  let last = 0;
  let drawn = 0;
  let slow = 0;

  function draw() {
    turning.rotation.y = lying + angle;
    tilting.rotation.x = 0.32 + tilt;
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // In a narrow frame the camera steps back, so that both ends stay in view.
    camera.position.z = (6.4 * Math.max(1, 1.25 / camera.aspect)) / fit;
    camera.updateProjectionMatrix();
    draw();
  }

  /** A dialog lies over the page and hides it from screen readers too. */
  const covered = () => Boolean(canvas.parentElement?.closest("[aria-hidden=true]"));

  function step(time: number) {
    frame = requestAnimationFrame(step);
    if (covered()) {
      last = 0;
      return;
    }
    if (last && drawn < trial) {
      drawn++;
      if (time - last > slowest) slow++;
      // Counted, so that one long wait at the start does not decide it.
      if (drawn === trial && slow > trial / 2) return onSlow();
    }
    const seconds = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    if (!drag) {
      angle += spin * seconds + speed;
      speed *= 0.94;
    }
    draw();
  }

  /** Moves only while somebody can see it. */
  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    if (seen && !document.hidden && !calm) frame = requestAnimationFrame(step);
  }

  const visible = new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? true;
    update();
  });
  visible.observe(canvas);
  const sized = new ResizeObserver(resize);
  sized.observe(canvas);

  const release = () => {
    drag = null;
    canvas.style.cursor = "grab";
  };
  const listen = { signal };
  document.addEventListener("visibilitychange", update, listen);
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      drag = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    },
    listen,
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!drag) return;
      speed = (event.clientX - drag.x) * 0.008;
      angle += speed;
      tilt = Math.max(-0.7, Math.min(0.9, tilt + (event.clientY - drag.y) * 0.005));
      drag = { x: event.clientX, y: event.clientY };
      if (calm) draw();
    },
    listen,
  );
  canvas.addEventListener("pointerup", release, listen);
  canvas.addEventListener("pointercancel", release, listen);
  release();
  resize();
  update();

  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    visible.disconnect();
    sized.disconnect();
    renderer.dispose();
  });
}
