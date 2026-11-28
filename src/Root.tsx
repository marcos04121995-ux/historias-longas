import React from 'react';
import {Composition} from 'remotion';
import {Folha, Historia, Thumb} from './Historia';
import dados from './dados.json';

const FPS = 24;
export const Root: React.FC = () => {
  const d = dados as any;
  const frames = Math.max(1, Math.ceil((d.DUR || 10) * FPS));
  return (
    <>
      <Composition id="Historia" component={Historia} durationInFrames={frames} fps={FPS} width={1920} height={1080} defaultProps={{d}} />
      <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={FPS} width={1280} height={720} defaultProps={{d}} />
      <Composition id="Folha" component={Folha} durationInFrames={1} fps={FPS} width={1920} height={1080} defaultProps={{d}} />
    </>
  );
};
