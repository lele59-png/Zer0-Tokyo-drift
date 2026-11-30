import * as THREE from 'three';

const SHARED_INK_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0x07090f,
  side: THREE.BackSide,
});

/**
 * Generates a seamless inverted-hull outline geometry by averaging normals
 * across shared vertex positions so sharp edges (cubes, bumpers, extruded bodies)
 * expand outward without corner gaps or pivot shift.
 */
export function createAnimeOutlineGeometry(
  sourceGeo: THREE.BufferGeometry,
  thickness: number,
): THREE.BufferGeometry {
  const geo = sourceGeo.clone();
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const smoothNormals = new Map<string, THREE.Vector3>();

  for (let i = 0; i < posAttr.count; i++) {
    const key = `${Math.round(posAttr.getX(i) * 1000)}_${Math.round(
      posAttr.getY(i) * 1000,
    )}_${Math.round(posAttr.getZ(i) * 1000)}`;

    let acc = smoothNormals.get(key);
    if (!acc) {
      acc = new THREE.Vector3();
      smoothNormals.set(key, acc);
    }
    acc.x += normAttr.getX(i);
    acc.y += normAttr.getY(i);
    acc.z += normAttr.getZ(i);
  }

  for (const v of smoothNormals.values()) {
    if (v.lengthSq() > 1e-8) {
      v.normalize();
    } else {
      v.set(0, 1, 0);
    }
  }

  for (let i = 0; i < posAttr.count; i++) {
    const key = `${Math.round(posAttr.getX(i) * 1000)}_${Math.round(
      posAttr.getY(i) * 1000,
    )}_${Math.round(posAttr.getZ(i) * 1000)}`;
    const n = smoothNormals.get(key)!;
    posAttr.setXYZ(
      i,
      posAttr.getX(i) + n.x * thickness,
      posAttr.getY(i) + n.y * thickness,
      posAttr.getZ(i) + n.z * thickness,
    );
  }

  posAttr.needsUpdate = true;
  return geo;
}

export function attachAnimeOutline(
  parentMesh: THREE.Mesh,
  thickness: number,
  disposables: Array<{ dispose: () => void }>,
): THREE.Mesh {
  const outGeo = createAnimeOutlineGeometry(parentMesh.geometry, thickness);
  disposables.push(outGeo);
  const outMesh = new THREE.Mesh(outGeo, SHARED_INK_MATERIAL);
  outMesh.castShadow = false;
  outMesh.receiveShadow = false;
  parentMesh.add(outMesh);
  return outMesh;
}
