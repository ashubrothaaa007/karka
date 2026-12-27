import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, ShaderMaterial,
} from 'three'
import type { Course } from '../data/destinations'
import type { Hull } from './townArt'

export type Quality = 'low' | 'medium' | 'high'

// Tiny, tileable, linear data shared between the two material passes and the sea.
// Keep only the 64 KiB CPU recipe across scenes. GPU resources belong to the town.
const size = 128
let cached: Uint8Array<ArrayBuffer> | undefined
function grain() {
  const data = new Uint8Array(size * size * 4)
  let seed = 237
  function random() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < data.length; i += 4) data[i] = 255 * random()
  // Interpolate the same fields at different frequencies. Wrap across tile seams.
  function field(x: number, y: number, cell: number) {
    const u = x % cell, v = y % cell, a = x - u, b = y - v
    const next = (a + cell) % size
    const i = b * size, j = (b + cell) % size * size
    const top = data[(i + a) * 4] * (cell - u) + data[(i + next) * 4] * u
    const bottom = data[(j + a) * 4] * (cell - u) + data[(j + next) * 4] * u
    return (top * (cell - v) + bottom * v) / (cell * cell)
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = 4 * (x + y * size)
      data[i + 1] = field(x, y, 4) * .56 + field(x, y, 8) * .44
      data[i + 2] = field(x, y, 16) * .63 + field(x, y, 32) * .37
      data[i + 3] = field(x, y * 8 % size, 8) * .73 + field(x, y * 4 % size, 16) * .27
    }
  }
  return data
}

export function streetMaterials() {
  const detail = new DataTexture(cached ??= grain(), size, size)
  detail.wrapS = detail.wrapT = RepeatWrapping
  detail.magFilter = LinearFilter
  detail.minFilter = LinearMipmapLinearFilter
  detail.generateMipmaps = true
  detail.needsUpdate = true
  // A single extra lookup, using local metres for instances and world metres
  // for static blocks. No additional geometry attributes or individual textures.
  function finish(material: MeshLambertMaterial) {
    material.onBeforeCompile = shader => {
      shader.uniforms.grain = { value: detail }
      shader.vertexShader = 'varying vec2 vGrain;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_MAP
          vGrain = position.xy * 0.32;
        #else
          vGrain = vec2(position.x + position.z * 0.86, position.y + position.z * 0.67 - position.x * 0.12) * 0.51;
        #endif`,
      )
      shader.fragmentShader = 'varying vec2 vGrain; uniform sampler2D grain;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        vec4 grainSample = texture2D(grain, vGrain) - 0.5;
        #ifdef USE_MAP
          // Aggregate reads more strongly in the asphalt than on the pavers.
          float asphalt = 1.0 - smoothstep(0.12, 0.55, diffuseColor.r);
          diffuseColor.rgb *= 1.0 + dot(grainSample.rgb, vec3(0.17,0.09,0.13)) * (1.0 + asphalt);
        #else
          float timber = smoothstep(0.05,0.24,diffuseColor.r - diffuseColor.g) * (1.0 - smoothstep(0.14,0.41,diffuseColor.g));
          diffuseColor.rgb *= 1.0 + dot(grainSample.rgb, vec3(0.09,0.07,0.12)) + timber * grainSample.a * 0.26;
        #endif`,
      )
    }
    return material
  }
  return { detail, finish }
}

// Smooth contact falloff in one tiny mesh, including when real shadows are off.
// The rings use vertex alpha, so each rig needs no extra texture or render target.
export function contact(width: number, depth: number) {
  const geo = new BufferGeometry()
  const points = [0, .025, 0], colors = [1, 1, 1, .43], triangles: number[] = []
  const sides = 16
  let first = 1
  for (const [radius, alpha] of [[.39, .34], [.66, .16], [1, 0]]) {
    for (let i = 0; i < sides; i++) {
      const angle = i * Math.PI * 2 / sides
      points.push(Math.sin(angle) * radius * width, .025, Math.cos(angle) * radius * depth)
      colors.push(1, 1, 1, alpha)
      const a = first + i, b = first + (i + 1) % sides
      if (first === 1) triangles.push(0, a, b)
      else triangles.push(a - sides, a, b, a - sides, b, b - sides)
    }
    first += sides
  }
  geo.setIndex(triangles)
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4))
  const material = new MeshBasicMaterial({ color: '#281f31', vertexColors: true, transparent: true, depthWrite: false })
  return { geo, material }
}

