// Cenarios desenhados em codigo (SVG 1920x1080), sem imagens externas.
import React from 'react';

export const W = 1920, H = 1080, CHAO = 860;

export const rnd = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

type Hora = 'dia' | 'tarde' | 'noite' | 'madrugada';
const CEU: Record<Hora, [string, string, string]> = {
  dia: ['#5f9fdc', '#a9d2f0', '#e8f4fb'],
  tarde: ['#4b2e63', '#e0785a', '#f8c77e'],
  noite: ['#060a1f', '#141b45', '#2c3470'],
  madrugada: ['#151633', '#3a3466', '#7a5d86'],
};
// cor das silhuetas do cenario por hora (perto, meio, longe)
const TOM: Record<Hora, [string, string, string]> = {
  dia: ['#3f5f4a', '#6f8f7a', '#9fb7b8'],
  tarde: ['#2a1b33', '#54334f', '#8a5468'],
  noite: ['#05070f', '#0d1229', '#1a2248'],
  madrugada: ['#0d0d1f', '#22203f', '#3d3660'],
};
export const escuro = (h: Hora) => h === 'noite' || h === 'madrugada';

const Ceu: React.FC<{h: Hora; t: number; seed: number}> = ({h, t, seed}) => {
  const r = rnd(seed + 7);
  const [a, b, c] = CEU[h];
  const estrelas = escuro(h) ? Array.from({length: 90}, () => [r() * W, r() * 600, r() * 2 + 0.6, r() * 6]) : [];
  return (
    <g>
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="0.6" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
        <radialGradient id="astro"><stop offset="0" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#ceu)" />
      {estrelas.map(([x, y, s, f], i) => <circle key={i} cx={x} cy={y} r={s} fill="#fff" opacity={0.4 + 0.4 * Math.sin(t * 1.5 + f)} />)}
      {escuro(h) ? (
        <g transform={`translate(${1450 - t * 2},180)`}><circle r={160} fill="url(#astro)" opacity={0.35} /><circle r={58} fill="#f3efd8" /><circle r={12} cx={-16} cy={-10} fill="#d9d3b8" /><circle r={8} cx={18} cy={14} fill="#d9d3b8" /></g>
      ) : (
        <g transform={`translate(${h === 'tarde' ? 1300 : 1500},${h === 'tarde' ? 640 - t * 1.5 : 200})`}><circle r={260} fill="url(#astro)" opacity={0.5} /><circle r={80} fill={h === 'tarde' ? '#ffb46b' : '#fff6cf'} /></g>
      )}
      {Array.from({length: 4}, (_, i) => { const x = ((r() * W + t * (8 + i * 4)) % (W + 600)) - 300; const y = 120 + r() * 300; return <ellipse key={i} cx={x} cy={y} rx={220 + r() * 160} ry={28 + r() * 18} fill={escuro(h) ? '#8090c0' : '#ffffff'} opacity={escuro(h) ? 0.06 : 0.35} />; })}
    </g>
  );
};

const Predios: React.FC<{h: Hora; seed: number; camada: number}> = ({h, seed, camada}) => {
  const r = rnd(seed + camada * 31);
  const cor = TOM[h][2 - camada];
  const base = CHAO - 40 + camada * 40;
  const els: React.ReactNode[] = [];
  let x = -50;
  while (x < W + 50) {
    const w = 90 + r() * 140, alt = (camada === 0 ? 300 : camada === 1 ? 420 : 520) * (0.5 + r() * 0.6);
    els.push(<rect key={x} x={x} y={base - alt} width={w} height={alt + 300} fill={cor} />);
    if (r() < 0.3) els.push(<rect key={x + 'a'} x={x + w / 2 - 3} y={base - alt - 50} width={6} height={50} fill={cor} />);
    if (camada > 0) for (let yy = base - alt + 25; yy < base - 20; yy += 38) for (let xx = x + 14; xx < x + w - 20; xx += 30)
      if (r() < (escuro(h) ? 0.35 : 0.5)) els.push(<rect key={`${xx}-${yy}`} x={xx} y={yy} width={14} height={20} fill={escuro(h) ? (r() < 0.8 ? '#ffd98a' : '#8fd3ff') : '#cfe3f0'} opacity={escuro(h) ? 0.85 : 0.5} />);
    x += w + r() * 18;
  }
  return <g>{els}</g>;
};

