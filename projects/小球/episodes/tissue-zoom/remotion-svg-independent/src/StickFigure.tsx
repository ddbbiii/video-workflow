import {contactX, ease, lerp, sighStart, skinY, stainColors} from './timeline';

export function StickFigure({paperX, gap, clear, time, opacity}: {
  paperX: number; gap: number; clear: number; time: number; opacity: number;
}) {
  const shownWipe = time >= 14.42 ? 2 : time >= 9.4 ? 1 : time >= 4.4 ? 0 : -1;
  const stainColor = shownWipe === 0 ? stainColors[0] : shownWipe === 1 ? stainColors[1] : stainColors[2];
  const showStain =
    ease(4.4, 4.85, time) * (1 - ease(7.85, 8.12, time)) +
    ease(9.4, 9.8, time) * (1 - ease(12.75, 13.12, time)) +
    ease(14.42, 14.78, time);
  const tissueX = lerp((paperX - contactX) * .64, 90, showStain);
  const tissueY = lerp(-gap * 1.24 - 11, -122, showStain);
  const sit = 1 - ease(.45, 2.15, time);
  const release = ease(21.65, 22.35, time);
  const underwear = ease(22.25, 23.35, time);
  const tissueFade = 1 - ease(21.9, 22.6, time);
  const wristX = lerp(tissueX + 36, 106, release);
  const wristY = lerp(tissueY - 27, lerp(104, 19, underwear), release);
  const elbowX = lerp(112 + tissueX * .32, 154, release);
  const elbowY = lerp(-155 + tissueY * .3, -60, release);
  const mark = 1 - clear;
  const breathing = Math.sin(time * 1.8) * 5;
  const sigh = ease(sighStart, sighStart + .15, time) * (1 - ease(sighStart + .37, sighStart + .86, time));
  const breathDrift = ease(sighStart, sighStart + .86, time);
  const standPose = lerp(5, 0, sit);
  const shortsY = lerp(156, 1, underwear);
  const pull = ease(22.06, 22.32, time);

  return (
    <g transform={`translate(${contactX} ${skinY(contactX)})`} opacity={opacity}>
      <defs>
        <linearGradient id="figure-body" x1=".22" y1="0" x2=".65" y2="1">
          <stop stopColor="#feb99a" /><stop offset="1" stopColor="#d97572" />
        </linearGradient>
        <linearGradient id="figure-paper" x1="0" y1="0" x2=".2" y2="1">
          <stop stopColor="#fff4dc" /><stop offset="1" stopColor="#d4b897" />
        </linearGradient>
        <linearGradient id="underwear-cloth" x1="0" y1="0" x2=".7" y2="1">
          <stop stopColor="#c9d0d1" /><stop offset=".5" stopColor="#899ca5" /><stop offset="1" stopColor="#566d7a" />
        </linearGradient>
      </defs>
      <g transform={`translate(${-135 * (1 - sit)} 0)`} opacity={1 - ease(1.65, 2.95, time)}
        stroke="#8c8285" strokeWidth="5.6" strokeLinejoin="round">
        <rect x="-241" y="-93" width="76" height="158" rx="12" fill="#c9bfc1" />
        <path d="M-248-86Q-206-98-159-85L-161-74H-247Z" fill="#eee4dd" />
        <path d="M-181-62h8" fill="none" stroke="#6e6570" strokeWidth="5" strokeLinecap="round" />
        <path d="M-92 129C-98 161-97 202-71 236H-174Q-180 209-158 182L-154 121Z" fill="#d6cacf" />
        <path d="M-192 61H102C97 111 64 147 13 160H-85C-137 151-176 117-192 61Z" fill="#ddd2d6" />
        <ellipse cx="-46" cy="61" rx="147" ry="30" fill="#f3e7dd" />
        <ellipse cx="-36" cy="63" rx="113" ry="18" fill="#827f90" stroke="#b8adb6" />
        <path d="M-142 64Q-58 85 59 66" fill="none" stroke="#f6ece0" strokeWidth="4" opacity=".75" />
      </g>
      <path d="M-227 267 Q-39 256 200 267" stroke="#5d414e" strokeWidth="5" strokeLinecap="round" fill="none" />
      <g stroke="#edb29c" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={`M-57 44 Q-80 87 ${lerp(-83, -126, sit)} ${lerp(140, 101, sit)}
          L${lerp(-129, -157, sit)} ${lerp(249, 164, sit)}q-14 14-41 9`} />
        <path d={`M62 47 Q106 92 ${lerp(111, 129, sit)} ${lerp(133, 101, sit)}
          L${lerp(125, 151, sit)} ${lerp(236, 164, sit)}q9 16 31 18`} />
      </g>
      <g transform={`translate(0 ${breathing - standPose + 10 * sigh})`} stroke="#edb29c" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M-146-270 Q-112-206-85-155 T-5-26" />
        <path d={`M-104-199 Q-143-143 ${lerp(-173, -145, pull)} ${lerp(-143, -37, pull)}
          Q-156 ${lerp(-146, 2, pull)} ${lerp(-190, -109, pull)} ${lerp(-189, shortsY + 11, pull)}`} stroke="#c78b80" />
        <path d={`M-106-195 Q-8 -225 ${elbowX} ${elbowY} Q${elbowX - 9} ${elbowY + 38} ${wristX} ${wristY}`} />
      </g>
      <g transform={`translate(0 ${breathing - standPose + 10 * sigh})`}>
        <circle cx="-165" cy="-330" r="63" fill="#33222c" stroke="#efb69f" strokeWidth="12" />
        <path d="M-213-334 Q-199-346-186-336 M-164-329 Q-152-340-141-327"
          fill="none" stroke="#efb69f" strokeWidth="5" strokeLinecap="round" />
        <path d="M-192-307 Q-179-299-162-302" fill="none" stroke="#efb69f"
          strokeWidth="5" strokeLinecap="round" opacity={1 - sigh} />
        <ellipse cx="-161" cy="-307" rx="7" ry="4.5" fill="none" stroke="#efb69f" strokeWidth="3.5" opacity={sigh} />
      </g>
      <g opacity={sigh} transform={`translate(${breathDrift * 50} ${-breathDrift * 16 + breathing})`}
        fill="none" stroke="#f1d9c6" strokeWidth="3.2" strokeLinecap="round">
        <path d="M-142-307q20-8 37-1t27-3" />
        <path d="M-131-297q17-5 32-1" opacity=".63" />
      </g>
      <g fill="url(#figure-body)" stroke="#56323e" strokeWidth="5" strokeLinejoin="round">
        <path d="M0 0 C-25-45-66-46-91-24 C-118-2-108 42-85 62 C-64 81-26 84-5 55 C7 39 9 18 0 0Z" />
        <path d="M0 0 C26-44 68-47 94-23 C118 0 111 42 86 62 C65 81 28 84 6 55 C-6 39-8 18 0 0Z" />
      </g>
      <path d="M-86-11 Q-65-32-38-23 M38-23Q66-31 87-12" fill="none" stroke="#ffd0b4" opacity=".74" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M0 1q-6 22 0 46" fill="none" stroke="#8a4752" strokeWidth="4.3" strokeLinecap="round" />
      <ellipse cx="2" cy="29" rx={4 + 9 * mark} ry={3 + 4 * mark} fill={mark > .5 ? '#673b32' : '#ab6541'} opacity={.75 + .25 * mark} />
      <path d="M-1 28l5-1" fill="none" stroke="#ffe0a5" strokeWidth="1.7" strokeLinecap="round" opacity=".65" />
      {time < 22.4 && tissueFade > 0 && (
        <g transform={`translate(${tissueX} ${tissueY}) rotate(${lerp(tissueX * .21, -11, showStain)}) scale(1 ${1 + .34 * showStain})`} opacity={tissueFade}>
          <path d="M-54-16 Q-41-21-27-18 Q-7-18 16-27 Q29-28 43-23 L49-4 Q44 6 28 6 Q7 7-12 14 Q-30 17-50 9Z"
            fill="url(#figure-paper)" stroke="#73505a" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M-45 4 Q-13 14 9 3 Q28-6 45-4 M-32-8 Q-3-7 21-17" fill="none" stroke="#fff5db" strokeWidth="2.1" strokeLinecap="round" />
          {shownWipe >= 0 && shownWipe <= 2 && <path d="M-31-7Q-23-15-12-7Q-3-10 8-5Q16-3 22-6Q26-2 17 1Q5 4-7 1Q-22 4-31-2Z"
            transform={`scale(${1 - shownWipe * .1})`} fill={stainColor} fillOpacity={showStain} />}
        </g>
      )}
      <circle cx={wristX} cy={wristY} r="9" fill="#edb29c" />
      {underwear > 0 && (
        <g transform={`translate(0 ${shortsY})`} opacity={underwear}>
          <path d="M-119 6 Q-76-7-34 1 Q0 9 34 1 Q77-7 119 6 L111 84 Q80 95 55 75 L34 145 L-34 145 L-55 75 Q-82 95-111 84Z"
            fill="url(#underwear-cloth)" stroke="#485d69" strokeWidth="5" strokeLinejoin="round" />
          <path d="M-113 8 Q0-1 113 8" fill="none" stroke="#e0e3df" strokeWidth="7" strokeLinecap="round" />
          <path d="M-48 80Q-37 74-27 82M27 82Q39 74 49 80" fill="none" stroke="#d8dedc" strokeWidth="3" strokeLinecap="round" opacity=".82" />
          <path d="M-104 31Q-69 26-45 43M102 32Q68 28 48 43" fill="none" stroke="#728994" strokeWidth="2" opacity=".72" />
        </g>
      )}
    </g>
  );
}
