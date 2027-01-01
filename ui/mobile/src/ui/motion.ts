import { Easing } from "react-native-reanimated"

/** Starts fast and settles softly, which suits something that reacts to a tap. */
export const TAP_MOTION = {
  duration: 320,
  easing: Easing.bezier(0.2, 0, 0, 1),
}
