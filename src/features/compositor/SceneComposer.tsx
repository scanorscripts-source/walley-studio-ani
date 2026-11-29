import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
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

function addTree(scene: THREE.Scene, x: number, z: number, scale: number, color: number) {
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

function createScene(scene: THREE.Scene): THREE.Group {
  scene.background = new THREE.Color(0x9bc9e8);
  scene.fog = new THREE.Fog(0x9bc9e8, 10, 24);
  scene.add(new THREE.HemisphereLight(0xddeeff, 0x53616d, 2.1));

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

  addTree(scene, -3.2, -1.8, 1.15, 0x477d62);
  addTree(scene, -2.4, -1.7, 0.78, 0x5d946c);
  addTree(scene, 3.2, -1.5, 1.05, 0x477d62);

  const character = new THREE.Group();
  character.position.set(0, -0.55, 0.45);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.34, 0.62, 4, 10),
    new THREE.MeshStandardMaterial({ color: 0x806bce, roughness: 0.72 }),
  );
  body.position.y = 0.05;
  character.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0xf0bd98, roughness: 0.8 }),
  );
  head.position.y = 0.72;
  character.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({ color: 0x3c3445, roughness: 1 }),
  );
  hair.position.y = 0.79;
  character.add(hair);

  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x252638 });
  for (const eyeX of [-0.11, 0.11]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMaterial);
    eye.position.set(eyeX, 0.73, 0.285);
    character.add(eye);
  }

  const armMaterial = new THREE.MeshStandardMaterial({ color: 0xf0bd98, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.35, 3, 8), armMaterial);
    arm.position.set(side * 0.39, 0.08, 0);
    arm.rotation.z = side * -0.32;
    character.add(arm);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 24),
    new THREE.MeshBasicMaterial({ color: 0x203d39, transparent: true, opacity: 0.28 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -0.96, 0.45);
  scene.add(shadow);
  scene.add(character);
  return character;
}

export default function SceneComposer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraUpdateRef = useRef<((mode: CameraMode, depth: number) => void) | null>(null);
  const timelineUpdateRef = useRef<((time: number) => void) | null>(null);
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
    const character = createScene(scene);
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
      character.position.x = pose.x;
      character.position.y = -0.55 + pose.y;
      character.rotation.z = pose.rotation;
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

    const handlePointerLeave = () => {
      const current = settingsRef.current;
      updateCamera(current.cameraMode, current.cameraDepth);
    };

    stageCanvas.addEventListener("pointermove", handlePointerMove);
    stageCanvas.addEventListener("pointerleave", handlePointerLeave);
    cameraUpdateRef.current = updateCamera;
    timelineUpdateRef.current = updateTimeline;
    updateCamera(settingsRef.current.cameraMode, settingsRef.current.cameraDepth);
    updateTimeline(0);
    resize();

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      stageCanvas.removeEventListener("pointermove", handlePointerMove);
      stageCanvas.removeEventListener("pointerleave", handlePointerLeave);
      cameraUpdateRef.current = null;
      timelineUpdateRef.current = null;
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
  }, [currentTime]);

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
          <p className="eyebrow">FASE 3 · PRIMEIRA ENTREGA</p>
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
        <span className="stage-caption">CENA 01 · {formatTimelineTime(currentTime)}</span>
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
