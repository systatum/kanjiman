import React from "react"
import { SvgXml } from "react-native-svg"
import expand from "./icons/expand.svg"
import levels from "./icons/levels.svg"
import next from "./icons/next.svg"
import parts from "./icons/parts.svg"
import previous from "./icons/previous.svg"
import soundFamily from "./icons/sound-family.svg"
import strokeOrder from "./icons/stroke-order.svg"

const ICONS = {
  expand,
  levels,
  next,
  parts,
  previous,
  soundFamily,
  strokeOrder,
} as const

export type IconName = keyof typeof ICONS

interface Props {
  name: IconName
  color: string
  size?: number
  /** Replaces the line width of the file, where a design asks for a thinner icon. */
  strokeWidth?: number
}

function Icon(props: Props): React.JSX.Element {
  const { name, color, size = 24, strokeWidth } = props
  const lineWidth = strokeWidth === undefined ? {} : { strokeWidth }
  return (
    <SvgXml
      xml={ICONS[name]}
      width={size}
      height={size}
      color={color}
      {...lineWidth}
    />
  )
}

export default Icon
