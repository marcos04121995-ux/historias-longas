// Video 16:9 da historia: cenas, personagens, efeitos, legenda, cartoes de capitulo e final.
import React from 'react';
import {AbsoluteFill, Audio, Freeze, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CHAO, Cenario, H, W, escuro, rnd} from './cenarios';
import {Personagem} from './personagem';

const FONTE = "'Segoe UI', 'DejaVu Sans', 'Liberation Sans', Arial, sans-serif";
const SERIFA = "Georgia, 'DejaVu Serif', 'Liberation Serif', serif";
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };

const FILTRO: Record<string, string> = {
  noir: 'grayscale(1) contrast(1.15)', sepia: 'sepia(0.75) saturate(0.9)', lembranca: 'sepia(0.5) blur(0.6px) brightness(1.05)',
  frio: 'hue-rotate(-12deg) saturate(0.85) brightness(0.95)', quente: 'saturate(1.2) hue-rotate(8deg)', sonho: 'saturate(1.3) hue-rotate(25deg) brightness(1.05)',
};

const Efeitos: React.FC<{lista: string[]; t: number; seed: number}> = ({lista, t, seed}) => {
  const r = rnd(seed + 99);
  const tem = (e: string) => lista.includes(e);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      {tem('neblina') && Array.from({length: 6}, (_, i) => <ellipse key={i} cx={((r() * W + t * (15 + i * 6)) % (W + 1200)) - 600} cy={CHAO - 80 + r() * 160} rx={600} ry={90} fill="#dfe6f0" opacity={0.12} />)}
      {tem('chuva') && Array.from({length: 160}, (_, i) => { const x0 = r() * (W + 300); const v = 1400 + r() * 600; const y = ((r() * H + t * v) % (H + 100)) - 50; const x = x0 - (y * 0.18); return <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 34} stroke="#c8d6ff" strokeOpacity={0.35} strokeWidth={2} />; })}
      {tem('neve') && Array.from({length: 120}, (_, i) => { const x0 = r() * W; const v = 40 + r() * 70; const y = ((r() * H + t * v) % (H + 40)) - 20; return <circle key={i} cx={x0 + Math.sin(t + i) * 20} cy={y} r={2 + r() * 4} fill="#fff" opacity={0.8} />; })}
      {tem('vagalumes') && Array.from({length: 30}, (_, i) => { const bx = r() * W, by = 450 + r() * 450; return <circle key={i} cx={bx + Math.sin(t * 0.7 + i) * 40} cy={by + Math.cos(t * 0.5 + i * 2) * 30} r={4} fill="#f4ff9a" opacity={0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i))} />; })}
      {tem('poeira') && Array.from({length: 50}, (_, i) => { const bx = r() * W, by = r() * H; return <circle key={i} cx={(bx + t * 12) % W} cy={by + Math.sin(t + i) * 20} r={1.5 + r() * 2} fill="#fff5d6" opacity={0.25} />; })}
      {tem('folhas') && Array.from({length: 24}, (_, i) => { const x = ((r() * W + t * (60 + r() * 60)) % (W + 100)) - 50; const y = ((r() * H + t * (50 + r() * 40)) % (H + 100)) - 50; return <ellipse key={i} cx={x} cy={y} rx={10} ry={5} fill={['#c2622d', '#d9a441', '#8f3b1b'][i % 3]} transform={`rotate(${(t * 90 + i * 40) % 360} ${x} ${y})`} />; })}
      {tem('raio') && (t % 7 < 0.12 || (t % 7 > 0.25 && t % 7 < 0.32)) && <rect width={W} height={H} fill="#fff" opacity={0.55} />}
      {tem('fogueira') && <g transform={`translate(960,${CHAO + 20})`}>{[0, 1, 2].map((k) => <path key={k} d={`M${-60 + k * 30},0 Q${-40 + k * 30},${-110 - 30 * Math.sin(t * 9 + k)} ${k * 30 - 10},${-180 - 40 * Math.sin(t * 7 + k)} Q${k * 30 + 20},${-90} ${k * 30 + 30},0 Z`} fill={['#ff7a1a', '#ffb31a', '#ffe36b'][k]} opacity={0.9} />)}<circle r={420} fill="#ff9a3c" opacity={0.08 + 0.03 * Math.sin(t * 11)} /></g>}
      {tem('vinheta') !== false && <defs><radialGradient id="vin"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></radialGradient></defs>}
      <rect width={W} height={H} fill="url(#vin)" />
    </svg>
  );
};

