import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { VehicleId } from '../../types/game';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Keep compact binaries across the cinematic-to-game transition. Each scene owns
// its decoded meshes and can release them without invalidating another renderer.
const cache = new Map<VehicleId, Promise<ArrayBuffer>>();

export async function loadVehicle(id: VehicleId) {
  let bytes = cache.get(id);
  if (!bytes) {
    const abort = new AbortController();
    const deadline = window.setTimeout(() => abort.abort(), 8000);
    bytes = fetch('/assets/vehicles/' + id + '.glb', { signal: abort.signal }).then(response => {
      if (!response.ok) throw Error('Vehicle asset HTTP ' + response.status);
      return response.arrayBuffer();
    }).finally(() => clearTimeout(deadline));
  }
  cache.delete(id);
  cache.set(id, bytes);
  if (cache.size > 2) cache.delete(cache.keys().next().value!);
  try {
    const { scene } = await loader.parseAsync(await bytes, '');
    scene.traverse(o => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
    return scene;
  } catch (error) {
    if (cache.get(id) === bytes) cache.delete(id);
    console.warn('Vehicle model unavailable', id, error);
    return null;
  }
}

export function releaseVehicle(group?: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const geometries = new Set<THREE.BufferGeometry>();
  group?.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    geometries.add(o.geometry);
    for (const mat of [o.material].flat()) materials.add(mat);
  });
  for (const mat of materials) {
    if ('map' in mat && mat.map instanceof THREE.Texture) textures.add(mat.map);
    mat.dispose();
  }
  for (const texture of textures) {
    texture.dispose();
    const bitmap = texture.source.data;
    if (typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap) bitmap.close();
  }
  for (const geo of geometries) geo.dispose();
}

