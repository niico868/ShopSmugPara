import React from 'react';
import { AbsoluteFill, Easing, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Big, Box, C, Fonts, Grain, Halftone, Hook, K, Label, Pirate, Screen, Stamp, Tap, Type, UI, W, Wipe, lerp, useFontsReady, EXPO } from './kit';

const CH = 'cap/character_order_take1/', DS = 'cap/design_colours_take1/', PR = 'cap/product_pick_take1/';
const SOLO = 'img/solo-black-front.jpg', TEAM = 'img/team-black-front.jpg';
/** css px (viewport) -> output px, for a state shown with `top`. */
const P = (x: number, y: number, top: number) => ({ x: x * K, y: (y - top) * K });

// ---------- Scene lengths (frames @30fps). The master timeline is built from these.
export const S = { hook: 78, char: 80, crew: 92, share: 60, design: 160, drop: 170, close: 84, loop: 24, dis: 8 };

/** Frame 1 / last frame composition: the SPxGTA solo tee, coarse halftone. */
const SoloArt: React.FC<{ amount: number; reveal?: number; scale?: number }> = ({ amount, reveal = 1, scale = 1 }) => (
  <Halftone src={SOLO} fit="cover" cell={22} amount={amount} reveal={reveal} scale={scale} oy={80} />
);

// ---------- 1. HOOK (concept A: "Put yourself in the world", open loop)
export const HookA: React.FC = () => {
  const f = useCurrentFrame();
  const amount = lerp(f, [0, 40], [1, 0], Easing.bezier(0.5, 0, 0.3, 1));
  const scale = lerp(f, [0, 78], [1, 1.1], Easing.linear);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <SoloArt amount={amount} scale={scale} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,10,10,.75) 0%, rgba(10,10,10,0) 38%)' }} />
      <Wipe at={1} style={{ left: 120, top: 270 }}><Hook>One photo.</Hook></Wipe>
      <Wipe at={4} style={{ left: 120, top: 360 }}><Hook>You, <Pirate>drawn</Pirate> on a tee.</Hook></Wipe>
    </AbsoluteFill>
  );
};

// ---------- 2. CHARACTER PAGE: the art, then the promise in numbers
const CharPage: React.FC = () => (
  <AbsoluteFill>
    <Screen src={CH + '00_start.png'} top={60} zoom={1.12} fx={540} fy={700} zin={2} zout={999} />
    <Wipe at={2} out={14} style={{ left: 120, top: 270 }}><Label>Smug City character tees</Label></Wipe>
    <Stamp at={16} style={{ left: 120, top: 280 }}><Big n="48 HRS" sub="Proof on WhatsApp · 2 free tweaks" /></Stamp>
  </AbsoluteFill>
);

// ---------- 3. CREW: who's on it -> team -> squad (crew rate)
const Crew: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = 150, t2 = 154; // tops used for the two states
  const setup = P(196, 426, t1), team = P(156, 550, t2), squad = P(158, 628, t2);
  const src = f < 12 ? '05_pre-setup.png' : f < 40 ? '07_pre-team.png' : f < 62 ? '08_post-team.png' : '10_post-squad.png';
  return (
    <AbsoluteFill>
      <Screen src={CH + src} top={f < 12 ? t1 : t2} />
      <Tap {...setup} at={2} />
      <Tap {...team} at={32} />
      <Tap {...squad} at={54} />
      <Box x={16 * K} y={(524 - t2) * K} w={361 * K} h={56 * K} at={41} until={61} />
      <Box x={16 * K} y={(602 - t2) * K} w={361 * K} h={56 * K} at={63} />
      <Wipe at={14} style={{ left: 120, top: 270 }}><Label size={34}>Rolling with a crew?</Label></Wipe>
      <Wipe at={30} style={{ left: 120, top: 352 }}><Label size={34} style={{ color: C.white }}>Bigger team, <span style={{ color: C.coral }}>better rate</span></Label></Wipe>
    </AbsoluteFill>
  );
};

