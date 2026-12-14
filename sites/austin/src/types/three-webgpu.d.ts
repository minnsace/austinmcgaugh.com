/**
 * three ships no bundled TypeScript declarations, and this repo does not
 * use @types/three — the hub runtime in packages/forge-runtime treats
 * three as untyped throughout. The room module is the first three import
 * inside this site's checked project, so the "three/webgpu" module is
 * declared here, untyped, in the same spirit. Each name is declared as
 * both a type and a value so it can appear in annotations and in code.
 * Do not add typed three imports elsewhere without revisiting this.
 */
declare module "three/webgpu" {
  export const AdditiveBlending: number;
  export const BackSide: number;
  export type ACESFilmicToneMapping = any;
  export const ACESFilmicToneMapping: any;
  export type BufferAttribute = any;
  export const BufferAttribute: any;
  export type BufferGeometry = any;
  export const BufferGeometry: any;
  export type InstancedMesh = any;
  export const InstancedMesh: any;
  export type Object3D = any;
  export const Object3D: any;
  export type AgXToneMapping = any;
  export const AgXToneMapping: any;
  export type AmbientLight = any;
  export const AmbientLight: any;
  export type BoxGeometry = any;
  export const BoxGeometry: any;
  export type BoxHelper = any;
  export const Box3: any;
  export const Matrix4: any;
  export const Ray: any;
  export const BoxHelper: any;
  export type CanvasTexture = any;
  export const CanvasTexture: any;
  export type Color = any;
  export const Color: any;
  export type ConeGeometry = any;
  export const ConeGeometry: any;
  export type CylinderGeometry = any;
  export const CylinderGeometry: any;
  export type DirectionalLight = any;
  export const DirectionalLight: any;
  export type Group = any;
  export const Group: any;
  export type HemisphereLight = any;
  export const HemisphereLight: any;
  export type Mesh = any;
  export const Mesh: any;
  export type MeshBasicMaterial = any;
  export const MeshBasicMaterial: any;
  export type MeshBasicNodeMaterial = any;
  export const MeshBasicNodeMaterial: any;
  export type MeshStandardMaterial = any;
  export const MeshStandardMaterial: any;
  export type PerspectiveCamera = any;
  export const PerspectiveCamera: any;
  export type PlaneGeometry = any;
  export const PlaneGeometry: any;
  export type PointLight = any;
  export const PointLight: any;
  export const SpotLight: any;
  export const RepeatWrapping: number;
  export type Raycaster = any;
  export const Raycaster: any;
  export type Scene = any;
  export const Scene: any;
  export type SphereGeometry = any;
  export const SphereGeometry: any;
  export type SRGBColorSpace = any;
  export const SRGBColorSpace: any;
  export type TorusGeometry = any;
  export const TorusGeometry: any;
  export type Vector2 = any;
  export const Vector2: any;
  export type Vector3 = any;
  export const Vector3: any;
  export type WebGPURenderer = any;
  export const WebGPURenderer: any;
}

/** v4 modeled furniture: untyped, as above. See src/scripts/room-models.ts. */
declare module "three/addons/loaders/GLTFLoader.js" {
  export const GLTFLoader: any;
}
declare module "three/addons/libs/meshopt_decoder.module.js" {
  export const MeshoptDecoder: any;
}

/** v4 Stage 2: the TSL nodes the room uses (bulb glow), untyped, as above. */
declare module "three/tsl" {
  export const color: any;
  export const mix: any;
  export const normalView: any;
  export const positionViewDirection: any;
}
declare module "three/webgpu" { export const FogExp2:any; }
declare module "three/webgpu" { export const CatmullRomCurve3:any; export const Quaternion:any; }
