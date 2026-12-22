import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import type { DronePose, Marker, Vec3 } from "@/shared/types";

type RoofViewerProps = {
  scanUrl: string;
  pose: DronePose | null;
  trail: Vec3[];
  markers: Marker[];
};

function toVec(v: Vec3): THREE.Vector3 {
  return new THREE.Vector3(v[0], v[1], v[2]);
}

function colorByHeightIfFlat(geometry: THREE.BufferGeometry): void {
  const position = geometry.getAttribute("position");
  if (!position) return;
  const existing = geometry.getAttribute("color");
  let flat = !existing;
  if (existing) {
    const firstR = existing.getX(0);
    const firstG = existing.getY(0);
    const firstB = existing.getZ(0);
    flat = true;
    const step = Math.max(1, Math.floor(existing.count / 200));
    for (let i = 0; i < existing.count; i += step) {
      if (
        Math.abs(existing.getX(i) - firstR) > 0.02 ||
        Math.abs(existing.getY(i) - firstG) > 0.02 ||
        Math.abs(existing.getZ(i) - firstB) > 0.02
      ) {
        flat = false;
        break;
      }
    }
  }
  if (!flat) return;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < position.count; i++) {
    minZ = Math.min(minZ, position.getZ(i));
    maxZ = Math.max(maxZ, position.getZ(i));
  }
  const colors = new Float32Array(position.count * 3);
  const span = Math.max(0.001, maxZ - minZ);
  for (let i = 0; i < position.count; i++) {
    const t = (position.getZ(i) - minZ) / span;
    colors[i * 3] = 0.45 + t * 0.5;
    colors[i * 3 + 1] = 0.32 + t * 0.4;
    colors[i * 3 + 2] = 0.22 + t * 0.15;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function makeDrone(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.7, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.2, roughness: 0.4 }),
  );
  group.add(body);
  const armMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
  for (const [x, y] of [
    [0.55, 0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [-0.55, -0.55],
  ] as const) {
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), armMat);
    rotor.rotation.x = Math.PI / 2;
    rotor.position.set(x, y, 0.08);
    group.add(rotor);
  }
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.35, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444 }),
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.5, 0);
  group.add(nose);
  return group;
}

function makeLabelSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(15,18,24,0.82)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.font = "48px sans-serif";
    ctx.fillText(text, 24, 80);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.6, 0.9, 1);
  return sprite;
}

export function RoofViewer({ scanUrl, pose, trail, markers }: RoofViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    drone: THREE.Group;
    trailLine: THREE.Line;
    markerGroup: THREE.Group;
    cloud: THREE.Points | null;
    frame: number;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f141c);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    camera.up.set(0, 0, 1);
    camera.position.set(18, -22, 16);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 3);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 0.7);
    dir.position.set(8, -10, 18);
    scene.add(dir);
    const grid = new THREE.GridHelper(40, 40, 0x334155, 0x1f2937);
    grid.rotation.x = Math.PI / 2;
    scene.add(grid);

    const drone = makeDrone();
    drone.visible = false;
    scene.add(drone);

    const trailGeom = new THREE.BufferGeometry();
    const trailLine = new THREE.Line(
      trailGeom,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 }),
    );
    scene.add(trailLine);

    const markerGroup = new THREE.Group();
    scene.add(markerGroup);

    const resize = () => {
      const width = mount.clientWidth || 640;
      const height = mount.clientHeight || 420;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      stateRef.current!.frame = requestAnimationFrame(tick);
    };

    stateRef.current = {
      renderer,
      scene,
      camera,
      controls,
      drone,
      trailLine,
      markerGroup,
      cloud: null,
      frame: requestAnimationFrame(tick),
    };

    return () => {
      observer.disconnect();
      cancelAnimationFrame(stateRef.current?.frame ?? 0);
      controls.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      stateRef.current = null;
    };
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    let cancelled = false;
    const loader = new PLYLoader();
    loader.load(scanUrl, (geometry) => {
      if (cancelled || !stateRef.current) return;
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      const size = new THREE.Vector3();
      box?.getSize(size);
      colorByHeightIfFlat(geometry);
      const colors = geometry.getAttribute("color");
      const span = Math.max(size.x, size.y, size.z, 8);
      const material = new THREE.PointsMaterial({
        size: Math.max(0.09, span / 180),
        vertexColors: Boolean(colors),
        color: colors ? 0xffffff : 0xcbd5e1,
      });
      const points = new THREE.Points(geometry, material);
      if (stateRef.current.cloud) {
        stateRef.current.scene.remove(stateRef.current.cloud);
        stateRef.current.cloud.geometry.dispose();
      }
      stateRef.current.cloud = points;
      stateRef.current.scene.add(points);
      if (box) {
        const center = new THREE.Vector3();
        box.getCenter(center);
        stateRef.current.controls.target.copy(center);
        const radius = Math.max(size.x, size.y, size.z, 8);
        stateRef.current.camera.position.set(center.x + radius * 0.9, center.y - radius * 1.1, center.z + radius * 0.8);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [scanUrl]);

  useEffect(() => {
    const state = stateRef.current;
    if (!state || !pose) return;
    state.drone.visible = true;
    const from = state.drone.position.clone();
    const to = toVec(pose.position);
    const target = toVec(pose.target);
    const start = performance.now();
    const duration = 450;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      state.drone.position.lerpVectors(from, to, t);
      state.drone.lookAt(target);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pose]);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    const positions = new Float32Array(trail.length * 3);
    trail.forEach((point, index) => {
      positions[index * 3] = point[0];
      positions[index * 3 + 1] = point[1];
      positions[index * 3 + 2] = point[2];
    });
    state.trailLine.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    state.trailLine.geometry.computeBoundingSphere();
  }, [trail]);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    while (state.markerGroup.children.length > 0) {
      const child = state.markerGroup.children[0];
      if (!child) break;
      state.markerGroup.remove(child);
    }
    for (const marker of markers) {
      if (marker.kind === "distance") {
        const start = toVec(marker.start);
        const end = toVec(marker.end);
        const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
        const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
        state.markerGroup.add(line);
        for (const point of [start, end]) {
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8 }),
          );
          sphere.position.copy(point);
          state.markerGroup.add(sphere);
        }
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const label = makeLabelSprite(`${marker.label}: ${marker.distanceM.toFixed(2)} m`, "#7dd3fc");
        label.position.copy(mid.add(new THREE.Vector3(0, 0, 0.6)));
        state.markerGroup.add(label);
      } else {
        const pin = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.7, 12),
          new THREE.MeshStandardMaterial({ color: 0xf97316 }),
        );
        pin.rotation.x = Math.PI;
        pin.position.set(marker.position[0], marker.position[1], marker.position[2] + 0.4);
        state.markerGroup.add(pin);
        const label = makeLabelSprite(`${marker.label}: ${marker.heightM.toFixed(2)} m`, "#fdba74");
        label.position.set(marker.position[0], marker.position[1], marker.position[2] + 1.2);
        state.markerGroup.add(label);
      }
    }
  }, [markers]);

  return <div ref={mountRef} className="h-full min-h-[520px] w-full" data-testid="roof-viewer" />;
}