const Cena: React.FC<{c: any; t: number; d: any}> = ({c, t, d}) => {
  const tl = t - c.ini, dur = c.fim - c.ini, p = clamp(tl / dur);
  const cam = c.camera || 'zoom';
  const z = cam === 'zoom' ? 1 + 0.12 * p : cam === 'afasta' ? 1.14 - 0.12 * p : cam === 'pan' ? 1.12 : 1.02;
  const dx = cam === 'pan' ? (p - 0.5) * -160 * (c.panDir ?? 1) : 0;
  const quem = d.falas.find((f: any) => t >= f.ini && t <= f.fim)?.quem;
  const tremor = cam === 'tremor' ? Math.sin(t * 40) * 6 : 0;
  return (
    <AbsoluteFill style={{filter: FILTRO[c.paleta] || 'none'}}>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${dx + tremor}px,${tremor * 0.6}px) scale(${z})`, transformOrigin: `${(c.alvo ?? 0.5) * 100}% 60%`}}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Cenario c={c} t={t} />
          {(c.personagens || []).map((pp: any, i: number) => {
            const v = d.elenco[pp.id] || {};
            const x0 = (pp.x ?? (i + 1) / ((c.personagens.length || 1) + 1)) * W;
            const x = pp.anda ? x0 + (pp.anda * W - x0) * suave(tl / Math.max(1, dur * 0.6)) : x0;
            return <Personagem key={pp.id + i} v={v} x={x} t={t} falando={quem === pp.id} olhar={pp.olha === 'esquerda' ? -1 : 1} escuro={escuro(c.hora || 'noite')} seed={i * 3 + (c.seed || 1)} estilo={d.estilo} expr={pp.expr} />;
          })}
        </svg>
      </div>
      <Efeitos lista={c.efeitos || []} t={t} seed={c.seed || 1} />
      <AbsoluteFill style={{background: '#000', opacity: 1 - suave(tl / 0.5)}} />
    </AbsoluteFill>
  );
};

const Legenda: React.FC<{d: any; t: number}> = ({d, t}) => {
  const f = d.falas.find((x: any) => t >= x.ini - 0.05 && t <= x.fim + 0.25);
  if (!f) return null;
  const ch = f.blocos.find((b: any) => t >= b.ini - 0.05 && t < b.fim + 0.25) || f.blocos.at(-1);
  if (!ch) return null;
  const el = d.elenco[f.quem] || {};
  const narr = el.tipo === 'narrador';
  return (
    <div style={{position: 'absolute', left: 160, right: 160, bottom: 70, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
      {!narr && el.nome && <div style={{fontFamily: FONTE, fontWeight: 800, fontSize: 28, color: el.cor || '#ffd54f', letterSpacing: 2, textShadow: '0 2px 6px #000'}}>{el.nome.toUpperCase()}</div>}
      <div style={{fontFamily: FONTE, fontSize: 50, lineHeight: 1.25, fontWeight: 700, color: '#fff', textAlign: 'center', fontStyle: narr ? 'italic' : 'normal', background: 'rgba(0,0,0,0.45)', padding: '10px 28px', borderRadius: 14, textShadow: '0 3px 8px #000'}}>{ch.texto}</div>
    </div>
  );
};

const CartaoCapitulo: React.FC<{d: any; t: number}> = ({d, t}) => {
  const c = d.capitulos.find((x: any) => t >= x.ini && t < x.ini + x.cartao);
  if (!c) return null;
  const tl = t - c.ini;
  const a = suave(tl / 0.4) * (1 - suave((tl - c.cartao + 0.5) / 0.5));
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.75 * a})`, justifyContent: 'center', alignItems: 'center', opacity: a}}>
      <div style={{fontFamily: FONTE, fontSize: 34, letterSpacing: 12, color: '#ffd54f', fontWeight: 700}}>CAPÍTULO {c.n}</div>
      <div style={{fontFamily: SERIFA, fontSize: 96, color: '#fff', marginTop: 18, textAlign: 'center', maxWidth: 1500, transform: `translateY(${(1 - suave(tl / 0.8)) * 20}px)`}}>{c.titulo}</div>
    </AbsoluteFill>
  );
};

