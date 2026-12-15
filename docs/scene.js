import { isTrainingView, tapAction } from './navigation.js'
import { daylight } from './daylight.js'
import { bindKeys } from './keys.js'
import { bindComputer } from './computer.js'
import { createTextureLoader, preview } from './texture-loader.js'
import { watchModel } from './watch.js'
import { studio, installStudio } from './studio.js'
import { bindTrainer } from './trainer.js'
import * as T from './lib/three.module.min.js'
import { HDRLoader } from './lib/HDRLoader.js'
import { equipment } from './bike.js'
import { mergeGeometries } from './lib/BufferGeometryUtils.js'
import { panoramas } from './window.js'
import { atmosphere, lights, previews } from './atmosphere.js'
import { v } from './materials.js'
import { page } from './journal.js'
import { projects } from './projects.js'
import { furniture } from './desk.js'
import { buildRoom } from './apartment.js'

// Merge stationary pieces only when their material, object action and vertex layout agree.
function batch(scene) {
  const groups = new Map()
  scene.updateMatrixWorld(true)
  scene.traverse((item) => {
    if (
      !item.isMesh ||
      item.isInstancedMesh ||
      !item.material.isMeshStandardMaterial ||
      item.material.transparent
    ) {
      return
    }
    if (item.userData.architecture) {
      item.receiveShadow = true
      item.castShadow = false
      return
    }
    item.receiveShadow = true
    item.castShadow = !item.userData.inkShadow
    if (item.userData.imported) return
    const key = [
      item.material.id,
      item.userData.action,
      item.castShadow,
      ...Object.keys(item.geometry.attributes),
    ].join('/')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  })
  for (const items of groups.values()) {
    if (items.length < 3) continue
    const geometries = items.map((item) => {
      const geo = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone()
      return geo.applyMatrix4(item.matrixWorld)
    })
    const geometry = mergeGeometries(geometries)
    if (!geometry) continue
    const combined = new T.Mesh(geometry, items[0].material)
    combined.userData.action = items[0].userData.action
    combined.receiveShadow = true
    combined.castShadow = items[0].castShadow
    for (const obj of items) obj.removeFromParent()
    scene.add(combined)
  }
}

