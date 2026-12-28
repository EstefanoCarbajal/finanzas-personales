'use client';

import { useState } from 'react';
import MovementModal from './movement-modal';
import { useActionDialog, type DialogAction } from './use-action-dialog';
import { RewardArt, rewardStyle } from './habit-art';
import type { Habit, Reward } from './habits-board';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import s from './habits-board.module.css';

const habitIcons = [
  { match: /agua/i, tone: 'blue', shape: <path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11ZM9 14a3 3 0 0 0 3 3" /> },
  { match: /pasos|caminar/i, tone: 'coral', shape: <><path d="m9 4 3 4-2 5 4 3v5M5 20l3-6M12 8l4 3h4" /><circle cx="14" cy="4" r="2" /></> },
  { match: /le[íe]|páginas/i, tone: 'violet', shape: <path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14" /> },
  { match: /ahorr/i, tone: 'teal', shape: <path d="M12 21V10M12 15C5 16 3 12 3 7c5 0 9 2 9 8ZM12 11c0-6 4-8 9-8 0 5-2 9-9 8Z" /> },
  { match: /salud|com[íe]/i, tone: 'leaf', shape: <path d="M5 19C1 9 9 3 21 3c0 12-6 20-16 16Zm0 0L16 8" /> },
];

export function HabitIcon({ name }: { name: string }) {
  const icon = habitIcons.find(item => item.match.test(name));
  return <span className={`${palette.tone} ${s.icon}`} data-tone={icon?.tone ?? 'sun'}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon?.shape ?? <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />}
    </svg>
  </span>;
}

type Props = { save: DialogAction; demo: boolean; onSuccess: (message: string) => void };

type ItemProps = Props & (
  | { kind: 'habit'; item?: Habit }
  | { kind: 'reward'; item?: Reward; points: number }
);

function RewardPreview({ name, cost, points }: { name: string; cost: string; points: number }) {
  const { tone, art } = rewardStyle(name);
  const price = Number(cost);
  const valid = Number.isInteger(price) && price >= 10 && price <= 999999;
  return <div className={`${s.review} ${s.rewardPreview} ${palette.tone}`} data-tone={tone}>
    <RewardArt art={art} />
    <div>
      <strong>{name.trim() || 'Tu recompensa'}</strong>
      <b>{valid ? '★ ' + price.toLocaleString('es-PE') + ' puntos' : 'Desde 10 puntos'}</b>
      <div className={s.track} aria-hidden="true"><i style={{ width: (valid ? Math.min(100, points / price * 100) : 0) + '%' }} /></div>
      <small>{valid && price > points ? 'Te faltan ' + (price - points).toLocaleString('es-PE') + ' puntos' :
        'Saldo disponible · ' + points.toLocaleString('es-PE') + ' pts'}</small>
    </div>
  </div>;
}

export function CreateItem(props: ItemProps) {
  const { save, demo, onSuccess, item } = props;
  const reward = props.kind === 'reward';
  const initialCost = reward && props.item ? String(props.item.cost_points) : '';
  const [name, setName] = useState(item?.name ?? '');
  const [removing, setRemoving] = useState(false);
  const [cost, setCost] = useState(initialCost);
  const noun = reward ? 'recompensa' : 'hábito';
  const title = removing ? '¿Eliminar ' + noun + '?' : item ? 'Editar ' + noun : reward ? 'Nueva recompensa' : 'Nuevo hábito';
  const { open, show, close, pending, error, submit } = useActionDialog(save, message => {
    setName('');
    setCost('');
    onSuccess(message);
    if (removing) requestAnimationFrame(() => document.getElementById(reward ? 'rewards-title' : 'routine-title')?.focus({ preventScroll: true }));
  });
  return <>
    {item ? <button type="button" className={s.edit} aria-label={'Editar ' + noun + ' ' + item.name} aria-haspopup="dialog"
      onClick={() => { setName(item.name); setCost(initialCost); setRemoving(false); show(); }}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="m4 16 12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
      </svg>
    </button> : <button type="button" className={catalog.newCategoryButton} onClick={show} aria-haspopup="dialog">
      <span aria-hidden="true">+</span>{title}
    </button>}
    <MovementModal heading={title} variant="category" demo={demo} open={open} pending={pending} onClose={close}>
      <form onSubmit={submit} className={s.form}>
        <fieldset disabled={pending}>
          {item && <>
            <input type="hidden" name={reward ? 'reward_id' : 'habit_id'} value={item.id} />
            <input type="hidden" name="operation" value={removing ? 'delete' : reward ? 'edit' : 'rename'} />
          </>}
          {reward && !removing && <RewardPreview name={name} cost={cost} points={props.points} />}
          {reward && removing && item && <strong className={s.removeName}>{item.name}</strong>}
          {!reward && <div className={s.preview}>
            <HabitIcon name={removing && item ? item.name : name} />
            <div><small>Hábito diario</small><strong>{removing && item ? item.name : name.trim() || 'Tu nuevo hábito'}</strong></div>
            <b>★ +10 pts</b>
          </div>}
          {!removing && <label>{reward ? 'Nombre de la recompensa' : 'Nombre del hábito'}
            <input name="name" required value={name} onChange={event => setName(event.target.value)}
              maxLength={reward ? 100 : 80} placeholder={reward ? 'Ej. Tarde de películas' : 'Ej. Practiqué guitarra'} />
          </label>}
          {reward && !removing && <>
            <label>Costo en puntos
              <input name="cost_points" type="number" inputMode="numeric" min="10" max="999999" step="1" required placeholder="Ej. 60"
                value={cost} onChange={event => setCost(event.target.value)} />
            </label>
            <div className={s.presets} role="group" aria-label="Costos sugeridos">
              {[30, 60, 100, 200].map(value => <button type="button" key={value} aria-pressed={cost === String(value)}
                onClick={() => setCost(String(value))}>{value} pts</button>)}
            </div>
          </>}
          <p>{removing && reward ? 'Se quitará de tu lista. Los canjes anteriores y los puntos gastados se conservarán.' : removing ? 'Se quitará de tu lista. Conservarás tus puntos y tu historial.' : reward ? 'Puedes canjear una recompensa por semana.' :
            'Puedes marcarlo una vez al día, hoy o en los seis días anteriores.'}</p>
          {error && <p role="alert">{error}</p>}
          <div className={s.buttons}>
            {item && !removing && <button type="button" className={s.danger} onClick={() => { setRemoving(true); show(); }}>Eliminar {noun}</button>}
            {!item && <button type="button" onClick={close}>Cancelar</button>}
            {removing && <button type="button" onClick={() => { setRemoving(false); show(); }}>Volver</button>}
            <button key={title} className={removing ? s.danger : s.primary}>
              {removing ? pending ? 'Eliminando…' : 'Confirmar eliminación' : pending ? 'Guardando…' : item ? 'Guardar cambios' : reward ? 'Crear recompensa' : 'Añadir hábito'}
            </button>
          </div>
        </fieldset>
      </form>
    </MovementModal>
  </>;
}

export function Redeem({ reward, points, used, save, demo, onSuccess }: Props & {
  reward: Reward; points: number; used: boolean;
}) {
  const { open, show, close, pending, error, submit } = useActionDialog(save, onSuccess);
  const remaining = points - reward.cost_points;
  const { tone, art } = rewardStyle(reward.name);
  const label = used ? 'Canje semanal usado' : remaining < 0 ? `Faltan ${(-remaining).toLocaleString('es-PE')} pts` : 'Canjear';
  return <>
    <button type="button" className={s.primary} onClick={show} disabled={used || remaining < 0}
      aria-label={label + ' · ' + reward.name} aria-haspopup="dialog">{label}</button>
    <MovementModal heading="¿Canjear recompensa?" variant="category" demo={demo} open={open} pending={pending} onClose={close}>
      <form onSubmit={submit} className={s.form}>
        <input type="hidden" name="reward_id" value={reward.id} />
        <input type="hidden" name="name" value={reward.name} />
        <input type="hidden" name="cost_points" value={reward.cost_points} />
        <fieldset disabled={pending}>
          <div className={`${s.review} ${palette.tone}`} data-tone={tone}>
            <RewardArt art={art} />
            <div><h3>{reward.name}</h3><b>{reward.cost_points.toLocaleString('es-PE')} puntos</b></div>
          </div>
          <p>Usarás tu canje semanal y te quedarán <b>{remaining.toLocaleString('es-PE')} puntos</b>.</p>
          {error && <p role="alert">{error}</p>}
          <div className={s.buttons}>
            <button type="button" onClick={close}>Volver</button>
            <button className={s.primary} disabled={used || remaining < 0}>{pending ? 'Canjeando…' : 'Confirmar canje'}</button>
          </div>
        </fieldset>
      </form>
    </MovementModal>
  </>;
}
