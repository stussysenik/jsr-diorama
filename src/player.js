import * as THREE from 'three'
import { toonMat } from './style.js'

const GRAV = 32, JUMP = 11.5, ACCEL = 70, MAXSPD = 10.5, AIR_ACCEL = 34, FRICT = 9
const SPAWN = new THREE.Vector3(0, 0, -4)
const clamp01 = v => Math.min(1, Math.max(0, v))

function buildBody() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 6, 16), toonMat('#ff3d7f'))
  body.position.y = 0.69
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.15, 0.22), toonMat('#21d0e0'))
  visor.position.set(0, 0.82, 0.28)
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.34), toonMat('#ffc53d'))
  board.position.y = 0.07
  g.add(body, visor, board)
  return g
}

export class Player {
  constructor(scene) {
    this.group = buildBody()
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x1b1430, transparent: true, opacity: 0.16, depthWrite: false })
    )
    this.shadow.rotation.x = -Math.PI / 2
    scene.add(this.group, this.shadow)
    this.reset()
  }

  reset() {
    this.pos = SPAWN.clone()
    this.vel = new THREE.Vector3()
    this.grounded = true
    this.grind = null
    this.facing = Math.PI
    this.grindSpeed = 0
    this.squash = 0
    this.t = 0
    this.supY = 0
  }

  get hspeed() { return Math.hypot(this.vel.x, this.vel.z) }

  update(dt, keys, world, fx) {
    this.t += dt
    if (this.grind) this.updateGrind(dt, keys, fx)
    else this.updateFree(dt, keys, world, fx)

    this.squash *= Math.exp(-10 * dt)
    const s = this.squash
    this.group.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5)
    if (this.hspeed > 0.6 || this.grind) {
      const a = Math.atan2(this.vel.x, this.vel.z)
      let d = a - this.facing
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      this.facing += d * Math.min(1, 12 * dt)
    }
    this.group.rotation.z *= this.grind ? 1 : Math.max(0, 1 - 8 * dt)
    if (this.grind) this.group.rotation.z = Math.sin(this.t * 18) * 0.08
    this.group.position.copy(this.pos)
    this.group.rotation.y = this.facing

    const gap = this.pos.y - this.supY
    const vis = !this.grind && gap < 7 && this.supY > -50
    this.shadow.visible = vis
    if (vis) {
      this.shadow.position.set(this.pos.x, this.supY + 0.03, this.pos.z)
      this.shadow.material.opacity = 0.18 * clamp01(1 - gap / 7)
    }
  }

  updateFree(dt, keys, world, fx) {
    const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)
    const iz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)
    const acc = (this.grounded ? ACCEL : AIR_ACCEL) * dt
    this.vel.x += ix * acc
    this.vel.z += iz * acc
    if (!ix && !iz && this.grounded) {
      const d = Math.exp(-FRICT * dt)
      this.vel.x *= d
      this.vel.z *= d
    }
    const hs = this.hspeed
    if (hs > MAXSPD) {
      this.vel.x *= MAXSPD / hs
      this.vel.z *= MAXSPD / hs
    }
    if (keys.Space && this.grounded) {
      this.vel.y = JUMP
      this.grounded = false
      this.squash = -0.22
    }

    this.vel.y -= GRAV * dt
    this.pos.addScaledVector(this.vel, dt)
    world.resolveWalls(this.pos, 0.38, 1.5)

    const sup = world.supportAt(this.pos.x, this.pos.z, this.pos.y)
    this.supY = sup
    if ((this.vel.y <= 0 || this.grounded) && this.pos.y <= sup) {
      if (!this.grounded && this.vel.y < -6) {
        this.squash = Math.min(0.4, -this.vel.y / 55)
        fx.shake(Math.min(0.3, -this.vel.y / 90))
        if (this.vel.y < -13) fx.pop('+NICE LANDING')
        fx.score(10)
      }
      this.pos.y = sup
      this.vel.y = 0
      this.grounded = true
    } else if (this.grounded && this.pos.y > sup + 0.05) {
      this.grounded = false
    }

    if (!this.grounded && this.vel.y < 6) {
      const rail = world.nearestRail(this.pos)
      if (rail) {
        this.grind = rail
        this.grindSpeed = Math.max(hs, 11)
        fx.pop('GRIND!')
      }
    }
    if (this.pos.y < -25) this.reset()
  }

  updateGrind(dt, keys, fx) {
    const pts = this.grind.pts
    const si = this.grind.si
    const target = pts[si + 1]
    const dir = target.clone().sub(pts[si]).normalize()
    this.pos.addScaledVector(dir, this.grindSpeed * dt)

    if (this.pos.clone().sub(target).dot(dir) > 0) {
      if (si + 1 >= pts.length - 1) {
        this.grind = null
        this.vel.set(dir.x * this.grindSpeed, 3.2, dir.z * this.grindSpeed)
        return
      }
      this.grind.si = si + 1
    } else {
      const along = this.pos.distanceTo(pts[si])
      const segLen = pts[si].distanceTo(pts[si + 1])
      this.pos.y = pts[si].y + (pts[si + 1].y - pts[si].y) * clamp01(along / segLen)
    }
    this.vel.set(dir.x * this.grindSpeed, 0, dir.z * this.grindSpeed)
    this.supY = this.pos.y
    fx.score(Math.round(dt * 120))
    if (keys.Space) {
      this.grind = null
      this.vel.y = JUMP
      this.squash = -0.22
      fx.pop('OLLIE!')
    }
  }
}

export function bindKeys() {
  const keys = {}
  addEventListener('keydown', e => {
    keys[e.code] = true
    if (e.code === 'Space') e.preventDefault()
  })
  addEventListener('keyup', e => { keys[e.code] = false })
  return keys
}
