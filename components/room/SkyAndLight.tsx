"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { SUNRISE, SUNSET, daylight, istHours, skyColors } from "@/lib/time";
import { C, rng, useAnim } from "../scenes/common";

const SKY_R = 48;
// the sky behind the room, as seen from the default view
const UP = new THREE.Vector3(0, 1, 0);

const _f = new THREE.Vector3();
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
/**
 * Position on an arc across the sky above the room, as seen from the camera:
 * p = 0 rises low on the left, 0.5 is high in the middle, 1 sets on the right.
 */
function arcPos(p: number, cam: THREE.PerspectiveCamera, out: THREE.Vector3, D = 30) {
  cam.getWorldDirection(_f);
  _r.crossVectors(_f, UP).normalize();
  _u.crossVectors(_r, _f).normalize();
  const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * D;
  const halfW = halfH * cam.aspect;
  const a = Math.PI * p;
  return out
    .copy(cam.position)
    .addScaledVector(_f, D)
    .addScaledVector(_r, -Math.cos(a) * halfW * 0.86)
    .addScaledVector(_u, halfH * (0.2 + Math.sin(a) * 0.5));
}

function discTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.32, inner);
  grd.addColorStop(0.38, outer);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Sky dome, sun, moon, stars and the time-of-day lighting for the room. */
export default function SkyAndLight({ shadows }: { shadows: boolean }) {
  const sky = useRef<THREE.ShaderMaterial>(null);
  const sun = useRef<THREE.Sprite>(null);
  const moon = useRef<THREE.Sprite>(null);
  const stars = useRef<THREE.PointsMaterial>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const warm = useMemo(() => new THREE.Color(1, 0.97, 0.92), []);
  const top = useMemo(() => new THREE.Color(), []);
  const horizon = useMemo(() => new THREE.Color(), []);
  const sunTex = useMemo(() => discTexture("rgba(255,244,214,1)", "rgba(255,196,120,0.35)"), []);
  const moonTex = useMemo(() => discTexture("rgba(236,240,248,1)", "rgba(160,185,230,0.22)"), []);

  const uniforms = useMemo(() => ({ top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } }), []);
  const starGeo = useMemo(() => {
    const r = rng(77);
    const n = 420;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(r() * 0.92); // upper hemisphere
      arr.set([Math.sin(ph) * Math.cos(th) * 44, Math.cos(ph) * 44 + 2, Math.sin(ph) * Math.sin(th) * 44], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useAnim(({ scene, gl, camera }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const h = istHours();
    const day = daylight(h);
    skyColors(h, top, horizon);
    if (sky.current) {
      sky.current.uniforms.top.value.copy(top);
      sky.current.uniforms.horizon.value.copy(horizon);
    }
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(horizon).lerp(top, 0.35);

    // sun: SUNRISE → SUNSET; moon: the rest of the day
    const sp = (h - SUNRISE) / (SUNSET - SUNRISE);
    const mp = (((h - SUNSET + 24) % 24) / (24 - (SUNSET - SUNRISE)));
    if (sun.current) {
      sun.current.visible = sp > -0.05 && sp < 1.05;
      arcPos(THREE.MathUtils.clamp(sp, 0, 1), cam, sun.current.position);
      (sun.current.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp(Math.min(sp, 1 - sp) * 12 + 0.2, 0, 1);
    }
    if (moon.current) {
      moon.current.visible = mp > -0.05 && mp < 1.05;
      arcPos(THREE.MathUtils.clamp(mp, 0, 1), cam, moon.current.position);
      (moon.current.material as THREE.SpriteMaterial).opacity = (1 - day) * 0.95;
    }
    if (stars.current) stars.current.opacity = (1 - day) * 0.85;

    // lighting follows the sun (or a soft moonlight at night)
    if (ambient.current) {
      ambient.current.intensity = 0.16 + day * 0.85; // dim at night so the mood lights carry the room
      ambient.current.color.set("#a9bfd0").lerp(warm, day);
    }
    if (hemi.current) hemi.current.intensity = 0.22 + day * 0.75;
    if (key.current) {
      // a fixed east → west path over the room (independent of the camera, so shadows stay put)
      const p = day > 0.02 ? THREE.MathUtils.clamp(sp, 0, 1) : THREE.MathUtils.clamp(mp, 0, 1);
      const ang = Math.PI * p;
      key.current.position.set(-Math.cos(ang) * 10, 4 + Math.sin(ang) * 8, 7);
      key.current.intensity = 0.3 + day * 1.9;
      key.current.color.set(day > 0.02 ? "#fff1dc" : "#9fb8e6");
    }
    gl.toneMappingExposure = 1.25 + day * 0.2;
  });

  return (
    <>
      <mesh renderOrder={-1} raycast={() => null}>
        <sphereGeometry args={[SKY_R, 32, 16]} />
        <shaderMaterial
          ref={sky}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          uniforms={uniforms}
          vertexShader={/* glsl */ `
            varying vec3 vDir;
            void main() {
              vDir = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`}
          fragmentShader={/* glsl */ `
            uniform vec3 top;
            uniform vec3 horizon;
            varying vec3 vDir;
            void main() {
              float t = smoothstep(-0.15, 0.55, vDir.y);
              gl_FragColor = vec4(mix(horizon, top, t), 1.0);
            }`}
        />
      </mesh>
      <points geometry={starGeo} raycast={() => null}>
        <pointsMaterial ref={stars} color="#e6edf7" size={0.16} sizeAttenuation transparent opacity={0.8} depthWrite={false} fog={false} />
      </points>
      <sprite ref={sun} scale={[5.5, 5.5, 5.5]} raycast={() => null}>
        <spriteMaterial map={sunTex} transparent depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
      <sprite ref={moon} scale={[3.2, 3.2, 3.2]} raycast={() => null}>
        <spriteMaterial map={moonTex} transparent depthWrite={false} fog={false} toneMapped={false} />
      </sprite>

      <ambientLight ref={ambient} intensity={0.7} color="#a9bfd0" />
      <hemisphereLight ref={hemi} args={["#bcd6ee", C.forest, 0.7]} />
      <directionalLight
        ref={key}
        position={[6, 10, 7]}
        intensity={1.6}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0004}
      />
    </>
  );
}