export async function createRoom(
  canvas,
  activate,
  notebook,
  onDisk,
  sound,
  initialSky,
  progress = () => {},
) {
  const small = matchMedia('(pointer:coarse), (max-width: 600px)').matches
  const reader = document.getElementById('reader')
  const lab = document.getElementById('lab')
  const scene = new T.Scene()
  const render = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(43, 1, 0.015, 60)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  scene.background = new T.Color(0x122744)
  render.toneMapping = T.ACESFilmicToneMapping
  render.toneMappingExposure = 1.04
  render.shadowMap.enabled = true
  render.shadowMap.type = T.PCFShadowMap
  render.shadowMap.autoUpdate = false
  render.shadowMap.needsUpdate = true
  let pending = true
  const manager = new T.LoadingManager(
    () => ready(),
    (_, done, total) => progress(63 + Math.floor((30 * done) / total)),
  )
  const maps = createTextureLoader(manager, () => {
    pending = true
  })
  const models = equipment(undefined, async (url) => {
    const image = await new T.ImageLoader().loadAsync(preview(url))
    return maps.track(url, new T.Texture(image))
  })
  const decor = studio().catch((error) => {
    console.warn('Using the basic room', error)
    return null
  })
  const hdr = new HDRLoader().loadAsync(preview('./assets/studio.hdr')).catch(() => null)
  const sky = atmosphere(initialSky)
  const illuminate = lights(scene, render, small)

  function register(key, ...roots) {
    for (const root of roots) {
      root.traverse((node) => {
        if (node.isMesh) node.userData.action = key
      })
    }
  }

  let ready
  const waiting = new Promise((resolve) => (ready = resolve))
  const { loader } = maps
  // Draw into canvas textures only after the same handwriting is available on every OS.
  const typefaces = [
    '600 64px Caveat',
    '900 condensed 150px Archivo',
    '64px VT323',
    '16px "Courier Prime"',
  ]
  const [gear, environment, asset] = await Promise.all([
    models,
    hdr,
    decor,
    ...typefaces.map((font) => document.fonts.load(font).catch(() => {})),
  ])
  progress(55)
  if (environment) {
    environment.mapping = T.EquirectangularReflectionMapping
    const pmrem = new T.PMREMGenerator(render)
    scene.environment = pmrem.fromEquirectangular(environment).texture
    scene.environmentRotation.y = 0.73
    environment.dispose()
    pmrem.dispose()
  }
  const photos = panoramas(
    loader,
    () => {
      pending = true
    },
    maps.variants,
  )
  const firstLight = photos.prepare(initialSky)
  const { orbit: housing, carpet } = installStudio(scene, asset, loader, sky.uniforms)
  const { animate, shine, steam, showProject, book, station, wrist, panel, keybed } = furniture(
    scene,
    register,
    loader,
    housing,
    sky.uniforms,
  )
  const keys = bindKeys(keybed, sound, reduce, () => activate('aurora'))
  const computer = bindComputer(panel, activate)
  const { precipitation, drive } = buildRoom(
    scene,
    register,
    loader,
    gear,
    carpet,
    sky.uniforms,
    photos.uniforms,
  )
  const { medallion } = scene.getObjectByName('Race keepsakes').userData
  const motes = daylight(scene, sky.uniforms, small)
  let reverse = false
  const trainer = bindTrainer(drive, camera, sound, reduce)
  let closeBike = false
  let headUnit = false
  batch(scene)
  const hits = []
  scene.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent) hits.push(o)
  })
  const ray = new T.Raycaster()
  const mouse = new T.Vector2()

  function hit(e) {
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
    ray.setFromCamera(mouse, camera)
    const result = ray.intersectObjects(hits, false)[0]
    if (view === 'keys' && result) {
      if (result.object === keybed) return keys.hit(result.faceIndex)
      if (result.object.userData.keyId) return 'note-' + result.object.userData.keyId
    }
    return result?.object.userData.action
  }

  const anchors = {
    desktop: [-0.14, 0.946, 0.18],
    drive: [-0.781, 0.794, 0.261],
    book: [-0.281, 0.772, 0.57],
    bike: [1.203, 0.539, -0.66],
    run: [1.053, 0.094, -0.012],
    lamp: [-0.983, 0.984, 0.24],
    sound: [0.091, 0.934, 0.328],
    snow: [2.136, 0.345, -12],
    contact: [-1.084, 0.854, 0.443],
    race: [1.864, 1.277, -1.464],
    watch: [0.076, 0.753, 0.552],
    keys: [-0.527, 0.77, 0.334],
  }
  const points = [...document.querySelectorAll('#markers button')].map((el) => [
    el,
    v(...anchors[el.dataset.action]),
  ])
  let viewportWidth = 0
  let viewportHeight = 0
  let aspect = 1
  let mobile = false
  let view = ''
  let light = 1
  let amount = 1
  let signal = null
  let zoom = 1
  let pan = 0
  let tilt = 0
  let paused = false
  let selected = -1
  let entry = 0
  let displayed = -1
  const projectPane = document.getElementById('disk-panel')
  const hoverLabel = document.getElementById('over-disk')
  let hovered = -1
  const base = v()
  const target = v()
  const eye = v()
  const aim = v()
  const scratch = v()
  let training = false
  let forecasting = false
  let fov = 43
  let targetFov = 43
  let offsetX = 0
  let offsetY = 0
  let targetOffsetX = 0
  let targetOffsetY = 0
  const constrain = T.MathUtils.clamp

  // Use the vertical span at the subject to choose a lens angle. The camera
  // eases toward this pose in frame(), even as the window changes size.
  function fitHeight(height, distance = base.distanceTo(target)) {
    return T.MathUtils.radToDeg(2 * Math.atan(height / (2 * distance)))
  }

  function frameForecast() {
    const stacked = viewportWidth <= 760 || aspect <= 1
    target.set(anchors.snow[0], anchors.snow[1], -12)
    base.set(0.34, 1.48, -0.27)
    targetFov = stacked ? Math.min(76, 34 / aspect) : 46
    targetOffsetX = stacked ? 0 : Math.min(viewportWidth * 0.26, 310)
    targetOffsetY = stacked ? viewportHeight * 0.33 : 0
  }

  function frameBook() {
    // A short landscape screen can scroll over the real book at reading size.
    const height = Math.max(viewportHeight, Math.min(612, Math.round(viewportWidth * 1.5)))
    const side = notebook.layout(viewportWidth < 690 || aspect < 0.84, height - viewportHeight)
    target.set((side * page.width) / 2, 30, 1.6).applyMatrix4(book.matrixWorld)
    // Angle down along the spine. Keep just a hint of perspective at the fore edge.
    const yaw = book.rotation.y - 0.027
    base.copy(target).add(scratch.set(Math.sin(yaw) * 0.058, 0.51, Math.cos(yaw) * 0.058))
    const unit = book.scale.x
    const reserve = Math.min(78, height * 0.14)
    const extent = Math.max(
      (page.depth * unit * viewportHeight) / (height * 0.972 - reserve),
      (page.width * unit * (side ? 1.096 : 2.178)) / aspect,
    )
    targetFov = fitHeight(extent)
    targetOffsetX = 0
    targetOffsetY = reserve * 0.29 - (height - viewportHeight) / 2
  }

  function frameDesktop() {
    panel.getWorldPosition(target)
    base.set(0, 0, 0.84).applyMatrix4(panel.matrixWorld)
    const { width, height } = panel.geometry.parameters
    const span = Math.max(width / (aspect * 0.92), height / 0.86)
    targetFov = fitHeight(span)
    targetOffsetX = targetOffsetY = 0
  }

  function frameProjects() {
    const watching = displayed >= 0 && displayed === selected
    // Keep the scenery in perspective. The adjacent list reserves horizontal
    // space on desktop, and vertical space below the screen on phones.
    const rect = projectPane.getBoundingClientRect()
    const stack = rect.width >= viewportWidth * 0.94
    const width = stack ? viewportWidth : viewportWidth - rect.width
    const height = stack ? Math.max(110, rect.top - 38) : viewportHeight - 57
    const feed = watching ? 0 : T.MathUtils.smootherstep(station.progress, 0.32, 0.78)
    const extent = watching ? (stack ? 0.913 : 0.962) : T.MathUtils.lerp(0.856, 0.48, feed)
    const visibleHeight = Math.max(
      (extent * viewportHeight) / width,
      ((watching ? 0.552 : 0.55 - feed * 0.25) * viewportHeight) / height,
    )
    if (watching) {
      base.set(-0.338, 1.119, 1.125)
      target.set(-0.444, 1.096, 0.129)
    } else {
      base.set(-0.829 + 0.049 * feed, 1.31 - 0.333 * feed, 1.075 - 0.213 * feed)
      target.set(-0.829 + 0.049 * feed, 0.763 + feed * 0.047, 0.465 - 0.16 * feed)
    }
    const distance = base.distanceTo(target)
    const dist = Math.max(distance, visibleHeight * 0.62)
    if (dist > distance) base.sub(target).setLength(dist).add(target)
    targetFov = fitHeight(visibleHeight, dist)
    targetOffsetX = (viewportWidth - width) / 2
    targetOffsetY = stack ? (viewportHeight - rect.top - 38) / 2 : -10
  }

  function frameRoom(phone) {
    targetOffsetX = targetOffsetY = 0
    if (phone && training) {
      base.set(1.12, 1.27, 2.51)
      target.set(1.24, 0.82, -0.47)
      targetFov = constrain((2 * Math.atan(1.05 / (aspect * 3.15)) * 180) / Math.PI, 45, 86)
    } else {
      const reach = constrain(1.73 / aspect, 1, 1.43)
      const extra = constrain((0.69 - aspect) / 0.22, 0, 1)
      base.set(
        phone ? -0.543 - 0.102 * extra : 0.096,
        phone ? 1.451 : 1.36,
        phone ? 2.53 + 0.286 * extra : 2.5 + (reach - 1) * 0.53,
      )
      target.set(phone ? -0.472 - 0.031 * extra : -0.014, phone ? 1.02 : 0.864, 0)
      targetFov = phone
        ? Math.min(67, Math.max(55, (2 * Math.atan(0.598 / (aspect * 2.15)) * 180) / Math.PI))
        : Math.min(55, Math.max(39, 44 * reach ** 0.6))
    }
  }

  function frameObject(phone) {
    const [from, to, visibleWidth] = {
      contact: [[-0.806, 1.127, 0.855], [-1.076, 0.801, 0.448], 0.41],
      bike: headUnit
        ? [[1.475, 1.205, -0.666], [1.579, 1.022, -0.65], 0.19]
        : closeBike
          ? [[1.082, 0.466, 0.212], [0.937, 0.28, -0.626], 0.849]
          : [[1.365, 0.656, 1.547], [1.241, 0.491, -0.674], 2.004],
      run: [[1.22, 0.263, 0.535], [1.066, 0.074, -0.065], 0.527],
      watch: [[0.066, 0.924, 0.634], [0.076, 0.751, 0.552], 0.136],
      keys: [[-0.407, 1.093, 0.578], [-0.44, 0.763, 0.334], 0.501],
      phones: [[-0.04, 1.004, 0.68], [0.092, 0.89, 0.23], 0.467],
      race: [
        [1.86, 1.32, -0.87],
        [1.866, 1.282, -1.415],
        mobile ? constrain(aspect * 0.445, 0.267, 0.375) : 0.36,
      ],
      snow: [[0.386, 1.44, -0.282], [anchors.snow[0], phone ? 1.96 : -0.02, -12], 10.7],
    }[view]
    base.fromArray(from)
    target.fromArray(to)
    const drawerWidth = mobile ? 0 : Math.min(468, Math.max(342, viewportWidth * 0.365)) + 32
    targetOffsetX = drawerWidth / 2
    targetOffsetY = mobile ? viewportHeight * 0.205 : 0
    const sport = isTrainingView(view)
    const mobileWidth = view === 'keys' ? 1.04 : sport ? 0.84 : 0.74
    const roomWidth = Math.min(
      (viewportWidth - drawerWidth) / viewportHeight,
      mobile ? mobileWidth : sport ? 1.56 : 2.12,
    )
    // Pull back on narrow screens before the lens hits its field-of-view
    // limit. Otherwise Esc and the arrows fall outside a portrait phone.
    if (view === 'keys') {
      const distance = visibleWidth / (2 * roomWidth * Math.tan((38 * Math.PI) / 180))
      if (base.distanceTo(target) < distance) base.sub(target).setLength(distance).add(target)
    }
    targetFov = constrain(fitHeight(visibleWidth / roomWidth), 28, 86)
  }

  function framing() {
    // The notebook, monitor and forecast align the room with HTML controls.
    // Only the room itself and inspected objects accept a free orbit.
    if (forecasting) return frameForecast()
    if (view === 'book') return frameBook()
    if (view === 'desktop') return frameDesktop()
    if (view === 'work') return frameProjects()
    const phone = aspect < 0.81
    if (view) frameObject(phone)
    else frameRoom(phone)

    if (view === 'snow') {
      target.x += pan * 3
      target.y += tilt * 5
    } else if (view) {
      const offset = scratch.copy(base).sub(target)
      offset.applyAxisAngle(worldUp, pan * (view === 'race' ? 0.31 : 0.68))
      offset.y += tilt * Math.min(base.distanceTo(target), 1.32)
      base.copy(target).add(offset)
    } else {
      const dist = base.distanceTo(target)
      const t = pan * dist
      base.x += t * 0.33
      target.x += t
      target.y += tilt * dist
    }
    targetFov = constrain(targetFov / zoom, 18, 93)
  }

  const worldUp = v(0, 1, 0)

  function resize() {
    viewportWidth = window.innerWidth
    viewportHeight = window.innerHeight
    aspect = viewportWidth / viewportHeight
    mobile = window.matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches
    const city = scene.getObjectByName('city')
    // In portrait, keep the tower in the open pane as the camera moves left.
    const shift = aspect < 0.81 ? 0.91 : 0
    city.position.set(0.012 + shift, -0.934 + (aspect < 0.81 ? 2.1 : 0), -12)
    anchors.snow[0] = 2.136 + shift
    anchors.snow[1] = city.position.y + 1.279
    points.find(([el]) => el.dataset.action === 'snow')[1].fromArray(anchors.snow)
    render.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        small ? 1.6 : 1.85,
        Math.sqrt((small ? 1500000 : 3250000) / (viewportWidth * viewportHeight)),
      ),
    )
    render.setSize(viewportWidth, viewportHeight, false)
    if (displayed >= 0) showProject(projects[displayed], viewportWidth < 820)
    framing()
    pending = true
  }

  const roomLabel = canvas.getAttribute('aria-label')
  const fingers = new Map()
  let watchRequest

  function focusWatch() {
    if (watchRequest) return
    watchRequest = watchModel()
      .then((full) => {
        const previous = wrist.upgrade(full)
        previous.traverse((mesh) => {
          const i = hits.indexOf(mesh)
          if (i >= 0) hits.splice(i, 1)
        })
        register('watch', full)
        full.traverse((mesh) => {
          if (!mesh.isMesh) return
          mesh.receiveShadow = mesh.castShadow = true
          hits.push(mesh)
        })
        full.updateWorldMatrix(true, true)
        render.shadowMap.needsUpdate = pending = true
      })
      .catch(() => {
        watchRequest = null
      })
  }

  function setView(next) {
    maps.focus(next)
    if (next === 'watch') focusWatch()
    const replay = next === 'replay' || next === 'ultra' ? next : ''
    if (replay) next = 'desktop'
    reverse = false
    if (next !== 'work') {
      station.choose(-1)
      selected = displayed = -1
      showProject(null)
    }
    hoverDisk(-1)
    headUnit = closeBike = false
    trainer.show(next === 'bike')
    wrist.show(next === 'watch')
    fingers.clear()
    keys.show(next === 'keys')
    canvas.setAttribute(
      'aria-label',
      next === 'keys'
        ? 'Musical keyboard. Play notes with letters, numbers and arrows. Tab to choose a row. Escape returns to the room.'
        : roomLabel,
    )
    canvas.tabIndex = next === 'desktop' ? -1 : 0
    computer.show(next === 'desktop', replay)
    trainer.closeup(false)
    view = next
    resetCamera()
    canvas.style.cursor = 'grab'
  }

  function resetCamera() {
    pan = tilt = 0
    zoom = 1
    framing()
    pending = true
  }

  function zone(right) {
    training = right
    for (const button of document.querySelectorAll('[data-zone]')) {
      button.setAttribute('aria-pressed', String(training === (button.dataset.zone === 'training')))
    }
    resetCamera()
  }

  function recenter() {
    sky.uniforms.aurora.value = 0
    if (!view) zone(false)
    else setView(view)
  }

  function hoverDisk(i) {
    hovered = i
    station.hover(i)
    hoverLabel.hidden = i < 0 || selected !== -1
    if (!hoverLabel.hidden) hoverLabel.textContent = projects[i].name
  }

  function drawHover() {
    if (hoverLabel.hidden || hovered < 0) return
    station.disks[hovered].item.getWorldPosition(scratch).project(camera)
    hoverLabel.style.left =
      constrain((scratch.x * 0.5 + 0.5) * viewportWidth, 88, viewportWidth - 88) + 'px'
    hoverLabel.style.top =
      constrain((0.5 - scratch.y * 0.5) * viewportHeight - 24, 35, viewportHeight - 55) + 'px'
  }

  new ResizeObserver(() => {
    if (view === 'work') {
      framing()
      pending = true
    }
  }).observe(projectPane)
  notebook.onScroll(() => {
    if (view === 'book') pending = true
  })
  window.addEventListener('resize', resize)
  resize()
  eye.copy(base)
  aim.copy(target)
  fov = targetFov
  let down = null

  function orbit(dx, dy) {
    if (view === 'work' || view === 'desktop') return
    pan = constrain(
      pan - (dx / viewportWidth) * (view ? 1.9 : 1.13),
      view ? -0.85 : -0.51,
      view ? 0.85 : 0.72,
    )
    tilt = constrain(tilt + (dy / viewportHeight) * 0.6, view ? -0.23 : -0.22, view ? 0.31 : 0.286)
    framing()
    pending = true
  }

  function magnify(d) {
    if (view === 'work' || view === 'desktop') return
    zoom = constrain(zoom * d, 0.88, view ? 1.68 : 1.54)
    framing()
    pending = true
  }

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      magnify(Math.exp(-e.deltaY * 0.0013))
    },
    { passive: false },
  )
  canvas.addEventListener('pointerleave', () => hoverDisk(-1))
  canvas.addEventListener('pointerdown', (e) => {
    hoverDisk(-1)
    if (view === 'keys' && e.button === 0) {
      const action = hit(e)
      if (action?.startsWith('note-')) {
        canvas.setPointerCapture(e.pointerId)
        fingers.set(e.pointerId, action)
        keys.play(action.slice(5))
        return
      }
    }
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    down = {
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      id: e.pointerId,
      pedal: trainer.grab(e, !view),
    }
    canvas.style.cursor = 'grabbing'
  })
  canvas.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) {
      const action = hit(e)
      if (action?.startsWith('note-') && action !== fingers.get(e.pointerId)) {
        fingers.set(e.pointerId, action)
        keys.play(action.slice(5))
      }
      return
    }
    if (!down) {
      if (e.pointerType === 'mouse') {
        if (trainer.locate(e, !view)) {
          canvas.style.cursor = 'grab'
          return
        }
        const key = hit(e)
        canvas.style.cursor = key ? 'pointer' : view === 'work' ? 'default' : 'grab'
        const index =
          (!view || view === 'work') && key?.startsWith('disk-') ? Number(key.slice(5)) : -1
        if (index !== hovered) hoverDisk(index)
      }
      return
    }
    if (down.id !== e.pointerId) return
    const dx = e.clientX - down.x
    const dy = e.clientY - down.y
    if (!down.moved && Math.hypot(dx, dy) < 4) return
    down.moved = true
    down.x = e.clientX
    down.y = e.clientY
    if (down.pedal) trainer.move(e)
    else orbit(dx, dy)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (fingers.delete(e.pointerId)) return
    if (!down || e.pointerId !== down.id) return
    const { moved: drag, pedal, startX, startY } = down
    down = null
    canvas.style.cursor = 'grab'
    if (pedal) {
      trainer.end(e, false)
      if (!drag && !view) activate('bike')
      return
    }
    if (drag && !view && aspect < 0.81 && e.pointerType !== 'mouse') {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (Math.abs(dx) > viewportWidth * 0.16 && Math.abs(dx) > 1.35 * Math.abs(dy)) zone(dx < 0)
    }
    if (drag) return
    const action = tapAction(view, hit(e), selected, displayed)
    if (action) activate(action)
  })

  function cancel(e) {
    fingers.delete(e.pointerId)
    if (!down || e.pointerId !== down.id) return
    if (down.pedal) trainer.end(e, true)
    down = null
    canvas.style.cursor = 'grab'
  }

  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('lostpointercapture', cancel)
  canvas.addEventListener('keydown', (e) => {
    if (view === 'keys') return
    const key = e.key
    if (key.startsWith('Arrow')) {
      e.preventDefault()
      orbit(
        key === 'ArrowRight' ? -viewportWidth / 10 : key === 'ArrowLeft' ? viewportWidth / 10 : 0,
        key === 'ArrowUp' ? viewportHeight / 9 : key === 'ArrowDown' ? -viewportHeight / 9 : 0,
      )
    } else if (key === '+' || key === '=') magnify(1.12)
    else if (key === '-') magnify(0.89)
    else if (key === '0' || key === 'Home') recenter()
  })

  function placeMarks() {
    for (const [el, pos] of points) {
      const p = scratch.copy(pos).project(camera)
      const x = (p.x * 0.5 + 0.5) * viewportWidth
      const y = (0.5 - p.y * 0.5) * viewportHeight
      const gone =
        x < 8 || x > viewportWidth - 8 || y < 58 || y > viewportHeight - 62 || p.z > 1 || p.z < 0
      el.hidden = gone
      if (!gone) {
        el.style.transform =
          'translate3d(' +
          constrain(Math.round(x), 22, viewportWidth - 22) +
          'px,' +
          Math.round(y) +
          'px,0) translate(-50%,-50%)'
      }
    }
  }

  let last = 0
  let elapsed = 0

  function frame(now) {
    if (paused || !reader.hidden || (lab.open && !forecasting)) return
    const updatingWatch = (!view || view === 'watch') && wrist.tick(now, view === 'watch')
    const playing = keys.update(now)
    const idle = !pending && !station.busy && !trainer.active && !updatingWatch && !playing
    if (idle) {
      if (reduce.matches || view === 'book' || view === 'desktop') return
      if (now - last < 1000 / (small ? 24 : 35)) return
    }
    const dt = Math.min(0.075, (now - last) / 1000)
    last = now
    const lifting = medallion.update(dt, view === 'race', reverse, reduce.matches)
    const turning = trainer.update(dt, now)
    const moving = station.busy
    if (moving || view === 'work' || !view) station.update(dt, reduce.matches)
    if (view === 'work' && (moving || station.loaded !== displayed)) {
      if (station.loaded !== displayed) {
        displayed = station.loaded
        showProject(projects[displayed], viewportWidth < 820)
        if (displayed >= 0) onDisk(displayed)
      }
      framing()
      pending = true
    }
    const k = reduce.matches
      ? 1
      : 1 - Math.exp(-dt * (view === 'work' && displayed >= 0 ? 4.85 : 5.6))
    const adjusting = pending
    if (pending) {
      eye.lerp(base, k)
      aim.lerp(target, k)
      fov += (targetFov - fov) * k
      offsetX += (targetOffsetX - offsetX) * k
      offsetY += (targetOffsetY - offsetY) * k
      amount += (light - amount) * k
      camera.position.copy(eye)
      camera.lookAt(aim)
      camera.fov = fov
      camera.setViewOffset(
        viewportWidth,
        viewportHeight,
        offsetX,
        offsetY + (view === 'book' ? notebook.scroll() : 0),
        viewportWidth,
        viewportHeight,
      )
      camera.updateMatrixWorld()
      if (view === 'book') notebook.project(book, camera, viewportWidth, viewportHeight)
      else if (view === 'desktop') computer.project(camera, viewportWidth, viewportHeight)
      else placeMarks()
      const changing = sky.update(dt, reduce.matches)
      sky.uniforms.lamp.value = amount
      illuminate(sky.uniforms)
      // The close-up camera adapts to the shaded page with the lamp off.
      if (view === 'book') {
        render.toneMappingExposure += 0.58 * (1 - amount) * (1 - sky.uniforms.day.value)
      }
      shine(amount)
      const delta =
        eye.distanceTo(base) +
        aim.distanceTo(target) +
        Math.abs(fov - targetFov) +
        Math.abs(offsetX - targetOffsetX) +
        Math.abs(offsetY - targetOffsetY) +
        Math.abs(amount - light)
      pending = lifting || changing || delta > 0.0007
    }
    const step = reduce.matches ? 0 : dt
    elapsed += step
    sky.uniforms.clock.value = elapsed
    sky.uniforms.heightPx.value = canvas.height
    motes.visible = !reduce.matches && !view
    precipitation(step)
    animate(elapsed, reduce.matches || view === 'work' ? null : signal?.())
    if (adjusting || turning) trainer.project(viewportWidth, viewportHeight)
    drawHover()
    steam.update(elapsed, canvas.height, amount, !reduce.matches)
    render.render(scene, camera)
  }

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden
    pending = true
  })
  reduce.addEventListener('change', () => {
    pending = true
  })
  let request = 0

  async function changeSky(snapshot) {
    const sequence = ++request
    await photos.prepare(snapshot)
    if (sequence !== request) return
    sky.set(snapshot)
    pending = true
  }

  await Promise.all([waiting, firstLight])
  progress(96)
  render.shadowMap.needsUpdate = true
  frame(performance.now())
  render.setAnimationLoop(frame)
  return {
    zone,
    setView,
    recenter,
    sky: changeSky,
    illuminate(on) {
      light = Number(on)
      pending = true
    },
    music(on, sample) {
      signal = on ? sample : null
      pending = true
    },
    aurora() {
      const lights = sky.uniforms.aurora
      lights.value = 1 - lights.value
      pending = true
      return !!lights.value
    },
    forecast(report, current) {
      forecasting = !!report
      let preview = previews[report?.mode] || current
      const hour = parseInt(report?.time, 10)
      if (report?.mode === 'snow' && hour >= 7 && hour < 20) {
        preview = { ...preview, daylight: 0.58 }
      }
      changeSky(preview)
      framing()
      pending = true
    },
    readEntry(index) {
      if (index !== entry) {
        entry = index
        book.writeEntry(index)
      }
      framing()
      pending = true
    },
    spin: trainer.spinPedals,
    timer: wrist.control,
    flip() {
      reverse = !reverse
      pending = true
      return reverse
    },
    play: keys.play,
    focusBike(display) {
      headUnit = display && !headUnit
      closeBike = !display && !closeBike
      const button = document.querySelector('[data-action=computer-bike]')
      button.setAttribute('aria-pressed', String(headUnit))
      button.textContent = headUnit ? '← Full bike' : 'Handlebar computer ↗'
      trainer.closeup(closeBike)
      resetCamera()
    },
    hoverDisk,
    project(index, approach = false) {
      selected = index
      hoverDisk(-1)
      if (index >= 0 && index === station.loaded && displayed === index) onDisk(index)
      station.choose(index, approach ? 0.51 : displayed >= 0 ? 0.46 : 0)
      framing()
      pending = true
    },
    magnify,
  }
}
