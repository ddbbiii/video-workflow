import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {MolecularContact} from './MolecularContact';
import {Paper} from './Paper';
import {SkinResidue, Transfer} from './Residue';
import {Skin} from './Skin';
import {StickFigure} from './StickFigure';
import {ease, shotAt} from './timeline';

export function TissueZoom() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;
  const shot = shotAt(time);
  const {zoom, x, y, rotation, gap, paperX, clear} = shot;
  const surface = ease(1.7, 6, zoom);
  const detail = ease(12, 38, zoom);
  const body = ease(.9, 2, zoom) * (1 - surface);
  const molecular = ease(680, 2500, zoom);
  const wide = 1 - ease(1.55, 4.15, zoom);

  return (
    <AbsoluteFill style={{backgroundColor: '#211821'}}>
      <svg width="100%" height="100%" viewBox="-360 -640 720 1280" xmlns="http://www.w3.org/2000/svg" style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="negative-space" cx=".44" cy=".45" r=".67">
            <stop stopColor="#392832" /><stop offset=".55" stopColor="#251924" /><stop offset="1" stopColor="#150f18" />
          </radialGradient>
          <linearGradient id="amber-film" x1="0" x2=".23" y1="0" y2="1">
            <stop stopColor="#dda459" stopOpacity=".82" />
            <stop offset=".42" stopColor="#a76637" stopOpacity=".92" />
            <stop offset="1" stopColor="#713c31" stopOpacity=".83" />
          </linearGradient>
          <linearGradient id="amber-thread" x1="0" x2="1" y1="0" y2=".13">
            <stop stopColor="#995735" /><stop offset=".42" stopColor="#e4a44e" />
            <stop offset=".62" stopColor="#c98643" /><stop offset="1" stopColor="#774230" />
          </linearGradient>
        </defs>
        <rect x="-360" y="-640" width="720" height="1280" fill="url(#negative-space)" />
        {molecular < 1 && (
          <g transform={`rotate(${rotation}) scale(${zoom}) translate(${-x} ${-y})`}>
            {wide < 1 && <g opacity={1 - wide}><Skin body={body} surface={surface} detail={detail} /></g>}
            {wide > 0 && <StickFigure paperX={paperX} gap={gap} clear={clear} time={time} opacity={wide} />}
            {wide < 1 && <g opacity={1 - wide}>
              <SkinResidue clear={clear} zoom={zoom} />
              {time < 18.1 && gap * zoom < 1000 && <>
                <Paper x={paperX} gap={gap} zoom={zoom} time={time} />
                <Transfer shot={shot} t={time} />
              </>}
            </g>}
          </g>
        )}
      </svg>
      {molecular > 0 && <MolecularContact x={x} y={y} rotation={rotation} zoom={zoom} opacity={molecular} time={time} />}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 49% 48%, transparent 56%, rgba(33, 20, 32, .30) 100%)'}} />
    </AbsoluteFill>
  );
}
