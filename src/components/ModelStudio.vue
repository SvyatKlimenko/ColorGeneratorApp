<template>
  <section class="studio" aria-labelledby="studio-title">
    <div class="studio__head">
      <div>
        <h2 id="studio-title" class="label">3D studio</h2>
        <p class="studio__lead">
          Every new color repaints the model. The accent takes the color before it.
        </p>
      </div>
      <div class="studio__paint" aria-live="polite">
        <span class="studio__dot" :style="{ background: primary }" aria-hidden="true" />
        <span>{{ primary }}</span>
        <template v-if="currentModel.accent.length">
          <span class="studio__dot" :style="{ background: accent }" aria-hidden="true" />
          <span>{{ accent }}</span>
        </template>
      </div>
    </div>

    <div class="studio__body">
      <div ref="viewport" class="studio__viewport">
        <canvas
          v-show="supported"
          ref="canvas"
          class="studio__canvas"
          role="img"
          :aria-label="`${currentModel.label} painted ${primary}. Drag to rotate.`"
        />
        <p v-if="!supported" class="studio__fallback">
          3D needs WebGL, which this browser has turned off. The colors keep working.
        </p>
        <p v-else-if="state === 'loading'" class="studio__state" role="status">Loading model…</p>
        <p v-else-if="state === 'error'" class="studio__state" role="alert">
          The model didn't load. Try another one.
        </p>
        <p v-if="supported" class="studio__hint" aria-hidden="true">
          {{ hint }}
        </p>
      </div>

      <div class="studio__side">
        <h3 class="studio__pick-title">Model</h3>
        <ul class="studio__models">
          <li v-for="model in STUDIO_MODELS" :key="model.id">
            <button
              type="button"
              class="studio__model"
              :class="{ 'is-active': model.id === currentId }"
              :aria-pressed="model.id === currentId"
              @click="currentId = model.id"
            >
              {{ model.label }}
            </button>
          </li>
        </ul>
        <p class="studio__credit">
          <a :href="currentModel.source" target="_blank" rel="noopener">{{ currentModel.label }}</a>
          by {{ currentModel.credit }}, {{ currentModel.license }}. Khronos glTF Sample Assets.
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { STUDIO_MODELS, type StudioModel } from 'src/utils/models'

const props = defineProps<{ primary: string; accent: string }>()

const canvas = ref<HTMLCanvasElement | null>(null)
const viewport = ref<HTMLDivElement | null>(null)
const supported = ref(true)
const state = ref<'loading' | 'ready' | 'error'>('loading')
const currentId = ref(STUDIO_MODELS[0]!.id)
const currentModel = computed<StudioModel>(
  () => STUDIO_MODELS.find((m) => m.id === currentId.value) ?? STUDIO_MODELS[0]!,
)

type Paintable = THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let envTexture: THREE.Texture | null = null
let shadow: THREE.Mesh | null = null
let frame = 0
let lastTime = 0
let onScreen = true
let observer: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null
let loadToken = 0

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache = new Map<string, THREE.Group>()
const grayMaps = new Map<string, THREE.Texture>()
const model = shallowRef<THREE.Group | null>(null)
const primaryMaterials: Paintable[] = []
const accentMaterials: Paintable[] = []

// Colors move towards their target a little every frame, in linear space.
const shownPrimary = new THREE.Color(props.primary)
const shownAccent = new THREE.Color(props.accent)
const targetPrimary = new THREE.Color(props.primary)
const targetAccent = new THREE.Color(props.accent)
const white = new THREE.Color(1, 1, 1)

const hint =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
    ? 'Drag to rotate · pinch to zoom'
    : 'Drag to rotate · scroll to zoom'

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

watch(
  () => props.primary,
  (hex) => targetPrimary.set(hex),
)
watch(
  () => props.accent,
  (hex) => targetAccent.set(hex),
)

// A painted texture keeps its detail but loses its own hue, so the paint
// shows the generated color and not a mix of the two.
const toGray = (texture: THREE.Texture): THREE.Texture => {
  const cached = grayMaps.get(texture.uuid)
  if (cached) return cached
  const image = texture.image as CanvasImageSource & { width: number; height: number }
  const c = document.createElement('canvas')
  c.width = image.width
  c.height = image.height
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return texture
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, c.width, c.height)
  const px = data.data
  let sum = 0
  for (let i = 0; i < px.length; i += 4) {
    const l = 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!
    px[i] = px[i + 1] = px[i + 2] = l
    sum += l
  }
  // Lift dark textures so the paint is not swallowed by them.
  const mean = sum / (px.length / 4) || 1
  const gain = Math.min(3, 215 / mean)
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.min(255, px[i]! * gain)
    px[i] = px[i + 1] = px[i + 2] = v
  }
  ctx.putImageData(data, 0, 0)
  const gray = new THREE.CanvasTexture(c)
  gray.colorSpace = THREE.SRGBColorSpace
  gray.flipY = texture.flipY
  gray.wrapS = texture.wrapS
  gray.wrapT = texture.wrapT
  gray.channel = texture.channel
  gray.offset.copy(texture.offset)
  gray.repeat.copy(texture.repeat)
  gray.anisotropy = 4
  grayMaps.set(texture.uuid, gray)
  return gray
}

