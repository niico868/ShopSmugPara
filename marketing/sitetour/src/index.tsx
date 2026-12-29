import React from 'react';
import { Composition, Still, registerRoot } from 'remotion';
import { AltB, AltC, Cover, Cutdown, Master, S, bodyLength, cutScenes } from './Film';
import { FPS, H, W } from './kit';

const master = S.hook + bodyLength();
const cut = cutScenes().reduce((a, [, d]) => a + d, 0);
registerRoot(() => (
  <>
    <Composition id="Master" component={Master} durationInFrames={master} fps={FPS} width={W} height={H} />
    <Composition id="AltB" component={AltB} durationInFrames={90 + bodyLength()} fps={FPS} width={W} height={H} />
    <Composition id="AltC" component={AltC} durationInFrames={90 + bodyLength()} fps={FPS} width={W} height={H} />
    <Composition id="Cutdown" component={Cutdown} durationInFrames={cut} fps={FPS} width={W} height={H} />
    <Still id="Cover" component={Cover} width={W} height={H} />
  </>
));
