import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-run-code{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-run-code *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-run-code .a{animation:pxi-run-code-a .95s}@keyframes pxi-run-code-a{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}20%{transform:translateX(3.4px) scale(.8);animation-timing-function:cubic-bezier(.55,0,1,.45)}34%{transform:translateX(-1.8px);animation-timing-function:cubic-bezier(.23,1,.32,1)}56%{transform:translateX(.6px)}74%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-run-code .b{animation:pxi-run-code-b .95s}@keyframes pxi-run-code-b{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}20%{transform:translateX(-3.4px) scale(.8);animation-timing-function:cubic-bezier(.55,0,1,.45)}34%{transform:translateX(1.8px);animation-timing-function:cubic-bezier(.23,1,.32,1)}56%{transform:translateX(-.6px)}74%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-run-code .t{animation:pxi-run-code-t .95s}@keyframes pxi-run-code-t{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}20%{transform:translateX(-1px) scale(.7);opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}38%{transform:translateX(6px) scale(.9);opacity:0}39%{transform:translateX(-6px) scale(.9);opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}50%{opacity:1}70%{transform:translateX(.8px)}88%{transform:none}}}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-run-code .do,.pxi-run-code .dofa,.pxi-run-code .fa,.pxi-run-code .wa,.pxi-run-code .wawo,.pxi-run-code .wo{opacity:0}svg.pxi-run-code .do{opacity:var(--pxi-do,0)}svg.pxi-run-code .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-run-code .fa{opacity:var(--pxi-fa,0)}svg.pxi-run-code .wa{opacity:var(--pxi-wa,0)}svg.pxi-run-code .wawo{opacity:calc(var(--pxi-wa,0) + var(--pxi-wo,0))}svg.pxi-run-code .wo{opacity:var(--pxi-wo,0)}.pxi-run-code .q0{opacity:var(--pxi-re,1)}.pxi-run-code .qd{stroke-dasharray:var(--d) var(--g)}.pxi-run-code .qr{stroke-dasharray:0.66 0.34;stroke-dashoffset:.99}.pxi-run-code :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-run-code :is(.q0,.do,.dofa,.fa,.wa,.wawo,.wo){transition:opacity .18s}[data-state=working] .pxi-run-code .qr{animation:pxi-run-code-qr 1.1s linear infinite}@keyframes pxi-run-code-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-run-code .qo{animation:pxi-run-code-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-run-code-qo{from{stroke-dashoffset:0.34}}[data-state=done] .pxi-run-code .qy{animation:pxi-run-code-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-run-code .qn{animation:pxi-run-code-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-run-code-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-run-code .t{animation:pxi-run-code-wo-t 1.1s infinite}@keyframes pxi-run-code-wo-t{0%{transform:translateX(-4px);opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}34%{transform:translateX(0);opacity:1}54%{transform:translateX(0);opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}88%{transform:translateX(4.5px);opacity:0}100%{transform:translateX(4.5px);opacity:0}}[data-state=done] .pxi-run-code .a{animation:pxi-run-code-do-a .62s}@keyframes pxi-run-code-do-a{0%{transform:translateX(2px);animation-timing-function:cubic-bezier(.23,1,.32,1)}50%{transform:translateX(-1px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0)}}[data-state=done] .pxi-run-code .b{animation:pxi-run-code-do-b .62s}@keyframes pxi-run-code-do-b{0%{transform:translateX(-2px);animation-timing-function:cubic-bezier(.23,1,.32,1)}50%{transform:translateX(1px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0)}}[data-state=failed] .pxi-run-code .a{animation:pxi-run-code-fa-a .56s}@keyframes pxi-run-code-fa-a{0%{transform:translateX(-1px);animation-timing-function:cubic-bezier(.23,1,.32,1)}45%{transform:translateX(1.4px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0)}}[data-state=failed] .pxi-run-code .b{animation:pxi-run-code-fa-b .56s}@keyframes pxi-run-code-fa-b{0%{transform:translateX(1px);animation-timing-function:cubic-bezier(.23,1,.32,1)}45%{transform:translateX(-1.4px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0)}}}[data-pxi-paused] .pxi-run-code *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconRunCodeProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Run code: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconRunCode = forwardRef<SVGSVGElement, IconRunCodeProps>(function IconRunCode({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-run-code" precedence="pixilui-icons">
        {css}
      </style>
      {still && (
        <style href="pxi-still" precedence="pixilui-icons">
          {stillCss}
        </style>
      )}
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={named ? undefined : true}
        role={named ? "img" : undefined}
        {...props}
        data-pxi-still={still ? "" : undefined}
        className={className ? `pxi pxi-run-code ${className}` : "pxi pxi-run-code"}
      >
        <g className="q0">
          <path className="a" d="M6.5 5.5L2.47 11.32A1.2 1.2 0 0 0 2.47 12.68L6.5 18.5" />
          <path className="b" d="M17.5 5.5L21.53 11.32A1.2 1.2 0 0 1 21.53 12.68L17.5 18.5" />
          <path className="t" d="M9.18 10.8A1.29 1.29 0 0 1 11.1 9.67L13.27 10.87A1.29 1.29 0 0 1 13.27 13.13L11.1 14.33A1.29 1.29 0 0 1 9.18 13.2Z" />
        </g>
        <g className="a">
          <path className="wa qd" pathLength="2.45" style={{ "--d": "0.45", "--g": "0.55" } as CSSProperties} d="M6.5 5.5L2.47 11.32A1.2 1.2 0 0 0 2.47 12.68L6.5 18.5" />
          <path className="wo qr" pathLength="1" d="M6.5 5.5L2.47 11.32A1.2 1.2 0 0 0 2.47 12.68L6.5 18.5" />
          <path className="dofa qo" pathLength="1" d="M6.5 5.5L2.47 11.32A1.2 1.2 0 0 0 2.47 12.68L6.5 18.5" />
        </g>
        <g className="b">
          <path className="wa qd" pathLength="2.45" style={{ "--d": "0.45", "--g": "0.55" } as CSSProperties} d="M17.5 5.5L21.53 11.32A1.2 1.2 0 0 1 21.53 12.68L17.5 18.5" />
          <path className="wo qr" pathLength="1" d="M17.5 5.5L21.53 11.32A1.2 1.2 0 0 1 21.53 12.68L17.5 18.5" />
          <path className="dofa qo" pathLength="1" d="M17.5 5.5L21.53 11.32A1.2 1.2 0 0 1 21.53 12.68L17.5 18.5" />
        </g>
        <g className="wawo">
          <path className="t" d="M9.18 10.8A1.29 1.29 0 0 1 11.1 9.67L13.27 10.87A1.29 1.29 0 0 1 13.27 13.13L11.1 14.33A1.29 1.29 0 0 1 9.18 13.2Z" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M8.4 12.35L10.69 14.55A0.4 0.4 0 0 0 11.27 14.52L15.6 9.25" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.6 9.6L14.4 14.4" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.4 9.6L9.6 14.4" />
        </g>
      </svg>
    </>
  );
});