const Pinheiros: React.FC<{h: Hora; seed: number; camada: number; denso?: number}> = ({h, seed, camada, denso = 1}) => {
  const r = rnd(seed + camada * 17);
  const cor = TOM[h][2 - camada];
  const base = CHAO - 20 + camada * 50;
  const n = Math.round((14 + camada * 6) * denso);
  return <g>{Array.from({length: n}, (_, i) => { const x = (i / n) * (W + 200) - 100 + r() * 60; const a = (180 + camada * 140) * (0.7 + r() * 0.6); const l = a * 0.32; return <path key={i} d={`M${x},${base - a} L${x + l},${base} L${x - l},${base} Z M${x - 6},${base} h12 v40 h-12 Z`} fill={cor} />; })}</g>;
};

const Colinas: React.FC<{h: Hora; seed: number}> = ({h, seed}) => {
  const r = rnd(seed + 3);
  return <g>{[0, 1, 2].map((c) => { const y = CHAO - 160 + c * 70; const amp = 60 + r() * 50; const f = 1 + r(); return <path key={c} d={`M0,${H} L0,${y} ${Array.from({length: 21}, (_, i) => `L${(i / 20) * W},${y - amp * Math.sin((i / 20) * Math.PI * f + c)}`).join(' ')} L${W},${H} Z`} fill={TOM[h][2 - c]} />; })}</g>;
};

const Montanhas: React.FC<{h: Hora; seed: number}> = ({h, seed}) => {
  const r = rnd(seed + 5);
  return <g>{[0, 1].map((c) => { const pts: string[] = []; let x = -100; while (x < W + 200) { const top = CHAO - 380 + c * 120 - r() * 200; pts.push(`L${x + 160},${top} L${x + 320},${CHAO}`); x += 260 + r() * 120; } return <g key={c}><path d={`M-100,${CHAO + 100} ${pts.join(' ')} L${W + 200},${CHAO + 100} Z`} fill={TOM[h][2 - c]} /></g>; })}</g>;
};

const Mar: React.FC<{h: Hora; t: number}> = ({h, t}) => {
  const agua = escuro(h) ? '#0b1b3a' : h === 'tarde' ? '#6b4a6e' : '#3b7bb0';
  return (
    <g>
      <rect x={0} y={CHAO - 160} width={W} height={H} fill={agua} />
      {Array.from({length: 9}, (_, k) => { const y = CHAO - 140 + k * 34; const off = (t * (20 + k * 8)) % 120; return <path key={k} d={Array.from({length: 20}, (_, i) => `${i ? 'L' : 'M'}${i * 120 - off},${y + 6 * Math.sin(i + t * 1.4 + k)}`).join(' ')} stroke="#ffffff" strokeOpacity={0.08 + k * 0.015} strokeWidth={3} fill="none" />; })}
    </g>
  );
};

