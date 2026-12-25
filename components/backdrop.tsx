/** A warm sunrise behind every screen. Decoration only, drawn for PulseCoach. */
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[linear-gradient(180deg,#ffd2b0_0%,#ffe3d0_26%,#fff3e2_58%,#f1f6e6_100%)]">
      {/* Sun with a soft glow */}
      <div className="absolute -top-16 -right-14 h-64 w-64 rounded-full bg-[radial-gradient(circle,#ffd25e_0%,#ffd97e_34%,rgba(255,221,140,0.45)_52%,rgba(255,221,140,0)_71%)]" />
      {/* Drifting shapes */}
      <div className="absolute top-40 -left-20 h-48 w-56 rounded-[48%_52%_60%_40%] bg-[#ffc7b4]/45" />
      <div className="absolute top-[52%] -right-16 h-44 w-40 rounded-[60%_40%_45%_55%] bg-[#d9d3f5]/45" />
      {/* Rolling hills and a path */}
      <svg viewBox="0 0 430 220" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[34vh] min-h-48 w-full">
        <path d="M0 96C60 52 128 46 200 82S344 108 430 54V220H0Z" fill="#f8c4a2" opacity="0.6" />
        <path d="M0 128C80 90 150 100 222 130S360 142 430 104V220H0Z" fill="#c6e0bd" />
        <path d="M0 176C90 132 186 148 262 176S376 190 430 160V220H0Z" fill="#a5d1b0" />
        <path d="M188 220C214 196 270 188 250 172S214 156 232 140" fill="none" stroke="#fff3da" strokeWidth="10" strokeLinecap="round" />
      </svg>
    </div>
  );
}
