import * as THREE from 'three'

/**
 * Bhairav Express 3D box truck for the hero highway (three.js).
 *
 * Built facing -Z (driving away from the camera), origin on the road under the centre of the truck.
 * Real geometry + lighting, so it shows correct perspective from behind and turns with the road.
 * Branding (rear doors + sides) is painted onto canvas textures with the round tiger logo.
 *
 * Units: lane width in the scene is ~3.3, so the truck is ~2.5 wide, ~3.9 tall, ~9.6 long.
 */

const NAVY = '#092B55'
const ORANGE = '#FF8A24'

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.LinearSRGBColorSpace // scene renders in linear space: keep the painted colours as drawn
  tex.anisotropy = 4
  const logo = new Image()
  const paint = () => {
    draw(ctx, w, h, logo.complete && logo.naturalWidth ? logo : null)
    tex.needsUpdate = true
  }
  logo.onload = paint
  logo.src = '/images/bhairav-logo-128.png'
  paint()
  return tex
}

const font = (weight, size) => `${weight} ${size}px "Manrope Variable", Manrope, Arial, sans-serif`

function panelBase(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.75, '#eef2f7')
  g.addColorStop(1, '#d9e0ea')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function drawLogo(ctx, logo, cx, cy, r) {
  ctx.fillStyle = ORANGE
  ctx.beginPath()
  ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2)
  ctx.fill()
  if (logo) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(logo, cx - r, cy - r, r * 2, r * 2)
    ctx.restore()
  } else {
    ctx.fillStyle = '#0b1626'
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Rear doors: split doors, locking bars, hinges, branding, reflective tape. */
const rearTexture = () =>
  canvasTexture(512, 640, (ctx, w, h, logo) => {
    panelBase(ctx, w, h)
    // frame
    ctx.strokeStyle = '#b9c5d4'
    ctx.lineWidth = 10
    ctx.strokeRect(5, 5, w - 10, h - 10)
    // door split
    ctx.fillStyle = '#9fb0c5'
    ctx.fillRect(w / 2 - 3, 10, 6, h - 20)
    // locking bars + handles
    ctx.fillStyle = '#a3b0c1'
    ;[w * 0.28, w * 0.72].forEach((x) => {
      ctx.fillRect(x - 5, 16, 10, h - 32)
      ctx.fillStyle = '#7d8ca1'
      ctx.fillRect(x - 13, h * 0.6, 26, 44)
      ctx.fillStyle = '#a3b0c1'
    })
    // hinges
    ctx.fillStyle = '#8a99ad'
    ;[0.12, 0.42, 0.72].forEach((t) => {
      ctx.fillRect(8, h * t, 22, 30)
      ctx.fillRect(w - 30, h * t, 22, 30)
    })
    // branding
    drawLogo(ctx, logo, w / 2, 150, 78)
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.fillRect(60, 252, w - 120, 118)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#1F3F99'
    ctx.font = font(800, 64)
    ctx.fillText('BHAIRAV', w / 2, 318)
    ctx.fillStyle = '#D71920'
    ctx.font = font(800, 30)
    ctx.fillText('E X P R E S S', w / 2, 358)
    // orange livery band
    ctx.fillStyle = ORANGE
    ctx.fillRect(10, 470, w - 20, 22)
    ctx.fillStyle = NAVY
    ctx.font = font(700, 24)
    ctx.fillText('Courier · Cargo · +91 77959 91260', w / 2, 540)
    // red/white reflective tape along the bottom
    for (let x = 10, i = 0; x < w - 10; x += 32, i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e3261b'
      ctx.fillRect(x, h - 46, 32, 26)
    }
  })

/** Side panel: livery along the length of the cargo box. */
const sideTexture = () =>
  canvasTexture(1024, 320, (ctx, w, h, logo) => {
    panelBase(ctx, w, h)
    ctx.strokeStyle = '#c6d0dc'
    ctx.lineWidth = 3
    for (let x = 80; x < w; x += 80) {
      ctx.beginPath()
      ctx.moveTo(x, 6)
      ctx.lineTo(x, h - 6)
      ctx.stroke()
    }
    ctx.fillStyle = ORANGE
    ctx.fillRect(0, h - 70, w, 18)
    drawLogo(ctx, logo, 210, 130, 74)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#1F3F99'
    ctx.font = font(800, 92)
    ctx.fillText('BHAIRAV', 310, 150)
    ctx.fillStyle = '#D71920'
    ctx.font = font(800, 40)
    ctx.fillText('E X P R E S S', 316, 200)
  })

/** Wheel: tyre with a visible hub and spokes so the spin reads. */
function makeWheel(materials, radius, width) {
  const wheel = new THREE.Group()
  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), materials.tyre)
  tyre.rotation.z = Math.PI / 2
  wheel.add(tyre)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width * 1.02, 6), materials.hub)
  hub.rotation.z = Math.PI / 2
  wheel.add(hub)
  return wheel
}

