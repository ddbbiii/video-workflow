const ink = '#26282a';

export function faceArt({smile = false, upward = false, hair = '#35383b', expression = 'neutral'} = {}) {
  const uncanny = smile || expression === 'fixed-cold-smile';
  const eyes = uncanny
    ? `<ellipse fill="#eee9df" cx="-28" cy="-9" rx="13" ry="15"/><ellipse fill="#eee9df" cx="28" cy="-9" rx="13" ry="15"/><circle fill="#25282a" stroke="none" cx="-25" cy="${upward ? -20 : -9}" r="4"/><circle fill="#25282a" stroke="none" cx="31" cy="${upward ? -20 : -9}" r="4"/><path d="M-43 -17 Q-29 -22 -14 -18 M14 -18 Q30 -23 44 -19" fill="none" stroke-width="5"/><path d="M-47 -3 Q-29 -10 -13 -7 M13 -7 Q30 -11 47 -4" fill="none" stroke-width="4"/>`
    : expression === 'panic'
      ? '<ellipse fill="#f5f0e5" cx="-28" cy="-8" rx="20" ry="23"/><ellipse fill="#f5f0e5" cx="28" cy="-8" rx="20" ry="23"/><circle fill="#25282a" stroke="none" cx="-23" cy="-8" r="5"/><circle fill="#25282a" stroke="none" cx="33" cy="-8" r="5"/><path d="M-48 -57 Q-30 -66 -12 -57 M12 -57 Q31 -66 49 -57" fill="none" stroke-width="6"/>'
      : '<ellipse fill="#f5f0e5" cx="-28" cy="-8" rx="18" ry="20"/><ellipse fill="#f5f0e5" cx="28" cy="-8" rx="18" ry="20"/><circle fill="#25282a" stroke="none" cx="-23" cy="-9" r="5"/><circle fill="#25282a" stroke="none" cx="33" cy="-9" r="5"/><path d="M-48 -50 Q-30 -62 -12 -50 M12 -50 Q31 -62 49 -50" fill="none" stroke-width="7"/>';

  const mouth = uncanny
    ? '<path d="M-46 27 Q-4 40 45 13" fill="none" stroke="#282421" stroke-width="10" stroke-linecap="round"/><path d="M-34 31 Q-7 38 27 22" fill="none" stroke="#706258" stroke-width="2" stroke-linecap="round"/>'
    : expression === 'panic'
      ? '<ellipse cx="0" cy="38" rx="11" ry="16" fill="#393534"/>'
      : expression === 'frozen'
        ? '<ellipse cx="0" cy="37" rx="8" ry="11" fill="#393534"/>'
        : expression === 'uneasy'
          ? '<path d="M-18 36 Q0 28 18 36" fill="none" stroke="#393534" stroke-width="5" stroke-linecap="round"/>'
          : '<path d="M-18 34 Q0 40 18 34" fill="none" stroke="#393534" stroke-width="5" stroke-linecap="round"/>';

  const brows = expression === 'uneasy'
    ? '<path d="M-48 -52 Q-30 -36 -12 -45 M12 -45 Q31 -36 49 -52" fill="none" stroke-width="7"/>'
    : '';

  return `<g transform="translate(0 -152) scale(.62)" stroke="${ink}" stroke-width="5" stroke-linejoin="round">
    <path fill="#d9d2c2" d="M-58 -47 Q-55 -96 0 -96 Q55 -96 58 -47 L58 2 Q66 4 61 16 Q59 22 55 22 Q49 62 12 69 Q0 73 -12 69 Q-49 62 -55 22 Q-65 17 -62 5 L-58 2Z"/>
    <path fill="${hair}" d="M-59 -3 Q-68 -64 -40 -86 Q-21 -104 8 -101 Q49 -101 59 -67 Q64 -49 60 -17 L51 -14 L46 -48 Q10 -32 -35 -40 L-47 -21 L-49 -1Z"/>
    ${eyes}
    ${brows}
    ${mouth}
  </g>`;
}
