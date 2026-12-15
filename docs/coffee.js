import { put } from './materials.js'
import * as THREE from './lib/three.module.min.js'
import { seededRandom } from './random.js'
import { quarterTurn, tau, paint, part, startProp, round, tube, texture, speckle } from './props.js'

function foam() {
  return texture(512, 512, (c, w, h) => {
    c.translate(w / 2, h / 2)
    const crema = c.createRadialGradient(-30, 16, 0, 0, 0, 256)
    for (const [pos, color] of [
      [0, '#9a4921'],
      [0.46, '#ad5624'],
      [0.77, '#b75e24'],
      [0.87, '#cc7d36'],
      [0.94, '#ae5d24'],
      [0.985, '#623015'],
      [1, '#422011'],
    ]) {
      crema.addColorStop(pos, color)
    }
    c.fillStyle = crema
    c.fillRect(-256, -256, w, h)
    const rng = seededRandom(103)
    // Thin concentric traces of crema caught at the meniscus.
    for (let i = 0; i < 120; i++) {
      const r = 137 + rng() * 95
      const a = rng() * tau
      c.strokeStyle = i % 4 ? '#6d2e1023' : '#ffdc9e67'
      c.lineWidth = 0.8 + rng() * 3
      c.beginPath()
      c.arc(0, 1, r, a, a + 0.12 + 0.92 * rng())
      c.stroke()
    }
    c.rotate(-0.44)
    const milk = c.createRadialGradient(-8, -6, 0, 0, 0, 204)
    milk.addColorStop(0, '#fff6df')
    milk.addColorStop(0.61, '#fff2d7')
    milk.addColorStop(1, '#e4b375')
    const widths = [159, 177, 179, 170, 151, 131, 110, 86]
    for (let i = 0; i < widths.length; i++) {
      const y = 167 - i * 31
      for (const side of [-1, 1]) {
        const rad = widths[i] + rng() * 5
        const base = y + side * 3 * Math.cos(i)
        const rise = 142 - i * 7
        c.save()
        c.scale(side, 1)
        c.beginPath()
        c.moveTo(1, base)
        c.bezierCurveTo(rad * 0.29, base - 30, rad + 10, base - 24, rad, base - rise)
        c.bezierCurveTo(rad * 0.79, base - 50, rad * 0.33, base - 71, 2, base - 22)
        c.closePath()
        c.lineWidth = 4
        c.strokeStyle = '#cc813c'
        c.stroke()
        c.fillStyle = milk
        c.fill()
        c.lineWidth = 1.5
        c.strokeStyle = '#fff2d0be'
        c.beginPath()
        c.moveTo(10, base - 1)
        c.bezierCurveTo(rad * 0.35, base - 31, rad + 1, base - 28, rad + 5, base - rise + 17)
        c.stroke()
        c.restore()
      }
    }
    c.fillStyle = milk
    c.beginPath()
    c.moveTo(0, -76)
    c.bezierCurveTo(-117, -146, -36, -210, 0, -161)
    c.bezierCurveTo(38, -210, 112, -133, 0, -76)
    c.fill()
    c.beginPath()
    c.moveTo(2, 202)
    c.quadraticCurveTo(-13, 78, -6, -140)
    c.quadraticCurveTo(16, -110, 2, 202)
    c.fill()
    for (let i = 0; i < 950; i++) {
      const a = tau * rng()
      const r = 202 + 43 * Math.sqrt(rng())
      const x = r * Math.cos(a)
      const y = r * Math.sin(a)
      const size = 0.6 + rng() ** 5 * 3.5
      c.beginPath()
      c.arc(x, y, size, 0, tau)
      c.fillStyle = '#7234138b'
      c.fill()
      c.strokeStyle = '#ffd39a94'
      c.lineWidth = 0.9
      c.stroke()
    }
    c.translate(-w / 2, -h / 2)
    speckle(c, w, h, '#fff3d82e', 2400, 1.35, 708)
    speckle(c, w, h, '#79361238', 1600, 0.82, 429)
  })
}

