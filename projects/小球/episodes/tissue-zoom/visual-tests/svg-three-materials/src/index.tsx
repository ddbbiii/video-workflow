import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {SvgShot} from './svg-shot';
import {ThreeShot} from './three-shot';
import {durationInFrames, fps} from './motion';

function Svg() {
  return <SvgShot frame={useCurrentFrame()}/>;
}

function Three() {
  return <ThreeShot frame={useCurrentFrame()}/>;
}

function Root() {
  const props = {width: 1080, height: 1920, fps, durationInFrames};
  return <>
    <Composition {...props} id="SvgMaterials" component={Svg}/>
    <Composition {...props} id="ThreeMaterials" component={Three}/>
  </>;
}

registerRoot(Root);
