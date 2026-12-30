/**
 * The idea as a 7 second loop: the phone on a bus sees a pothole, the wheel hits it,
 * and the two together confirm it. Timings live in home.css (--loop).
 */
export function HeroScene() {
  return (
    <svg className="scene" viewBox="0 0 1200 380" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {/* Repeated to both sides so wide screens have no bare edges. */}
      {[-1200, 0, 1200].map((shift) => (
        <g key={shift} transform={`translate(${shift} 0)`}>
      <g className="city city-far">
        <path d="M0 290V190h60v-40h50v70h40v-110h70v60h40v-30h60v90h50V120h30V90h30v120h60v-50h70v60h50V100h60v80h40v-30h70v60h40v-90h60v50h40v-70h50v100h60v-60h50v60h70v-90h50v120Z" />
      </g>
      <g className="city city-near">
        <path d="M0 290v-55h90v-35h45v45h80v-25h70v40h110v-60h50v60h120v-30h80v30h100v-55h60v55h130v-35h50v35h90v-50h75v80Z" />
      </g>
        </g>
      ))}

      <rect className="ground" x="-1200" y="290" width="3600" height="90" />
      <path className="lane" d="M-1200 340H2400" />

      {[60, 150, 240].map((x) => (
        <g key={x} className="cone" transform={`translate(${x} 232)`}>
          <path d="M14 58 30 6h10l16 52M4 58h62M24 27h22M19 43h32" />
        </g>
      ))}

      <g className="pothole">
        <ellipse cx="0" cy="306" rx="34" ry="9" />
        <path d="M-52 300l12 4M46 298l-10 6M50 313l-12-3" />
      </g>
      <g className="seen-box">
        <rect x="-46" y="290" width="92" height="30" rx="4" />
      </g>

      <g className="bus">
        <path className="beam" d="M706 134 1010 318H800Z" />
        <rect className="bus-body" x="360" y="96" width="370" height="178" rx="26" />
        <rect className="bus-roof" x="392" y="82" width="290" height="20" rx="10" />
        <rect className="bus-stripe" x="360" y="208" width="370" height="20" />
        {[386, 462, 538].map((x) => (
          <rect key={x} className="glass" x={x} y="122" width="62" height="66" rx="10" />
        ))}
        <path className="glass" d="M620 122h84a16 16 0 0 1 16 16v64H620Z" />
        <g className="driver">
          <circle cx="655" cy="152" r="14" />
          <path d="M641 150c2-20 28-22 29-1-9-6-20-8-29 1Z" className="hair" />
          <path d="M632 202c2-44 44-44 48 0Z" />
        </g>
        <rect className="phone" x="695" y="124" width="16" height="28" rx="4" />
        <circle className="lens" cx="706" cy="131" r="3" />
        <rect className="lamp" x="716" y="230" width="18" height="16" rx="5" />
        <rect className="bumper" x="348" y="262" width="394" height="16" rx="8" />
        {[446, 664].map((cx) => (
          <g key={cx} transform={`translate(${cx} 276)`}>
            <circle className="tyre" r="34" />
            <g className="wheel">
              <circle className="hub" r="17" />
              <path className="spoke" d="M-15 0H15M0-15V15" />
            </g>
          </g>
        ))}
        <path className="waves" d="M636 322q28 20 56 0M624 336q40 28 80 0" />
      </g>

      <g className="tag tag-seen" transform="translate(830 214)">
        <rect x="-74" y="-22" width="148" height="34" rx="17" />
        <text textAnchor="middle">Camera sees</text>
      </g>
      <g className="tag tag-felt" transform="translate(560 58)">
        <rect x="-68" y="-22" width="136" height="34" rx="17" />
        <text textAnchor="middle">Wheel feels</text>
      </g>
      <g transform="translate(766 70)">
        <g className="pin">
          <path d="M0 40C-22 12-28 2-28-10a28 28 0 0 1 56 0c0 12-6 22-28 50Z" />
          <path className="tick" d="M-12-10l8 9 16-18" />
          <text x="40" y="-4">Confirmed</text>
        </g>
      </g>
    </svg>
  );
}