const Farol: React.FC<{h: Hora; t: number}> = ({h, t}) => {
  const ang = (t * 40) % 360;
  return (
    <g>
      <path d={`M1250,${CHAO + 40} Q1380,${CHAO - 200} 1650,${CHAO - 220} L${W},${CHAO - 230} L${W},${H} L1200,${H} Z`} fill={TOM[h][0]} />
      <path d={`M1560,${CHAO - 220} L1580,${CHAO - 560} L1640,${CHAO - 560} L1660,${CHAO - 220} Z`} fill="#e9e4da" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${1563 + i * 5},${CHAO - 260 - i * 100} L${1657 - i * 5},${CHAO - 260 - i * 100} L${1655 - i * 5},${CHAO - 300 - i * 100} L${1565 + i * 5},${CHAO - 300 - i * 100} Z`} fill="#b8433a" />)}
      <rect x={1575} y={CHAO - 620} width={70} height={60} fill={escuro(h) ? '#ffe9a0' : '#cfd8dc'} />
      <path d={`M1560,${CHAO - 620} L1610,${CHAO - 670} L1660,${CHAO - 620} Z`} fill="#333" />
      {escuro(h) && <path d={`M1610,${CHAO - 590} L${1610 + 1400 * Math.cos((ang * Math.PI) / 180)},${CHAO - 590 - 160} L${1610 + 1400 * Math.cos((ang * Math.PI) / 180)},${CHAO - 590 + 160} Z`} fill="#fff3c0" opacity={0.18 * Math.abs(Math.cos((ang * Math.PI) / 180))} />}
    </g>
  );
};

const Estrada: React.FC<{h: Hora; t: number}> = ({h, t}) => (
  <g>
    <rect x={0} y={CHAO - 60} width={W} height={H} fill={TOM[h][1]} />
    <path d={`M860,${CHAO - 60} L1060,${CHAO - 60} L1700,${H} L220,${H} Z`} fill="#2b2b30" />
    {Array.from({length: 8}, (_, i) => { const k = ((i + (t * 0.8) % 1) / 8); const y = CHAO - 60 + k * k * 280; const w = 4 + k * 22; return <rect key={i} x={960 - w / 2} y={y} width={w} height={6 + k * 40} fill="#e8d36a" opacity={0.8} />; })}
    {Array.from({length: 6}, (_, i) => { const k = ((i + (t * 0.4) % 1) / 6); const y = CHAO - 60 + k * k * 280; const x = 1060 + k * k * 900; return <g key={i}><rect x={x} y={y - 260 * (0.2 + k)} width={6 + 8 * k} height={260 * (0.2 + k)} fill={TOM[h][0]} />{escuro(h) && <circle cx={x} cy={y - 260 * (0.2 + k)} r={8 + 14 * k} fill="#ffd98a" opacity={0.8} />}</g>; })}
  </g>
);

const Casas: React.FC<{h: Hora; seed: number}> = ({h, seed}) => {
  const r = rnd(seed + 11);
  return <g>{Array.from({length: 7}, (_, i) => { const x = -60 + i * 300 + r() * 60; const w = 180 + r() * 60, a = 150 + r() * 70; const y = CHAO - a; const parede = ['#c98b6b', '#d9c3a0', '#8fa6b8', '#b5a3c9', '#c4c08a'][Math.floor(r() * 5)]; const luz = escuro(h) && r() < 0.7;
    return <g key={i} opacity={escuro(h) ? 0.55 : 1}><rect x={x} y={y} width={w} height={a} fill={parede} /><path d={`M${x - 20},${y} L${x + w / 2},${y - 90} L${x + w + 20},${y} Z`} fill="#6b3b32" /><rect x={x + 25} y={y + 40} width={45} height={50} fill={luz ? '#ffd98a' : '#33404d'} /><rect x={x + w - 75} y={y + a - 90} width={50} height={90} fill="#4a2f24" /></g>; })}</g>;
};

const Dunas: React.FC<{h: Hora; seed: number}> = ({h, seed}) => {
  const r = rnd(seed + 9);
  const cores = escuro(h) ? ['#2a2340', '#3a2f4f', '#4b3b5c'] : ['#c98d4f', '#ddb070', '#e9c98f'];
  return <g>{[2, 1, 0].map((c) => { const y = CHAO - 120 + (2 - c) * 80; return <path key={c} d={`M0,${H} L0,${y} Q${400 + r() * 300},${y - 120} ${960},${y - 20} T${W},${y - 40} L${W},${H} Z`} fill={cores[c]} />; })}</g>;
};

/* interiores: casa, quarto, escritorio */
const Interior: React.FC<{h: Hora; t: number; tipo: string; seed: number}> = ({h, t, tipo, seed}) => {
  const r = rnd(seed);
  const parede = tipo === 'quarto' ? '#4f5d7a' : tipo === 'escritorio' ? '#5c5a52' : tipo === 'escola' ? '#6f8a78' : tipo === 'bunker' ? '#4a4d52' : '#7a5a48';
  const luzOn = escuro(h);
  return (
    <g>
      <rect width={W} height={H} fill={parede} />
      <rect y={CHAO} width={W} height={H - CHAO} fill="#3a2a22" />
      {Array.from({length: 12}, (_, i) => <rect key={i} x={i * 170} y={CHAO} width={2} height={H - CHAO} fill="#2a1e18" />)}
      {/* janela com o ceu da hora */}
      <svg x={260} y={180} width={420} height={380} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice"><Ceu h={h} t={t} seed={seed} /><Predios h={h} seed={seed} camada={1} /></svg>
      <rect x={260} y={180} width={420} height={380} fill="none" stroke="#2a1e18" strokeWidth={18} />
      <rect x={462} y={180} width={16} height={380} fill="#2a1e18" /><rect x={260} y={362} width={420} height={16} fill="#2a1e18" />
      {/* porta */}
      <rect x={1500} y={CHAO - 470} width={220} height={470} fill="#3b2418" /><circle cx={1690} cy={CHAO - 230} r={10} fill="#d9b25b" />
      {tipo === 'quarto' && <g><rect x={820} y={CHAO - 160} width={520} height={120} fill="#c9c2b5" /><rect x={800} y={CHAO - 260} width={40} height={260} fill="#3b2418" /><rect x={820} y={CHAO - 190} width={130} height={50} rx={18} fill="#eee" /><rect x={1340} y={CHAO - 200} width={30} height={200} fill="#3b2418" /></g>}
      {tipo === 'escritorio' && <g><rect x={850} y={CHAO - 210} width={480} height={24} fill="#3b2418" /><rect x={870} y={CHAO - 186} width={20} height={186} fill="#3b2418" /><rect x={1290} y={CHAO - 186} width={20} height={186} fill="#3b2418" /><rect x={980} y={CHAO - 370} width={220} height={150} fill="#111" /><rect x={992} y={CHAO - 358} width={196} height={126} fill="#3a6ea5" opacity={0.6 + 0.1 * Math.sin(t * 3)} /></g>}
      {tipo === 'casa' && <g><rect x={860} y={CHAO - 180} width={420} height={22} fill="#3b2418" /><rect x={890} y={CHAO - 158} width={18} height={158} fill="#3b2418" /><rect x={1232} y={CHAO - 158} width={18} height={158} fill="#3b2418" /><rect x={1000} y={CHAO - 240} width={40} height={60} fill="#e9e4da" /><path d={`M100,${CHAO - 300} h120 v300 h-120 Z`} fill="#5a3a2a" />{Array.from({length: 4}, (_, i) => <rect key={i} x={110} y={CHAO - 290 + i * 72} width={100} height={8} fill="#3b2418" />)}{Array.from({length: 10}, (_, i) => <rect key={'l' + i} x={114 + (i % 5) * 19} y={CHAO - 280 + Math.floor(i / 5) * 72 + r() * 6} width={14} height={50} fill={['#a33', '#36a', '#a83', '#585'][i % 4]} />)}</g>}
      {tipo === 'escola' && <g><rect x={760} y={170} width={640} height={300} fill="#1f3b2c" stroke="#7a5a3a" strokeWidth={14} /><path d="M800,230 h200 M800,280 h320 M800,330 h160" stroke="#e8f0e8" strokeWidth={5} opacity={0.6} />{[0, 1, 2].map((i) => <g key={i}><rect x={720 + i * 300} y={CHAO - 140} width={220} height={18} fill="#a8783e" /><rect x={740 + i * 300} y={CHAO - 122} width={12} height={122} fill="#555" /><rect x={908 + i * 300} y={CHAO - 122} width={12} height={122} fill="#555" /></g>)}</g>}
      {tipo === 'bunker' && <g><rect width={W} height={H} fill="#000" opacity={0.25} />{Array.from({length: 6}, (_, i) => <rect key={i} x={0} y={i * 150} width={W} height={3} fill="#3a3c40" />)}<rect x={0} y={90} width={W} height={26} fill="#5d6066" /><rect x={0} y={130} width={W} height={14} fill="#6b5d4d" />{[0, 1, 2, 3].map((i) => <rect key={i} x={820 + i * 90} y={CHAO - 120 - (i % 2) * 70} width={80} height={60} fill="#7a6a4a" stroke="#4a3e2a" strokeWidth={4} />)}<rect x={820} y={CHAO - 60} width={170} height={60} fill="#7a6a4a" stroke="#4a3e2a" strokeWidth={4} /></g>}
      {/* luminaria */}
      <line x1={1100} y1={0} x2={1100} y2={140} stroke="#111" strokeWidth={4} />
      <path d="M1040,140 L1160,140 L1130,100 L1070,100 Z" fill="#222" />
      {luzOn && <path d={`M1050,140 L1150,140 L1500,${CHAO} L700,${CHAO} Z`} fill="#ffe2a0" opacity={0.08 + 0.01 * Math.sin(t * 7)} />}
      <rect width={W} height={H} fill="#000" opacity={luzOn ? 0.35 : 0.05} />
    </g>
  );
};

export const Cenario: React.FC<{c: any; t: number}> = ({c, t}) => {
  const h: Hora = (c.hora || 'noite') as Hora;
  const s = c.seed || 1;
  const tipo = c.cenario || 'cidade';
  if (['casa', 'quarto', 'escritorio', 'escola', 'bunker'].includes(tipo)) return <Interior h={h} t={t} tipo={tipo} seed={s} />;
  const chao = TOM[h][0];
  return (
    <g>
      <Ceu h={h} t={t} seed={s} />
      {tipo === 'cidade' && <><Predios h={h} seed={s} camada={0} /><Predios h={h} seed={s} camada={1} /><Predios h={h} seed={s} camada={2} /></>}
      {tipo === 'floresta' && <><Montanhas h={h} seed={s} /><Pinheiros h={h} seed={s} camada={0} /><Pinheiros h={h} seed={s} camada={1} /><Pinheiros h={h} seed={s} camada={2} denso={0.6} /></>}
      {tipo === 'campo' && <><Colinas h={h} seed={s} /><g fill={TOM[h][0]}><rect x={300} y={CHAO - 260} width={22} height={260} /><circle cx={311} cy={CHAO - 300} r={110} /></g></>}
      {tipo === 'montanha' && <><Montanhas h={h} seed={s} /><Pinheiros h={h} seed={s} camada={2} denso={0.5} /></>}
      {(tipo === 'mar' || tipo === 'farol' || tipo === 'ilha') && <Mar h={h} t={t} />}
      {tipo === 'ilha' && <g><path d={`M200,${H} Q600,${CHAO - 90} 1100,${CHAO - 70} Q1600,${CHAO - 60} 1900,${H} Z`} fill={escuro(h) ? '#3a3350' : '#e6cf8f'} /><g transform={`translate(1450,${CHAO - 60})`}><path d={`M0,0 Q-20,-200 ${10 + 6 * Math.sin(t)},-380`} stroke="#6b4a2a" strokeWidth={22} fill="none" />{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${10 + 6 * Math.sin(t)},-380 q${-140 + k * 70},${-40 + Math.abs(k - 2) * 20} ${-200 + k * 100},${60 + Math.abs(k - 2) * 25}`} stroke={escuro(h) ? '#1f3a2a' : '#2f8a4a'} strokeWidth={26} fill="none" strokeLinecap="round" />)}</g></g>}
      {tipo === 'farol' && <Farol h={h} t={t} />}
      {tipo === 'estrada' && <><Colinas h={h} seed={s} /><Estrada h={h} t={t} /></>}
      {tipo === 'vila' && <><Colinas h={h} seed={s} /><Casas h={h} seed={s} /></>}
      {tipo === 'deserto' && <Dunas h={h} seed={s} />}
      {!['mar', 'farol', 'estrada', 'deserto', 'ilha'].includes(tipo) && <rect x={0} y={CHAO} width={W} height={H - CHAO} fill={chao} />}
      {tipo === 'mar' && <rect x={0} y={CHAO + 40} width={W} height={H} fill={escuro(h) ? '#1c1a2a' : '#d8c08a'} />}
    </g>
  );
};

export const CENARIOS = ['cidade', 'floresta', 'campo', 'montanha', 'mar', 'farol', 'estrada', 'vila', 'deserto', 'casa', 'quarto', 'escritorio'];
