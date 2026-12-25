import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-reasoning{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-reasoning *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-reasoning .h{animation:pxi-reasoning-h .5s cubic-bezier(.23,1,.32,1)}@keyframes pxi-reasoning-h{30%{transform:scale(.9)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-reasoning .w{animation:pxi-draw .3s cubic-bezier(.23,1,.32,1) calc(var(--i)*80ms + 60ms) both}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-reasoning .n{animation:pxi-pop0 .4s cubic-bezier(.34,1.56,.64,1) calc(var(--i)*80ms + 250ms) both}:is([data-working],[aria-busy=true]) .pxi-reasoning .n{animation:pxi-reasoning-think 1.2s ease-in-out calc(var(--i)*150ms) infinite}@keyframes pxi-reasoning-think{30%{transform:scale(.55);opacity:.35}60%{transform:none;opacity:1}}@keyframes pxi-draw{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}@keyframes pxi-pop0{from{transform:scale(0)}}}.pxi-reasoning .w{stroke-dasharray:1}[data-pxi-paused] .pxi-reasoning *{animation-play-state:paused!important}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-reasoning .all,.pxi-reasoning .do,.pxi-reasoning .fa,.pxi-reasoning .wa,.pxi-reasoning .wawo,.pxi-reasoning .wo{opacity:0}svg.pxi-reasoning .all{opacity:calc(1 - var(--pxi-re,1))}svg.pxi-reasoning .do{opacity:var(--pxi-do,0)}svg.pxi-reasoning .fa{opacity:var(--pxi-fa,0)}svg.pxi-reasoning .wa{opacity:var(--pxi-wa,0)}svg.pxi-reasoning .wawo{opacity:calc(var(--pxi-wa,0) + var(--pxi-wo,0))}svg.pxi-reasoning .wo{opacity:var(--pxi-wo,0)}.pxi-reasoning .q0{opacity:var(--pxi-re,1)}.pxi-reasoning .qd{stroke-dasharray:var(--d) var(--g)}.pxi-reasoning .qr{stroke-dasharray:0.64 0.36;stroke-dashoffset:.99}.pxi-reasoning :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-reasoning :is(.q0,.all,.do,.fa,.wa,.wawo,.wo){transition:opacity .18s}[data-state=working] .pxi-reasoning .qr{animation:pxi-reasoning-qr 1.2s linear infinite}@keyframes pxi-reasoning-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-reasoning .qo{animation:pxi-reasoning-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-reasoning-qo{from{stroke-dashoffset:0.36}}[data-state=done] .pxi-reasoning .qy{animation:pxi-reasoning-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-reasoning .qn{animation:pxi-reasoning-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-reasoning-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-reasoning .h{animation:pxi-reasoning-wo-h 1.8s infinite}@keyframes pxi-reasoning-wo-h{0%{animation-timing-function:ease-in-out}50%{transform:rotate(45deg) scale(.84);animation-timing-function:ease-in-out}100%{transform:rotate(90deg) scale(1)}}[data-state=working] .pxi-reasoning .n{animation:pxi-reasoning-wo-n 1.2s calc(var(--i)*160ms) infinite}@keyframes pxi-reasoning-wo-n{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}24%{transform:scale(1.2);animation-timing-function:cubic-bezier(.45,0,.2,1)}60%{transform:none}100%{transform:none}}[data-state=working] .pxi-reasoning .i{animation:pxi-reasoning-wo-i 1.2s infinite}@keyframes pxi-reasoning-wo-i{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}46%,60%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}96%{stroke-dashoffset:-1;opacity:1}97%,100%{stroke-dashoffset:-1;opacity:0}}[data-state=done] .pxi-reasoning .h{animation:pxi-reasoning-do-h .7s}@keyframes pxi-reasoning-do-h{0%{transform:rotate(-60deg) scale(.6);animation-timing-function:cubic-bezier(.23,1,.32,1)}60%{transform:rotate(4deg) scale(1.08);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:rotate(0deg) scale(1)}}[data-state=failed] .pxi-reasoning .h{animation:pxi-reasoning-fa-h .62s}@keyframes pxi-reasoning-fa-h{0%{transform:scale(1.08);animation-timing-function:cubic-bezier(.23,1,.32,1)}50%{transform:scale(.86);animation-timing-function:cubic-bezier(.45,0,.2,1)}100%{transform:scale(1)}}}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconReasoningProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** Reasoning: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconReasoning = forwardRef<SVGSVGElement, IconReasoningProps>(function IconReasoning({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-reasoning" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-reasoning ${className}` : "pxi pxi-reasoning"}
      >
        <g className="q0">
          <path className="h" d="M6.25 7.25Q7.2 11.05 11 12Q7.2 12.95 6.25 16.75Q5.3 12.95 1.5 12Q5.3 11.05 6.25 7.25Z" />
          <path className="w" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M12.5 12V8.25A3.25 3.25 0 0 1 15.75 5H17.75" />
          <path className="w" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M12.5 12L17.75 12" />
          <path className="w" pathLength="1" style={{ "--i": "2" } as CSSProperties} d="M12.5 12V15.75A3.25 3.25 0 0 0 15.75 19H17.75" />
          <path className="n" style={{ "--i": "0" } as CSSProperties} d="M17.75 5a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
          <path className="n" style={{ "--i": "1" } as CSSProperties} d="M17.75 12a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
          <path className="n" style={{ "--i": "2" } as CSSProperties} d="M17.75 19a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
        </g>
        <g className="all">
          <path className="h" d="M6.25 7.25Q7.2 11.05 11 12Q7.2 12.95 6.25 16.75Q5.3 12.95 1.5 12Q5.3 11.05 6.25 7.25Z" />
        </g>
        <path className="wa qd" pathLength="1.51" style={{ "--d": "0.51", "--g": "0.49" } as CSSProperties} d="M12.5 12V8.25A3.25 3.25 0 0 1 15.75 5H17.75" />
        <path className="wo qr" pathLength="1" d="M12.5 12V8.25A3.25 3.25 0 0 1 15.75 5H17.75" />
        <path className="wa qd" pathLength="1.51" style={{ "--d": "0.51", "--g": "0.49" } as CSSProperties} d="M12.5 12V15.75A3.25 3.25 0 0 0 15.75 19H17.75" />
        <path className="wo qr" pathLength="1" d="M12.5 12V15.75A3.25 3.25 0 0 0 15.75 19H17.75" />
        <g className="wo">
          <path className="i" pathLength="1" d="M12.5 12H17.75" />
        </g>
        <g className="wawo">
          <path className="n" style={{ "--i": "0" } as CSSProperties} d="M17.75 5a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
          <path className="n" style={{ "--i": "1" } as CSSProperties} d="M17.75 12a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
          <path className="n" style={{ "--i": "2" } as CSSProperties} d="M17.75 19a2 2 0 1 1 4 0a2 2 0 1 1 -4 0Z" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M14.4 12.4L16.69 14.6A0.4 0.4 0 0 0 17.27 14.57L21.6 9.3" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M15.4 9.6L20.2 14.4" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M20.2 9.6L15.4 14.4" />
        </g>
      </svg>
    </>
  );
});