const Abertura: React.FC<{d: any; t: number}> = ({d, t}) => {
  if (t > 6) return null;
  const a = suave((t - 0.3) / 0.6) * (1 - suave((t - 5) / 1));
  return (
    <div style={{position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center', opacity: a}}>
      <div style={{fontFamily: SERIFA, fontSize: 84, color: '#fff', textShadow: '0 4px 20px #000', padding: '0 150px'}}>{d.tituloTela || d.titulo}</div>
    </div>
  );
};

const Final: React.FC<{d: any; t: number}> = ({d, t}) => {
  if (!d.final || t < d.final.ini) return null;
  const tl = t - d.final.ini;
  const a = suave(tl / 0.8);
  const pulso = 1 + 0.04 * Math.sin(tl * 5);
  return (
    <AbsoluteFill style={{background: `rgba(5,6,15,${0.82 * a})`, justifyContent: 'center', alignItems: 'center', opacity: a, gap: 30}}>
      <div style={{fontFamily: SERIFA, fontSize: 80, color: '#fff', textAlign: 'center', maxWidth: 1500}}>{d.final.texto}</div>
      {d.final.sub && <div style={{fontFamily: FONTE, fontSize: 40, color: '#cfd8ff'}}>{d.final.sub}</div>}
      <div style={{marginTop: 30, fontFamily: FONTE, fontWeight: 800, fontSize: 44, color: '#fff', background: '#e53935', padding: '18px 46px', borderRadius: 12, transform: `scale(${pulso})`}}>INSCREVA-SE ▸</div>
    </AbsoluteFill>
  );
};

const Quadro: React.FC<{d: any; t: number; legenda?: boolean}> = ({d, t, legenda = true}) => {
  const c = d.cenas.find((x: any) => t >= x.ini && t < x.fim) || d.cenas.at(-1);
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {c && <Cena c={c} t={t} d={d} />}
      <Abertura d={d} t={t} />
      {legenda && <Legenda d={d} t={t} />}
      <CartaoCapitulo d={d} t={t} />
      <Final d={d} t={t} />
    </AbsoluteFill>
  );
};

export const Historia: React.FC<{d: any}> = ({d}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill>
      <Quadro d={d} t={f / fps} />
      {d.audio && <Audio src={staticFile(d.audio)} />}
    </AbsoluteFill>
  );
};

/* miniatura do YouTube 1280x720 */
export const Thumb: React.FC<{d: any}> = ({d}) => {
  const th = d.thumb || {};
  const c = d.cenas[th.cena ?? 0] || d.cenas[0];
  const t = c ? c.ini + (c.fim - c.ini) * 0.6 : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', width: W, height: H, transform: `scale(${1280 / W})`, transformOrigin: '0 0'}}>
        {c && <Cena c={{...c, ini: t - 5}} t={t} d={{...d, falas: []}} />}
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0) 80%)'}} />
      <div style={{position: 'absolute', left: 60, top: 0, bottom: 0, width: 760, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontFamily: FONTE, fontWeight: 900, fontSize: 104, lineHeight: 1.02, color: '#fff', textTransform: 'uppercase', textShadow: '0 6px 0 #000'}}>{th.texto || d.tituloTela || d.titulo}</div>
        {th.destaque && <div style={{marginTop: 22, alignSelf: 'flex-start', fontFamily: FONTE, fontWeight: 900, fontSize: 52, color: '#111', background: '#ffd54f', padding: '6px 20px', borderRadius: 8}}>{th.destaque}</div>}
      </div>
    </AbsoluteFill>
  );
};

/* folha de conferencia: 9 momentos do video num quadro so */
export const Folha: React.FC<{d: any}> = ({d}) => {
  const fps = 24;
  const DUR = d.DUR || 10;
  const pts = Array.from({length: 9}, (_, i) => (DUR * (i + 0.5)) / 9);
  return (
    <AbsoluteFill style={{background: '#111', display: 'flex', flexWrap: 'wrap'}}>
      {pts.map((t, i) => (
        <div key={i} style={{width: W / 3, height: H / 3, position: 'relative', overflow: 'hidden', border: '2px solid #111'}}>
          <div style={{position: 'absolute', width: W, height: H, transform: 'scale(0.3333)', transformOrigin: '0 0'}}>
            <Freeze frame={Math.round(t * fps)}><Quadro d={d} t={t} /></Freeze>
          </div>
          <div style={{position: 'absolute', left: 8, top: 6, fontFamily: FONTE, fontSize: 22, color: '#ffd54f', background: '#000a', padding: '2px 8px'}}>{`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