// ---------- 4. SHARE MOMENT: the team collage tee
const Share: React.FC<{ resolveFrom?: number }> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Halftone src={TEAM} fit="cover" cell={14} amount={lerp(f, [0, 10], [1, 0])} scale={lerp(f, [0, 60], [1.02, 1.12], Easing.linear)} oy={120} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,10,10,.8) 0%, rgba(10,10,10,0) 34%)' }} />
      <Wipe at={3} style={{ left: 120, top: 270 }}><Hook size={72}>Tag who's in</Hook></Wipe>
      <Wipe at={6} style={{ left: 120, top: 352 }}><Hook size={72}>your collage.</Hook></Wipe>
    </AbsoluteFill>
  );
};

/** Halftone dissolve: the outgoing frame breaks into 8-14px dots and the dots drain away (8 frames). */
const Dissolve: React.FC<{ src: string; fit?: 'screen' | 'cover'; top?: number; scale?: number; oy?: number }> = ({ src, fit = 'screen', top = 0, scale = 1, oy = 0 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Halftone src={src} fit={fit} top={top} scale={scale} oy={oy} cell={Math.round(lerp(f, [0, 8], [8, 14]))} amount={lerp(f, [0, 3], [0.4, 1])} reveal={lerp(f, [2, 8], [1, 0])} />
    </AbsoluteFill>
  );
};

// ---------- 5. DESIGN STUDIO: blank -> tap the Smug Para pack -> live colour preview -> 5 days
const Design: React.FC = () => {
  const f = useCurrentFrame();
  const order: [number, string, number][] = [[0, '01_blank.png', 120], [26, '02_pre-pack-frtb.png', 150], [36, '04_added.png', 120], [58, '05_tee-cream.png', 120], [72, '06_tee-white.png', 120], [86, '07_tee-charcoal.png', 120], [100, '08_tee-black.png', 120]];
  const cur = [...order].reverse().find(([at]) => f >= at)!;
  const pack = P(308, 426, 150);
  return (
    <AbsoluteFill>
      <Screen src={DS + cur[1]} top={cur[2]} zoom={f >= 36 ? 1.18 : 1} fx={540} fy={1000} zin={38} zout={999} />
      <Tap {...pack} at={28} />
      <Wipe at={2} out={22} style={{ left: 120, top: 270 }}><Label size={34}>Or design your own</Label></Wipe>
      <Wipe at={40} out={104} style={{ left: 120, top: 270 }}><Label size={34}>Live preview · <span style={{ color: C.coral }}>4 blanks</span></Label></Wipe>
      <Stamp at={108} style={{ left: 120, top: 280 }}><Big n="5 DAYS" sub="Printed and ready after payment" /></Stamp>
    </AbsoluteFill>
  );
};

// ---------- 6. THE DROP + TRUST: the weekly ritual, a real price, a real deposit
const Drop: React.FC = () => {
  const f = useCurrentFrame();
  const seq: [number, string, number][] = [[0, '00_start.png', 60], [24, '02_post-thumb-back.png', 60], [70, '03_scrolled.png', 154], [84, '05_post-oversized.png', 154], [96, '07_post-size-L.png', 154], [110, '08_trust.png', 150]];
  const cur = [...seq].reverse().find(([at]) => f >= at)!;
  return (
    <AbsoluteFill>
      <Screen src={PR + cur[1]} top={cur[2]} />
      <Tap {...P(148, 594, 60)} at={16} />
      <Tap {...P(193, 437, 154)} at={76} />
      <Tap {...P(152, 649, 154)} at={88} />
      <Wipe at={2} out={66} style={{ left: 120, top: 270 }}><Label size={32}>New cargo every Wednesday</Label></Wipe>
      <Wipe at={6} out={66} style={{ left: 120, top: 352 }}><Label size={32}><span style={{ color: C.coral }}>12 noon</span></Label></Wipe>
      <Stamp at={34} out={66} style={{ left: 120, top: 880 }}><Big n="TTD 350" sub="Heavyweight tee" /></Stamp>
      <Box x={10 * K} y={(505 - 150) * K} w={260 * K} h={62 * K} at={112} />
      <Stamp at={118} style={{ left: 120, top: 1160 }}><Big n="50%" sub="Deposit to start · delivery or pickup" coral /></Stamp>
    </AbsoluteFill>
  );
};

