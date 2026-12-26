import { Canvas, useThree } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { Rotate3D } from 'lucide-react'
import { buildShop } from './diorama'

function signTexture() {
  const label = document.createElement('canvas')
  label.width = 768
  label.height = 150
  const ctx = label.getContext('2d')!
  ctx.font = '900 109px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffecab'
  ctx.fillText('CHAYA', 384, 116)
  ctx.fillRect(64, 70, 83, 8)
  ctx.fillRect(621, 70, 83, 8)
  const texture = new CanvasTexture(label)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function Island({ angle }: { angle: number }) {
  const { width, height } = useThree(state => state.size)
  const geometry = useMemo(buildShop, [])
  const sign = useMemo(signTexture, [])
  const scale = Math.min(width / 10.55, height / 10.12)
  return (
    <group scale={scale} rotation-y={angle}>
      <group position-y={-1.88}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors flatShading roughness={1} />
        </mesh>
        <mesh position={[0, 2.97, 1.12]}>
          <planeGeometry args={[2.68, .54]} />
          <meshBasicMaterial map={sign} transparent />
        </mesh>
      </group>
    </group>
  )
}

export default function TeaShop() {
  const [angle, setAngle] = useState(-.32)
  const drag = useRef<{ x: number, angle: number } | null>(null)
  const supported = useMemo(() => Boolean(document.createElement('canvas').getContext('webgl2')), [])
  if (!supported) throw new Error('WebGL unavailable')
  return (
    <div className="island" onPointerDown={event => {
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { x: event.clientX, angle }
    }} onPointerMove={event => {
      if (drag.current) setAngle(drag.current.angle + (event.clientX - drag.current.x) * .009)
    }} onLostPointerCapture={() => { drag.current = null }}>
      <Canvas orthographic shadows="percentage" frameloop="demand" dpr={[1, 2]}
        camera={{ position: [0, 520, 1200], near: 1, far: 3000, zoom: 1 }}>
        <hemisphereLight args={['#fff7e9', '#ffdeb7', 1.68]} />
        <directionalLight position={[-420, 800, 450]} intensity={2.05} castShadow
          shadow-mapSize={[1024, 1024]} shadow-normalBias={.7}
          shadow-camera-left={-480} shadow-camera-right={480}
          shadow-camera-top={480} shadow-camera-bottom={-480}
          shadow-camera-near={10} shadow-camera-far={2000} />
        <Island angle={angle} />
      </Canvas>
      <div className="greeting"><span lang="ml">നമസ്കാരം!</span> <span>👋</span></div>
      <div className="rotate"><Rotate3D size={19} />Drag to rotate</div>
    </div>
  )
}
