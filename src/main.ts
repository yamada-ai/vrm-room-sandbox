import "./style.css";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMHumanBoneName, VRMUtils, VRMLoaderPlugin } from "@pixiv/three-vrm";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app container");
}

const statusEl = document.querySelector<HTMLDivElement>("#status");
const toggleRotate = document.querySelector<HTMLInputElement>("#toggle-rotate");
const toggleBreath = document.querySelector<HTMLInputElement>("#toggle-breath");
const focusBtn = document.querySelector<HTMLButtonElement>("#btn-focus");

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#fef6ff", 6, 16);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0.8, 1.55, 3.8);

const clock = new THREE.Clock();
let autoRotate = true;
let breathing = true;
let vrm: any = null;

const target = new THREE.Vector3(0, 1.2, 0);
const roomGroup = new THREE.Group();
scene.add(roomGroup);

const lightRig = new THREE.Group();
scene.add(lightRig);

const hemi = new THREE.HemisphereLight(0xffe9f1, 0xbfd7ff, 0.75);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(2.5, 5, 2.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 10;
keyLight.shadow.camera.left = -3.5;
keyLight.shadow.camera.right = 3.5;
keyLight.shadow.camera.top = 3.5;
keyLight.shadow.camera.bottom = -3.5;
scene.add(keyLight);

const fillLight = new THREE.PointLight(0xffcbe3, 0.8, 8);
fillLight.position.set(-1.8, 2.4, 1.5);
scene.add(fillLight);

const floorMat = new THREE.MeshStandardMaterial({
  color: 0xf9f1f7,
  roughness: 0.9,
});
const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
roomGroup.add(floor);

const wallMat = new THREE.MeshStandardMaterial({
  color: 0xfff4fb,
  roughness: 0.95,
});
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.5), wallMat);
backWall.position.set(0, 1.7, -2.6);
roomGroup.add(backWall);

const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.5), wallMat);
sideWall.position.set(2.5, 1.7, 0.2);
sideWall.rotation.y = -Math.PI / 2;
roomGroup.add(sideWall);

const deskMat = new THREE.MeshStandardMaterial({
  color: 0xffdbe7,
  roughness: 0.6,
});
const woodMat = new THREE.MeshStandardMaterial({
  color: 0xf7c9a7,
  roughness: 0.7,
});

const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.7), woodMat);
deskTop.position.set(-0.4, 0.9, -0.3);
deskTop.castShadow = true;
deskTop.receiveShadow = true;
roomGroup.add(deskTop);

const deskLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), deskMat);
for (const [x, z] of [
  [-1.1, -0.55],
  [0.3, -0.55],
  [-1.1, -0.05],
  [0.3, -0.05],
]) {
  const leg = deskLeg.clone();
  leg.position.set(x, 0.45, z);
  leg.castShadow = true;
  roomGroup.add(leg);
}

const chairMat = new THREE.MeshStandardMaterial({
  color: 0xd9e8ff,
  roughness: 0.6,
});
const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), chairMat);
chairSeat.position.set(-0.4, 0.55, 0.25);
chairSeat.castShadow = true;
roomGroup.add(chairSeat);

const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.08), chairMat);
chairBack.position.set(-0.4, 0.85, 0.5);
chairBack.castShadow = true;
roomGroup.add(chairBack);

const bedMat = new THREE.MeshStandardMaterial({
  color: 0xf2e6ff,
  roughness: 0.8,
});
const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 2.2), bedMat);
bed.position.set(1.4, 0.2, -0.9);
bed.castShadow = true;
bed.receiveShadow = true;
roomGroup.add(bed);

const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.7,
}));
pillow.position.set(1.1, 0.42, -1.6);
roomGroup.add(pillow);

const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.35), new THREE.MeshStandardMaterial({
  color: 0xf1f1f7,
  roughness: 0.4,
}));
laptop.position.set(-0.4, 0.96, -0.25);
roomGroup.add(laptop);

