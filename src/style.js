import * as THREE from 'three'

export const INK = new THREE.Color('#1b1430')
export const SKY = '#ffe9b8'

let grad = null

function gradientMap() {
  if (grad) return grad
  const data = new Uint8Array([90, 160, 255])
  grad = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
  grad.minFilter = THREE.NearestFilter
  grad.magFilter = THREE.NearestFilter
  grad.needsUpdate = true
  return grad
}

export function toonMat(color) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap() })
}

export function addOutline(mesh, thickness = 0.055) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: thickness } },
    vertexShader: `
      uniform float uT;
      void main() {
        vec3 p = position + normal * uT;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      void main() { gl_FragColor = vec4(0.106, 0.078, 0.188, 1.0); }`,
    side: THREE.BackSide,
  })
  mesh.add(new THREE.Mesh(mesh.geometry, mat))
}
