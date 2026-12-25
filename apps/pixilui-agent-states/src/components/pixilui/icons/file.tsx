import { forwardRef, type CSSProperties, type SVGProps } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-file{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-file *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file .p{animation:pxi-file-p .6s}@keyframes pxi-file-p{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}35%{transform:translateY(-1.6px) rotate(-5deg)}65%{transform:translateY(.4px) rotate(1deg)}}:is([data-state=done],:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play])) .pxi-file .t{animation:pxi-draw .26s cubic-bezier(.23,1,.32,1) calc(var(--i)*110ms + 100ms) both}@keyframes pxi-draw{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}}.pxi-file .t{stroke-dasharray:1}[data-state=waiting]{--pxi-re:0;--pxi-wa:1;--pxi-wo:0;--pxi-do:0;--pxi-fa:0}[data-state=working]{--pxi-re:0;--pxi-wa:0;--pxi-wo:1;--pxi-do:0;--pxi-fa:0}[data-state=done]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:1;--pxi-fa:0}[data-state=failed]{--pxi-re:0;--pxi-wa:0;--pxi-wo:0;--pxi-do:0;--pxi-fa:1}.pxi-file .do,.pxi-file .dofa,.pxi-file .fa,.pxi-file .wa,.pxi-file .wo,.pxi-file .wodofa{opacity:0}svg.pxi-file .do{opacity:var(--pxi-do,0)}svg.pxi-file .dofa{opacity:calc(var(--pxi-do,0) + var(--pxi-fa,0))}svg.pxi-file .fa{opacity:var(--pxi-fa,0)}svg.pxi-file .wa{opacity:var(--pxi-wa,0)}svg.pxi-file .wo{opacity:var(--pxi-wo,0)}svg.pxi-file .wodofa{opacity:calc(var(--pxi-wo,0) + var(--pxi-do,0) + var(--pxi-fa,0))}.pxi-file .q0{opacity:var(--pxi-re,1)}.pxi-file .qd{stroke-dasharray:var(--d) var(--g)}.pxi-file .qr{stroke-dasharray:0.78 0.22;stroke-dashoffset:.99}.pxi-file :is(.qo,.qy,.qn){stroke-dasharray:1}@media (prefers-reduced-motion:no-preference){.pxi-file :is(.q0,.do,.dofa,.fa,.wa,.wo,.wodofa){transition:opacity .18s}[data-state=working] .pxi-file .qr{animation:pxi-file-qr 1.9s linear infinite}@keyframes pxi-file-qr{from{stroke-dashoffset:1.99}}:is([data-state=done],[data-state=failed]) .pxi-file .qo{animation:pxi-file-qo .42s cubic-bezier(.23,1,.32,1)}@keyframes pxi-file-qo{from{stroke-dashoffset:0.22}}[data-state=done] .pxi-file .qy{animation:pxi-file-qy .34s cubic-bezier(.23,1,.32,1) .16s both}[data-state=failed] .pxi-file .qn{animation:pxi-file-qy .22s cubic-bezier(.23,1,.32,1) calc(.14s + var(--i)*110ms) both}@keyframes pxi-file-qy{0%{stroke-dashoffset:1;opacity:0}1%{opacity:1}}[data-state=working] .pxi-file .a{animation:pxi-file-wo-a 2s infinite}@keyframes pxi-file-wo-a{0%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.45,0,.2,1)}1%{opacity:1}34%,82%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}94%,100%{stroke-dashoffset:-1;opacity:0}}[data-state=working] .pxi-file .b{animation:pxi-file-wo-b 2s infinite}@keyframes pxi-file-wo-b{0%,34%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.45,0,.2,1)}35%{opacity:1}58%,82%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}94%,100%{stroke-dashoffset:-1;opacity:0}}}[data-pxi-paused] .pxi-file *{animation-play-state:paused!important}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

export type IconFileProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** Width and height. The motion is drawn on the 24-unit grid, so it scales with the icon. */
  size?: number | string;
  /** Never moves. Its state still sets its shape, so a copied icon shows the check. */
  still?: boolean;
};

/** File: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFile = forwardRef<SVGSVGElement, IconFileProps>(function IconFile({ size = 24, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-file" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-file ${className}` : "pxi pxi-file"}
      >
        <g className="q0">
          <g className="p">
            <path d="M4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 17.25A4.25 4.25 0 0 1 15.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25ZM13.25 2.75L13.25 7A2 2 0 0 0 15.25 9L19.5 9" />
          </g>
          <path className="t" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M8.25 13.25L15.75 13.25" />
          <path className="t" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M8.25 17L12.75 17" />
        </g>
        <path className="wa qd" pathLength="11" style={{ "--d": "0.35", "--g": "0.65" } as CSSProperties} d="M4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 17.25A4.25 4.25 0 0 1 15.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25Z" />
        <path className="wo qr" pathLength="1" d="M4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 17.25A4.25 4.25 0 0 1 15.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25Z" />
        <path className="dofa qo" pathLength="1" d="M4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 17.25A4.25 4.25 0 0 1 15.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25Z" />
        <g className="wodofa">
          <path d="M13.25 2.75L13.25 7A2 2 0 0 0 15.25 9L19.5 9" />
        </g>
        <g className="wo">
          <path className="a" pathLength="1" d="M8.25 13.25H15.75" />
          <path className="b" pathLength="1" d="M8.25 17H12.75" />
        </g>
        <g className="do">
          <path className="qy" pathLength="1" d="M8.4 15.3L10.69 17.5A0.4 0.4 0 0 0 11.27 17.47L15.6 12.2" />
        </g>
        <g className="fa">
          <path className="qn" pathLength="1" style={{ "--i": "0" } as CSSProperties} d="M9.7 12.8L14.3 17.4" />
          <path className="qn" pathLength="1" style={{ "--i": "1" } as CSSProperties} d="M14.3 12.8L9.7 17.4" />
        </g>
      </svg>
    </>
  );
});