const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.02), new THREE.MeshStandardMaterial({
  color: 0xb9d9ff,
  emissive: 0x95c7ff,
  emissiveIntensity: 0.6,
  roughness: 0.2,
}));
laptopScreen.position.set(-0.4, 1.15, -0.42);
laptopScreen.rotation.x = -0.1;
roomGroup.add(laptopScreen);

const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 24), new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.2,
}));
cup.position.set(-0.1, 0.98, -0.25);
cup.castShadow = true;
roomGroup.add(cup);

const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({
  color: 0xfff0f6,
  roughness: 1,
}));
rug.rotation.x = -Math.PI / 2;
rug.position.set(-0.3, 0.01, 0.1);
roomGroup.add(rug);

const moodButtons = document.querySelectorAll<HTMLButtonElement>("[data-mood]");
const styleButtons = document.querySelectorAll<HTMLButtonElement>("[data-style]");

function setActive(buttons: NodeListOf<HTMLButtonElement>, target: HTMLButtonElement) {
  buttons.forEach((btn) => btn.classList.remove("is-active"));
  target.classList.add("is-active");
}

function setMood(mood: string) {
  switch (mood) {
    case "sunset":
      scene.fog?.color.set("#ffd7c2");
      hemi.color.set("#ffe5d2");
      hemi.groundColor.set("#ffc3d9");
      keyLight.color.set("#ffd1b3");
      fillLight.color.set("#ffd1e5");
      break;
    case "night":
      scene.fog?.color.set("#d7e2ff");
      hemi.color.set("#cdd7ff");
      hemi.groundColor.set("#b0b8ff");
      keyLight.color.set("#c7d8ff");
      fillLight.color.set("#b7c8ff");
      break;
    default:
      scene.fog?.color.set("#fef6ff");
      hemi.color.set("#ffe9f1");
      hemi.groundColor.set("#bfd7ff");
      keyLight.color.set("#ffffff");
      fillLight.color.set("#ffcbe3");
  }
}

function setStyle(style: string) {
  if (!statusEl) return;
  statusEl.textContent = `style: ${style}`;
}

moodButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActive(moodButtons, button);
    setMood(button.dataset.mood ?? "morning");
  });
});

styleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActive(styleButtons, button);
    setStyle(button.dataset.style ?? "normal");
  });
});

if (toggleRotate) {
  toggleRotate.addEventListener("change", () => {
    autoRotate = toggleRotate.checked;
  });
}

if (toggleBreath) {
  toggleBreath.addEventListener("change", () => {
    breathing = toggleBreath.checked;
  });
}

if (focusBtn) {
  focusBtn.addEventListener("click", () => {
    camera.position.set(0.3, 1.35, 2.1);
  });
}

async function loadVRM() {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  const gltf = await loader.loadAsync("/models/avatar.vrm");
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.removeUnnecessaryJoints(gltf.scene);

  vrm = gltf.userData.vrm;
  if (!vrm) {
    throw new Error("VRM not found in GLTF");
  }

  vrm.scene.position.set(0, 0, 0);
  vrm.scene.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
    }
  });

  scene.add(vrm.scene);
  if (statusEl) statusEl.textContent = "ready";
}

void loadVRM();

function updateVrmIdle(elapsed: number) {
  if (!vrm) return;
  const head = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
  const neck = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Neck);
  const chest = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Chest);

  if (head) {
    head.rotation.y = 0.25 * Math.sin(elapsed * 0.35);
    head.rotation.x = 0.08 * Math.sin(elapsed * 0.55);
  }
  if (neck) {
    neck.rotation.z = 0.05 * Math.sin(elapsed * 0.5 + 1.2);
  }
  if (chest && breathing) {
    chest.rotation.x = 0.05 * Math.sin(elapsed * 1.1);
  }
}

function animate() {
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  if (autoRotate) {
    const orbit = 3.8 + Math.sin(elapsed * 0.2) * 0.15;
    camera.position.x = Math.cos(elapsed * 0.12) * orbit;
    camera.position.z = Math.sin(elapsed * 0.12) * orbit;
  }

  camera.lookAt(target);

  updateVrmIdle(elapsed);
  if (vrm) {
    vrm.update(delta);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setMood("morning");
setStyle("calm");
