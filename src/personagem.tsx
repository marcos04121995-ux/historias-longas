// Personagem estilizado (silhueta com cor de destaque, olhos que piscam, boca que mexe ao falar).
import React from 'react';
import {CHAO} from './cenarios';

export type Visual = {cor?: string; pele?: string; cabelo?: 'curto' | 'longo' | 'careca' | 'coque' | 'chapeu' | 'capuz'; corCabelo?: string; tipo?: 'adulto' | 'crianca' | 'idoso'; altura?: number; nome?: string};

/* estilo "sombra": boneco preto sem rosto, olhos brancos grandes, capuz/roupa com cor de destaque */
const Sombra: React.FC<{v: Visual & {estilo?: string; laco?: string}; x: number; t: number; falando: boolean; olhar: number; seed: number; expr?: string}> = ({v, x, t, falando, olhar, seed, expr}) => {
  const esc = (v.altura ?? 1) * (v.tipo === 'crianca' ? 0.7 : 1);
  const cor = v.cor || '#3d7bff';
  const resp = Math.sin(t * 2 + seed) * 3;
  const pulo = falando ? Math.abs(Math.sin(t * 8)) * 6 : 0;
  const piscar = (t * 0.7 + seed * 0.37) % 4 < 0.12;
  const pret = '#0d0d12';
  const bal = falando ? Math.sin(t * 5) * 0.12 : 0;
  const olhoH = expr === 'feliz' ? 8 : expr === 'susto' ? 30 : 24;
  return (
    <g transform={`translate(${x},${CHAO + 10}) scale(${esc * olhar},${esc}) translate(0,${-pulo})`}>
      <ellipse cx={0} cy={0} rx={80} ry={14} fill="#000" opacity={0.3} />
      <path d="M-22,-150 L-30,0 M22,-150 L30,0" stroke={pret} strokeWidth={22} strokeLinecap="round" />
      <path d={`M-60,${-150} Q-66,${-320 + resp} 0,${-330 + resp} Q66,${-320 + resp} 60,${-150} Z`} fill={pret} stroke={cor} strokeWidth={v.cabelo === 'capuz' ? 7 : 0} />
      <g transform={`rotate(${bal * 60} -50 ${-300 + resp})`}><path d={`M-50,${-300 + resp} Q-90,${-230} -70,${-165}`} stroke={pret} strokeWidth={22} strokeLinecap="round" fill="none" /></g>
      <path d={`M50,${-300 + resp} Q${falando ? 110 : 90},${falando ? -270 + Math.sin(t * 4) * 18 : -230} ${falando ? 100 : 70},${falando ? -215 : -165}`} stroke={pret} strokeWidth={22} strokeLinecap="round" fill="none" />
      <g transform={`translate(0,${-405 + resp})`}>
        {v.cabelo === 'capuz' && <path d="M-92,20 Q-96,-112 0,-114 Q96,-112 92,20 Q60,70 0,72 Q-60,70 -92,20 Z" fill={pret} stroke={cor} strokeWidth={8} />}
        {v.cabelo === 'longo' && <path d="M-80,-10 Q-92,110 -40,120 L40,120 Q92,110 80,-10 Z" fill={v.corCabelo || pret} />}
        <circle r={78} fill={pret} />
        {v.cabelo === 'curto' && v.corCabelo && <path d="M-80,-6 Q-86,-96 0,-92 Q86,-96 80,-6 Q60,-58 20,-52 L0,-36 L-14,-54 Q-60,-58 -80,-6 Z" fill={v.corCabelo} />}
        {v.cabelo === 'careca' && v.corCabelo && <ellipse cx={0} cy={-52} rx={52} ry={22} fill={v.corCabelo} opacity={0.85} />}
        {v.cabelo === 'coque' && <circle cx={0} cy={-80} r={28} fill={v.corCabelo || pret} />}
        {v.laco && <path d="M30,-70 l30,-22 l4,30 Z M30,-70 l-6,-34 l-22,24 Z" fill={v.laco} />}
        {v.cabelo === 'chapeu' && <g fill={cor}><rect x={-100} y={-62} width={200} height={14} rx={6} /><rect x={-62} y={-120} width={124} height={62} rx={10} /></g>}
        {piscar ? <g stroke="#fff" strokeWidth={6} strokeLinecap="round"><line x1={-40} y1={0} x2={-14} y2={0} /><line x1={14} y1={0} x2={40} y2={0} /></g>
          : <g fill="#fff"><ellipse cx={-27} cy={0} rx={15} ry={olhoH} /><ellipse cx={27} cy={0} rx={15} ry={olhoH} /></g>}
        {expr === 'vergonha' && <g fill="#ff5a7a" opacity={0.75}><ellipse cx={-48} cy={30} rx={16} ry={8} /><ellipse cx={48} cy={30} rx={16} ry={8} /></g>}
        {expr === 'suor' && <path d="M62,-40 q10,18 0,26 q-10,-8 0,-26 Z" fill="#8fd3ff" />}
        {falando && <ellipse cx={0} cy={40} rx={12} ry={3 + Math.abs(Math.sin(t * 14 + seed)) * 7} fill="#fff" opacity={0.85} />}
      </g>
    </g>
  );
};

