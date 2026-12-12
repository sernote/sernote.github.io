import { useId } from "react";

const links = [
  "M0 193H160Q173 193 185 186L365 82",
  "M8 202H164Q175 202 187 195L232 169Q244 162 256 169L316 203Q328 210 340 203L428 152",
  "M0 211H167Q178 211 191 204L236 178Q245 173 259 181L368 245Q380 252 392 245L493 187"
];

export function DrylayDiagram() {
  const id = useId().replaceAll(":", "-");
  return (
    <svg viewBox="0 0 550 300" fill="none" className="drylay-diagram" aria-hidden>
      <defs>
        <pattern id={id + "grid"} width="52" height="30" patternUnits="userSpaceOnUse">
          <path d="M0 0L52 30M0 30L52 0" stroke="#6198ea" strokeOpacity=".2" strokeWidth=".7" />
          <circle cx="26" cy="15" r=".9" fill="#81bcff" fillOpacity=".5" />
        </pattern>
        <linearGradient id={id + "top"} x1="0" y1="0" x2="1" y2=".6">
          <stop stopColor="#7bbdff" /><stop offset="1" stopColor="#235edf" />
        </linearGradient>
        <linearGradient id={id + "front"} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#0e2144" /><stop offset="1" stopColor="#225bd1" />
        </linearGradient>
        <g id={id + "server"}>
          <path d="M-46 1L0 27L46 1V12L0 39L-46 12Z" stroke="#5597ff" fill={`url(#${id}front)`} />
          <path d="M0 27V39L46 12V1Z" fill="#0b2254" stroke="#346ddd" />
          <path d="M-46 1L0 -25L46 1L0 27Z" stroke="#a6d1ff" fill={`url(#${id}top)`} />
          <path d="M-41 9L-33 13.5M-29 16l2 1" stroke="#88faff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 28L37 11" stroke="#447df6" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g id={id + "rack"}>
          <path d="M-56 4L0 -28L56 4L0 36Z" stroke="#4ea5ff" fill="#102859" />
          {[0, 1, 2].map((i) => <use key={i} href={`#${id}server`} y={-8 - i * 15} />)}
          <path d="M-36 -37L0 -57L36 -37L0 -17Z" stroke="#b5ddff" strokeDasharray="2 3" />
        </g>
      </defs>
      <path fill={`url(#${id}grid)`} d="M0 0H550V300H0Z" />
      <g strokeLinecap="round">
        {links.map((d, index) => (
          <g key={d}>
            <path d={d} stroke="#193e72" strokeWidth="6" />
            <path d={d} stroke="#59a5ff" strokeWidth="1.3" />
            <path d={d} pathLength={1} stroke="#b0faff" className="sim-flow" strokeWidth="3" style={{ animationDelay: `${-index * .7}s` }} />
          </g>
        ))}
      </g>
      <g transform="translate(121 184)">
        <use href={`#${id}server`} />
        <path d="M-42 -16L0 8L42 -16V3L0 28L-42 3Z" fill="#0b343d" stroke="#5cead9" />
        <path d="M-42 -16L0 -40L42 -16L0 8Z" stroke="#92fffa" fill="#17616c" />
        <path d="M-16 -16L-5 -15L-8 -9M15 -17L2 -10" stroke="#caffff" strokeLinecap="round" strokeWidth="2.5" />
      </g>
      <g transform="translate(245 155)">
        <use href={`#${id}server`} />
        <use href={`#${id}server`} y="-16" />
        <path d="M-17 -16H17M0 -26V-6M10 -20L17 -16L10 -12M-6 -22L0 -26L6 -22" stroke="white" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
      </g>
      <use href={`#${id}rack`} x="326" y="81" />
      <use href={`#${id}rack`} x="398" y="130" />
      <use href={`#${id}rack`} x="470" y="179" />
      <g stroke="#8defee" strokeWidth="1.5" fill="#11305c">
        <circle cx="54" cy="193" r="3" /><circle cx="191" cy="204" r="3" />
        <circle cx="318" cy="204" r="3" /><circle cx="381" cy="248" r="3" />
      </g>
    </svg>
  );
}
