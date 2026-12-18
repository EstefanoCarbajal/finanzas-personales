import { useId } from 'react';
import SelectedAvatar from './selected-avatar';
import s from './habits-board.module.css';

export function Trophy() {
  const id = useId();
  return <svg className={s.trophy} viewBox="0 0 300 176" aria-hidden="true">
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#ef8b20" /><stop offset=".27" stopColor="#ffce47" />
        <stop offset=".42" stopColor="#ffec8a" /><stop offset=".73" stopColor="#ffce47" />
        <stop offset="1" stopColor="#f39420" />
      </linearGradient>
    </defs>
    <circle cx="150" cy="88" r="80" fill="#fff" opacity=".35" />
    <circle cx="150" cy="88" r="66" fill="#fff" opacity=".53" />
    <ellipse cx="150" cy="153" rx="78" ry="8" fill="#2a594a" opacity=".14" />
    <g fill="none" strokeLinecap="round">
      <path d="M101 44H68q4 48 55 48m76-48h33q-4 48-55 48" stroke="#e48b24" strokeWidth="12" />
      <path d="M101 41H68q4 48 55 48m76-48h33q-4 48-55 48" stroke="#ffce44" strokeWidth="9" />
      <path d="M77 49q4 22 24 29m122-29q-4 22-24 29" stroke="#fff4b4" strokeWidth="3" />
    </g>
    <path d="M138 101h24v17q0 11 21 13v9h-66v-9q21-2 21-13Z" fill={`url(#${id})`} />
    <path d="M96 33h108q-5 83-54 83T96 33" fill="#e58c27" />
    <path d="M96 25h108q-5 85-54 85T96 25" fill={`url(#${id})`} />
    <rect x="89" y="21" width="122" height="14" rx="7" fill="#ed9824" />
    <rect x="89" y="18" width="122" height="13" rx="6" fill={`url(#${id})`} />
    <path d="M98 21h87m-80 20q2 28 16 42" stroke="#fff5be" strokeWidth="4" strokeLinecap="round" fill="none" />
    <circle cx="150" cy="68" r="33" fill="#e79829" />
    <circle cx="150" cy="66" r="31" fill="#fff6bf" />
    <g transform="translate(123 39)"><SelectedAvatar width={54} height={54} /></g>
    <rect x="105" y="132" width="90" height="22" rx="7" fill="#284941" />
    <rect x="110" y="130" width="80" height="18" rx="5" fill="#396559" />
    <rect x="127" y="134" width="46" height="10" rx="3" fill={`url(#${id})`} />
    {[35, 265].map((x, i) => <g key={x} transform={`translate(${x} ${i ? 95 : 115}) rotate(${i ? 16 : -20})`}>
      <path d="m0-19 6 12 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2Z" fill="#e98e23" />
      <path d="m0-22 6 12 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2Z" fill="#ffcd46" />
      <path d="m0-15 4 9 9 1-12 4-10 9 2-8-6-5 9-1Z" fill="#fff6a0" />
    </g>)}
    <g fill="#fff">
      <path d="m35 27 4 11 11 4-11 4-4 11-4-11-11-4 11-4zm224-14 4 12 12 4-12 4-4 12-4-12-12-4 12-4zM78 97l3 9 9 3-9 3-3 9-3-9-9-3 9-3zm142 20 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
      <circle cx="12" cy="80" r="4" /><circle cx="285" cy="53" r="4" />
    </g>
    <path d="m61 17 4 7m170 80 6-4" stroke="#f28568" strokeWidth="6" strokeLinecap="round" />
    <path d="m47 71 6 4m172-59 5-7" stroke="#8d78d8" strokeWidth="6" strokeLinecap="round" />
  </svg>;
}

export function GiftIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7C-2 7 9-5 12 7Zm0 0c14 0 3-12 0 0Z" />
  </svg>;
}

export function rewardStyle(name: string) {
  const text = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/pelic|cine|serie|netflix/.test(text)) return { tone: 'coral', art: 'movie' };
  if (/cafe|tiempo|libre|relaj|descans|lectura/.test(text)) return { tone: 'violet', art: 'cup' };
  if (/viaj|escapada|paseo|excursion|playa/.test(text)) return { tone: 'blue', art: 'trip' };
  return { tone: 'pink', art: 'gift' };
}

export function RewardArt({ art }: { art: string }) {
  return <svg viewBox="0 0 160 114" aria-hidden="true" className={s.art}>
    <ellipse cx="80" cy="98" rx="54" ry="7" fill="currentColor" opacity=".18" />
    <path d="m24 23 3 8 8 3-8 3-3 8-3-8-8-3 8-3zm111 32 3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff" />
    <circle cx="122" cy="22" r="4" fill="white" />
    {art === 'movie' ? <g transform="rotate(-7 80 60)">
      <path d="M49 44q-8-16 6-18 3-13 15-8 10-17 23 0 13-4 15 12 12 2 5 16Z" fill="#ffc851" stroke="#db8829" strokeWidth="3" />
      {[58,76,95,106].map((x,i) => <circle key={x} cx={x} cy={i % 2 ? 34 : 39} r="11" fill="#fff1aa" />)}
      <path d="M46 42h68l-10 55H56Z" fill="#fff8de" />
      <path d="M46 42h12l8 55H56Zm28 0h12v55H74Zm28 0h12l-10 55H94Z" fill="#ec5f59" />
      <rect x="43" y="39" width="74" height="9" rx="4" fill="#fc8470" />
      <circle cx="80" cy="69" r="18" fill="#ffc145" /><path d="m80 55 4 9 10 1-8 7 2 10-8-5-8 5 2-10-8-7 10-1Z" fill="#fffdec" />
    </g> : art === 'cup' ? <>
      <path d="M106 52q37-10 21 15-4 7-25 7" stroke="#9b76dc" strokeWidth="9" fill="none" />
      <path d="M38 45h75q0 49-37 49T38 45" fill="#ae8ae7" />
      <ellipse cx="75" cy="45" rx="38" ry="10" fill="#f7eaff" /><ellipse cx="75" cy="47" rx="31" ry="6" fill="#ab6446" />
      <path d="M75 83Q49 64 66 61q6-1 9 5 7-10 14-2 6 7-14 19" fill="#fff1de" />
      <path d="M63 28q4-4 0-8m14 6c7-8-8-10 0-18m14 20q4-4 0-8" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none" />
      <rect x="28" y="90" width="100" height="7" rx="4" fill="#8662c3" />
    </> : art === 'trip' ? <>
      <circle cx="106" cy="33" r="23" fill="#ffce60" />
      <path d="M13 95 65 17l51 78Z" fill="#4e8fd6" />
      <path d="M45 47 65 17l22 33-14-7-8 9-11-11Z" fill="white" />
      <path d="M58 95 102 43l43 52Z" fill="#69becd" /><path d="M86 62 102 43l17 20-13-4-7 6-4-6Z" fill="white" />
      <path d="M14 91q26-18 68-2t62 2v6H14Z" fill="#59ab8b" />
    </> : <g transform="rotate(7 80 58)">
      <path d="M80 41C10 41 67-20 80 41c70 0 13-61 0 0Z" stroke="#ffb534" strokeWidth="8" fill="none" />
      <rect x="44" y="46" width="72" height="50" rx="6" fill="#df5989" />
      <rect x="39" y="36" width="82" height="19" rx="5" fill="#ff89a8" />
      <path d="M73 36h14v60H73Z" fill="#ffdb65" />
    </g>}
  </svg>;
}
