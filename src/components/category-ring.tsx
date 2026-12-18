import { useId, type CSSProperties } from 'react';
import CategoryIcon from './category-icon';
import s from './category-insights.module.css';

export type Segment = {
  key: string; name: string; icon: string; tone: string; start: number; end: number;
  amountLabel: string; shareLabel: string; count: number;
};

export function segmentStyle(segment: Pick<Segment, 'tone'>): CSSProperties {
  return { '--tone': `var(--category-${segment.tone})` } as CSSProperties;
}

const center = 130, outer = 116, inner = 77;
const angle = (turns: number) => (turns - .25) * Math.PI * 2;
function point(radius: number, turns: number) {
  const a = angle(turns);
  return [center + radius * Math.cos(a), center + radius * Math.sin(a)].map(value => Number(value.toFixed(4)));
}

// Each edge sits inside its own share. Shrink both gap and corners for narrow slices.
function sector(start: number, end: number) {
  const span = end - start;
  const gap = Math.min(.003, span * .09);
  const corner = Math.min(4, span * 70);
  const bend = corner / (2 * Math.PI * inner);
  const a = start + gap, b = end - gap;
  const large = b - a - 2 * bend > .5 ? 1 : 0;
  return [
    `M ${point(outer, a + bend)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${point(outer, b - bend)}`,
    `Q ${point(outer, b)} ${point(outer - corner, b)}`,
    `L ${point(inner + corner, b)}`,
    `Q ${point(inner, b)} ${point(inner, b - bend)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${point(inner, a + bend)}`,
    `Q ${point(inner, a)} ${point(inner + corner, a)}`,
    `L ${point(outer - corner, a)}`,
    `Q ${point(outer, a)} ${point(outer, a + bend)} Z`,
  ].join(' ');
}

export default function CategoryRing({ groups, total, count, active, preview, inspect }: {
  groups: Segment[]; total: string; count: number; active?: Segment;
  preview: (key: string | null) => void; inspect: (key: string | null) => void;
}) {
  const uid = useId();
  const value = active?.amountLabel ?? total;
  return <div className={s.stage}>
    <div className={s.ring}>
      <svg viewBox="0 0 260 260" className={s.plot} aria-hidden="true" onPointerLeave={() => preview(null)}
        onPointerMove={event => { if (active && event.target === event.currentTarget) preview(null); }}>
        <defs>
          <mask id={uid + '-reveal'}>
            <circle className={s.sweep} cx={center} cy={center} r="96" fill="none" stroke="white"
              strokeWidth="72" transform="rotate(-90 130 130)" pathLength="100" />
          </mask>
        </defs>
        <circle cx={center} cy={center} r="127" className={s.orbit} />
        <g mask={`url(#${uid}-reveal)`}>
          {groups.map((group, index) => {
            const mid = (group.start + group.end) / 2;
            const [x, y] = point((outer + inner) / 2, mid);
            const id = uid + '-color-' + index;
            const focused = active?.key === group.key;
            return <g key={group.key} className={s.segment} style={segmentStyle(group)}
              data-active={focused} data-dim={active && !focused}
              onPointerEnter={event => { if (event.pointerType !== 'touch') preview(group.key); }}
              onClick={() => inspect(group.key)}>
              <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="var(--light)" />
                <stop offset="1" stopColor="var(--paint)" />
              </linearGradient>
              {groups.length === 1
                ? <circle cx={center} cy={center} r={(inner + outer) / 2} fill="none" stroke={`url(#${id})`} strokeWidth={outer - inner} />
                : <path d={sector(group.start, group.end)} fill={`url(#${id})`} />}
              {group.end - group.start >= .064 && <g transform={`translate(${x} ${y})`} className={s.medallion}>
                <circle r="14" />
                <svg x="-9" y="-9" width="18" height="18"><CategoryIcon id={group.icon} /></svg>
              </g>}
            </g>;
          })}
        </g>
      </svg>
      <button type="button" className={s.hub} aria-haspopup="dialog"
        aria-label={`Ver todos los movimientos del período, ${total}`} onClick={() => inspect(null)}>
        <span key={active?.key ?? 'total'} className={s.readout} data-preview={!!active}>
          <span>{active?.name ?? 'Total'}</span>
          <strong data-size={value.length > 16 ? 'small' : value.length > 11 ? 'medium' : 'large'}>{value}</strong>
          <small>{active ? active.shareLabel : count + (count === 1 ? ' movimiento' : ' movimientos')}</small>
        </span>
      </button>
    </div>
  </div>;
}
