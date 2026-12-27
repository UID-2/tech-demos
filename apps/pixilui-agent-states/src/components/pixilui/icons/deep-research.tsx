import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-deep-research{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-deep-research *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-deep-research .l{animation:pxi-deep-research-l 1s}@keyframes pxi-deep-research-l{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}14%{transform:translateY(-1.6px);animation-timing-function:cubic-bezier(.55,0,1,.45)}36%{transform:translateY(4.4px) scale(1.02,.95)}48%{transform:translateY(4.4px);animation-timing-function:cubic-bezier(.45,0,.2,1)}72%{transform:translateY(-1.2px)}90%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-deep-research .a{animation:pxi-deep-research-a 1s}@keyframes pxi-deep-research-a{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}14%{transform:translateY(-1.4px);opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}34%{transform:translateY(5px);opacity:0}35%{transform:translateY(-6px);opacity:0}50%{transform:translateY(-6px);opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}56%{opacity:1}74%{transform:translateY(1.2px)}90%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-deep-research .w{animation:pxi-deep-research-w 1s}@keyframes pxi-deep-research-w{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}14%{transform:scale(.8,1)}26%{transform:scale(.8,1);animation-timing-function:cubic-bezier(.23,1,.32,1)}42%{transform:scale(1.35,1)}66%{transform:scale(.92,1)}84%{transform:none}}}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-deep-research .all,.pxi-deep-research .do,.pxi-deep-research .dofa,.pxi-deep-research .fa,.pxi-deep-research .wa,.pxi-deep-research .wo{opacity:0}svg.pxi-deep-research .all{opacity:calc(1 - var(--pxi-re,1))}svg.pxi-deep-research .do{opacity:var(--pxi-do,0)}svg.pxi-deep-research .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-deep-research .fa{opacity:var(--pxi-fa,0)}svg.pxi-deep-research .wa{opacity:var(--pxi-wa,0)}svg.pxi-deep-research .wo{opacity:var(--pxi-wo,0)}.pxi-deep-research .q0{opacity:var(--pxi-re,1)}.pxi-deep-research .qd{stroke-dasharray:var(--d) var(--g)}.pxi-deep-research .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-deep-research :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-deep-research :is(.q0,.all,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-deep-research .qr{animation:pxi-deep-research-qr 1.9s linear infinite}@keyframes pxi-deep-research-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-deep-research .qo{animation:pxi-deep-research-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-deep-research-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-deep-research .qy{animation:pxi-deep-research-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-deep-research .qn{animation:pxi-deep-research-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-deep-research-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-deep-research .a{animation:pxi-deep-research-wo-a 1.5s infinite}@keyframes pxi-deep-research-wo-a{0%{transform:translateY(-4px);opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}30%{transform:translateY(0);opacity:1}58%{transform:translateY(0);opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}84%{transform:translateY(4px);opacity:0}100%{transform:translateY(4px);opacity:0}}[data-state=working] .pxi-deep-research .w{animation:pxi-deep-research-wo-w 3s infinite}@keyframes pxi-deep-research-wo-w{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}80%{stroke-dashoffset:0;opacity:1}94%{opacity:0}100%{stroke-dashoffset:0;opacity:0}}[data-state=done] .pxi-deep-research .l{animation:pxi-deep-research-do-l .7s}@keyframes pxi-deep-research-do-l{0%{transform:translateY(3px);animation-timing-function:cubic-bezier(.23,1,.32,1)}55%{transform:translateY(-1px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateY(0)}}[data-state=failed] .pxi-deep-research .l{animation:pxi-deep-research-fa-l .62s}@keyframes pxi-deep-research-fa-l{0%{transform:translateY(-1.5px);animation-timing-function:cubic-bezier(.55,0,1,.45)}45%{transform:translateY(1.6px);animation-timing-function:cubic-bezier(.23,1,.32,1)}100%{transform:translateY(0)}}}[data-pxi-paused] .pxi-deep-research *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconDeepResearchProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Deep research: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconDeepResearch = forwardRef<SVGSVGElement, IconDeepResearchProps>(function IconDeepResearch({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-deep-research" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-deep-research ${className}` : "pxi pxi-deep-research"}
      >
        <g className="q0">
          <g className="l">
            <path d="M4.25 10a6.75 6.75 0 1 1 13.5 0a6.75 6.75 0 1 1 -13.5 0Z" />
            <path d="M16 15L19.75 18.75" />
            <path className="a" d="M11 6.75V13M8.6 10.6L11 13L13.4 10.6" />
          </g>
          <path className="w" d="M3 21.25H13.5" />
        </g>
        <g className="l">
          <path className="wa qd" pathLength="7" style={{ "--d": "0.42", "--g": "0.58" } as CSSProperties} d="M4.25 10a6.75 6.75 0 1 1 13.5 0a6.75 6.75 0 1 1 -13.5 0Z" />
          <path className="wo qr" pathLength="1" d="M4.25 10a6.75 6.75 0 1 1 13.5 0a6.75 6.75 0 1 1 -13.5 0Z" />
          <path className="dofa qo" pathLength="1" d="M4.25 10a6.75 6.75 0 1 1 13.5 0a6.75 6.75 0 1 1 -13.5 0Z" />
          <g className="all">
            <path d="M16 15L19.75 18.75" />
          </g>
          <g className="wo">
            <path className="a" d="M11 7V13M8.6 10.6L11 13L13.4 10.6" />
          </g>
        </g>
        <g className="wa">
          <path d="M3 21.25H6.5" />
        </g>
        <g className="wo">
          <path className="w" pathLength="1" d="M3 21.25H13.5" />
        </g>
        <g className="dofa">
          <path d="M3 21.25H13.5" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M7.76 10.33L9.79 12.28A0.4 0.4 0 0 0 10.37 12.25L14.24 7.54" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M8.9 7.9L13.1 12.1" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M13.1 7.9L8.9 12.1" />
        </g>
      </svg>
    </>
  );
});
