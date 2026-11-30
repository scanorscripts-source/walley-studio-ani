import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { CHARACTER_PARTS, getCharacterPartLabel, type CharacterPartId } from "./character-rig";
import { countPartKeyframes, getPartRotation, removePartKeyframe, setPartKeyframe, type PartAnimationTracks } from "./part-animation";
import { DAY_PERIODS, getDayPeriod, type DayPeriodId } from "./environment";
import { buildEnvironment, getScenePreset, SCENE_CATALOG } from "./scene-catalog";
import {
  clampCameraDepth,
  DEFAULT_SCENE_SETTINGS,
  getParallaxOffset,
  type CameraMode,
} from "./scene-config";
import {
  clampTimelineTime,
  DEFAULT_TIMELINE_DURATION,
  formatTimelineTime,
  getCharacterPose,
} from "./timeline";

function addTree(scene: THREE.Scene | THREE.Group, x: number, z: number, scale: number, color: number) {
  const tree = new THREE.Group();
  tree.position.set(x, -0.9, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.1, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x694c48, roughness: 1 }),
  );
  trunk.position.y = 0.25;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.95, 9),
    new THREE.MeshStandardMaterial({ color, roughness: 1 }),
  );
  crown.position.y = 0.9;
  tree.add(crown);
  scene.add(tree);
}

type SceneRig = { character: THREE.Group; hemisphere: THREE.HemisphereLight; sunlight: THREE.DirectionalLight; sun: THREE.Mesh; moon: THREE.Mesh; ground: THREE.Mesh };

function createScene(scene: THREE.Scene): SceneRig {
  scene.background = new THREE.Color(0x9bc9e8);
  scene.fog = new THREE.Fog(0x9bc9e8, 10, 24);
  const hemisphere = new THREE.HemisphereLight(0xddeeff, 0x53616d, 2.1);
  scene.add(hemisphere);

  const sunlight = new THREE.DirectionalLight(0xffe1b2, 2.4);
  sunlight.position.set(-4, 7, 6);
  scene.add(sunlight);

  const farHill = new THREE.Mesh(
    new THREE.SphereGeometry(5.4, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x729a91, roughness: 1 }),
  );
  farHill.scale.set(1.65, 0.42, 0.4);
  farHill.position.set(-1.4, -2.35, -4.5);
  scene.add(farHill);

  const nearHill = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x477c70, roughness: 1 }),
  );
  nearHill.scale.set(1.8, 0.48, 0.55);
  nearHill.position.set(2.3, -2.65, -2.1);
  scene.add(nearHill);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 30),
    new THREE.MeshStandardMaterial({ color: 0x355f52, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -1.2, -1.5);
  scene.add(ground);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xffd58a }),
  );
  sun.position.set(3.2, 2.5, -5.5);
  scene.add(sun);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), new THREE.MeshBasicMaterial({ color: 0xdce7ff }));
  moon.position.set(-3.1, 2.1, -5.2);
  moon.visible = false;
  scene.add(moon);

  const character = new THREE.Group();
  character.name = "root";
  character.userData.partId = "root";
  character.position.set(0, -0.55, 0.45);

  const torso = new THREE.Group();
  torso.name = "torso";
  torso.userData.partId = "torso";
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 4, 10), new THREE.MeshStandardMaterial({ color: 0x806bce, roughness: 0.72 }));
  body.position.y = 0.05;
  torso.add(body);
  character.add(torso);

  const headGroup = new THREE.Group();
  headGroup.name = "head";
  headGroup.userData.partId = "head";
  headGroup.position.y = 0.72;
  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), new THREE.MeshStandardMaterial({ color: 0xf0bd98, roughness: 0.8 })));
  const hairGroup = new THREE.Group();
  hairGroup.name = "hair";
  hairGroup.userData.partId = "hair";
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.325, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ color: 0x3c3445, roughness: 1 }));
  hair.position.y = 0.07;
  hairGroup.add(hair);
  headGroup.add(hairGroup);
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x252638 });
  for (const [index, eyeX] of [-0.11, 0.11].entries()) {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = index === 0 ? "eye-left" : "eye-right";
    eyeGroup.userData.partId = eyeGroup.name;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMaterial);
    eye.position.set(eyeX, 0.01, 0.285);
    eyeGroup.add(eye);
    headGroup.add(eyeGroup);
  }
  character.add(headGroup);

  const armMaterial = new THREE.MeshStandardMaterial({ color: 0xf0bd98, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const sideName = side < 0 ? "left" : "right";
    const armGroup = new THREE.Group();
    armGroup.name = `arm-${sideName}`;
    armGroup.userData.partId = armGroup.name;
    armGroup.position.set(side * 0.31, 0.35, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.35, 3, 8), armMaterial);
    arm.position.set(side * 0.08, -0.27, 0);
    arm.rotation.z = side * -0.32;
    armGroup.add(arm);
    const handGroup = new THREE.Group();
    handGroup.name = `hand-${sideName}`;
    handGroup.userData.partId = handGroup.name;
    handGroup.position.set(side * 0.015, -0.5, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), armMaterial);
    handGroup.add(hand);
    armGroup.add(handGroup);
    character.add(armGroup);
  }
  const legMaterial = new THREE.MeshStandardMaterial({ color: 0x354b78, roughness: 0.85 });
  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.name = side < 0 ? "leg-left" : "leg-right";
    legGroup.userData.partId = legGroup.name;
    legGroup.position.set(side * 0.16, -0.22, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.35, 3, 8), legMaterial);
    leg.position.set(0, -0.25, 0);
    legGroup.add(leg);
    character.add(legGroup);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 24),
    new THREE.MeshBasicMaterial({ color: 0x203d39, transparent: true, opacity: 0.28 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -0.96, 0.45);
  scene.add(shadow);
  scene.add(character);
  return { character, hemisphere, sunlight, sun, moon, ground };
}

