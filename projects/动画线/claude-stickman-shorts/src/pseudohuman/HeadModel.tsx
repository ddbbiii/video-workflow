import { useId } from "react";

export const HeadModel = ({ double = false }: { double?: boolean }) => {
  const toneId = useId();
  const sil = double
    ? "M109 125 C95 60 137 32 194 38 C250 32 291 71 283 129 L276 185 C270 210 260 223 258 251 C246 292 219 326 193 330 C169 329 138 293 122 254 C120 226 105 206 107 179Z"
    : "M108 126 C98 62 136 35 192 38 C248 36 285 69 280 129 L276 176 C274 211 260 246 239 269 Q214 296 193 296 Q172 296 145 269 C122 248 110 213 108 179Z";
  const eyeY = double ? [144, 160] : [149, 151];
  const shadow = double ? "#65565a" : "#8f6661";

  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={toneId} x2="1" y2=".42" gradientUnits="objectBoundingBox">
          <stop stopColor={double ? "#d7c8b3" : "#dcb29a"} />
          <stop offset=".57" stopColor={double ? "#b4a798" : "#c49a85"} />
          <stop offset="1" stopColor={double ? "#80736d" : "#9b746b"} />
        </linearGradient>
      </defs>
      <path d={double ? "M158 278l-9 54 43 34 49-31-12-55Z" : "M157 260l-9 55 44 41 49-40-13-56Z"}
        fill={shadow} stroke="#211b20" strokeWidth="4" />
      <path d="M111 148q-27-14-25 14 5 30 28 34m161-49q28-16 27 12-6 29-29 37"
        fill={shadow} stroke="#211b20" strokeWidth="4" />
      <path d="M91 157q8-5 14 11m192-11q-9-5-15 10" fill="none" stroke="#514149" strokeWidth="3" />
      <path d={sil} fill={`url(#${toneId})`} stroke="#231c21" strokeWidth="4.5" />
      <path d={double
        ? "M110 177 l36 22 -14 20 30 53 26 48q-30-7-57-62l-13-44Zm166-1-41 29 14 16-22 54-27 47q35-13 56-66Z"
        : "M111 178 l31 23 -9 18 24 42 -9 4q-25-26-37-87Zm164-1-32 25 6 21-22 39 10 2q25-26 38-87Z"}
        fill={shadow} opacity={double ? ".8" : ".55"} />
      <path d="M109 151C91 105 101 63 128 48c26-24 68-27 87-17 49 0 78 34 73 78l-10 46-13-32-7-27c-15 6-52 7-79-17-11 18-29 33-59 43Z"
        fill="#28252b" stroke="#201b20" strokeWidth="4" />
      <path d="M106 113q20-55 75-70-19 26-58 56m91-54q44 7 60 38-26-20-59-20m-80-6q-18 7-25 26"
        fill="none" stroke="#4b4248" strokeWidth="3" />
      {eyeY.map((y, index) => {
        const x = index === 0 ? 150 : 232;
        const open = double ? (index === 0 ? 11 : 6) : 7;
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-27-5 Q-24-22 0-21 Q24-21 26-6 Q29 11 14 19 Q-15 27-27-5Z"
              fill={shadow} opacity={double ? ".95" : ".48"} />
            <path d="M-24-17 Q-8-28 18-23" fill="none" stroke="#3b2e33" strokeWidth={double ? "4" : "5"} />
            <path d={`M-20 1 Q-5 ${-2 * open} 20 0 Q4 ${2 * open} -20 1Z`}
              fill={double ? "#c2c3af" : "#e4d9c7"} stroke="#392c34" strokeWidth="2.5" />
            <ellipse cx={double ? 1 : 3} cy={double ? 0 : 1} rx={double ? 3 : 6} ry={double ? 4 : 6}
              fill={double ? "#302a30" : "#50413b"} />
            {!double && <circle cx="5" cy="-1" r="1.35" fill="#f1eadb" />}
            <path d="M-19 14 Q-4 24 13 16" fill="none" stroke="#493c45" opacity=".65" strokeWidth="1.8" />
          </g>
        );
      })}
      <path d="M188 155 l-12 39 9 9 18-4-7-8-5-33Z" fill={shadow} opacity=".7" />
      <path d="M175 195 q5-4 9 2m11 1q6-6 10-2" fill="none" stroke="#49383d" strokeWidth="2.5" />
      {double ? (
        <g>
          <path d="M148 237 Q165 238 180 240 Q218 240 239 218 Q229 255 197 260 Q169 260 148 237Z" fill="#4e3940" />
          <path d="M151 238 Q191 249 235 221 Q224 248 195 252 Q170 253 151 238Z"
            fill="#211c22" stroke="#261c22" strokeWidth="2" />
          <path d="M157 241 Q195 248 231 225 Q211 244 193 246 Q170 246 157 241Z" fill="#cbc4ad" />
          <path d="M238 218q5-8 3-16m-94 35q-9-4-9-11m35 56q28 13 46-8"
            fill="none" stroke="#544349" strokeWidth="2.5" />
        </g>
      ) : (
        <g>
          <path d="M164 230 Q178 222 192 227 Q207 223 222 231 Q202 245 187 242 Q171 240 164 230Z" fill="#9c6e6c" />
          <path d="M163 230 Q178 232 194 230 Q210 231 222 231" fill="none" stroke="#543e41" strokeWidth="2.5" />
          <path d="M175 263q20 7 36-1" fill="none" stroke="#936d65" strokeWidth="3" />
        </g>
      )}
    </g>
  );
};
