import React from 'react';
import { Composition } from 'remotion';
import { DocumentaryPilot, shotFrames } from './scene';
import { EchoArchive, echoFrames } from './echo';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DocumentaryPilot"
      component={DocumentaryPilot}
      durationInFrames={shotFrames.paper + shotFrames.diagram + shotFrames.field}
      fps={24}
      width={1440}
      height={1080}
    />
    <Composition
      id="EchoArchive"
      component={EchoArchive}
      durationInFrames={echoFrames}
      fps={24}
      width={1440}
      height={1080}
    />
  </>
);