interface SceneComposerProps {
  initialAnimationTracks?: PartAnimationTracks;
  onAnimationTracksChange?: (tracks: PartAnimationTracks) => void;
}

export default function SceneComposer({ initialAnimationTracks = {}, onAnimationTracksChange }: SceneComposerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraUpdateRef = useRef<((mode: CameraMode, depth: number) => void) | null>(null);
  const timelineUpdateRef = useRef<((time: number) => void) | null>(null);
  const selectionRef = useRef<((part: CharacterPartId | null) => void) | null>(null);
  const environmentUpdateRef = useRef<((period: DayPeriodId) => void) | null>(null);
  const sceneUpdateRef = useRef<((sceneId: string) => void) | null>(null);
  const partRotationUpdateRef = useRef<((partId: CharacterPartId, rotation: number) => void) | null>(null);
  const settingsRef = useRef({
    cameraMode: DEFAULT_SCENE_SETTINGS.cameraMode,
    cameraDepth: DEFAULT_SCENE_SETTINGS.cameraDepth,
    parallaxEnabled: DEFAULT_SCENE_SETTINGS.parallaxEnabled,
  });
  const [cameraMode, setCameraMode] = useState<CameraMode>(DEFAULT_SCENE_SETTINGS.cameraMode);
  const [cameraDepth, setCameraDepth] = useState(DEFAULT_SCENE_SETTINGS.cameraDepth);
  const [parallaxEnabled, setParallaxEnabled] = useState(DEFAULT_SCENE_SETTINGS.parallaxEnabled);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rendererError, setRendererError] = useState(false);
  const [selectedPart, setSelectedPart] = useState<CharacterPartId>("head");
  const [dayPeriod, setDayPeriod] = useState<DayPeriodId>("morning");
  const [sceneId, setSceneId] = useState("scene-1");
  const [sceneSearch, setSceneSearch] = useState("");
  const [sceneCategory, setSceneCategory] = useState("Todas");
  const [animationTracks, setAnimationTracks] = useState<PartAnimationTracks>(initialAnimationTracks);
  const [rotationDegrees, setRotationDegrees] = useState(0);
  const animationTracksRef = useRef<PartAnimationTracks>(animationTracks);
  animationTracksRef.current = animationTracks;
  settingsRef.current = { cameraMode, cameraDepth, parallaxEnabled };

  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;
    const stageCanvas: HTMLCanvasElement = canvasElement;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: stageCanvas,
        antialias: window.devicePixelRatio < 2,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      setRendererError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const rig = createScene(scene);
    let environmentGroup = buildEnvironment("scene-1");
    scene.add(environmentGroup);
    const treeGroup = new THREE.Group();
    treeGroup.name = "environment-tree-assets";
    scene.add(treeGroup);
    let treeAssetsCancelled = false;
    const treeLoader = new FBXLoader();
    const treePlacements = [
      { x: -3.2, z: -1.8, scale: 1.0 },
      { x: -2.4, z: -1.7, scale: 0.72 },
      { x: 3.2, z: -1.5, scale: 0.94 },
    ];
    treeLoader.load(
      `${import.meta.env.BASE_URL}models/tree.fbx`,
      (sourceTree) => {
        if (treeAssetsCancelled) return;
        const bounds = new THREE.Box3().setFromObject(sourceTree);
        const dimensions = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(dimensions.y) || dimensions.y <= 0) return;
        const normalizedScale = 1.9 / dimensions.y;

        // The supplied FBX references an external PNG that was not included.
        // Rebuild its appearance with vertex colors so the original geometry
        // remains intact while trunk and foliage receive natural colors.
        sourceTree.updateMatrixWorld(true);
        sourceTree.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const geometry = object.geometry;
          const position = geometry.getAttribute("position");
          if (!position) return;
          const colors = new Float32Array(position.count * 3);
          const worldVertex = new THREE.Vector3();
          const trunk = new THREE.Color(0x70472d);
          const barkLight = new THREE.Color(0x94613b);
          const leafShadow = new THREE.Color(0x285b32);
          const leaf = new THREE.Color(0x438b3e);
          const leafLight = new THREE.Color(0x75a94b);
          for (let i = 0; i < position.count; i += 1) {
            worldVertex.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
            const height = THREE.MathUtils.clamp((worldVertex.y - bounds.min.y) / dimensions.y, 0, 1);
            const color = new THREE.Color();
            if (height < 0.29) {
              color.copy(trunk).lerp(barkLight, height / 0.29 * 0.35);
            } else {
              const foliageMix = THREE.MathUtils.smoothstep(height, 0.29, 0.48);
              color.copy(barkLight).lerp(leafShadow, foliageMix);
              color.lerp(leaf, THREE.MathUtils.smoothstep(height, 0.38, 0.62));
              color.lerp(leafLight, THREE.MathUtils.smoothstep(height, 0.72, 1) * 0.28);
            }
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
          }
          geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
          if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
          const paintedMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            vertexColors: true,
            roughness: 0.92,
            metalness: 0,
          });
          object.material = paintedMaterial;
          object.castShadow = true;
          object.receiveShadow = true;
        });

        for (const placement of treePlacements) {
          const tree = sourceTree.clone(true);
          tree.scale.multiplyScalar(normalizedScale * placement.scale);
          tree.position.set(placement.x, -0.9, placement.z);
          treeGroup.add(tree);
        }
        render();
      },
      undefined,
      () => {
        if (treeAssetsCancelled) return;
        addTree(treeGroup, -3.2, -1.8, 1.15, 0x477d62);
        addTree(treeGroup, -2.4, -1.7, 0.78, 0x5d946c);
        addTree(treeGroup, 3.2, -1.5, 1.05, 0x477d62);
        render();
      },
    );
    const { character } = rig;
    const partObjects = new Map<CharacterPartId, THREE.Object3D>();
    character.traverse((object) => {
      const id = object.userData.partId as CharacterPartId | undefined;
      if (id && id !== "root") partObjects.set(id, object);
    });
    const dragOffset = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -character.position.z);
    const dragPoint = new THREE.Vector3();
    const dragGrabOffset = new THREE.Vector2();
    let isDragging = false;
    let dragPointerId: number | null = null;
    let highlightedObject: THREE.Object3D | null = null;
    const originalEmissive = new Map<THREE.MeshStandardMaterial, THREE.Color>();

    function highlightPart(partId: CharacterPartId | null) {
      const apply = (root: THREE.Object3D, active: boolean) => root.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (!(material instanceof THREE.MeshStandardMaterial)) return;
          if (!originalEmissive.has(material)) originalEmissive.set(material, material.emissive.clone());
          if (active) { material.emissive.setHex(0x42bde0); material.emissiveIntensity = 0.55; }
          else { material.emissive.copy(originalEmissive.get(material)!); material.emissiveIntensity = 1; }
        });
      });
      if (highlightedObject) apply(highlightedObject, false);
      highlightedObject = null;
      if (!partId) return;
      character.traverse((object) => { if (object.name === partId) highlightedObject = object; });
      if (highlightedObject) apply(highlightedObject, true);
    }
    const aspect = Math.max(stageCanvas.clientWidth, 1) / Math.max(stageCanvas.clientHeight, 1);
    const perspectiveCamera = new THREE.PerspectiveCamera(42, aspect, 0.1, 60);
    const orthographicCamera = new THREE.OrthographicCamera(-4 * aspect, 4 * aspect, 4, -4, 0.1, 60);
    let activeCamera: THREE.Camera = perspectiveCamera;

    function render() {
      renderer.render(scene, activeCamera);
    }

    function updateCamera(mode: CameraMode, requestedDepth: number) {
      const depth = clampCameraDepth(requestedDepth);
      activeCamera = mode === "perspective" ? perspectiveCamera : orthographicCamera;
      activeCamera.position.set(0, 0.15, depth);
      if (mode === "orthographic") {
        orthographicCamera.zoom = 8 / depth;
        orthographicCamera.updateProjectionMatrix();
      }
      activeCamera.lookAt(0, -0.15, -1.2);
      render();
    }

    function updateTimeline(time: number) {
      const pose = getCharacterPose(time);
      character.position.x = pose.x + dragOffset.x;
      character.position.y = -0.55 + pose.y + dragOffset.y;
      character.rotation.z = pose.rotation;
      for (const [partId, object] of partObjects) {
        object.rotation.z = getPartRotation(animationTracksRef.current, partId, time);
      }
      render();
    }

    function updateScene(nextSceneId: string) {
      scene.remove(environmentGroup);
      environmentGroup.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      environmentGroup = buildEnvironment(nextSceneId);
      scene.add(environmentGroup);
      const preset = getScenePreset(nextSceneId);
      treeGroup.visible = preset.kind !== "interior" && preset.kind !== "muralha";
      scene.background = new THREE.Color(preset.sky);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(preset.sky);
      if (rig.ground.material instanceof THREE.MeshStandardMaterial) rig.ground.material.color.setHex(preset.ground);
      render();
    }

    function updateEnvironment(periodId: DayPeriodId) {
      const period = getDayPeriod(periodId);
      scene.background = new THREE.Color(period.sky);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(period.fog);
      if (rig.ground.material instanceof THREE.MeshStandardMaterial) rig.ground.material.color.setHex(period.ground);
      rig.hemisphere.intensity = period.ambient;
      rig.sunlight.intensity = period.sun;
      rig.sunlight.color.setHex(period.sunColor);
      rig.sun.visible = period.sunVisible;
      rig.moon.visible = period.moonVisible;
      render();
    }

    function resize() {
      const width = Math.max(stageCanvas.clientWidth, 1);
      const height = Math.max(stageCanvas.clientHeight, 1);
      const nextAspect = width / height;
      renderer.setSize(width, height, false);
      perspectiveCamera.aspect = nextAspect;
      perspectiveCamera.updateProjectionMatrix();
      orthographicCamera.left = -4 * nextAspect;
      orthographicCamera.right = 4 * nextAspect;
      orthographicCamera.updateProjectionMatrix();
      render();
    }

    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(stageCanvas);
    window.addEventListener("resize", resize);

    const handlePointerMove = (event: PointerEvent) => {
      if (isDragging) {
        const bounds = stageCanvas.getBoundingClientRect();
        if (bounds.width > 0 && bounds.height > 0) {
          pointerNdc.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -(((event.clientY - bounds.top) / bounds.height) * 2 - 1));
          raycaster.setFromCamera(pointerNdc, activeCamera);
          if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
            const pose = getCharacterPose(Number(stageCanvas.dataset.timelineTime ?? 0));
            character.position.x = dragPoint.x - dragGrabOffset.x;
            character.position.y = dragPoint.y - dragGrabOffset.y;
            dragOffset.set(character.position.x - pose.x, character.position.y - (-0.55 + pose.y));
            render();
          }
        }
        return;
      }
      const current = settingsRef.current;
      if (!current.parallaxEnabled) return;
      const bounds = stageCanvas.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return;
      const pointerX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      const pointerY = -(((event.clientY - bounds.top) / bounds.height) * 2 - 1);
      const offset = getParallaxOffset(pointerX, pointerY, 8, true);
      activeCamera.position.x = offset.x * 5;
      activeCamera.position.y = 0.15 + offset.y * 5;
      activeCamera.lookAt(0, -0.15, -1.2);
      render();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const bounds = stageCanvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointerNdc.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -(((event.clientY - bounds.top) / bounds.height) * 2 - 1));
      raycaster.setFromCamera(pointerNdc, activeCamera);
      const hit = raycaster.intersectObject(character, true)[0];
      if (!hit) { highlightPart(null); selectionRef.current?.(null); return; }
      let node: THREE.Object3D | null = hit.object;
      let partId: CharacterPartId = "root";
      while (node && node !== character) {
        if (typeof node.userData.partId === "string") { partId = node.userData.partId as CharacterPartId; break; }
        node = node.parent;
      }
      selectionRef.current?.(partId); highlightPart(partId);
      setIsPlaying(false);
      isDragging = true; dragPointerId = event.pointerId;
      stageCanvas.setPointerCapture(event.pointerId);
      dragPlane.constant = -character.position.z;
      if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) dragGrabOffset.set(dragPoint.x - character.position.x, dragPoint.y - character.position.y);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (dragPointerId !== event.pointerId) return;
      isDragging = false;
      if (stageCanvas.hasPointerCapture(event.pointerId)) stageCanvas.releasePointerCapture(event.pointerId);
      dragPointerId = null;
    };

    const handlePointerLeave = () => {
      if (isDragging) return;
      const current = settingsRef.current;
      updateCamera(current.cameraMode, current.cameraDepth);
    };

    stageCanvas.addEventListener("pointerdown", handlePointerDown);
    stageCanvas.addEventListener("pointerup", handlePointerUp);
    stageCanvas.addEventListener("pointercancel", handlePointerUp);
    stageCanvas.addEventListener("pointermove", handlePointerMove);
    stageCanvas.addEventListener("pointerleave", handlePointerLeave);
    partRotationUpdateRef.current = (partId, rotation) => {
      const object = partObjects.get(partId);
      if (object) { object.rotation.z = rotation; render(); }
    };
    cameraUpdateRef.current = updateCamera;
    timelineUpdateRef.current = updateTimeline;
    selectionRef.current = (partId) => { setSelectedPart(partId ?? "root"); highlightPart(partId); };
    environmentUpdateRef.current = updateEnvironment;
    sceneUpdateRef.current = updateScene;
    updateCamera(settingsRef.current.cameraMode, settingsRef.current.cameraDepth);
    updateTimeline(0);
    resize();

    return () => {
      treeAssetsCancelled = true;
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      stageCanvas.removeEventListener("pointerdown", handlePointerDown);
      stageCanvas.removeEventListener("pointerup", handlePointerUp);
      stageCanvas.removeEventListener("pointercancel", handlePointerUp);
      stageCanvas.removeEventListener("pointermove", handlePointerMove);
      stageCanvas.removeEventListener("pointerleave", handlePointerLeave);
      cameraUpdateRef.current = null;
      timelineUpdateRef.current = null;
      selectionRef.current = null;
      environmentUpdateRef.current = null;
      sceneUpdateRef.current = null;
      partRotationUpdateRef.current = null;
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    cameraUpdateRef.current?.(cameraMode, cameraDepth);
  }, [cameraMode, cameraDepth]);

  useEffect(() => {
    timelineUpdateRef.current?.(currentTime);
    if (canvasRef.current) canvasRef.current.dataset.timelineTime = String(currentTime);
  }, [currentTime, animationTracks]);

  useEffect(() => {
    setRotationDegrees(getPartRotation(animationTracks, selectedPart, currentTime) * 180 / Math.PI);
  }, [selectedPart, currentTime, animationTracks]);

  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;
    let lastUiUpdate = 0;
    const startTime = performance.now() - currentTime * 1000;

    const tick = (now: number) => {
      const nextTime = clampTimelineTime((now - startTime) / 1000);
      timelineUpdateRef.current?.(nextTime);
      if (now - lastUiUpdate >= 33 || nextTime >= DEFAULT_TIMELINE_DURATION) {
        setCurrentTime(nextTime);
        lastUiUpdate = now;
      }
      if (nextTime >= DEFAULT_TIMELINE_DURATION) {
        setIsPlaying(false);
        return;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isPlaying]);

  useEffect(() => {
    sceneUpdateRef.current?.(sceneId);
  }, [sceneId]);

  function handleRotationChange(value: number) {
    setRotationDegrees(value);
    partRotationUpdateRef.current?.(selectedPart, value * Math.PI / 180);
  }

  function handleAddKeyframe() {
    if (selectedPart === "root") return;
    const next = setPartKeyframe(animationTracks, selectedPart, currentTime, rotationDegrees * Math.PI / 180);
    setAnimationTracks(next);
    onAnimationTracksChange?.(next);
  }

  function handleRemoveKeyframe() {
    if (selectedPart === "root") return;
    const next = removePartKeyframe(animationTracks, selectedPart, currentTime);
    setAnimationTracks(next);
    onAnimationTracksChange?.(next);
  }

  function handlePlayPause() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentTime >= DEFAULT_TIMELINE_DURATION) setCurrentTime(0);
    setIsPlaying(true);
  }

  function handleScrub(value: number) {
    setIsPlaying(false);
    const nextTime = clampTimelineTime(value);
    setCurrentTime(nextTime);
    timelineUpdateRef.current?.(nextTime);
  }

  return (
    <section className="composer-panel" aria-label="Compositor de cena 2.5D">
      <div className="composer-heading">
        <div>
          <p className="eyebrow">FASE 5 · ANIMAÇÃO POR PARTES</p>
          <h2>Compositor 2.5D</h2>
          <p className="muted">Pré-visualização da cena com câmera ajustável e personagem animado pela timeline.</p>
        </div>
        <span className="composer-version">THREE.JS</span>
      </div>

      <div className="composer-stage">
        <canvas
          ref={canvasRef}
          className="composer-canvas"
          aria-label="Pré-visualização 3D de um personagem em movimento em um cenário com montanhas e árvores"
        />
        {rendererError && (
          <div className="renderer-fallback" role="alert">
            Seu navegador ou dispositivo não disponibilizou WebGL para esta pré-visualização.
          </div>
        )}
        <span className="stage-caption">{getScenePreset(sceneId).name.toUpperCase()} · {formatTimelineTime(currentTime)} · CLIQUE E ARRASTE</span>
      </div>

      <section className="timeline-panel" aria-label="Linha do tempo da animação">
        <div className="timeline-toolbar">
          <div>
            <p className="eyebrow">ANIMAÇÃO</p>
            <h3>Linha do tempo</h3>
          </div>
          <div className="timeline-actions">
            <span className="timeline-clock" aria-live="off">{formatTimelineTime(currentTime)} / 00:10.00</span>
            <button type="button" className="timeline-play" onClick={handlePlayPause}>
              {isPlaying ? "Ⅱ Pausar" : "▶ Reproduzir"}
            </button>
          </div>
        </div>
        <label className="timeline-scrubber">
          <span className="sr-only">Posição na linha do tempo</span>
          <input
            type="range"
            min="0"
            max={DEFAULT_TIMELINE_DURATION}
            step="0.01"
            value={currentTime}
            onChange={(event) => handleScrub(Number(event.target.value))}
            aria-label="Posição na linha do tempo, de zero a dez segundos"
          />
        </label>
        <div className="timeline-ruler" aria-hidden="true">
          <span>00:00</span><span>00:02</span><span>00:04</span><span>00:06</span><span>00:08</span><span>00:10</span>
        </div>
        <div className="timeline-track">
          <span className="timeline-track-name">Personagem</span>
          <div className="timeline-track-lane">
            <div className="timeline-clip"><span>Movimento · percurso</span></div>
            <div className="timeline-playhead" style={{ left: `${(currentTime / DEFAULT_TIMELINE_DURATION) * 100}%` }} />
          </div>
        </div>
        <p className="timeline-hint">Arraste o controle para percorrer a cena ou reproduza para ver o personagem atravessar o cenário.</p>
      </section>

      <section className="keyframe-panel" aria-label="Animação por partes do personagem">
        <div className="rig-heading">
          <div><p className="eyebrow">ANIMAÇÃO POR PARTES</p><h3>Quadros-chave</h3></div>
          <span className="rig-selected">{countPartKeyframes(animationTracks)} keyframes</span>
        </div>
        <div className="keyframe-editor">
          <label className="depth-control">
            <span className="control-label">{getCharacterPartLabel(selectedPart)} · rotação <strong>{Math.round(rotationDegrees)}°</strong></span>
            <input type="range" min="-180" max="180" step="1" value={rotationDegrees} disabled={selectedPart === "root"} onChange={(event) => handleRotationChange(Number(event.target.value))} aria-label="Rotação da parte selecionada" />
          </label>
          <div className="keyframe-actions">
            <button type="button" className="timeline-play" onClick={handleAddKeyframe} disabled={selectedPart === "root"}>＋ Marcar quadro em {formatTimelineTime(currentTime)}</button>
            <button type="button" className="keyframe-delete" onClick={handleRemoveKeyframe} disabled={selectedPart === "root" || !(animationTracks[selectedPart] ?? []).some((frame) => Math.abs(frame.time - currentTime) < 0.001)}>Excluir quadro atual</button>
          </div>
        </div>
        <div className="keyframe-tracks">
          {CHARACTER_PARTS.filter((part) => part.id !== "root").map((part) => {
            const frames = animationTracks[part.id] ?? [];
            return <div className="keyframe-track" key={part.id}>
              <button type="button" className={selectedPart === part.id ? "keyframe-track-name is-selected" : "keyframe-track-name"} onClick={() => setSelectedPart(part.id)}>{part.label}</button>
              <div className="keyframe-track-lane" aria-label={`Trilha de ${part.label}, ${frames.length} quadros-chave`}>
                {frames.map((frame) => <button key={frame.time} type="button" className="keyframe-diamond" style={{ left: `${(frame.time / DEFAULT_TIMELINE_DURATION) * 100}%` }} title={`${formatTimelineTime(frame.time)} · ${Math.round(frame.rotation * 180 / Math.PI)} graus`} aria-label={`Selecionar quadro em ${formatTimelineTime(frame.time)}`} onClick={() => handleScrub(frame.time)} />)}
                <span className="timeline-playhead" style={{ left: `${(currentTime / DEFAULT_TIMELINE_DURATION) * 100}%` }} />
              </div>
            </div>;
          })}
        </div>
        <p className="timeline-hint">Selecione uma parte, ajuste a rotação e marque um quadro. Ao criar outro quadro em um tempo diferente, a rotação é interpolada suavemente durante a reprodução.</p>
      </section>

      <section className="rig-panel" aria-label="Hierarquia do personagem">
        <div className="rig-heading"><div><p className="eyebrow">ESTRUTURA DO PERSONAGEM</p><h3>Partes e hierarquia</h3></div><span className="rig-selected">Selecionado: {CHARACTER_PARTS.find((part) => part.id === selectedPart)?.label ?? "Nenhum"}</span></div>
        <div className="rig-parts">{CHARACTER_PARTS.map((part) => <button key={part.id} type="button" className={selectedPart === part.id ? "rig-part is-selected" : "rig-part"} style={{ "--part-depth": part.parent === "root" ? 0 : part.parent === "head" || part.parent === "arm-left" || part.parent === "arm-right" ? 1 : 2 } as React.CSSProperties} onClick={() => setSelectedPart(part.id)} aria-pressed={selectedPart === part.id}><span className="rig-part-dot" />{part.label}</button>)}</div>
        <p className="timeline-hint">Os identificadores internos são fixos para que os futuros keyframes reconheçam sempre a mesma parte do corpo.</p>
      </section>

      <section className="environment-panel" aria-label="Biblioteca de cenários">
        <div className="rig-heading"><div><p className="eyebrow">BIBLIOTECA DE AMBIENTES</p><h3>100 locais para suas cenas</h3></div><span className="rig-selected">{SCENE_CATALOG.length} ambientes</span></div>
        <label className="scene-picker-label" htmlFor="scene-search">Pesquisar ambiente</label>
        <input id="scene-search" className="scene-picker scene-search" value={sceneSearch} onChange={(event) => setSceneSearch(event.target.value)} placeholder="Digite: casa, igreja, rua, cemitério..." />
        <label className="scene-picker-label" htmlFor="scene-category">Filtrar categoria</label>
        <select id="scene-category" className="scene-picker" value={sceneCategory} onChange={(event) => setSceneCategory(event.target.value)}>
          <option value="Todas">Todas as categorias</option>
          {Array.from(new Set(SCENE_CATALOG.map((preset) => preset.category))).map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <label className="scene-picker-label" htmlFor="scene-preset">Escolha um local ({SCENE_CATALOG.filter((preset) => (sceneCategory === "Todas" || preset.category === sceneCategory) && preset.name.toLocaleLowerCase("pt-BR").includes(sceneSearch.toLocaleLowerCase("pt-BR"))).length} resultados)</label>
        <select id="scene-preset" className="scene-picker" value={sceneId} onChange={(event) => setSceneId(event.target.value)}>
          {SCENE_CATALOG.filter((preset) => (sceneCategory === "Todas" || preset.category === sceneCategory) && preset.name.toLocaleLowerCase("pt-BR").includes(sceneSearch.toLocaleLowerCase("pt-BR"))).map((preset) => <option key={preset.id} value={preset.id}>{preset.category} · {preset.name}</option>)}
        </select>
        <p className="timeline-hint">Cada local possui composição própria, com elementos adequados ao tipo de ambiente. Selecione outro para trocar o cenário sem alterar o personagem ou a animação.</p>
      </section>

      <section className="environment-panel" aria-label="Período do dia do cenário">
        <div className="rig-heading"><div><p className="eyebrow">AMBIENTE</p><h3>Período do dia</h3></div><span className="rig-selected">{DAY_PERIODS.find((period) => period.id === dayPeriod)?.label}</span></div>
        <div className="environment-options">{DAY_PERIODS.map((period) => <button key={period.id} type="button" className={dayPeriod === period.id ? "environment-option is-selected" : "environment-option"} onClick={() => setDayPeriod(period.id)} aria-pressed={dayPeriod === period.id}><span className={`environment-swatch period-${period.id}`} />{period.label}</button>)}</div>
      </section>

      <div className="composer-controls">
        <div className="camera-control">
          <span className="control-label">Câmera</span>
          <div className="segmented-buttons">
            <button
              type="button"
              className={cameraMode === "perspective" ? "is-selected" : ""}
              aria-pressed={cameraMode === "perspective"}
              onClick={() => setCameraMode("perspective")}
            >
              Perspectiva
            </button>
            <button
              type="button"
              className={cameraMode === "orthographic" ? "is-selected" : ""}
              aria-pressed={cameraMode === "orthographic"}
              onClick={() => setCameraMode("orthographic")}
            >
              Ortográfica
            </button>
          </div>
        </div>

        <label className="depth-control">
          <span className="control-label">Profundidade da câmera <strong>{cameraDepth.toFixed(1)}</strong></span>
          <input
            type="range"
            min="5"
            max="12"
            step="0.5"
            value={cameraDepth}
            onChange={(event) => setCameraDepth(clampCameraDepth(Number(event.target.value)))}
          />
        </label>

        <label className="parallax-toggle">
          <input
            type="checkbox"
            checked={parallaxEnabled}
            onChange={(event) => setParallaxEnabled(event.target.checked)}
          />
          <span>Parallax ao mover o ponteiro</span>
        </label>
      </div>
    </section>
  );
}