// ---------- 7. CLOSE: tagline + one CTA
const Close: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Stamp at={0} style={{ left: 0, width: W, top: 300, display: 'flex', justifyContent: 'center' }}><Img src={staticFile('img/logo-mark-white.svg')} style={{ width: 150 }} /></Stamp>
      <Wipe at={2} style={{ left: 120, top: 520 }}><Hook size={74}>Faith rewards</Hook></Wipe>
      <Wipe at={6} style={{ left: 120, top: 604 }}><Hook size={74}>the <Pirate>Brave.</Pirate></Hook></Wipe>
      <Stamp at={22} style={{ left: 120, top: 830 }}>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 34, letterSpacing: '0.1em', color: C.g2 }}>COMMENT</div>
        <div style={{ fontFamily: UI, fontWeight: 900, fontSize: 120, lineHeight: 1, color: C.white, borderBottom: `8px solid ${C.coral}`, paddingBottom: 6, marginTop: 6 }}>CARGO</div>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 34, letterSpacing: '0.1em', color: C.white, marginTop: 22 }}>AND I'LL SEND THE LINK</div>
      </Stamp>
      <Stamp at={32} style={{ left: 120, top: 1290 }}><div style={{ fontFamily: UI, fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: C.g2 }}>SMUGPARA.COM</div></Stamp>
      <AbsoluteFill style={{ opacity: lerp(f, [S.close - 4, S.close], [1, 1]) }} />
    </AbsoluteFill>
  );
};

/** Last beat: the solo tee halftones back in, ending on frame 1's exact composition. */
const LoopOut: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: C.black }}><SoloArt amount={1} reveal={lerp(f, [0, S.loop - 1], [0, 1], EXPO)} scale={1} /></AbsoluteFill>;
};

/** The body after the hook, shared by the master and alt-hook cuts. */
export const bodyScenes = () => {
  const list: [string, number, React.ReactNode][] = [
    ['char', S.char, <CharPage />],
    ['crew', S.crew, <Crew />],
    ['share', S.share, <Share />],
    ['dis1', S.dis, <Dissolve src={TEAM} fit="cover" scale={1.12} oy={120} />],
    ['design', S.design, <Design />],
    ['dis2', S.dis, <Dissolve src={DS + '08_tee-black.png'} top={120} />],
    ['drop', S.drop, <Drop />],
    ['dis3', S.dis, <Dissolve src={PR + '08_trust.png'} top={150} />],
    ['close', S.close, <Close />],
    ['loop', S.loop, <LoopOut />],
  ];
  return list;
};
export const bodyLength = () => bodyScenes().reduce((a, [, d]) => a + d, 0);

export const Timeline: React.FC<{ scenes: [string, number, React.ReactNode][] }> = ({ scenes }) => {
  useFontsReady();
  let at = 0;
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Fonts />
      {scenes.map(([k, d, node]) => { const s = <Sequence key={k} from={at} durationInFrames={d}>{node}</Sequence>; at += d; return s; })}
      <Grain />
    </AbsoluteFill>
  );
};

export const masterScenes = (): [string, number, React.ReactNode][] => [['hook', S.hook, <HookA />], ...bodyScenes()];
export const Master: React.FC = () => <Timeline scenes={masterScenes()} />;