export function makeCoffee() {
  const p = startProp('Cappuccino')
  const cork = texture(768, 768, (c, w, h) => {
    c.fillStyle = '#946239'
    c.fillRect(0, 0, w, h)
    // A few scales of angular cork chips instead of high-contrast dots.
    const rng = seededRandom(92)
    const palette = ['#4a250da5', '#f8c37f89', '#e9ac6080', '#683d19aa', '#3c1c0d9a']
    for (let i = 0; i < 14500; i++) {
      const x = rng() * w
      const y = rng() * h
      const r = 1 + 6 * rng() ** 2
      c.fillStyle = palette[i % palette.length]
      c.beginPath()
      c.moveTo(x - r, y)
      c.lineTo(x - r * 0.36, y + r * rng())
      c.lineTo(x + r, y + r * 0.7)
      c.lineTo(x + r * 0.84, y - r * 0.8)
      c.lineTo(x, y - r * rng())
      c.closePath()
      c.fill()
    }
    speckle(c, w, h, '#48251aa3', 13000, 1.4)
  })
  cork.wrapS = THREE.RepeatWrapping
  const coaster = paint(0xffffff, 0.8, 0, {
    map: cork,
    bumpMap: cork,
    bumpScale: 0.12,
    vertexColors: true,
  })
  const disc = round(p, coaster, 0, 5, 0, 60, 9, 61, 72)
  const geo = disc.geometry
  const uv = geo.attributes.uv
  const norm = geo.attributes.normal
  const intensity = new Float32Array(uv.count * 3)
  for (let i = 0; i < uv.count; i++) {
    const wall = Math.abs(norm.getY(i)) < 0.5
    if (wall) uv.setXY(i, uv.getX(i) * 3, 0.44 + uv.getY(i) * 0.075)
    const v = wall ? 0.65 + 0.35 * norm.getY(i) : 1
    intensity.set([v, v, v], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(intensity, 3))
  // Radial contact occlusion under the stoneware foot.
  const contact = new THREE.RingGeometry(35, 60, 72, 5)
  const tones = []
  const pos = contact.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i))
    const v = 0.18 + 0.82 * THREE.MathUtils.smoothstep(r, 39, 56)
    tones.push(v, v, v)
  }
  contact.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  part(p, contact, coaster, 0, 9.57, 0).rotation.x = -quarterTurn
  round(p, paint(0x5b311a), 0, 0.9, 0, 60, 1.8, 59, 64)
  const glaze = texture(1024, 352, (c, w, h) => {
    const tone = c.createLinearGradient(0, 0, 0, h)
    for (const [pos, shade] of [
      [0, '#87502d'],
      [0.037, '#ac7145'],
      [0.068, '#d9bb92'],
      [0.21, '#e4d0b4'],
      [0.63, '#d6bda0'],
      [0.84, '#c5a17e'],
      [0.95, '#ae7b55'],
      [1, '#7d492c'],
    ]) {
      tone.addColorStop(pos, shade)
    }
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, '#fff7d644', 5500, 1.22, 41)
    speckle(c, w, h, '#63361772', 3700, 1.26, 42)
    speckle(c, w, h, '#452212bc', 620, 2.06, 43)
    const rng = seededRandom(579)
    for (let i = 0; i < 670; i++) {
      c.fillStyle = '#74361469'
      c.fillRect(rng() * w, 10 + rng() * 8, 1 + rng() * 3, rng() ** 4 * 9)
    }
  })
  const ceramic = paint(0xffffff, 0.3, 0, { map: glaze, bumpMap: glaze, bumpScale: 0.025 })
  const lip = paint(0x6e3c23, 0.29)
  const profile = [
    [0, 9.61],
    [36, 9.61],
    [38, 9.61],
    [39, 10.5],
    [41.5, 13],
    [43.75, 17.5],
    [45.3, 24],
    [46, 33],
    [46.5, 70],
    [46, 96],
    [46, 100],
    [45.5, 101.2],
    [44, 102],
    [43, 101.5],
    [42, 100],
    [42, 86],
    [0, 86],
  ]
  const cup = new THREE.LatheGeometry(
    profile.map((v) => new THREE.Vector2(...v)),
    72,
  )
  // LatheGeometry assigns equal UV spans per profile segment. Use physical
  // height here so that each fired speckle retains its size on the tall wall.
  const cupUV = cup.attributes.uv
  for (let i = 0; i < cupUV.count; i++) cupUV.setY(i, (cup.attributes.position.getY(i) - 8) / 96)
  part(p, cup, ceramic)
  const handle = tube(
    p,
    ceramic,
    [
      [-41, 78, 0],
      [-59, 82, 0],
      [-72, 74, 0],
      [-75, 55, 0],
      [-69, 38, 0],
      [-56, 30, 0],
      [-42, 33, 0],
    ],
    6.5,
  )
  const handleUV = handle.geometry.attributes.uv
  for (let i = 0; i < handleUV.count; i++) {
    handleUV.setXY(i, 0.33 + handleUV.getX(i) * 0.413, 0.29 + handleUV.getY(i) * 0.42)
  }
  part(p, new THREE.TorusGeometry(44.2, 1.42, 10, 80), lip, 0, 101, 0).rotation.x = quarterTurn
  const coffee = new THREE.RingGeometry(0, 42.4, 80, 11)
  const vertices = coffee.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const r = Math.hypot(vertices.getX(i), vertices.getY(i)) / 42.4
    vertices.setZ(i, 0.46 * (1 - r * r) + 1.15 * r ** 18)
  }
  coffee.computeVertexNormals()
  part(p, coffee, paint(0xffffff, 0.51, 0, { map: foam() }), 0, 95.8, 0).rotation.x = -quarterTurn
  return p
}

