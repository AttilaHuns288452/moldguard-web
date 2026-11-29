import { createRoot, type Root } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

type Props = {
  position: THREE.Vector3Tuple
  children: ReactNode
  portal?: RefObject<HTMLElement | null>
  center?: boolean
  zIndexRange?: [number, number]
  style?: CSSProperties
}

/**
 * DOM hotspot overlay without drei/Html's per-hotspot React root.
 *
 * drei/Html creates a second React root for every label and synchronously calls
 * root.unmount during Canvas teardown. React 19 reports that as a root-unmount
 * race during route changes. One ordinary DOM root per overlay, unmounted on the
 * next task after the R3F commit, preserves keyboard-accessible buttons without
 * racing the Canvas renderer.
 */
export default function HtmlOverlay({ position, children, portal, center = false, zIndexRange = [20, 0], style }: Props) {
  const group = useRef<THREE.Group>(null)
  const host = useRef<HTMLDivElement | null>(null)
  const root = useRef<Root | null>(null)
  const { camera, size, gl } = useThree()

  useLayoutEffect(() => {
    const el = document.createElement('div')
    host.current = el
    el.style.position = 'absolute'
    el.style.top = '0'
    el.style.left = '0'
    el.style.pointerEvents = 'none'
    Object.assign(el.style, style)
    const target = portal?.current ?? gl.domElement.parentNode
    if (!target) return undefined
    target.appendChild(el)
    const currentRoot = createRoot(el)
    root.current = currentRoot
    currentRoot.render(children)

    return () => {
      root.current = null
      const node = el
      window.setTimeout(() => {
        try {
          currentRoot.unmount()
        } finally {
          node.remove()
        }
      }, 0)
    }
  }, [gl.domElement, portal])

  useEffect(() => {
    root.current?.render(children)
  }, [children])

  useFrame(() => {
    const node = host.current
    const object = group.current
    if (!node || !object) return
    const projected = object.getWorldPosition(new THREE.Vector3()).project(camera)
    const x = (projected.x * 0.5 + 0.5) * size.width
    const y = (-projected.y * 0.5 + 0.5) * size.height
    const inFront = projected.z > -1 && projected.z < 1
    node.style.display = inFront ? 'block' : 'none'
    node.style.pointerEvents = style?.pointerEvents ?? 'none'
    node.style.transform = `${center ? 'translate(-50%, -50%) ' : ''}translate3d(${x}px, ${y}px, 0)`
    const [near, far] = zIndexRange
    node.style.zIndex = String(Math.round(near + (1 - (projected.z + 1) / 2) * (far - near)))
  })

  return <group ref={group} position={position} />
}
