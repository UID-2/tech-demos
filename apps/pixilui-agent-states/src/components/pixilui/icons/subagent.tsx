import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-subagent{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-subagent *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-subagent .t{animation:pxi-pop0 .34s cubic-bezier(.34,1.56,.64,1) both}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-subagent .s{animation:pxi-draw .16s linear .12s both}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-subagent .w{animation:pxi-rdraw .26s cubic-bezier(.23,1,.32,1) .24s both}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-subagent .n{animation:pxi-pop0 .36s cubic-bezier(.34,1.56,.64,1) calc(.42s + var(--i)*70ms) both}@keyframes pxi-draw{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}@keyframes pxi-rdraw{0%{stroke-dashoffset:-1;opacity:0}1%{opacity:1}}@keyframes pxi-pop0{from{transform:scale(0)}}}.pxi-subagent .s,.pxi-subagent .w{stroke-dasharray:1}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-subagent .all,.pxi-subagent .do,.pxi-subagent .dofa,.pxi-subagent .fa,.pxi-subagent .wa,.pxi-subagent .wawo,.pxi-subagent .wo{opacity:0}svg.pxi-subagent .all{opacity:calc(1 - var(--pxi-re,1))}svg.pxi-subagent .do{opacity:var(--pxi-do,0)}svg.pxi-subagent .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-subagent .fa{opacity:var(--pxi-fa,0)}svg.pxi-subagent .wa{opacity:var(--pxi-wa,0)}svg.pxi-subagent .wawo{opacity:calc(var(--pxi-wa,0) + var(--pxi-wo,0))}svg.pxi-subagent .wo{opacity:var(--pxi-wo,0)}.pxi-subagent .q0{opacity:var(--pxi-re,1)}.pxi-subagent .qd{stroke-dasharray:var(--d) var(--g)}.pxi-subagent .qr{stroke-dasharray:0.58 0.42;stroke-dashoffset:.99}.pxi-subagent :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-subagent :is(.q0,.all,.do,.dofa,.fa,.wa,.wawo,.wo){transition:opacity .18s}[data-state=working] .pxi-subagent .qr{animation:pxi-subagent-qr 0.95s linear infinite}@keyframes pxi-subagent-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-subagent .qo{animation:pxi-subagent-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-subagent-qo{from{stroke-dashoffset:0.42}}[data-state=done] .pxi-subagent .qy{animation:pxi-subagent-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-subagent .qn{animation:pxi-subagent-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-subagent-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-subagent .n{animation:pxi-subagent-wo-n .95s infinite}@keyframes pxi-subagent-wo-n{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}22%{transform:scale(1.16);animation-timing-function:cubic-bezier(.45,0,.2,1)}60%{transform:none}100%{transform:none}}}[data-pxi-paused] .pxi-subagent *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconSubagentProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Subagent: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconSubagent = forwardRef<SVGSVGElement, IconSubagentProps>(function IconSubagent({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-subagent" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-subagent ${className}` : "pxi pxi-subagent"}
      >
        <g className="q0">
          <path className="t" d="M9.5 19a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0Z" />
          <path className="s" pathLength="1" d="M12 16.5L12 12" />
          <path className="w" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M12 12H9A3 3 0 0 1 6 9V7.5" />
          <path className="w" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M12 12H15A3 3 0 0 0 18 9V7.5" />
          <path className="n" style={{ "--i": "0" } as CSSProperties} d="M3.5 5a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0Z" />
          <path className="n" style={{ "--i": "1" } as CSSProperties} d="M15.5 5a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0Z" />
        </g>
        <g className="all">
          <path d="M3.5 5a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0ZM15.5 5a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0Z" />
        </g>
        <path className="wa qd" pathLength="1.43" style={{ "--d": "0.43", "--g": "0.57" } as CSSProperties} d="M6 7.5V9A3 3 0 0 0 9 12H11.5" />
        <path className="wo qr" pathLength="1" d="M6 7.5V9A3 3 0 0 0 9 12H11.5" />
        <path className="dofa qo" pathLength="1" d="M6 7.5V9A3 3 0 0 0 9 12H11.5" />
        <path className="wa qd" pathLength="1.43" style={{ "--d": "0.43", "--g": "0.57" } as CSSProperties} d="M18 7.5V9A3 3 0 0 1 15 12H12.5" />
        <path className="wo qr" pathLength="1" d="M18 7.5V9A3 3 0 0 1 15 12H12.5" />
        <path className="dofa qo" pathLength="1" d="M18 7.5V9A3 3 0 0 1 15 12H12.5" />
        <g className="wawo">
          <path d="M12 12V16.5" />
        </g>
        <g className="dofa">
          <path d="M12 12V14.5" />
        </g>
        <g className="wawo">
          <path className="n" d="M9.5 19a2.5 2.5 0 1 1 5 0a2.5 2.5 0 1 1 -5 0Z" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M8.58 19.79L10.74 21.87A0.4 0.4 0 0 0 11.32 21.83L15.42 16.85" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.8 17.2L14.2 21.6" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.2 17.2L9.8 21.6" />
        </g>
      </svg>
    </>
  );
});
