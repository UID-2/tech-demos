import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-code{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-code *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-code .b{animation:pxi-code-b .65s}@keyframes pxi-code-b{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}30%{transform:translateX(calc(var(--s)*3px)) scaleY(1.1)}62%{transform:translateX(calc(var(--s)*-.9px))}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-code .s{animation:pxi-code-s .7s cubic-bezier(.3,1.35,.5,1)}@keyframes pxi-code-s{from{transform:rotate(-1turn) scale(.6)}}}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-code .do,.pxi-code .dofa,.pxi-code .fa,.pxi-code .wa,.pxi-code .wo{opacity:0}svg.pxi-code .do{opacity:var(--pxi-do,0)}svg.pxi-code .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-code .fa{opacity:var(--pxi-fa,0)}svg.pxi-code .wa{opacity:var(--pxi-wa,0)}svg.pxi-code .wo{opacity:var(--pxi-wo,0)}.pxi-code .q0{opacity:var(--pxi-re,1)}.pxi-code .qd{stroke-dasharray:var(--d) var(--g)}.pxi-code .qr{stroke-dasharray:0.66 0.34;stroke-dashoffset:.99}.pxi-code :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-code :is(.q0,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-code .qr{animation:pxi-code-qr 1.4s linear infinite}@keyframes pxi-code-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-code .qo{animation:pxi-code-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-code-qo{from{stroke-dashoffset:0.34}}[data-state=done] .pxi-code .qy{animation:pxi-code-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-code .qn{animation:pxi-code-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-code-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-code .a{animation:pxi-code-wo-a 2.1s infinite}@keyframes pxi-code-wo-a{0%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}1%{opacity:1}20%,84%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}96%,100%{stroke-dashoffset:-1;opacity:0}}[data-state=working] .pxi-code .b{animation:pxi-code-wo-b 2.1s infinite}@keyframes pxi-code-wo-b{0%,18%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}19%{opacity:1}44%,86%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}97%,100%{stroke-dashoffset:-1;opacity:0}}[data-state=working] .pxi-code .c{animation:pxi-code-wo-c 2.1s infinite}@keyframes pxi-code-wo-c{0%,42%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}43%{opacity:1}62%,88%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}98%,100%{stroke-dashoffset:-1;opacity:0}}[data-state=done] .pxi-code .s{animation:pxi-code-do-s .64s}@keyframes pxi-code-do-s{0%{transform:translateX(2px) rotate(12deg);animation-timing-function:cubic-bezier(.23,1,.32,1)}55%{transform:translateX(-.5px) rotate(-3deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0) rotate(0deg)}}[data-state=failed] .pxi-code .s{animation:pxi-code-fa-s .56s}@keyframes pxi-code-fa-s{0%{animation-timing-function:ease-in-out}25%{transform:rotate(-8deg);animation-timing-function:ease-in-out}50%{transform:rotate(6deg);animation-timing-function:ease-in-out}75%{transform:rotate(-3deg);animation-timing-function:ease-in-out}100%{transform:rotate(0deg)}}}[data-pxi-paused] .pxi-code *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconCodeProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Code: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconCode = forwardRef<SVGSVGElement, IconCodeProps>(function IconCode({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-code" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-code ${className}` : "pxi pxi-code"}
      >
        <g className="q0">
          <path className="b" style={{ "--s": "1" } as CSSProperties} d="M16.75 6.5L21.42 11.3A1 1 0 0 1 21.42 12.7L16.75 17.5" />
          <path className="b" style={{ "--s": "-1" } as CSSProperties} d="M7.25 6.5L2.58 11.3A1 1 0 0 0 2.58 12.7L7.25 17.5" />
          <path className="s" d="M13.9 4L10.1 20" />
        </g>
        <path className="wa qd" pathLength="2.43" style={{ "--d": "0.43", "--g": "0.57" } as CSSProperties} d="M7.25 6.5L2.58 11.3A1 1 0 0 0 2.58 12.7L7.25 17.5" />
        <path className="wo qr" pathLength="1" d="M7.25 6.5L2.58 11.3A1 1 0 0 0 2.58 12.7L7.25 17.5" />
        <path className="wa qd" pathLength="2.43" style={{ "--d": "0.43", "--g": "0.57" } as CSSProperties} d="M16.75 6.5L21.42 11.3A1 1 0 0 1 21.42 12.7L16.75 17.5" />
        <path className="wo qr" pathLength="1" d="M16.75 6.5L21.42 11.3A1 1 0 0 1 21.42 12.7L16.75 17.5" />
        <g className="wa">
          <path d="M13.9 4L10.1 20" />
        </g>
        <g className="wo">
          <path className="a" pathLength="1" d="M9 8.25H13.25" />
          <path className="b" pathLength="1" d="M9 12H15.5" />
          <path className="c" pathLength="1" d="M9 15.75H12" />
        </g>
        <path className="dofa qo" pathLength="1" d="M7.25 6.5L2.58 11.3A1 1 0 0 0 2.58 12.7L7.25 17.5" />
        <g className="dofa">
          <path className="s" d="M12.6 4.5L9 19.5" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M14.3 12.4L16.59 14.6A0.4 0.4 0 0 0 17.17 14.57L21.5 9.3" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M15.5 9.6L20.3 14.4" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M20.3 9.6L15.5 14.4" />
        </g>
      </svg>
    </>
  );
});
