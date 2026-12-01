import cues from "./cues.json";

export const durationInFrames = cues[cues.length - 1].endFrame;
export const fps = 30;

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

export const actingAt = (frame: number) => {
  const cueIndex = cues.findIndex((cue) => frame >= cue.startFrame && frame < cue.endFrame);
  const cue = cues[Math.max(0, cueIndex)];
  const during = (cue: number, start = 0, end = 1) => {
    const item = cues[cue - 1];
    return smooth(((frame - item.startFrame) / (item.endFrame - item.startFrame) - start) / (end - start));
  };
  const pulse = (cue: number, rise = 0.05, fall = 0.82) => during(cue, rise, fall) - during(cue, 0.98, 1.08);
  const knock = (cue: number, beats: number[]) => {
    const local = frame - cues[cue - 1].startFrame;
    return Math.max(0, ...beats.map((beat) => 1 - Math.abs(local - beat) / 5));
  };
  const speakerByCue: Record<number, "lin" | "zhou"> = {
    3: "zhou",
    4: "lin",
    6: "zhou",
    7: "lin",
    12: "lin",
    30: "zhou",
  };
  const speaker = speakerByCue[cueIndex + 1] ?? null;
  const talking = speaker ? Math.max(0, Math.sin((frame - cue.startFrame) * 0.55)) : 0;
  return {
    speaker,
    talking,
    lock: pulse(1, 0.12, 0.65),
    enter: during(2),
    take: during(8, 0.12, 0.55),
    refuse: pulse(7),
    grab: pulse(21, 0.08, 0.5),
    empty: during(13, 0.05, 0.75) - during(14, 0.08, 0.8),
    rush: pulse(3, 0.0, 0.65),
    wary: Math.max(pulse(7), pulse(11), pulse(17), pulse(19), pulse(30)),
    shock: Math.max(pulse(17), pulse(19), pulse(30), pulse(32), pulse(35)),
    offer: during(6, 0.08, 0.75) - during(8, 0.5, 0.85),
    transfer: during(8, 0.12, 0.55),
    hideKey: during(15, 0.1, 0.62),
    keyHidden: during(15, 0.12, 0.7) - during(16, 0.08, 0.8),
    knock: Math.max(knock(9, [13, 29, 47]), knock(11, [13]), knock(16, [22, 45])),
    handle: Math.max(pulse(14, 0.15, 0.45), pulse(23, 0.05, 0.85), pulse(32, 0.12, 0.85), pulse(34, 0.08, 0.8)),
    bolt: during(14, 0.15, 0.8),
    glance: Math.max(pulse(10), pulse(18), pulse(21), pulse(24)),
    push: during(24, 0.02, 0.52) - during(27, 0.1, 0.65),
    struggle: Math.max(pulse(21, 0.08, 0.7), pulse(22, 0.05, 0.65)),
    stumble: pulse(22, 0.05, 0.7),
    keyDropped: during(22, 0.05, 0.7) - during(24, 0.05, 0.8),
    brace: during(24, 0.08, 0.58) - during(27, 0.08, 0.75),
    retreat: Math.max(during(27, 0.05, 0.72), during(35, 0.15, 0.78)),
    handUnderDoor: pulse(28, 0.15, 0.68),
    keyAim: during(29, 0.1, 0.62),
    lightsOut: during(31, 0.05, 0.55),
    doorOpen: during(34, 0.25, 0.9) + during(36, 0.15, 0.8),
    missingKey: during(36, 0.18, 0.78),
    shadowReturn: during(37, 0.05, 0.78),
    linTalk: Math.max(pulse(4), pulse(7), pulse(12), pulse(29), pulse(36)),
    zhouTalk: Math.max(pulse(3), pulse(6), pulse(13), pulse(26), pulse(30)),
    bothBrace: during(24, 0.03, 0.35) * (1 - during(27, 0.1, 0.8)),
    photo: during(18, 0.1, 0.65),
  };
};