// Rising wisps are small particles in the mug's coordinate space, independent of the camera.
export function warmCoffee(table) {
  const rand = seededRandom(232)
  const count = 176
  const positions = new Float32Array(count * 3)
  const data = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const phase = rand() * Math.PI * 2
    const r = 0.024 * Math.sqrt(rand())
    positions.set([r * Math.cos(phase), 0, r * Math.sin(phase)], i * 3)
    data.set([rand(), 0.22 + rand() * 0.11, rand()], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('vapour', new THREE.BufferAttribute(data, 3))
  const uniforms = { time: { value: 0 }, heightPx: { value: 600 }, light: { value: 1 } }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
   uniform float time, heightPx;
   attribute vec3 vapour;
   varying float alpha;
   void main(){
     float age=fract(vapour.x+time*vapour.y);
     float h=age*(.125+vapour.z*.06);
     vec3 p=position*(1.+age*.72);
     float flow=1.71*time-32.*h;
     p.y+=h;
     p.x+=age*(.016*sin(flow)+.008*sin(flow*1.66)+.024*age);
     p.z+=age*.009*cos(flow*1.22);
     vec4 point=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*point;
     gl_PointSize=clamp((.018+age*.043)*heightPx*projectionMatrix[1][1]/max(.06,-2.*point.z),1.,132.);
     alpha=.042*smoothstep(.0,.19,age)*pow(1.-age,1.4);
   }`,
    fragmentShader: `
   varying float alpha;
   uniform float light;
   void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float f=max(0.,1.-dot(q,q));
     gl_FragColor=vec4(mix(vec3(.48,.69,.99),vec3(1.,.89,.79),light),alpha*f*f);
   }`,
  })
  const steam = put(table, new THREE.Points(geo, material), -1.084, 0.118, 0.443)
  steam.frustumCulled = false
  return {
    update(t, height, lit, motion) {
      steam.visible = motion
      uniforms.time.value = t
      uniforms.heightPx.value = height
      uniforms.light.value = lit
    },
  }
}