export function createTruck() {
  const disposables = []
  const track = (o) => {
    disposables.push(o)
    return o
  }

  const rearTex = track(rearTexture())
  const sideTex = track(sideTexture())

  const std = (opts) => track(new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.08, transparent: true, ...opts }))
  const materials = {
    box: std({ color: 0xf3f6fa }),
    rear: std({ map: rearTex, color: 0xffffff }),
    side: std({ map: sideTex, color: 0xffffff }),
    roof: std({ color: 0xe6ecf3, roughness: 0.4 }),
    cab: std({ color: 0xffffff, roughness: 0.35, metalness: 0.15 }),
    glass: std({ color: 0x1a2c44, roughness: 0.1, metalness: 0.6 }),
    chassis: std({ color: 0x1b2330, roughness: 0.8 }),
    tyre: std({ color: 0x0a0d12, roughness: 0.9 }),
    hub: std({ color: 0x8d99a8, roughness: 0.3, metalness: 0.7 }),
    bumper: std({ color: 0x2a3546, roughness: 0.6 }),
    // lamps glow (unlit) and are picked up by the scene's glow pass
    tail: track(new THREE.MeshBasicMaterial({ color: 0xff2a14, transparent: true })),
    indicator: track(new THREE.MeshBasicMaterial({ color: 0xffa21a, transparent: true })),
    marker: track(new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true })),
    shadow: track(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })),
  }

  const truck = new THREE.Group()
  const body = new THREE.Group() // everything except the shadow: bounces slightly
  truck.add(body)

  const W = 2.5
  const CHASSIS_Y = 1.05
  const BOX_H = 2.85
  const BOX_L = 6.6
  const BOX_Z0 = 1.8 // rear face z (towards camera, +z)

  // cargo box: per-face materials [px, nx, py, ny, pz(rear), nz(front)]
  const box = new THREE.Mesh(track(new THREE.BoxGeometry(W, BOX_H, BOX_L)), [
    materials.side,
    materials.side,
    materials.roof,
    materials.chassis,
    materials.rear,
    materials.box,
  ])
  box.position.set(0, CHASSIS_Y + BOX_H / 2, BOX_Z0 - BOX_L / 2)
  body.add(box)
  // cab (in front of the box)
  const CAB_L = 2.2
  const cabZ = BOX_Z0 - BOX_L - CAB_L / 2 - 0.1
  const cab = new THREE.Mesh(track(new THREE.BoxGeometry(W * 0.98, 2.3, CAB_L)), materials.cab)
  cab.position.set(0, CHASSIS_Y + 1.1, cabZ)
  body.add(cab)
  const roofFairing = new THREE.Mesh(track(new THREE.BoxGeometry(W * 0.96, 0.55, CAB_L * 0.9)), materials.roof)
  roofFairing.position.set(0, CHASSIS_Y + 2.5, cabZ + 0.05)
  body.add(roofFairing)
  // side windows
  ;[-1, 1].forEach((s) => {
    const win = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 0.8)), materials.glass)
    win.position.set(s * (W * 0.49 + 0.005), CHASSIS_Y + 1.6, cabZ - 0.2)
    win.rotation.y = (s * Math.PI) / 2
    body.add(win)
  })

  // chassis rails + under-run bumper
  const rails = new THREE.Mesh(track(new THREE.BoxGeometry(W * 0.7, 0.35, BOX_L + CAB_L)), materials.chassis)
  rails.position.set(0, CHASSIS_Y - 0.25, BOX_Z0 - (BOX_L + CAB_L) / 2)
  body.add(rails)
  const bumper = new THREE.Mesh(track(new THREE.BoxGeometry(W * 0.96, 0.22, 0.18)), materials.bumper)
  bumper.position.set(0, 0.55, BOX_Z0 - 0.05)
  body.add(bumper)
  // mud flaps
  ;[-1, 1].forEach((s) => {
    const flap = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.62, 0.05)), materials.chassis)
    flap.position.set(s * 0.92, 0.62, BOX_Z0 - 0.75)
    body.add(flap)
  })

  // lamps on the rear face
  const lamp = (mat, w, h, x, y) => {
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat)
    m.position.set(x, y, BOX_Z0 + 0.012)
    body.add(m)
    return m
  }
  const lamps = [
    lamp(materials.tail, 0.36, 0.26, -W / 2 + 0.3, CHASSIS_Y + 0.35),
    lamp(materials.tail, 0.36, 0.26, W / 2 - 0.3, CHASSIS_Y + 0.35),
    lamp(materials.indicator, 0.36, 0.12, -W / 2 + 0.3, CHASSIS_Y + 0.12),
    lamp(materials.indicator, 0.36, 0.12, W / 2 - 0.3, CHASSIS_Y + 0.12),
    lamp(materials.marker, 0.14, 0.1, -W / 2 + 0.15, CHASSIS_Y + BOX_H - 0.12),
    lamp(materials.marker, 0.14, 0.1, W / 2 - 0.15, CHASSIS_Y + BOX_H - 0.12),
  ]

  // wheels: dual rear axle, single front axle
  const R = 0.52
  const wheels = []
  const addWheel = (x, z, width) => {
    const w = makeWheel(materials, R, width)
    w.position.set(x, R, z)
    body.add(w)
    wheels.push(w)
  }
  const rearZ = BOX_Z0 - 1.6
  ;[-1, 1].forEach((s) => {
    addWheel(s * 0.98, rearZ, 0.5)
    addWheel(s * 0.98, rearZ - 1.15, 0.5)
    addWheel(s * 1.0, cabZ + 0.2, 0.4)
  })

  // soft contact shadow on the road
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(W * 1.25, BOX_L + CAB_L + 0.8)), materials.shadow)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.03, BOX_Z0 - (BOX_L + CAB_L) / 2)
  truck.add(shadow)

  // lighting just for the truck's standard materials (the rest of the scene uses its own shaders)
  const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x0b1a33, 2.8)
  const key = new THREE.DirectionalLight(0xffffff, 3)
  key.position.set(-6, 14, 18)
  const fill = new THREE.DirectionalLight(0xffb067, 0.9) // warm bounce from the orange tail-light traffic
  fill.position.set(8, 3, 10)

  const bodyMaterials = Object.values(materials).filter((m) => m !== materials.tail && m !== materials.indicator && m !== materials.marker && m !== materials.shadow)
  const allMaterials = Object.values(materials)

  let spin = 0
  let t = 0
  return {
    object: truck,
    lights: [hemi, key, fill],
    lamps,
    /** advance animation: `distance` = road units travelled this frame */
    update(dt, distance) {
      t += dt
      spin -= distance / R
      wheels.forEach((w) => (w.rotation.x = spin))
      body.position.y = Math.sin(t * 13) * 0.012 + Math.sin(t * 5.3) * 0.01
    },
    setOpacity(o) {
      allMaterials.forEach((m) => {
        m.opacity = m === materials.shadow ? 0.55 * o : o
      })
    },
    /** glow pass: body occludes (depth only), lamps glow */
    setGlowPass(on) {
      bodyMaterials.forEach((m) => (m.colorWrite = !on))
      materials.shadow.visible = !on
    },
    enableGlowLayer() {
      truck.traverse((o) => o.layers.enable(1))
    },
    dispose() {
      disposables.forEach((d) => d.dispose?.())
    },
  }
}
