# Pseudo-human appearance trial

Render the independent PseudoHumanDoorTrial composition to compare an uncanny, clothed character style against the existing rig. The source cue plan and SRT are copied into this folder so the trial does not depend on files outside this repository.

Stick gains an opt-in appearance="pseudoHuman" mode, mouth opening and unease controls. Defaults keep the original stick-figure appearance. Existing poses, reach targets, held props and walk cycles drive both styles.

From the repository root, run:

```sh
npx remotion render src/pseudohuman/index.tsx PseudoHumanDoorTrial out/pseudohuman.mp4 --muted
```
