import { Composition, registerRoot } from "remotion";
import { durationInFrames, fps } from "./acting";
import { DoorTrial } from "./DoorTrial";

const Root = () => (
  <Composition id="PseudoHumanDoorTrial" component={DoorTrial}
    durationInFrames={durationInFrames} fps={fps} width={1080} height={1920} />
);

registerRoot(Root);