// ---------- ALT HOOK B: "The manifest" (first 3 s), then the same body
const HookB: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <SoloArt amount={lerp(f, [30, 70], [1, 0.15])} scale={lerp(f, [0, 90], [1.04, 1.12], Easing.linear)} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,10,10,.92) 0%, rgba(10,10,10,.6) 40%, rgba(10,10,10,0) 62%)' }} />
      <div style={{ position: 'absolute', left: 120, top: 270, right: 120, fontFamily: UI, color: C.white, textTransform: 'uppercase' }}>
        <Type at={0} cps={40} text="Ratty Gang Shipping · Cargo 04" style={{ fontWeight: 800, fontSize: 32, letterSpacing: '0.12em', color: C.g3, borderBottom: `3px solid ${C.g2}`, paddingBottom: 14 }} />
        <Type at={10} cps={30} text="Item 01 /" style={{ fontWeight: 800, fontSize: 34, letterSpacing: '0.1em', color: C.coral, marginTop: 24 }} />
        <Type at={16} cps={22} text="You, drawn." style={{ fontWeight: 900, fontSize: 80, marginTop: 6 }} />
        <Type at={40} cps={30} text="On a heavyweight tee." style={{ fontWeight: 800, fontSize: 36, letterSpacing: '0.08em', marginTop: 10, color: C.g3 }} />
      </div>
      <Stamp at={60} style={{ left: 640, top: 760 }}>
        <div style={{ border: `6px solid ${C.coral}`, color: C.coral, fontFamily: UI, fontWeight: 900, fontSize: 40, letterSpacing: '0.12em', padding: '10px 18px', transform: 'rotate(-6deg)' }}>CLEARED</div>
      </Stamp>
    </AbsoluteFill>
  );
};
// ---------- ALT HOOK C: "Who's in your collage?" (crew question first)
const HookC: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Halftone src={TEAM} fit="cover" cell={18} amount={lerp(f, [0, 36], [1, 0])} scale={lerp(f, [0, 90], [1.0, 1.14], Easing.linear)} oy={120} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,10,10,.8) 0%, rgba(10,10,10,0) 36%)' }} />
      <Wipe at={1} style={{ left: 120, top: 270 }}><Hook>Who's in your</Hook></Wipe>
      <Wipe at={4} style={{ left: 120, top: 360 }}><Hook><Pirate>crew</Pirate> collage?</Hook></Wipe>
    </AbsoluteFill>
  );
};
export const AltB: React.FC = () => <Timeline scenes={[['hookB', 90, <HookB />], ...bodyScenes()]} />;
export const AltC: React.FC = () => <Timeline scenes={[['hookC', 90, <HookC />], ...bodyScenes()]} />;

// ---------- CUTDOWN (9-12 s): the character tee feature alone
const MiniClose: React.FC = () => (
  <AbsoluteFill style={{ background: C.black }}>
    <Wipe at={0} style={{ left: 120, top: 520 }}><Hook size={70}>Put yourself</Hook></Wipe>
    <Wipe at={4} style={{ left: 120, top: 600 }}><Hook size={70}>in the world.</Hook></Wipe>
    <Stamp at={14} style={{ left: 120, top: 800 }}>
      <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 34, letterSpacing: '0.1em', color: C.g2 }}>COMMENT</div>
      <div style={{ fontFamily: UI, fontWeight: 900, fontSize: 120, lineHeight: 1, color: C.white, borderBottom: `8px solid ${C.coral}`, paddingBottom: 6, marginTop: 6 }}>CARGO</div>
    </Stamp>
    <Stamp at={22} style={{ left: 120, top: 1160 }}><div style={{ fontFamily: UI, fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: C.g2 }}>SMUGPARA.COM</div></Stamp>
  </AbsoluteFill>
);
export const cutScenes = (): [string, number, React.ReactNode][] => [['hook', S.hook, <HookA />], ['char', S.char, <CharPage />], ['crew', S.crew, <Crew />], ['share', S.share, <Share />], ['mini', 26, <MiniClose />], ['loop', S.loop, <LoopOut />]];
export const Cutdown: React.FC = () => <Timeline scenes={cutScenes()} />;

// ---------- COVER (1080x1920 still)
export const Cover: React.FC = () => {
  useFontsReady();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Fonts />
      <Halftone src={SOLO} fit="cover" cell={22} amount={0.35} scale={1.06} oy={140} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,10,10,.85) 0%, rgba(10,10,10,.2) 40%, rgba(10,10,10,0) 60%)' }} />
      <div style={{ position: 'absolute', left: 120, top: 300 }}><Hook size={96}>One photo.</Hook></div>
      <div style={{ position: 'absolute', left: 120, top: 410 }}><Hook size={96}>You, <Pirate>drawn</Pirate></Hook></div>
      <div style={{ position: 'absolute', left: 120, top: 530 }}><Hook size={96}>on a tee.</Hook></div>
      <Grain />
    </AbsoluteFill>
  );
};
