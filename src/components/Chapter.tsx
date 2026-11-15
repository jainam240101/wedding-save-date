import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import type { ChapterId } from '../config/scene'
import { anim } from '../state/anim'

/** Shows its children only while one of `ids` is the active chapter (hidden worlds cost nothing to draw). */
export function Chapter({ ids, children }: { ids: ChapterId[]; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.visible = ids.includes(anim.chapter)
  })
  return <group ref={ref}>{children}</group>
}
