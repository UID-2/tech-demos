import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-approved{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-approved *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-approved .o{animation:pxi-approved-spin .8s cubic-bezier(.3,1.35,.5,1)}@keyframes pxi-approved-spin{to{transform:rotate(1turn)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-approved .c{animation:pxi-redraw .7s linear}[data-state=approved] .pxi-approved .o{animation:pxi-draw .55s cubic-bezier(.23,1,.32,1) both}[data-state=approved] .pxi-approved .c{animation:pxi-draw .3s cubic-bezier(.23,1,.32,1) .3s both}[data-state=approved] .pxi-approved .p{animation:pxi-pop .6s cubic-bezier(.34,1.56,.64,1)}@keyframes pxi-draw{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}@keyframes pxi-redraw{0%{stroke-dashoffset:0;animation-timing-function:cubic-bezier(.55,0,1,.45)}34%{opacity:1}40%{stroke-dashoffset:-1;opacity:0}41%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}46%{opacity:1}to{stroke-dashoffset:0}}@keyframes pxi-pop{from{transform:scale(.6)}}}.pxi-approved .o,.pxi-approved .c{stroke-dasharray:1}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-approved .do,.pxi-approved .dofa,.pxi-approved .fa,.pxi-approved .wa,.pxi-approved .wo{opacity:0}svg.pxi-approved .do{opacity:var(--pxi-do,0)}svg.pxi-approved .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-approved .fa{opacity:var(--pxi-fa,0)}svg.pxi-approved .wa{opacity:var(--pxi-wa,0)}svg.pxi-approved .wo{opacity:var(--pxi-wo,0)}.pxi-approved .q0{opacity:var(--pxi-re,1)}.pxi-approved .qd{stroke-dasharray:var(--d) var(--g)}.pxi-approved .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-approved :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-approved :is(.q0,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-approved .qr{animation:pxi-approved-qr 1.9s linear infinite}@keyframes pxi-approved-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-approved .qo{animation:pxi-approved-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-approved-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-approved .qy{animation:pxi-approved-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-approved .qn{animation:pxi-approved-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-approved-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-approved .d{animation:pxi-approved-wo-d 1.3s calc(var(--i)*140ms) infinite}@keyframes pxi-approved-wo-d{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}22%{transform:translateY(-2.4px);animation-timing-function:cubic-bezier(.45,0,.2,1)}48%{transform:translateY(0)}100%{transform:translateY(0)}}[data-state=done] .pxi-approved .z{animation:pxi-approved-do-z .7s}@keyframes pxi-approved-do-z{0%{transform:rotate(-20deg) scale(1.14);animation-timing-function:cubic-bezier(.55,0,1,.45)}34%{transform:rotate(3deg) scale(.92);animation-timing-function:cubic-bezier(.23,1,.32,1)}66%{transform:rotate(-1deg) scale(1.02)}100%{transform:rotate(0deg) scale(1)}}[data-state=failed] .pxi-approved .z{animation:pxi-approved-fa-z .56s}@keyframes pxi-approved-fa-z{0%{animation-timing-function:ease-in-out}25%{transform:rotate(-9deg);animation-timing-function:ease-in-out}50%{transform:rotate(7deg);animation-timing-function:ease-in-out}75%{transform:rotate(-3deg);animation-timing-function:ease-in-out}100%{transform:rotate(0deg)}}}[data-pxi-paused] .pxi-approved *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconApprovedProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Approved: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconApproved = forwardRef<SVGSVGElement, IconApprovedProps>(function IconApproved({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-approved" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-approved ${className}` : "pxi pxi-approved"}
      >
        <g className="q0">
          <g className="p">
            <path className="o" pathLength="1" d="M10.37 2.82A2.58 2.58 0 0 1 13.63 2.82L14.88 3.85A1.6 1.6 0 0 0 15.73 4.2L17.34 4.36A2.58 2.58 0 0 1 19.64 6.66L19.8 8.27A1.6 1.6 0 0 0 20.15 9.12L21.18 10.37A2.58 2.58 0 0 1 21.18 13.63L20.15 14.88A1.6 1.6 0 0 0 19.8 15.73L19.64 17.34A2.58 2.58 0 0 1 17.34 19.64L15.73 19.8A1.6 1.6 0 0 0 14.88 20.15L13.63 21.18A2.58 2.58 0 0 1 10.37 21.18L9.12 20.15A1.6 1.6 0 0 0 8.27 19.8L6.66 19.64A2.58 2.58 0 0 1 4.36 17.34L4.2 15.73A1.6 1.6 0 0 0 3.85 14.88L2.82 13.63A2.58 2.58 0 0 1 2.82 10.37L3.85 9.12A1.6 1.6 0 0 0 4.2 8.27L4.36 6.66A2.58 2.58 0 0 1 6.66 4.36L8.27 4.2A1.6 1.6 0 0 0 9.12 3.85Z" />
            <path className="c" pathLength="1" d="M8 12.25L10.6 14.81A0.4 0.4 0 0 0 11.18 14.79L16 9.4" />
          </g>
        </g>
        <g className="z">
          <path className="wa qd" pathLength="8" style={{ "--d": "0.55", "--g": "0.45" } as CSSProperties} d="M10.37 2.82A2.58 2.58 0 0 1 13.63 2.82L14.88 3.85A1.6 1.6 0 0 0 15.73 4.2L17.34 4.36A2.58 2.58 0 0 1 19.64 6.66L19.8 8.27A1.6 1.6 0 0 0 20.15 9.12L21.18 10.37A2.58 2.58 0 0 1 21.18 13.63L20.15 14.88A1.6 1.6 0 0 0 19.8 15.73L19.64 17.34A2.58 2.58 0 0 1 17.34 19.64L15.73 19.8A1.6 1.6 0 0 0 14.88 20.15L13.63 21.18A2.58 2.58 0 0 1 10.37 21.18L9.12 20.15A1.6 1.6 0 0 0 8.27 19.8L6.66 19.64A2.58 2.58 0 0 1 4.36 17.34L4.2 15.73A1.6 1.6 0 0 0 3.85 14.88L2.82 13.63A2.58 2.58 0 0 1 2.82 10.37L3.85 9.12A1.6 1.6 0 0 0 4.2 8.27L4.36 6.66A2.58 2.58 0 0 1 6.66 4.36L8.27 4.2A1.6 1.6 0 0 0 9.12 3.85Z" />
          <path className="wo qr" pathLength="1" d="M10.37 2.82A2.58 2.58 0 0 1 13.63 2.82L14.88 3.85A1.6 1.6 0 0 0 15.73 4.2L17.34 4.36A2.58 2.58 0 0 1 19.64 6.66L19.8 8.27A1.6 1.6 0 0 0 20.15 9.12L21.18 10.37A2.58 2.58 0 0 1 21.18 13.63L20.15 14.88A1.6 1.6 0 0 0 19.8 15.73L19.64 17.34A2.58 2.58 0 0 1 17.34 19.64L15.73 19.8A1.6 1.6 0 0 0 14.88 20.15L13.63 21.18A2.58 2.58 0 0 1 10.37 21.18L9.12 20.15A1.6 1.6 0 0 0 8.27 19.8L6.66 19.64A2.58 2.58 0 0 1 4.36 17.34L4.2 15.73A1.6 1.6 0 0 0 3.85 14.88L2.82 13.63A2.58 2.58 0 0 1 2.82 10.37L3.85 9.12A1.6 1.6 0 0 0 4.2 8.27L4.36 6.66A2.58 2.58 0 0 1 6.66 4.36L8.27 4.2A1.6 1.6 0 0 0 9.12 3.85Z" />
          <path className="dofa qo" pathLength="1" d="M10.37 2.82A2.58 2.58 0 0 1 13.63 2.82L14.88 3.85A1.6 1.6 0 0 0 15.73 4.2L17.34 4.36A2.58 2.58 0 0 1 19.64 6.66L19.8 8.27A1.6 1.6 0 0 0 20.15 9.12L21.18 10.37A2.58 2.58 0 0 1 21.18 13.63L20.15 14.88A1.6 1.6 0 0 0 19.8 15.73L19.64 17.34A2.58 2.58 0 0 1 17.34 19.64L15.73 19.8A1.6 1.6 0 0 0 14.88 20.15L13.63 21.18A2.58 2.58 0 0 1 10.37 21.18L9.12 20.15A1.6 1.6 0 0 0 8.27 19.8L6.66 19.64A2.58 2.58 0 0 1 4.36 17.34L4.2 15.73A1.6 1.6 0 0 0 3.85 14.88L2.82 13.63A2.58 2.58 0 0 1 2.82 10.37L3.85 9.12A1.6 1.6 0 0 0 4.2 8.27L4.36 6.66A2.58 2.58 0 0 1 6.66 4.36L8.27 4.2A1.6 1.6 0 0 0 9.12 3.85Z" />
        </g>
        <g className="wo">
          <path className="d" style={{ "--i": "0" } as CSSProperties} d="M7.95 12a0.3 0.3 0 1 1 0.6 0a0.3 0.3 0 1 1 -0.6 0ZM8.25 12L8.26 12" />
          <path className="d" style={{ "--i": "1" } as CSSProperties} d="M11.7 12a0.3 0.3 0 1 1 0.6 0a0.3 0.3 0 1 1 -0.6 0ZM12 12L12.01 12" />
          <path className="d" style={{ "--i": "2" } as CSSProperties} d="M15.45 12a0.3 0.3 0 1 1 0.6 0a0.3 0.3 0 1 1 -0.6 0ZM15.75 12L15.76 12" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M7.86 12.38L10.54 14.96A0.4 0.4 0 0 0 11.12 14.92L16.14 8.82" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.2 9.2L14.8 14.8" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.8 9.2L9.2 14.8" />
        </g>
      </svg>
    </>
  );
});
