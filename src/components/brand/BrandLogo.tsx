import type { SVGProps } from "react";

/**
 * Exim Routes primary logo as inline SVG (from "Yellow & Red / Primary Logo"),
 * split into parts so they can be animated independently:
 *   [data-logo-slide]  mark + plane (moves together when the logo "opens")
 *   [data-logo-mark]   the ER mark
 *   [data-logo-plane]  the paper plane (4 polygons, top-left of the E)
 *   [data-logo-word]   "EXIM Routes" wordmark
 */

export const LOGO_VIEWBOX = { w: 702.61, h: 195.46 };
/** Horizontal shift (viewBox units) that centres the ER mark when the wordmark is hidden. */
export const MARK_CENTER_SHIFT = LOGO_VIEWBOX.w / 2 - 315.38 / 2;

const PLANE_YELLOW = "#fdb400";
const PLANE_PINK = "#fa2962";
const PLANE_CRIMSON = "#bc2048";

/** The 4 plane polygons. Reused by the flying plane in the preloader. */
export function PlanePolygons() {
  return (
    <>
      <polygon fill={PLANE_YELLOW} points="0 1.12 0 98.23 36.3 61.94 0.12 1.24 0 1.12" />
      <polygon fill={PLANE_YELLOW} points="0.04 1.08 0.16 1.21 60.85 37.38 97.15 1.08 0.04 1.08" />
      <polygon fill={PLANE_PINK} points="48.56 49.67 48.56 49.67 0.12 1.24 36.3 61.94 60.82 61.94 48.56 49.67" />
      <polygon
        fill={PLANE_CRIMSON}
        points="60.85 61.9 60.85 37.38 0.16 1.21 0.16 1.21 0.07 1.15 0.12 1.24 48.56 49.67 60.82 61.94 60.85 61.97 60.85 61.94 60.89 61.94 60.85 61.9"
      />
    </>
  );
}

type BrandLogoProps = SVGProps<SVGSVGElement> & {
  /** Colour of the letterforms. Brand navy in the source file is #031a6b. */
  ink?: string;
  /** Extra attributes for the plane group (e.g. data-dock-plane on the header logo) */
  planeProps?: SVGProps<SVGGElement> & Record<`data-${string}`, string | boolean>;
  title?: string;
};

export function BrandLogo({ ink = "#ffffff", planeProps, title = "Exim Routes", ...svg }: BrandLogoProps) {
  return (
    <svg viewBox={`0 0 ${LOGO_VIEWBOX.w} ${LOGO_VIEWBOX.h}`} role="img" aria-label={title} {...svg}>
      <g data-logo-slide="">
        <g data-logo-mark="" fill={ink}>
          <polygon points="38.86 117.66 143.69 117.66 143.69 78.8 38.64 78.8 38.64 78.8 0 117.44 0 195.38 182.54 195.38 182.54 156.52 38.86 156.52 38.86 117.66" />
          <path d="M256.19,111A58.48,58.48,0,0,0,284.12,78.8c.54-1.52,1-3.07,1.43-4.64a58.54,58.54,0,0,0,.57-27.2,57,57,0,0,0-2-7,58.29,58.29,0,0,0-55-38.86H116.36L77.5,39.94H229.16a19.49,19.49,0,0,1,18.32,13,19.3,19.3,0,0,1,.67,2.33,19.73,19.73,0,0,1,.44,4.14A19.43,19.43,0,0,1,248,64.3c-.14.52-.3,1-.48,1.55a19.5,19.5,0,0,1-18.32,13H182.62v38.86h30.77l54.52,77.72h47.47Z" />
        </g>
        <g data-logo-plane="" {...planeProps}>
          <PlanePolygons />
        </g>
      </g>
      <g data-logo-word="" fill={ink}>
        <path d="M415.43,84.78v19.33H334.81V0h78.68V19.34H358.76v22.6H407.1V60.68H358.76v24.1Z" />
        <path d="M499.16,104.11,474,68l-24.69,36.14H421.67l38.52-52.95L423.6,0H451l23.94,33.76L498.41,0h26L488.15,50.27,527,104.11Z" />
        <path d="M536.48,0h24.09V104.11H536.48Z" />
        <path d="M680,104.11l-.15-62.46L649.22,93.11H638.36L607.87,43v61.13H585.26V0h19.93l39,64.7L682.53,0h19.78l.3,104.11Z" />
        <path d="M385.23,195.46,369,172.3c-1.51.11-3.12.22-4.74.22H345.58v22.94H334.81V120.05h29.41c19.61,0,31.46,9.91,31.46,26.29,0,11.63-6,20-16.59,23.81L397,195.46Zm-.32-49.12c0-10.77-7.22-16.92-21-16.92H345.58v33.94H363.9C377.69,163.36,384.91,157.11,384.91,146.34Z" />
        <path d="M406.34,166.27c0-17,12.6-29.09,29.73-29.09s29.63,12.07,29.63,29.09-12.5,29.19-29.63,29.19S406.34,183.29,406.34,166.27Zm48.91,0c0-12.18-8.19-20-19.18-20s-19.28,7.86-19.28,20,8.29,20.14,19.28,20.14S455.25,178.44,455.25,166.27Z" />
        <path d="M533.24,137.72v57.1h-9.8V186.2c-4.2,5.92-11.31,9.26-19.39,9.26-14.76,0-24.57-8.08-24.57-24.88V137.72h10.35v31.67c0,11.21,5.6,16.81,15.4,16.81,10.77,0,17.67-6.68,17.67-19V137.72Z" />
        <path d="M585.05,191.48c-3.12,2.69-7.86,4-12.49,4-11.53,0-18.1-6.35-18.1-17.88V146.23h-9.7v-8.51h9.7v-12.5H564.8v12.5h16.37v8.51H564.8v30.92c0,6.14,3.23,9.59,8.94,9.59a13,13,0,0,0,8.08-2.7Z" />
        <path d="M647,169.72H600.67c1.29,10,9.37,16.69,20.68,16.69,6.68,0,12.29-2.26,16.49-6.89l5.71,6.68c-5.17,6-13,9.26-22.52,9.26-18.42,0-30.7-12.17-30.7-29.19S602.5,137.18,619,137.18s28.23,11.85,28.23,29.41C647.21,167.45,647.1,168.75,647,169.72Zm-46.33-7.44H637.3c-1.08-9.59-8.3-16.37-18.32-16.37S601.75,152.59,600.67,162.28Z" />
        <path d="M654.32,188.78l4.31-8.18c4.84,3.44,12.6,5.92,20,5.92,9.59,0,13.58-2.91,13.58-7.75,0-12.82-36.09-1.73-36.09-24.46,0-10.23,9.15-17.13,23.81-17.13,7.43,0,15.83,1.94,20.79,5.17l-4.42,8.19A29.81,29.81,0,0,0,679.85,146c-9.05,0-13.47,3.34-13.47,7.87,0,13.47,36.2,2.48,36.2,24.67,0,10.34-9.48,16.91-24.67,16.91C668.43,195.46,659.06,192.56,654.32,188.78Z" />
      </g>
    </svg>
  );
}
