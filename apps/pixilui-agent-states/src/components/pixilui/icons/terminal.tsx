import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-terminal{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-terminal *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-terminal .p{animation:pxi-terminal-run .5s}@keyframes pxi-terminal-run{0%{animation-timing-function:cubic-bezier(.55,0,1,.45)}30%{transform:translateX(6px);opacity:0}31%{transform:translateX(-4px);opacity:0;animation-timing-function:cubic-bezier(.34,1.56,.64,1)}to{transform:none;opacity:1}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-terminal .u{animation:pxi-draw .22s cubic-bezier(.23,1,.32,1) .32s both,pxi-terminal-blink .44s steps(1) .56s 2}:is([data-working],[aria-busy=true]) .pxi-terminal .u{animation:pxi-terminal-blink 1s steps(1) infinite}@keyframes pxi-terminal-blink{50%{opacity:0}}@keyframes pxi-draw{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}}.pxi-terminal .u{stroke-dasharray:1}[data-pxi-paused] .pxi-terminal *{animation-play-state:paused!important}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-terminal .do,.pxi-terminal .dofa,.pxi-terminal .fa,.pxi-terminal .wa,.pxi-terminal .wo{opacity:0}svg.pxi-terminal .do{opacity:var(--pxi-do,0)}svg.pxi-terminal .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-terminal .fa{opacity:var(--pxi-fa,0)}svg.pxi-terminal .wa{opacity:var(--pxi-wa,0)}svg.pxi-terminal .wo{opacity:var(--pxi-wo,0)}.pxi-terminal .q0{opacity:var(--pxi-re,1)}.pxi-terminal .qd{stroke-dasharray:var(--d) var(--g)}.pxi-terminal .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-terminal :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-terminal :is(.q0,.do,.dofa,.fa,.wa,.wo){transition:opacity .18s}[data-state=working] .pxi-terminal .qr{animation:pxi-terminal-qr 1.9s linear infinite}@keyframes pxi-terminal-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-terminal .qo{animation:pxi-terminal-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-terminal-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-terminal .qy{animation:pxi-terminal-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-terminal .qn{animation:pxi-terminal-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-terminal-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=waiting] .pxi-terminal .u{animation:pxi-terminal-wa-u 1.6s infinite}@keyframes pxi-terminal-wa-u{0%{opacity:1;animation-timing-function:steps(1)}50%{opacity:0;animation-timing-function:steps(1)}100%{opacity:0}}[data-state=working] .pxi-terminal .a{animation:pxi-terminal-wo-a 2.4s infinite}@keyframes pxi-terminal-wo-a{0%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}1%{opacity:1}20%,84%{transform:translateY(0);stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}96%{transform:translateY(-2px);opacity:0}100%{transform:translateY(-2px);stroke-dashoffset:0;opacity:0}}[data-state=working] .pxi-terminal .b{animation:pxi-terminal-wo-b 2.4s infinite}@keyframes pxi-terminal-wo-b{0%,18%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}19%{opacity:1}44%,86%{transform:translateY(0);stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}97%{transform:translateY(-2px);opacity:0}100%{transform:translateY(-2px);stroke-dashoffset:0;opacity:0}}[data-state=working] .pxi-terminal .c{animation:pxi-terminal-wo-c 2.4s infinite}@keyframes pxi-terminal-wo-c{0%,42%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}43%{opacity:1}62%,88%{transform:translateY(0);stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}98%{transform:translateY(-2px);opacity:0}100%{transform:translateY(-2px);stroke-dashoffset:0;opacity:0}}[data-state=done] .pxi-terminal .v{animation:pxi-terminal-do-v .6s}@keyframes pxi-terminal-do-v{0%{transform:translateX(-1.5px);animation-timing-function:cubic-bezier(.23,1,.32,1)}45%{transform:translateX(1px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateX(0)}}[data-state=failed] .pxi-terminal .v{animation:pxi-terminal-fa-v .5s}@keyframes pxi-terminal-fa-v{0%{animation-timing-function:ease-in-out}25%{transform:translateX(-1.2px);animation-timing-function:ease-in-out}50%{transform:translateX(1px);animation-timing-function:ease-in-out}75%{transform:translateX(-.5px);animation-timing-function:ease-in-out}100%{transform:translateX(0)}}}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconTerminalProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Terminal: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconTerminal = forwardRef<SVGSVGElement, IconTerminalProps>(function IconTerminal({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-terminal" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-terminal ${className}` : "pxi pxi-terminal"}
      >
        <g className="q0">
          <path d="M2.5 8.5A4.75 4.75 0 0 1 7.25 3.75L16.75 3.75A4.75 4.75 0 0 1 21.5 8.5L21.5 15.5A4.75 4.75 0 0 1 16.75 20.25L7.25 20.25A4.75 4.75 0 0 1 2.5 15.5Z" />
          <path className="p" d="M6.75 8.75L9.43 11.43A0.8 0.8 0 0 1 9.43 12.57L6.75 15.25" />
          <path className="u" pathLength="1" d="M12.75 15.25L17 15.25" />
        </g>
        <path className="wa qd" pathLength="12" style={{ "--d": "0.33", "--g": "0.67" } as CSSProperties} d="M2.5 8.5A4.75 4.75 0 0 1 7.25 3.75L16.75 3.75A4.75 4.75 0 0 1 21.5 8.5L21.5 15.5A4.75 4.75 0 0 1 16.75 20.25L7.25 20.25A4.75 4.75 0 0 1 2.5 15.5Z" />
        <path className="wo qr" pathLength="1" d="M2.5 8.5A4.75 4.75 0 0 1 7.25 3.75L16.75 3.75A4.75 4.75 0 0 1 21.5 8.5L21.5 15.5A4.75 4.75 0 0 1 16.75 20.25L7.25 20.25A4.75 4.75 0 0 1 2.5 15.5Z" />
        <path className="dofa qo" pathLength="1" d="M2.5 8.5A4.75 4.75 0 0 1 7.25 3.75L16.75 3.75A4.75 4.75 0 0 1 21.5 8.5L21.5 15.5A4.75 4.75 0 0 1 16.75 20.25L7.25 20.25A4.75 4.75 0 0 1 2.5 15.5Z" />
        <g className="wa">
          <path d="M6.75 8.75L9.43 11.43A.8 .8 0 0 1 9.43 12.57L6.75 15.25" />
          <path className="u" d="M12.75 15.25H17" />
        </g>
        <g className="wo">
          <path className="a" pathLength="1" d="M6.75 8.25H13.5" />
          <path className="b" pathLength="1" d="M6.75 12H17.25" />
          <path className="c" pathLength="1" d="M6.75 15.75H11.5" />
        </g>
        <g className="dofa">
          <path className="v" d="M6 8.75L8.68 11.43A.8 .8 0 0 1 8.68 12.57L6 15.25" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M11.59 12.28L13.67 14.28A0.4 0.4 0 0 0 14.25 14.25L18.21 9.43" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M12.7 9.7L17.3 14.3" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M17.3 9.7L12.7 14.3" />
        </g>
      </svg>
    </>
  );
});
