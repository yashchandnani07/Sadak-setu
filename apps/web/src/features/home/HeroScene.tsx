/**
 * The hero illustration. One loop tells the whole idea: a pothole comes down the road,
 * the phone on the bus sees it, the bus jolts, and the engineer's phone shows it.
 * Timings are in hero.css. Everything is drawn here, so there are no image files.
 */
interface Layout {
  viewBox: string;
  align: string;
  road: string;
  lane: string;
  bus: string;
  engineer: string;
  skyline: string;
  props: string;
}

const WIDE: Layout = {
  viewBox: '0 0 1440 810',
  align: 'xMidYMid slice',
  road: 'M250 900C300 640 560 384 1000 348c160-12 520-8 900-4v96c-620-22-920 20-1050 180-60 74-74 170-70 280Z',
  lane: 'M500 900C540 680 680 490 930 420c170-34 560-34 970-30',
  bus: '',
  engineer: '',
  skyline: '',
  props: '',
};

const TALL: Layout = {
  viewBox: '0 0 780 1560',
  align: 'xMidYMax slice',
  road: 'M-60 1640C40 1250 250 970 560 938c120-10 240-8 400-6v104c-260-6-400 60-450 220-40 130-30 260-30 420Z',
  lane: 'M210 1670C250 1310 330 1070 520 1004c120-30 260-26 440-24',
  bus: 'translate(-360 664) scale(.86)',
  engineer: 'translate(-34 800)',
  skyline: 'translate(-650 570)',
  props: 'translate(-700 1010)',
};

export function HeroScene({ tall }: { tall: boolean }) {
  const layout = tall ? TALL : WIDE;
  return (
    <svg className="scene" viewBox={layout.viewBox} preserveAspectRatio={layout.align} aria-hidden="true">
      <g transform={layout.skyline}><Skyline /></g>
      <path className="road" d={layout.road} />
      <path className="lane" d={layout.lane} />
      <g transform={layout.props}><Props /></g>
      <g className={tall ? 'pothole pothole-tall' : 'pothole'}><Pothole /></g>
      <g transform={layout.bus}><Bus /></g>
      <g transform={layout.engineer}><Engineer /></g>
    </svg>
  );
}

const TOWERS = [
  [846, 232, 60], [906, 186, 46], [952, 262, 74], [1026, 206, 58], [1084, 150, 44], [1128, 226, 84],
  [1212, 180, 52], [1264, 246, 60], [1324, 168, 56], [1380, 214, 90], [1470, 176, 60], [1530, 240, 120],
  [1650, 190, 70], [1720, 230, 120],
] as const;

function Skyline() {
  return (
    <g className="skyline">
      {TOWERS.map(([x, y, w], i) => (
        <g key={x}>
          <rect x={x} y={y} width={w} height={380 - y} />
          {i % 2 === 1 && <rect className="lit" x={x + 8} y={y + 14} width={w - 16} height={330 - y} />}
        </g>
      ))}
    </g>
  );
}

function Cone({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-26 0-8-58a5 5 0 0 1 5-4H3a5 5 0 0 1 5 4L26 0M-42 0h84M-19-22h38M-13-42h26" />
    </g>
  );
}

const CLOUD = 'M4 46h112c4-20-14-34-30-26C80-2 44-4 38 20 20 12 2 26 4 46Z';
const BUSH = 'M8 46C-6 30 8 16 20 26 14 4 36 0 42 18 46-4 72 0 66 22c14-12 30 4 16 24Z';

function Props() {
  return (
    <>
      <g className="ink-line">
        <Cone x={690} y={430} />
        <Cone x={806} y={384} size={0.86} />
        <Cone x={1352} y={334} size={0.56} />
        <Cone x={1414} y={334} size={0.56} />
        <path className="cloud cloud-a" transform="translate(884 74) scale(1.05)" d={CLOUD} />
        <path className="bush" transform="translate(820 560)" d={BUSH} />
      </g>
      <path className="cloud cloud-b cloud-solid" transform="translate(660 206) scale(.8)" d={CLOUD} />
    </>
  );
}

