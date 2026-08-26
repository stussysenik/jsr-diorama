import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { SKY, toonMat, addOutline } from './style.js'
import { loadWorld } from './world.js'
import { Player, bindKeys } from './player.js'
import { sprayTag } from './graffiti.js'

const $ = id => document.getElementById(id)
const scoreEl = $('score')
const bestEl = $('best')
const flashEl = $('flash')
const bootEl = $('boot')
const startEl = $('start')
const hintEl = $('hint')
const bootMsg = bootEl.querySelector('.boot-msg')

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
if (matchMedia('(pointer: coarse)').matches) {
  hintEl.textContent = 'touch detected · grab a keyboard for the full ride'
}

let SCORE = 0
let BEST = 0
try { BEST = Number(localStorage.getItem('jsr-best')) || 0 } catch { }
bestEl.textContent = 'BEST ' + BEST

const fx = {
  shakeAmt: 0,
  shake(v) { if (!reducedMotion) this.shakeAmt = Math.max(this.shakeAmt, v) },
  score(n) {
    SCORE += n
    if (SCORE > BEST) {
      BEST = SCORE
      try { localStorage.setItem('jsr-best', BEST) } catch { }
      bestEl.textContent = 'BEST ' + BEST
    }
  },
  pop(msg) {
    flashEl.textContent = msg
    flashEl.classList.remove('pop')
    void flashEl.offsetWidth
    flashEl.classList.add('pop')
  },
}

function fatal(msg) {
  if (state === 'fatal') return
  state = 'fatal'
  bootMsg.textContent = msg
  bootEl.classList.remove('hidden')
}

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.domElement.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  fatal('GPU context lost — reloading…')
  setTimeout(() => location.reload(), 1200)
})
$('app').appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(SKY)
scene.fog = new THREE.Fog(SKY, 45, 110)

const BASE_FOV = 46
const camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 0.1, 220)

scene.add(new THREE.HemisphereLight('#fff6e0', '#ff9d5c', 1.15))
const sun = new THREE.DirectionalLight('#fff2cf', 1.7)
sun.position.set(-10, 18, 8)
scene.add(sun)

const world = await loadWorld()
const player = new Player(scene)
const keys = bindKeys()

let state = 'attract'
let orbit = Math.PI / 2
const startGame = () => {
  if (state !== 'attract') return
  state = 'playing'
  startEl.classList.add('hidden')
}
addEventListener('keydown', startGame, { once: true })
addEventListener('pointerdown', startGame, { once: true })

addEventListener('keydown', e => {
  if (state !== 'playing') return
  if (e.code === 'KeyR') {
    player.reset()
    fx.pop('RESET')
  }
  if (e.code === 'KeyE') trySpray()
})

let staticMeshes = []
new GLTFLoader().load('/diorama.glb', gltf => {
  gltf.scene.traverse(o => {
    if (!o.isMesh) return
    const src = Array.isArray(o.material) ? o.material[0] : o.material
    if (!src || !src.color) return
    o.material = toonMat(src.color.clone())
    addOutline(o)
    staticMeshes.push(o)
  })
  scene.add(gltf.scene)
  bootEl.classList.add('hidden')
}, undefined, () => fatal('asset load failed — check public/diorama.glb'))

const tags = []
const ray = new THREE.Raycaster()
let lastSpray = 0
function trySpray() {
  const now = performance.now()
  if (now - lastSpray < 350) return
  lastSpray = now
  const dir = new THREE.Vector3(Math.sin(player.facing), 0, Math.cos(player.facing))
  ray.set(new THREE.Vector3(player.pos.x, player.pos.y + 1.1, player.pos.z), dir)
  const hit = ray.intersectObjects(staticMeshes, false)[0]
  if (!hit || hit.distance > 3.6) return
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
  if (Math.abs(n.y) > 0.4) return
  const tag = sprayTag(hit.point, n)
  tag.userData.born = now
  scene.add(tag)
  tags.push(tag)
  while (tags.length > 12) {
    const old = tags.shift()
    old.geometry.dispose()
    old.material.map.dispose()
    old.material.dispose()
    scene.remove(old)
  }
  fx.score(150)
  fx.pop('+TAG!')
}

for (const pts of world.rails) {
  const curve = new THREE.CatmullRomCurve3(pts)
  scene.add(new THREE.Mesh(
    new THREE.TubeGeometry(curve, pts.length * 8, 0.07, 8),
    toonMat('#2b2140')))
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})

if (location.hostname === 'localhost') {
  window.__jsr = { player, world }
}

const CAM_OFFSET = new THREE.Vector3(0, 9.5, 15)
const camTarget = player.pos.clone()
const desired = new THREE.Vector3()
const clock = new THREE.Clock()
camera.position.set(0, 14, 26)
camera.lookAt(0, 3, -4)

function backOut(t) {
  const s = 1.7
  t -= 1
  return t * t * ((s + 1) * t + s) + 1
}

function animate() {
  requestAnimationFrame(animate)
  const dt = Math.min(clock.getDelta(), 0.05)

  if (state === 'playing') {
    player.update(dt, keys, world, fx)
    camTarget.lerp(player.pos, 1 - Math.exp(-5 * dt))
    desired.copy(camTarget).add(CAM_OFFSET)
    camera.position.lerp(desired, 1 - Math.exp(-3.5 * dt))
    fx.shakeAmt *= Math.exp(-7 * dt)
    if (fx.shakeAmt > 0.001) {
      camera.position.x += (Math.random() - 0.5) * fx.shakeAmt
      camera.position.y += (Math.random() - 0.5) * fx.shakeAmt
    }
    camera.lookAt(camTarget.x, camTarget.y + 1.5, camTarget.z)
    const targetFov = player.grind ? 52 : BASE_FOV
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 8 * dt)
      camera.updateProjectionMatrix()
    }
  } else if (state === 'attract') {
    orbit += dt * 0.12
    camera.position.set(Math.sin(orbit) * 26, 14, Math.cos(orbit) * 26)
    camera.lookAt(0, 3, -4)
    if (Math.abs(camera.fov - BASE_FOV) > 0.05) {
      camera.fov += (BASE_FOV - camera.fov) * Math.min(1, 8 * dt)
      camera.updateProjectionMatrix()
    }
  }

  const now = performance.now()
  for (const tag of tags) {
    const age = (now - tag.userData.born) / 260
    if (age < 1) tag.scale.setScalar(0.15 + 0.85 * backOut(age))
  }

  scoreEl.textContent = SCORE
  renderer.render(scene, camera)
}

animate()
