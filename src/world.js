import * as THREE from 'three'

const clamp01 = v => Math.min(1, Math.max(0, v))

export async function loadWorld() {
  const data = await (await fetch('/rails.json')).json()
  const rails = data.rails.map(pts => pts.map(p => new THREE.Vector3(...p)))
  const colliders = data.colliders
  const GROUND = { x0: -23, x1: 23, z0: -28, z1: 16 }

  function supportAt(x, z, maxY) {
    let best = (x >= GROUND.x0 && x <= GROUND.x1 && z >= GROUND.z0 && z <= GROUND.z1) ? 0 : -100
    for (const c of colliders) {
      if (c.type === 'ramp') {
        if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue
        const t = c.hi === 'min' ? (c.z1 - z) / (c.z1 - c.z0) : (z - c.z0) / (c.z1 - c.z0)
        const y = c.h * clamp01(t)
        if (y <= maxY + 0.6 && y > best) best = y
      } else {
        if (x < c.min[0] || x > c.max[0] || z < c.min[2] || z > c.max[2]) continue
        if (c.max[1] <= maxY + 0.6 && c.max[1] > best) best = c.max[1]
      }
    }
    return best
  }

  function nearestRail(pos) {
    let found = null
    for (const pts of rails) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1]
        const abx = b.x - a.x, abz = b.z - a.z
        const len2 = abx * abx + abz * abz
        const t = clamp01(((pos.x - a.x) * abx + (pos.z - a.z) * abz) / len2)
        const px = a.x + abx * t, pz = a.z + abz * t
        const y = a.y + (b.y - a.y) * t
        const dx = pos.x - px, dz = pos.z - pz
        const d = Math.sqrt(dx * dx + dz * dz)
        if (d < 0.55 && Math.abs(pos.y - y) < 0.5 && (!found || d < found.d)) {
          found = { pts, si: i, d, y, endT: t }
        }
      }
    }
    return found
  }

  function resolveWalls(pos, r, height) {
    for (const c of colliders) {
      if (c.type !== 'box') continue
      if (c.max[1] < 0.35) continue
      if (pos.y >= c.max[1] - 0.25 || pos.y + height <= c.min[1]) continue
      const ox = Math.min(pos.x + r - c.min[0], c.max[0] - (pos.x - r))
      const oz = Math.min(pos.z + r - c.min[2], c.max[2] - (pos.z - r))
      if (ox <= 0 || oz <= 0) continue
      if (ox < oz) pos.x += pos.x > (c.min[0] + c.max[0]) / 2 ? ox : -ox
      else pos.z += pos.z > (c.min[2] + c.max[2]) / 2 ? oz : -oz
    }
  }

  return { rails, colliders, supportAt, nearestRail, resolveWalls }
}
