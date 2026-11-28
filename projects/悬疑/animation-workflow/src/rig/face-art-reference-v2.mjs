const ink = '#252525';

export function referenceFaceArt({role, expression = 'ordinary', hair = '#303236'} = {}) {
  const dancer = role === 'dancer';

  const eyes = dancer
    ? '<path d="M-43 -13 Q-29 -24 -14 -15 Q-13 -4 -27 -2 Q-40 -3 -43 -13Z M14 -15 Q29 -24 43 -13 Q40 -3 27 -2 Q13 -4 14 -15Z" fill="#e8dfcf"/><circle cx="-28" cy="-18" r="3.5" fill="#202124" stroke="none"/><circle cx="30" cy="-18" r="3.5" fill="#202124" stroke="none"/><path d="M-45 -14 Q-28 -29 -12 -16 M12 -16 Q28 -29 45 -14" fill="none" stroke="#252525" stroke-width="7" stroke-linecap="round"/>'
    : expression === 'fear'
      ? '<ellipse cx="-28" cy="-9" rx="15" ry="18" fill="#f0e9dc"/><ellipse cx="28" cy="-9" rx="15" ry="18" fill="#f0e9dc"/><circle cx="-26" cy="-8" r="4" fill="#202124" stroke="none"/><circle cx="30" cy="-8" r="4" fill="#202124" stroke="none"/><path d="M-45 -48 Q-28 -60 -11 -51 M11 -51 Q28 -60 45 -48" fill="none" stroke="#252525" stroke-width="6" stroke-linecap="round"/>'
      : '<ellipse cx="-28" cy="-9" rx="12" ry="15" fill="#f0e9dc"/><ellipse cx="28" cy="-9" rx="12" ry="15" fill="#f0e9dc"/><circle cx="-25" cy="-8" r="3.5" fill="#202124" stroke="none"/><circle cx="31" cy="-8" r="3.5" fill="#202124" stroke="none"/><path d="M-43 -47 Q-28 -54 -12 -48 M12 -48 Q28 -54 43 -47" fill="none" stroke="#252525" stroke-width="6" stroke-linecap="round"/>';

  const brows = !dancer && expression === 'alert'
    ? '<path d="M-44 -24 Q-28 -36 -11 -27 M11 -32 Q29 -38 45 -28" fill="none" stroke="#252525" stroke-width="6" stroke-linecap="round"/>'
    : !dancer && expression === 'frozen'
      ? '<path d="M-44 -39 Q-28 -48 -12 -40 M12 -40 Q28 -48 44 -39" fill="none" stroke="#252525" stroke-width="6" stroke-linecap="round"/>'
      : '';

  const mouth = dancer
    ? '<path d="M-46 22 Q-5 33 45 10 Q42 36 14 40 Q-21 43 -46 22Z" fill="#211d1b"/><path d="M-38 23 Q-4 32 38 13 Q34 20 31 22 Q-5 37 -36 27Z" fill="#eee5d5"/><path d="M-12 27 L-11 33 M4 26 L5 32 M20 22 L21 29" stroke="#8d8175" stroke-width="2"/>'
    : expression === 'fear'
      ? '<ellipse cx="0" cy="35" rx="8" ry="11" fill="#302b29"/>'
      : expression === 'frozen'
        ? '<path d="M-7 36 Q0 33 7 36" fill="none" stroke="#393330" stroke-width="5" stroke-linecap="round"/>'
        : expression === 'alert'
          ? '<path d="M-15 35 Q0 30 15 35" fill="none" stroke="#393330" stroke-width="5" stroke-linecap="round"/>'
          : '<path d="M-15 34 Q0 39 15 34" fill="none" stroke="#393330" stroke-width="5" stroke-linecap="round"/>';

  const hairPath = dancer
    ? 'M-57 -2 Q-68 -58 -44 -87 Q-27 -108 9 -104 Q49 -102 58 -68 L57 -21 L48 -18 L44 -53 Q14 -36 -31 -42 L-47 -25Z'
    : 'M-58 -3 Q-66 -64 -39 -88 Q-17 -108 15 -101 Q52 -93 59 -60 L55 -19 L47 -28 L43 -52 Q12 -36 -31 -42 L-48 -20Z';

  return `<g transform="translate(0 -152) scale(.62)">
    <g transform="${dancer ? 'rotate(-6)' : ''}" stroke="${ink}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#d9d2c2" d="M-58 -47 Q-55 -96 0 -96 Q55 -96 58 -47 L58 2 Q66 4 61 16 Q59 22 55 22 Q49 62 12 69 Q0 73 -12 69 Q-49 62 -55 22 Q-65 17 -62 5 L-58 2Z"/>
      <path fill="${hair}" d="${hairPath}"/>
      ${eyes}${brows}
      <path d="M-4 9 L-11 24" fill="none" stroke="#786f63" stroke-width="4"/>
      ${mouth}
    </g>
  </g>`;
}
