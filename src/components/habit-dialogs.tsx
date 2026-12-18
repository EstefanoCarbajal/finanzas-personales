'use client';

import { useState } from 'react';
import MovementModal from './movement-modal';
import { useActionDialog, type DialogAction } from './use-action-dialog';
import { RewardArt, rewardStyle } from './habit-art';
import type { Reward } from './habits-board';
import catalog from './categories.module.css';
import palette from './category-color.module.css';
import s from './habits-board.module.css';

type Props = { save: DialogAction; demo: boolean; onSuccess: (message: string) => void };

export function CreateItem({ kind, save, demo, onSuccess }: Props & { kind: 'habit' | 'reward' }) {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const reward = kind === 'reward';
  const title = reward ? 'Nueva recompensa' : 'Nuevo hábito';
  const { open, show, close, pending, error, submit } = useActionDialog(save, message => {
    setName('');
    setCost('');
    onSuccess(message);
  });
  return <>
    <button type="button" className={catalog.newCategoryButton} onClick={show} aria-haspopup="dialog">
      <span aria-hidden="true">+</span>{title}
    </button>
    <MovementModal heading={title} variant="category" demo={demo} open={open} pending={pending} onClose={close}>
      <form onSubmit={submit} className={s.form}>
        <fieldset disabled={pending}>
          <label>{reward ? 'Nombre de la recompensa' : 'Nombre del hábito'}
            <input name="name" required value={name} onChange={event => setName(event.target.value)}
              maxLength={reward ? 100 : 80} placeholder={reward ? 'Ej. Tarde de películas' : 'Ej. Practiqué guitarra'} />
          </label>
          {reward && <label>Costo en puntos
            <input name="cost_points" type="number" min="10" max="999999" step="1" required placeholder="60"
              value={cost} onChange={event => setCost(event.target.value)} />
          </label>}
          <p>{reward ? 'Desde 10 puntos. Puedes canjear una recompensa por semana.' :
            'Suma 10 puntos una vez al día. Puedes registrar hoy y los seis días anteriores.'}</p>
          {error && <p role="alert">{error}</p>}
          <button className={s.primary}>{pending ? 'Guardando…' : reward ? 'Crear recompensa' : 'Añadir hábito'}</button>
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