const collectMaterials = (root: THREE.Object3D, spec: StudioModel): void => {
  primaryMaterials.length = 0
  accentMaterials.length = 0
  const seen = new Set<string>()
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of list) {
      if (seen.has(mat.uuid) || !(mat as Paintable).isMeshStandardMaterial) continue
      seen.add(mat.uuid)
      const m = mat as Paintable
      const isPrimary = spec.primary.length === 0 || spec.primary.includes(m.name)
      const isAccent = spec.accent.includes(m.name)
      if (!isPrimary && !isAccent) continue
      if (!m.userData.painted) {
        if (m.map) m.map = toGray(m.map)
        // Tinted highlights (purple specular on the damask chair) would fight the paint.
        const physical = m as THREE.MeshPhysicalMaterial
        if (physical.isMeshPhysicalMaterial) {
          physical.specularColor.setRGB(1, 1, 1)
          if (physical.sheenColorMap) physical.sheenColorMap = toGray(physical.sheenColorMap)
        }
        m.userData.painted = true
      }
      ;(isAccent ? accentMaterials : primaryMaterials).push(m)
    }
  })
}

const paint = (materials: Paintable[], color: THREE.Color): void => {
  for (const m of materials) {
    m.color.copy(color)
    const physical = m as THREE.MeshPhysicalMaterial
    if (physical.isMeshPhysicalMaterial && physical.sheen > 0) {
      physical.sheenColor.copy(color).lerp(white, 0.15)
    }
  }
}

const frameModel = (root: THREE.Group): void => {
  // Same size and footprint for every model, standing on the floor.
  root.position.set(0, 0, 0)
  root.scale.setScalar(1)
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const scale = 2 / Math.max(size.x, size.y, size.z)
  root.scale.setScalar(scale)
  root.updateMatrixWorld(true)
  box.setFromObject(root)
  const center = box.getCenter(new THREE.Vector3())
  root.position.set(-center.x, -box.min.y, -center.z)
  const height = box.max.y - box.min.y
  if (controls && camera) {
    controls.target.set(0, height * 0.45, 0)
    camera.position.set(2.4, height * 0.45 + 1.1, 3.1)
    controls.update()
  }
  if (shadow) shadow.scale.setScalar(Math.max(size.x, size.z) * scale * 0.75 + 0.6)
}

const showModel = async (spec: StudioModel): Promise<void> => {
  if (!scene) return
  const token = ++loadToken
  state.value = 'loading'
  try {
    let root = cache.get(spec.id)
    if (!root) {
      const gltf = await loader.loadAsync(`models/${spec.file}`)
      root = gltf.scene
      cache.set(spec.id, root)
    }
    if (token !== loadToken || !scene) return
    if (model.value) scene.remove(model.value)
    collectMaterials(root, spec)
    shownPrimary.copy(targetPrimary)
    shownAccent.copy(targetAccent)
    paint(primaryMaterials, shownPrimary)
    paint(accentMaterials, shownAccent)
    frameModel(root)
    scene.add(root)
    model.value = root
    state.value = 'ready'
  } catch {
    if (token === loadToken) state.value = 'error'
  }
}

const resize = (): void => {
  if (!renderer || !camera || !viewport.value) return
  const { clientWidth: w, clientHeight: h } = viewport.value
  if (!w || !h) return
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  // Portrait screens need a wider lens, or wide models get cut at the sides.
  camera.fov = Math.min(55, 32 / Math.min(1, camera.aspect * 1.1))
  camera.updateProjectionMatrix()
}

const tick = (time: number): void => {
  frame = requestAnimationFrame(tick)
  if (!renderer || !scene || !camera || !onScreen || document.hidden) {
    lastTime = time
    return
  }
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0)
  lastTime = time
  const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 5)
  shownPrimary.lerp(targetPrimary, k)
  shownAccent.lerp(targetAccent, k)
  paint(primaryMaterials, shownPrimary)
  paint(accentMaterials, shownAccent)
  controls?.update(dt)
  renderer.render(scene, camera)
}

const makeShadow = (): THREE.Mesh => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,0.32)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.002
  return mesh
}

onMounted(() => {
  if (!canvas.value || !viewport.value) return
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true })
  } catch {
    supported.value = false
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  scene.environment = envTexture

  camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 2.2
  controls.maxDistance = 7
  controls.maxPolarAngle = Math.PI * 0.49
  controls.autoRotate = !reducedMotion
  controls.autoRotateSpeed = 0.8

  shadow = makeShadow()
  scene.add(shadow)

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(viewport.value)
  observer = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true
  })
  observer.observe(viewport.value)
  resize()
  frame = requestAnimationFrame(tick)
  void showModel(currentModel.value)
})

watch(currentModel, (spec) => void showModel(spec))

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  resizeObserver?.disconnect()
  controls?.dispose()
  for (const root of cache.values()) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.geometry.dispose()
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const mat of list) {
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) value.dispose()
        }
        mat.dispose()
      }
    })
  }
  for (const t of grayMaps.values()) t.dispose()
  if (shadow) {
    shadow.geometry.dispose()
    const m = shadow.material as THREE.MeshBasicMaterial
    m.map?.dispose()
    m.dispose()
  }
  envTexture?.dispose()
  renderer?.dispose()
  renderer = null
  scene = null
})
</script>
