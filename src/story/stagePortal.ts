import { useMemo } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Portal target for drei <Html>: the canvas's own (fixed) container. The Canvas listens on document.body
 * (eventSource, so hover works under the copy layer) and drei would otherwise mount Html into <body>,
 * where it scrolls away with the page (blank sheets, office tags thousands of px off-screen).
 */
export function useStagePortal() {
  const el = useThree((st) => st.gl.domElement.parentElement);
  return useMemo(() => ({ current: el as HTMLElement }), [el]);
}