export const Personagem: React.FC<{v: Visual & {estilo?: string}; x: number; t: number; falando: boolean; olhar?: number; escuro: boolean; seed: number; estilo?: string; expr?: string}> = ({v, x, t, falando, olhar = 1, escuro, seed, estilo, expr}) => {
  if ((v.estilo || estilo) === 'sombra') return <Sombra v={v} x={x} t={t} falando={falando} olhar={olhar} seed={seed} expr={expr} />;
  const esc = (v.altura ?? 1) * (v.tipo === 'crianca' ? 0.68 : v.tipo === 'idoso' ? 0.95 : 1);
  const cor = v.cor || '#5c7cfa';
  const pele = v.pele || '#c98d6b';
  const cab = v.corCabelo || '#2a1e18';
  const resp = Math.sin(t * 2 + seed) * 3;
  const pulo = falando ? Math.abs(Math.sin(t * 9)) * 4 : 0;
  const piscar = (t * 0.7 + seed * 0.37) % 4 < 0.12;
  const boca = falando ? 4 + Math.abs(Math.sin(t * 14 + seed)) * 9 : 2;
  const curvo = v.tipo === 'idoso' ? 8 : 0;
  return (
    <g transform={`translate(${x},${CHAO + 10}) scale(${esc * olhar},${esc}) translate(0,${-pulo})`}>
      <ellipse cx={0} cy={0} rx={95} ry={16} fill="#000" opacity={0.3} />
      {/* pernas */}
      <rect x={-38} y={-170} width={30} height={170} rx={12} fill="#26262e" />
      <rect x={8} y={-170} width={30} height={170} rx={12} fill="#26262e" />
      {/* corpo */}
      <path d={`M-70,${-160} Q-78,${-330 + resp} ${-10 + curvo},${-360 + resp} L${10 + curvo},${-360 + resp} Q78,${-330 + resp} 70,${-160} Z`} fill={cor} />
      <path d={`M-70,${-160} Q-78,${-330 + resp} ${-10 + curvo},${-360 + resp} L${-10 + curvo},${-160} Z`} fill="#000" opacity={0.15} />
      {/* bracos */}
      <path d={`M-62,${-320 + resp} Q-100,${-240} -78,${-170}`} stroke={cor} strokeWidth={30} strokeLinecap="round" fill="none" />
      <path d={`M62,${-320 + resp} Q${falando ? 120 : 100},${falando ? -270 + Math.sin(t * 4) * 15 : -240} ${falando ? 105 : 78},${falando ? -210 : -170}`} stroke={cor} strokeWidth={30} strokeLinecap="round" fill="none" />
      <circle cx={-78} cy={-168} r={16} fill={pele} />
      <circle cx={falando ? 105 : 78} cy={falando ? -208 : -168} r={16} fill={pele} />
      {/* pescoco e cabeca */}
      <rect x={-14 + curvo} y={-385 + resp} width={28} height={34} fill={pele} />
      <g transform={`translate(${curvo},${-450 + resp})`}>
        {v.cabelo === 'longo' && <path d="M-72,-20 Q-80,90 -50,110 L50,110 Q80,90 72,-20 Z" fill={cab} />}
        {v.cabelo === 'capuz' && <path d="M-88,10 Q-90,-110 0,-112 Q90,-110 88,10 L80,110 L-80,110 Z" fill={cor} />}
        <ellipse cx={0} cy={0} rx={64} ry={72} fill={pele} />
        {v.cabelo !== 'careca' && v.cabelo !== 'capuz' && v.cabelo !== 'chapeu' && <path d="M-66,-8 Q-70,-86 0,-80 Q70,-86 66,-8 Q50,-50 0,-50 Q-50,-50 -66,-8 Z" fill={cab} />}
        {v.cabelo === 'coque' && <circle cx={0} cy={-88} r={26} fill={cab} />}
        {v.cabelo === 'chapeu' && <g fill="#1d1d24"><rect x={-90} y={-46} width={180} height={14} rx={6} /><rect x={-56} y={-110} width={112} height={70} rx={10} /></g>}
        {v.tipo === 'idoso' && v.cabelo !== 'chapeu' && <path d="M-66,-8 Q-70,-60 -40,-62 L-40,-30 Z M66,-8 Q70,-60 40,-62 L40,-30 Z" fill="#d8d8d8" />}
        {/* olhos */}
        {piscar ? <g stroke="#1a1a1a" strokeWidth={5}><line x1={-32} y1={4} x2={-12} y2={4} /><line x1={12} y1={4} x2={32} y2={4} /></g>
          : <g><ellipse cx={-22} cy={2} rx={9} ry={12} fill="#1a1a1a" /><ellipse cx={22} cy={2} rx={9} ry={12} fill="#1a1a1a" /><circle cx={-19} cy={-3} r={3} fill="#fff" /><circle cx={25} cy={-3} r={3} fill="#fff" /></g>}
        {escuro && <g><ellipse cx={-22} cy={2} rx={14} ry={16} fill="#fff" opacity={0.08} /><ellipse cx={22} cy={2} rx={14} ry={16} fill="#fff" opacity={0.08} /></g>}
        <ellipse cx={0} cy={38} rx={14} ry={boca / 2} fill="#5a2a2a" />
        <ellipse cx={-40} cy={26} rx={10} ry={6} fill="#e57373" opacity={0.25} />
        <ellipse cx={40} cy={26} rx={10} ry={6} fill="#e57373" opacity={0.25} />
      </g>
      {escuro && <path d={`M70,${-160} Q78,${-330 + resp} ${10 + curvo},${-360 + resp}`} stroke="#9ab8ff" strokeOpacity={0.35} strokeWidth={6} fill="none" />}
    </g>
  );
};