function Pothole() {
  return (
    <g className="pothole-size">
      <path className="hole-rim" d="M-62 2c-6-20 22-26 40-22 16-12 46-8 54 2 24-2 38 12 30 24-6 16-30 12-42 18-22 8-40 0-50-4-18 2-30-6-32-18Z" />
      <path className="hole" d="M-46 4c-2-14 18-18 32-15 12-8 34-6 42 2 16-2 26 8 20 16-6 10-22 8-32 12-14 6-28 0-36-2-12 2-24-4-26-13Z" />
      <path className="target" d="M-84-14v-26h26M58-40h26v26M84 18v26H58M-58 44h-26V18" />
    </g>
  );
}

const SIDE_WINDOWS = [
  'M1022 240l52 5v62l-52 3Z', 'M1086 246l50 5v53l-50 3Z', 'M1148 252l48 5v45l-48 2Z', 'M1208 258l54 5v36l-54 3Z',
];

function Bus() {
  return (
    <g className="bus-enter">
      <path className="shadow" d="M870 404c60 30 330 24 440-10l-20-20H890Z" />
      <path className="beam" d="M940 292 640 520l170 60Z" />
      <g className="bus">
        <path className="tyre" d="M896 384h34v34q0 8-8 8h-18q-8 0-8-8Z" />
        <path className="bus-side" d="M1000 194l266 28q26 3 26 28v110q0 22-24 24l-268 28Z" />
        <path className="bus-stripe" d="M1000 330l292-14v20l-292 20Z" />
        {SIDE_WINDOWS.map((d, i) => (
          <g key={d}>
            <path className="side-glass" d={d} />
            {i !== 1 && <Passenger x={[1048, 0, 1172, 1236][i]!} y={[284, 0, 284, 286][i]!} size={[1, 1, 0.84, 0.74][i]!} />}
          </g>
        ))}
        <path className="bus-front" d="M908 212l92-18v218l-96-14q-18-3-18-20V236q0-20 22-24Z" />
        <path className="board" d="M902 224l84-16v24l-84 14Z" />
        <path className="board-text" d="M914 235l22-4M944 230l10-2M962 227l14-3" />
        <path className="glass" d="M902 256l84-12v72l-84 2Z" />
        <path className="glare" d="M902 300l44-50 16-2-56 69h-4ZM926 317l54-68 6-1v14l-44 55Z" />
        <g className="bus-phone">
          <rect x="956" y="276" width="18" height="32" rx="4" />
          <circle cx="965" cy="284" r="3.4" />
        </g>
        <ellipse className="lamp" cx="912" cy="350" rx="13" ry="12" />
        <ellipse className="lamp" cx="974" cy="354" rx="14" ry="13" />
        <path className="grille" d="M932 344h26M932 352h26M932 360h26" />
        <path className="bumper" d="M884 374l122 14v18q0 8-8 7l-108-14q-10-2-10-12v-6q0-8 4-7Z" />
        <path className="plate" d="M926 385l34 4v13l-34-4Z" />
        <g transform="translate(1066 396)"><Wheel rx={31} ry={35} /></g>
        <g transform="translate(1226 378)"><Wheel rx={26} ry={30} /></g>
        <path className="mirror" d="M886 262h-14q-8 0-8 8v22" />
      </g>
      <g transform="translate(1010 118)">
        <g className="pin">
          <path d="M0 62C-28 28-38 14-38-6a38 38 0 0 1 76 0c0 20-10 34-38 68Z" />
          <path className="tick" d="M-16-6-4 7 17-17" />
        </g>
      </g>
    </g>
  );
}

function Passenger({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g className="passenger" transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-16 24c0-18 32-18 32 0Z" />
      <circle cy="-4" r="11" />
    </g>
  );
}

function Wheel({ rx, ry }: { rx: number; ry: number }) {
  return (
    <>
      <ellipse className="tyre" rx={rx} ry={ry} />
      <g transform={`scale(${rx / ry} 1)`}>
        <g className="wheel">
          <circle className="hub" r={ry * 0.52} />
          <path className="spokes" d={`M0 ${-ry * 0.4}V${ry * 0.4}M${-ry * 0.4} 0H${ry * 0.4}`} />
        </g>
      </g>
    </>
  );
}

