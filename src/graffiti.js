import * as THREE from 'three'

const WORDS = ['JET', 'RUSH', 'VIBE', 'ZOOM', 'NOVA', 'GG!!']
const COLORS = ['#ff3d7f', '#21d0e0', '#a8e10c', '#ff7a29']

function tagTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 320
  const ctx = c.getContext('2d')
  const word = WORDS[(Math.random() * WORDS.length) | 0]
  ctx.translate(256, 150)
  ctx.rotate((Math.random() - 0.5) * 0.14)
  ctx.font = 'italic 900 140px "Arial Black", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 26
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#fff4e0'
  ctx.strokeText(word, 0, 0)
  ctx.fillStyle = COLORS[(Math.random() * COLORS.length) | 0]
  ctx.fillText(word, 0, 0)
  ctx.fillStyle = '#1b1430'
  ctx.fillRect(-170, 78, 340, 16)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function sprayTag(point, normal) {
  const tex = tagTexture()
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.62),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  )
  mesh.position.copy(point).addScaledVector(normal, 0.04)
  mesh.lookAt(point.clone().add(normal))
  mesh.rotateZ((Math.random() - 0.5) * 0.3)
  mesh.scale.setScalar(0.15)
  return mesh
}
