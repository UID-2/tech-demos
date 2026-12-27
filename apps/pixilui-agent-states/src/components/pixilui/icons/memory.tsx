import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-memory{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-memory *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-memory .m{animation:pxi-memory-m .85s}@keyframes pxi-memory-m{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}26%{transform:translateY(-2.6px) rotate(-2deg);animation-timing-function:cubic-bezier(.55,0,1,.45)}44%{transform:translateY(1.2px) rotate(0deg) scale(1.02,.95);animation-timing-function:cubic-bezier(.23,1,.32,1)}62%{transform:translateY(-.3px)}78%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-memory .c{animation:pxi-memory-c .85s calc(var(--i)*70ms)}@keyframes pxi-memory-c{0%,40%{transform:none;animation-timing-function:cubic-bezier(.23,1,.32,1)}52%{transform:scale(.6);animation-timing-function:cubic-bezier(.23,1,.32,1)}68%{transform:scale(1.14)}84%{transform:none}}}.pxi-memory .m{transform-box:view-box;transform-origin:12px 19.75px}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-memory .all,.pxi-memory .do,.pxi-memory .dofa,.pxi-memory .fa,.pxi-memory .wa,.pxi-memory .wo{opacity:0}svg.pxi-memory .all{opacity:calc(1 - var(--pxi-re,1))}svg.pxi-memory .do{opacity:var(--pxi-do,0)}svg.pxi-memory .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-memory .fa{opacity:var(--pxi-fa,0)}svg.pxi-memory .wa{opacity:var(--pxi-wa,0)}svg.pxi-memory .wo{opacity:var(--pxi-wo,0)}.pxi-memory .q0{opacity:var(--pxi-re,1)}.pxi-memory .qd{stroke-dasharray:var(--d) var(--g)}.pxi-memory .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-memory :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-memory :is(.q0,.all,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-memory .qr{animation:pxi-memory-qr 1.9s linear infinite}@keyframes pxi-memory-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-memory .qo{animation:pxi-memory-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-memory-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-memory .qy{animation:pxi-memory-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-memory .qn{animation:pxi-memory-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-memory-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-memory .c{animation:pxi-memory-wo-c 1.8s calc(var(--i)*200ms) infinite}@keyframes pxi-memory-wo-c{0%{transform:scale(1,.1);opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}22%{transform:scale(1,1.1);opacity:1}34%,74%{transform:scale(1,1);opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}90%,100%{transform:scale(1,.1);opacity:0}}[data-state=done] .pxi-memory .z{animation:pxi-memory-do-z .6s}@keyframes pxi-memory-do-z{0%{transform:translateY(-2px);animation-timing-function:cubic-bezier(.55,0,1,.45)}36%{transform:translateY(.9px);animation-timing-function:cubic-bezier(.23,1,.32,1)}70%{transform:translateY(-.2px)}100%{transform:translateY(0)}}[data-state=failed] .pxi-memory .z{animation:pxi-memory-fa-z .56s}@keyframes pxi-memory-fa-z{0%{animation-timing-function:ease-in-out}25%{transform:translateX(-1.2px);animation-timing-function:ease-in-out}50%{transform:translateX(1px);animation-timing-function:ease-in-out}75%{transform:translateX(-.5px);animation-timing-function:ease-in-out}100%{transform:translateX(0)}}}[data-pxi-paused] .pxi-memory *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconMemoryProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Memory: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconMemory = forwardRef<SVGSVGElement, IconMemoryProps>(function IconMemory({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-memory" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-memory ${className}` : "pxi pxi-memory"}
      >
        <g className="q0">
          <g className="m">
            <path d="M2.25 17V13.6A1.6 1.6 0 0 0 2.25 10.4V8.5A2.25 2.25 0 0 1 4.5 6.25H19.5A2.25 2.25 0 0 1 21.75 8.5V10.4A1.6 1.6 0 0 0 21.75 13.6V17ZM5.75 17V19.75M9.9 17V19.75M14.1 17V19.75M18.25 17V19.75" />
            <path className="c" style={{ "--i": "0" } as CSSProperties} d="M6.2 10.3A0.8 0.8 0 0 1 7 9.5L8 9.5A0.8 0.8 0 0 1 8.8 10.3L8.8 12.7A0.8 0.8 0 0 1 8 13.5L7 13.5A0.8 0.8 0 0 1 6.2 12.7Z" />
            <path className="c" style={{ "--i": "1" } as CSSProperties} d="M10.7 10.3A0.8 0.8 0 0 1 11.5 9.5L12.5 9.5A0.8 0.8 0 0 1 13.3 10.3L13.3 12.7A0.8 0.8 0 0 1 12.5 13.5L11.5 13.5A0.8 0.8 0 0 1 10.7 12.7Z" />
            <path className="c" style={{ "--i": "2" } as CSSProperties} d="M15.2 10.3A0.8 0.8 0 0 1 16 9.5L17 9.5A0.8 0.8 0 0 1 17.8 10.3L17.8 12.7A0.8 0.8 0 0 1 17 13.5L16 13.5A0.8 0.8 0 0 1 15.2 12.7Z" />
          </g>
        </g>
        <g className="z">
          <path className="wa qd" pathLength="9" style={{ "--d": "0.49", "--g": "0.51" } as CSSProperties} d="M2.25 17V13.6A1.6 1.6 0 0 0 2.25 10.4V8.5A2.25 2.25 0 0 1 4.5 6.25H19.5A2.25 2.25 0 0 1 21.75 8.5V10.4A1.6 1.6 0 0 0 21.75 13.6V17Z" />
          <path className="wo qr" pathLength="1" d="M2.25 17V13.6A1.6 1.6 0 0 0 2.25 10.4V8.5A2.25 2.25 0 0 1 4.5 6.25H19.5A2.25 2.25 0 0 1 21.75 8.5V10.4A1.6 1.6 0 0 0 21.75 13.6V17Z" />
          <path className="dofa qo" pathLength="1" d="M2.25 17V13.6A1.6 1.6 0 0 0 2.25 10.4V8.5A2.25 2.25 0 0 1 4.5 6.25H19.5A2.25 2.25 0 0 1 21.75 8.5V10.4A1.6 1.6 0 0 0 21.75 13.6V17Z" />
          <g className="all">
            <path d="M5.75 17V19.75M9.9 17V19.75M14.1 17V19.75M18.25 17V19.75" />
          </g>
        </g>
        <g className="wo">
          <path className="c" style={{ "--i": "0" } as CSSProperties} d="M6.2 10.3A0.8 0.8 0 0 1 7 9.5L8 9.5A0.8 0.8 0 0 1 8.8 10.3L8.8 12.7A0.8 0.8 0 0 1 8 13.5L7 13.5A0.8 0.8 0 0 1 6.2 12.7Z" />
          <path className="c" style={{ "--i": "1" } as CSSProperties} d="M10.7 10.3A0.8 0.8 0 0 1 11.5 9.5L12.5 9.5A0.8 0.8 0 0 1 13.3 10.3L13.3 12.7A0.8 0.8 0 0 1 12.5 13.5L11.5 13.5A0.8 0.8 0 0 1 10.7 12.7Z" />
          <path className="c" style={{ "--i": "2" } as CSSProperties} d="M15.2 10.3A0.8 0.8 0 0 1 16 9.5L17 9.5A0.8 0.8 0 0 1 17.8 10.3L17.8 12.7A0.8 0.8 0 0 1 17 13.5L16 13.5A0.8 0.8 0 0 1 15.2 12.7Z" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M8.58 11.94L10.74 14.02A0.4 0.4 0 0 0 11.32 13.98L15.42 9" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.9 9.5L14.1 13.7" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.1 9.5L9.9 13.7" />
        </g>
      </svg>
    </>
  );
});