function Engineer() {
  return (
    <g className="engineer">
      {/* hand on hip */}
      <path className="sleeve" d="M168 560 76 690l104 104" />
      <path className="crease" d="M84 716q14-14 32-10" />
      {/* body */}
      <path className="shirt" d="M206 462h92v80h-20v360h-60V542h-12Z" />
      <path className="vest" d="M128 580q0-90 86-108l28 60v370H132Z" />
      <path className="vest" d="M372 560q-4-70-80-88l-30 60-6 370H372Z" />
      <path className="shirt" d="M214 472l38 62 40-62-6-20h-66Z" />
      <path className="shirt" d="M238 532h24v370h-24Z" />
      <path className="band" d="M129 672h112v34H130ZM261 672h111v34H261Z" />
      <path className="band" d="M168 494l26-14 4 192h-28ZM316 480l26 14-4 178h-28Z" />
      <path className="collar" d="M212 462l-14 24 34 40 20-24ZM290 462l16 24-34 40-20-24Z" />

      <g className="head">
        <path className="neck" d="M214 400h70v66q-34 38-70 0Z" />
        <path className="neck-shade" d="M214 420q36 40 70 8v20q-36 26-70-2Z" />
        <path className="hair" d="M168 262q-20 66 12 112l24-6v-106Z" />
        <path className="skin" d="M184 250h140v88c0 60-32 92-72 92s-68-34-68-86Z" />
        <circle className="skin" cx="184" cy="332" r="25" />
        <path className="face-line" d="M176 326q12-6 14 10" />
        <circle className="cheek" cx="222" cy="364" r="17" />
        <circle className="cheek" cx="306" cy="362" r="15" />
        <g className="eyes"><circle cx="238" cy="326" r="7" /><circle cx="296" cy="324" r="7" /></g>
        <path className="brow" d="M222 304q14-12 32-5M284 298q14-8 28 3" />
        <path className="face-line" d="M270 322l14 34-18 3" />
        <path className="hair" d="M230 382c10-16 28-14 38-7 10-8 28-8 38 6-14 8-28 6-38 2-12 6-26 6-38-1Z" />
        <path className="face-line" d="M254 398q14 10 28 0" />
        <path className="helmet" d="M154 262c-4-88 52-128 104-128 58 0 98 46 96 122Z" />
        <path className="helmet-ridge" d="M236 136q24-8 48 2l10 116-68 4Z" />
        <path className="helmet-brim" d="M142 254q110-22 236-10 14 2 14 14t-14 13q-120-10-232 6-14 0-15-10t11-13Z" />
      </g>

      {/* raised arm with the phone */}
      <g className="arm">
        <path className="sleeve" d="M340 560l116 74 44-154" />
        <path className="crease" d="M428 640q18 4 26-14" />
        <path className="wrist" d="M503 470l10-44" />
        <path className="palm" d="M486 420q-14-58 20-84l70 20q12 60-22 88-46 14-68-24Z" />
        <g transform="rotate(7 536 312)">
          <rect className="phone" x="474" y="206" width="128" height="222" rx="20" />
          <rect className="screen" x="483" y="216" width="110" height="202" rx="12" />
          <path className="screen-road" d="M500 418q4-86 44-116t30-86M483 330q46-10 110 26" />
          <path className="screen-lane" d="M500 418q4-86 44-116t30-86" />
          <g transform="translate(541 300)">
            <circle className="ping" r="18" />
            <path className="screen-pin" d="M0 0c-14-18-19-24-19-35a19 19 0 0 1 38 0c0 11-5 17-19 35Z" />
          </g>
        </g>
        <path className="finger" d="M604 330l-22 2M600 358l-22 2M595 386l-22 1" />
        <path className="finger" d="M484 424q-4-34 18-58" />
      </g>
    </g>
  );
}
