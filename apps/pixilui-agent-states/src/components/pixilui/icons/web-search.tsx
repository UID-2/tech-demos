import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-web-search{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-web-search *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-web-search .m{animation:pxi-web-search-m 1.05s}@keyframes pxi-web-search-m{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}24%{transform:scale(.08,1);animation-timing-function:cubic-bezier(.45,0,.2,1)}48%{transform:scale(1.12,1);animation-timing-function:cubic-bezier(.45,0,.2,1)}70%{transform:scale(.3,1);animation-timing-function:cubic-bezier(.45,0,.2,1)}92%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-web-search .l{animation:pxi-web-search-l 1.05s}@keyframes pxi-web-search-l{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}24%{transform:rotate(-8deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}58%{transform:rotate(9deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}84%{transform:rotate(-1deg)}96%{transform:none}}}.pxi-web-search .l{transform-box:view-box;transform-origin:10.75px 10.75px}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-web-search .all,.pxi-web-search .do,.pxi-web-search .dofa,.pxi-web-search .fa,.pxi-web-search .wa,.pxi-web-search .wo{opacity:0}svg.pxi-web-search .all{opacity:calc(1 - var(--pxi-re,1))}svg.pxi-web-search .do{opacity:var(--pxi-do,0)}svg.pxi-web-search .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-web-search .fa{opacity:var(--pxi-fa,0)}svg.pxi-web-search .wa{opacity:var(--pxi-wa,0)}svg.pxi-web-search .wo{opacity:var(--pxi-wo,0)}.pxi-web-search .q0{opacity:var(--pxi-re,1)}.pxi-web-search .qd{stroke-dasharray:var(--d) var(--g)}.pxi-web-search .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-web-search :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-web-search :is(.q0,.all,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-web-search .qr{animation:pxi-web-search-qr 1.9s linear infinite}@keyframes pxi-web-search-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-web-search .qo{animation:pxi-web-search-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-web-search-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-web-search .qy{animation:pxi-web-search-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-web-search .qn{animation:pxi-web-search-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-web-search-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-web-search .m{animation:pxi-web-search-wo-m 1.7s infinite}@keyframes pxi-web-search-wo-m{0%{animation-timing-function:ease-in-out}50%{transform:scale(.02,1);animation-timing-function:ease-in-out}100%{transform:scale(1,1)}}}[data-pxi-paused] .pxi-web-search *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconWebSearchProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Search the web: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconWebSearch = forwardRef<SVGSVGElement, IconWebSearchProps>(function IconWebSearch({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-web-search" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-web-search ${className}` : "pxi pxi-web-search"}
      >
        <g className="q0">
          <g className="l">
            <path d="M2.75 10.75a8 8 0 1 1 16 0a8 8 0 1 1 -16 0Z" />
            <path d="M16.6 16.6L21 21" />
            <path d="M2.9 10.75H18.6" />
          </g>
          <path className="m" d="M7.45 10.75A3.3 8 0 1 1 14.05 10.75A3.3 8 0 1 1 7.45 10.75Z" />
        </g>
        <path className="wa qd" pathLength="9" style={{ "--d": "0.37", "--g": "0.63" } as CSSProperties} d="M2.75 10.75a8 8 0 1 1 16 0a8 8 0 1 1 -16 0Z" />
        <path className="wo qr" pathLength="1" d="M2.75 10.75a8 8 0 1 1 16 0a8 8 0 1 1 -16 0Z" />
        <path className="dofa qo" pathLength="1" d="M2.75 10.75a8 8 0 1 1 16 0a8 8 0 1 1 -16 0Z" />
        <g className="all">
          <path d="M16.75 16.75L21 21" />
        </g>
        <g className="wo">
          <path d="M5.5 10.75H16" />
          <path className="m" d="M8.05 10.75A2.7 5.25 0 1 1 13.45 10.75A2.7 5.25 0 1 1 8.05 10.75Z" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M6.97 11.11L9.39 13.44A0.4 0.4 0 0 0 9.97 13.4L14.53 7.86" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M8.25 8.25L13.25 13.25" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M13.25 8.25L8.25 13.25" />
        </g>
      </svg>
    </>
  );
});
