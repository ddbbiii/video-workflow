# Pseudo-human appearance trial

Render the independent PseudoHumanDoorTrial composition using the existing Three.js, Remotion and native cartoon character renderer. The source cue plan and SRT are copied into this folder so the trial does not depend on files outside this repository.

The character painter accepts optional mouthOpen and unease parameters for this test. Existing expressions, body poses, lighting, shading and post-processing remain in the renderer path. The original BridgeShort composition keeps its existing defaults.

From the cartoon-shorts directory, run:

```sh
npx remotion render src/index.ts PseudoHumanDoorTrial out/pseudohuman.mp4 --muted --gl=angle
```