// Bake shadows beneath the actual hulls, plus a narrow band of foam and
// reflected sail. Four texels per metre, only where the fleet travels.
function waterline(hulls: Hull[]) {
  const width = hulls.length ? 128 : 1, height = hulls.length ? 320 : 1
  const data = new Uint8Array(width * height * 4)
  for (const { x, z, cos, sin, w, d } of hulls) {
    const cx = Math.round((x - 34) * 4), cy = Math.round((z + 40) * 4)
    for (let j = Math.max(0, cy - 24); j < Math.min(cy + 24, height); j++) {
      for (let i = Math.max(0, cx - 24); i < Math.min(cx + 24, width); i++) {
        const dx = 34 + (i + .5) / 4 - x, dz = (j + .5) / 4 - 40 - z
        const u = Math.abs(dx * cos - dz * sin) - w * .5
        const v = Math.abs(dx * sin + dz * cos) - d * .5
        const edge = Math.max(u, v) + Math.max(0, Math.min(u, v) + .35) * .41
        const offset = (j * width + i) * 4
        data[offset] = 254 * Math.min(1, Math.max(0, 1 - edge * .71))
        data[offset + 1] = 254 * Math.max(0, 1 - Math.abs(edge - .16) * 2.8)
        data[offset + 2] = 254 * Math.max(0, 1 - Math.abs(dx + 1.89) * .43 - Math.abs(dz) * .29)
      }
    }
  }
  const map = new DataTexture(data, width, height)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

// One water plane and two scrolling noise samples. The reflected sky is the
// district's horizon tint, avoiding extra cameras and scene renders entirely.
export function tide(course: Course, sky: Color, detail: DataTexture, hulls: Hull[]) {
  const beach = course === 'ta', sea = beach || course === 'mr'
  const uniforms = {
    tideTime: { value: 0 }, grain: { value: detail }, horizon: { value: sky },
    wake: { value: waterline(hulls) }, drift: { value: 0 },
    shallow: { value: new Color(beach ? '#72dace' : sea ? '#47becc' : '#4ac4ad') },
    channel: { value: new Color(sea ? '#127fac' : course === 'ml' ? '#118e97' : '#258d94') },
    shore: { value: beach ? 36.96 : course === 'ml' ? 34.28 : 34.2 },
    surf: { value: beach ? 1 : 0 }, sparkle: { value: 1 },
  }
  const water = new ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float tideTime, shore, surf, sparkle, drift;
      uniform sampler2D grain, wake;
      uniform vec3 horizon, shallow, channel;
      void main() {
        vec2 p = vWorld.xz;
        vec2 nearWaves = texture2D(grain, p * vec2(0.22,0.055) + vec2(tideTime*0.045,tideTime*0.016)).gb - 0.5;
        vec2 crossWaves = texture2D(grain, p.yx * vec2(0.048,0.19) - vec2(tideTime*0.019,tideTime*0.039)).gb - 0.5;
        float height = nearWaves.x + crossWaves.y * 0.72;
        float d = p.x - shore - surf * (cos(p.y * 0.63) * 0.47 + cos(p.y * 1.83) * 0.173 + height * 0.22);
        if (d < 0.0) discard;
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float depth = smoothstep(0.0,14.0,d + 2.0 * nearWaves.y);
        vec3 base = mix(shallow,channel,depth) * (1.0 + height*0.19);
        float grazing = clamp(1.0 - viewDir.y + height*0.16,0.0,1.0);
        float reflection = grazing * grazing * grazing;
        vec3 result = mix(base,horizon,reflection * (0.34 + crossWaves.x * 0.19));
        vec2 track = (p - vec2(34.0,drift-40.0) + vec2(height,nearWaves.y)*0.57) / vec2(32.0,80.0);
        vec3 ripples = texture2D(wake,track).rgb;
        result = mix(result,vec3(0.036,0.083,0.092),ripples.r * 0.72);
        result = mix(result,vec3(1.0,0.70,0.34),ripples.b * (0.27 + height * 0.37));
        float glints = smoothstep(0.28,0.58,height) * sparkle;
        float foam = surf * (1.0 - smoothstep(0.0,0.52,d)) * (0.65 + nearWaves.x);
        result = mix(result,vec3(1.0,0.98,0.81),max(max(foam, ripples.g * 0.54), glints * 0.67));
        float distanceFog = smoothstep(19.0,76.0,distance(cameraPosition,vWorld));
        gl_FragColor = vec4(mix(result,horizon,distanceFog),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(78, 166), water)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(73, .012, 0)
  return { mesh, uniforms }
}
