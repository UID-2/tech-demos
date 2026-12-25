import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-agent{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-agent *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-agent .h{animation:pxi-agent-tilt .65s}@keyframes pxi-agent-tilt{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}30%{transform:rotate(-10deg)}62%{transform:rotate(5deg)}82%{transform:rotate(-1deg)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-agent .a{animation:pxi-agent-ant .75s .06s}@keyframes pxi-agent-ant{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}25%{transform:rotate(28deg)}50%{transform:rotate(-16deg)}72%{transform:rotate(7deg)}88%{transform:rotate(-2deg)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-agent .e path{animation:pxi-agent-blink .65s}@keyframes pxi-agent-blink{0%,40%,62%,to{transform:none}50%{transform:scaleY(.1)}}:is([data-working],[aria-busy=true]) .pxi-agent .e{animation:pxi-agent-look 1.8s ease-in-out infinite}@keyframes pxi-agent-look{0%,15%,50%,65%,to{transform:none}25%,40%{transform:translateX(-2px)}75%,90%{transform:translateX(2px)}}:is([data-working],[aria-busy=true]) .pxi-agent .a{animation:pxi-agent-sway 1.8s ease-in-out infinite}@keyframes pxi-agent-sway{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}}.pxi-agent .h{transform-origin:50% 100%}.pxi-agent .a{transform-box:view-box;transform-origin:12px 7px}[data-pxi-paused] .pxi-agent *{animation-play-state:paused!important}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-agent .do,.pxi-agent .dofa,.pxi-agent .fa,.pxi-agent .wa,.pxi-agent .wo,.pxi-agent .wodofa{opacity:0}svg.pxi-agent .do{opacity:var(--pxi-do,0)}svg.pxi-agent .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-agent .fa{opacity:var(--pxi-fa,0)}svg.pxi-agent .wa{opacity:var(--pxi-wa,0)}svg.pxi-agent .wo{opacity:var(--pxi-wo,0)}svg.pxi-agent .wodofa{opacity:calc(var(--pxi-wo,0) + var(--pxi-do,0) + var(--pxi-fa,0))}.pxi-agent .q0{opacity:var(--pxi-re,1)}.pxi-agent .qd{stroke-dasharray:var(--d) var(--g)}.pxi-agent .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-agent :is(.qo,.qy,.qn){stroke-dasharray:1}.pxi-agent .b{transform-box:view-box;transform-origin:12px 7.75px}.pxi-agent .n{transform-box:view-box;transform-origin:12px 7.75px}@media (prefers-reduced-motion:no-preference){.pxi-agent :is(.q0,.do,.dofa,.fa,.wa,.wo,.wodofa){transition:opacity .18s}[data-state=working] .pxi-agent .qr{animation:pxi-agent-qr 1.9s linear infinite}@keyframes pxi-agent-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-agent .qo{animation:pxi-agent-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-agent-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-agent .qy{animation:pxi-agent-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-agent .qn{animation:pxi-agent-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-agent-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=waiting] .pxi-agent .l{animation:pxi-agent-wa-l 3.2s infinite}@keyframes pxi-agent-wa-l{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}50%{transform:translateY(.7px);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:translateY(0)}}[data-state=working] .pxi-agent .e{animation:pxi-agent-wo-e 2.2s infinite}@keyframes pxi-agent-wo-e{0%,12%{transform:none;animation-timing-function:cubic-bezier(.45,0,.2,1)}22%,42%{transform:translateX(-2px);animation-timing-function:cubic-bezier(.45,0,.2,1)}56%,80%{transform:translateX(2px);animation-timing-function:cubic-bezier(.45,0,.2,1)}92%{transform:none}}[data-state=working] .pxi-agent .n{animation:pxi-agent-wo-n 2.2s infinite}@keyframes pxi-agent-wo-n{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}25%{transform:rotate(-13deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}66%{transform:rotate(13deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:rotate(0deg)}}[data-state=done] .pxi-agent .n{animation:pxi-agent-do-n .8s}@keyframes pxi-agent-do-n{0%{transform:rotate(40deg);animation-timing-function:cubic-bezier(.23,1,.32,1)}40%{transform:rotate(-16deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}66%{transform:rotate(7deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}86%{transform:rotate(-2deg)}100%{transform:rotate(0deg)}}[data-state=failed] .pxi-agent .b{animation:pxi-agent-fa-b .7s}@keyframes pxi-agent-fa-b{0%{transform:rotate(55deg);animation-timing-function:cubic-bezier(.23,1,.32,1)}45%{transform:rotate(-8deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}75%{transform:rotate(3deg)}100%{transform:rotate(0deg)}}}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconAgentProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** AI agent: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconAgent = forwardRef<SVGSVGElement, IconAgentProps>(function IconAgent({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-agent" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-agent ${className}` : "pxi pxi-agent"}
      >
        <g className="q0">
          <g className="h">
            <path d="M4 12.5A4.75 4.75 0 0 1 8.75 7.75L15.25 7.75A4.75 4.75 0 0 1 20 12.5L20 15.75A4.75 4.75 0 0 1 15.25 20.5L8.75 20.5A4.75 4.75 0 0 1 4 15.75ZM1.75 12.75V15.5M22.25 12.75V15.5" />
            <g className="e">
              <path d="M9 12.9V15.1M15 12.9V15.1" />
            </g>
            <path className="a" d="M12 7.75V5M10.65 3.6a1.35 1.35 0 1 1 2.7 0a1.35 1.35 0 1 1 -2.7 0Z" />
          </g>
        </g>
        <path className="wa qd" pathLength="8" style={{ "--d": "0.43", "--g": "0.57" } as CSSProperties} d="M4 12.5A4.75 4.75 0 0 1 8.75 7.75L15.25 7.75A4.75 4.75 0 0 1 20 12.5L20 15.75A4.75 4.75 0 0 1 15.25 20.5L8.75 20.5A4.75 4.75 0 0 1 4 15.75Z" />
        <path className="wo qr" pathLength="1" d="M4 12.5A4.75 4.75 0 0 1 8.75 7.75L15.25 7.75A4.75 4.75 0 0 1 20 12.5L20 15.75A4.75 4.75 0 0 1 15.25 20.5L8.75 20.5A4.75 4.75 0 0 1 4 15.75Z" />
        <path className="dofa qo" pathLength="1" d="M4 12.5A4.75 4.75 0 0 1 8.75 7.75L15.25 7.75A4.75 4.75 0 0 1 20 12.5L20 15.75A4.75 4.75 0 0 1 15.25 20.5L8.75 20.5A4.75 4.75 0 0 1 4 15.75Z" />
        <g className="wodofa">
          <path d="M1.75 12.75V15.5M22.25 12.75V15.5" />
        </g>
        <g className="wa">
          <path d="M12 7.75V5" />
          <path d="M10.65 3.6a1.35 1.35 0 1 1 2.7 0a1.35 1.35 0 1 1 -2.7 0Z" />
          <path className="l" d="M7.75 14.4H10M14 14.4H16.25" />
        </g>
        <g className="wo">
          <g className="n">
            <path d="M12 7.75V5" />
            <path d="M10.65 3.6a1.35 1.35 0 1 1 2.7 0a1.35 1.35 0 1 1 -2.7 0Z" />
          </g>
          <path className="e" d="M9 12.9V15.1M15 12.9V15.1" />
        </g>
        <g className="do">
          <g className="n">
            <path d="M12 7.75V5" />
            <path d="M10.65 3.6a1.35 1.35 0 1 1 2.7 0a1.35 1.35 0 1 1 -2.7 0Z" />
          </g>
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M8.22 14.46L10.64 16.79A0.4 0.4 0 0 0 11.22 16.75L15.78 11.21" />
        </g>
        <g className="fa">
          <path className="b" d="M12 7.75C12 5.6 10.8 4.4 8.9 4.6" />
          <path className="b" d="M6.05 5.2a1.35 1.35 0 1 1 2.7 0a1.35 1.35 0 1 1 -2.7 0Z" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.7 11.8L14.3 16.4" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.3 11.8L9.7 16.4" />
        </g>
      </svg>
    </>
  );
});
