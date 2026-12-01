import {Composition, registerRoot} from 'remotion';
import {TissueZoom} from './TissueZoom';
import {film} from './timeline';

const Root = () => (
  <Composition
    id="TissueZoom"
    component={TissueZoom}
    width={1080}
    height={1920}
    fps={film.fps}
    durationInFrames={film.seconds * film.fps}
  />
);

registerRoot(Root);
