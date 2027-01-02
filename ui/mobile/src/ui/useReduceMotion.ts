import { useEffect, useState } from "react"
import { AccessibilityInfo } from "react-native"

/** Tells whether the phone is set to reduce motion, also when that changes. */
export function useReduceMotion(): boolean {
  const [isReduced, setIsReduced] = useState(false)

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setIsReduced)
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setIsReduced,
    )
    return () => subscription.remove()
  }, [])

  return isReduced
}
