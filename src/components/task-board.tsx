'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { stageOf, taskOrder } from '@/lib/task-calendar.mjs';
import { CategoryName } from './task-categories';
import type { Task } from './task-list';
import s from './task-board.module.css';

const stages = ['todo', 'doing', 'done'] as const;
export type Stage = typeof stages[number];
const names = { todo: 'Por hacer', doing: 'En curso', done: 'Cumplidas' };
const empty = { todo: 'Nada por hacer', doing: 'Arrastra una tarea aquí', done: 'Aquí van tus logros' };
const icons = {
  todo: 'M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 3h8v4H8zM8 12h8m-8 4h5',
  doing: 'M14 2 4 14h7l-1 8 10-12h-7z',
  done: 'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7M12 15v5m-5 1h10',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18',
  anytime: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2',
  move: 'M3 8h17l-4-4m5 12H4l4 4',
  star: 'm12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
  check: 'm5 12 5 5L20 7',
  edit: 'M14 5l5 5M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1Z',
};
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20" aria-hidden="true">
    <path d={icons[name]} />
  </svg>;
}

type Gesture = {
  task: Task; pointer: number; startX: number; startY: number; rect: DOMRect;
  dx: number; dy: number; active: boolean;
};

export default function TaskBoard({ tasks, today, when, pending, move, edit, toggleImportant }: {
  tasks: Task[]; today: string; when: (date: string | null) => string; pending: boolean;
  move: (id: string, stage: Stage) => void;
  edit: (task: Task) => void; toggleImportant: (task: Task) => void;
}) {
  const board = useRef<HTMLElement>(null);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const gesture = useRef<Gesture | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<Task | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const transfer = useRef<{ id: string; to: Stage; before: Map<string, DOMRect>; keyboard: boolean } | null>(null);
  const groups = { todo: [] as Task[], doing: [] as Task[], done: [] as Task[] };
  for (const task of [...tasks].sort(taskOrder)) groups[stageOf(task)].push(task);

  function cancel() {
    const drag = gesture.current;
    gesture.current = null;
    if (drag && board.current?.hasPointerCapture(drag.pointer)) board.current.releasePointerCapture(drag.pointer);
    setDragging(null);
    setOver(null);
  }

  useEffect(() => {
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') cancel(); }
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  function send(task: Task, to: Stage, release?: DOMRect) {
    if (pending || stageOf(task) === to) return;
    const before = new Map<string, DOMRect>();
    cards.current.forEach((element, id) => before.set(id, element.getBoundingClientRect()));
    if (release) before.set(task.id, release);
    transfer.current = { id: task.id, to, before, keyboard: !release };
    move(task.id, to);
  }

  // Animate from the previous positions after React moves the cards between lists.
  useLayoutEffect(() => {
    const change = transfer.current;
    if (!change) return;
    const task = tasks.find(item => item.id === change.id);
    if (!task || stageOf(task) !== change.to) return;
    transfer.current = null;
    setAnnouncement(task.title + ' · ' + names[change.to]);
    if (change.keyboard) cards.current.get(change.id)?.querySelector('select')?.focus();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cards.current.forEach((node, id) => {
      const before = change.before.get(id);
      if (!before) return;
      const after = node.getBoundingClientRect();
      const dx = before.left - after.left, dy = before.top - after.top;
      if (!dx && !dy && id !== change.id) return;
      const moved = id === change.id;
      node.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${moved ? -3 : 0}deg)`, zIndex: moved ? 3 : 1 },
        { transform: 'translate(0, 0) rotate(0)', zIndex: moved ? 3 : 1 },
      ], { duration: moved ? 420 : 280, easing: 'cubic-bezier(.2,.85,.24,1.12)' });
    });
  }, [tasks]);

  function start(event: PointerEvent<HTMLLIElement>, task: Task) {
    const target = event.target as Element;
    if (!event.isPrimary || event.button !== 0 || pending || gesture.current || target.closest('label, button')) return;
    if (event.pointerType === 'touch' && !target.closest('[data-grip]')) return;
    gesture.current = {
      task, pointer: event.pointerId, startX: event.clientX, startY: event.clientY,
      rect: event.currentTarget.getBoundingClientRect(), dx: 0, dy: 0, active: false,
    };
    board.current?.setPointerCapture(event.pointerId);
  }

  function destination(x: number, y: number) {
    const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]');
    return hit && board.current?.contains(hit) ? hit.dataset.drop as Stage : null;
  }

  function position() {
    const drag = gesture.current;
    if (!drag || !ghost.current) return;
    const compact = window.matchMedia('(max-width: 760px)').matches;
    const x = Math.max(12, Math.min(drag.rect.left + drag.dx, window.innerWidth - drag.rect.width - 12));
    const top = compact ? drag.startY + drag.dy - drag.rect.height - 24 : drag.rect.top + drag.dy;
    const y = Math.max(12, Math.min(top, window.innerHeight - drag.rect.height - (compact ? 120 : 12)));
    ghost.current.style.transform = `translate3d(${x}px,${y}px,0) rotate(-3deg)`;
  }
  useLayoutEffect(position, [dragging]);

  function follow(event: PointerEvent) {
    const drag = gesture.current;
    if (!drag || event.pointerId !== drag.pointer) return;
    drag.dx = event.clientX - drag.startX;
    drag.dy = event.clientY - drag.startY;
    if (!drag.active) {
      if (Math.hypot(drag.dx, drag.dy) < 6) return;
      drag.active = true;
      setDragging(drag.task);
    }
    position();
    setOver(destination(event.clientX, event.clientY));
  }

  function drop(event: PointerEvent) {
    const drag = gesture.current;
    if (!drag || event.pointerId !== drag.pointer) return;
    const target = destination(event.clientX, event.clientY);
    if (drag.active && target) send(drag.task, target, ghost.current?.getBoundingClientRect() ?? drag.rect);
    cancel();
  }

  function content(task: Task, preview = false) {
    return <>
      <div className={s.cardHeading}>
        <span data-grip="" className={s.grip} title="Arrastrar tarea" aria-hidden="true">
          <svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor">
            {[5, 11, 17].map(y => <g key={y}><circle cx="5" cy={y} r="1.65"/><circle cx="11" cy={y} r="1.65"/></g>)}
          </svg>
        </span>
        <strong>{task.title}{task.category && <small className={s.category}><CategoryName name={task.category} /></small>}</strong>
        <button type="button" className={s.star} aria-label={'Importante: ' + task.title} aria-pressed={task.important}
          title={task.important ? 'Quitar de importantes' : 'Marcar como importante'} disabled={preview || pending}
          onClick={() => toggleImportant(task)}><Icon name="star" /></button>
      </div>
      <div className={s.foot}>
        <span className={s.date} data-late={!task.done && !!task.due_on && task.due_on < today}>
          <Icon name={task.due_on ? 'calendar' : 'anytime'} />{when(task.due_on)}
        </span>
        {task.done && <span className={s.stamp}><Icon name="check" /></span>}
        <button type="button" className={s.edit} disabled={preview || pending} title="Editar o eliminar" aria-haspopup="dialog"
          aria-label={'Editar o eliminar: ' + task.title} onClick={() => edit(task)}><Icon name="edit" /></button>
        <label className={s.move} title="Cambiar estado">
          <Icon name="move" />
          {!preview && <select aria-label={'Mover: ' + task.title} value={stageOf(task)} aria-disabled={pending}
            onMouseDown={event => { if (pending) event.preventDefault(); }}
            onChange={event => send(task, event.target.value as Stage)}>
            {stages.map(stage => <option key={stage} value={stage}>{names[stage]}</option>)}
          </select>}
        </label>
      </div>
    </>;
  }

  return <section ref={board} id="mi-tablero" tabIndex={-1} className={s.board} aria-label="Mi tablero" onPointerMove={follow}
    onPointerUp={drop} onPointerCancel={cancel} onLostPointerCapture={cancel}>
    <div className={s.lanes}>
      {stages.map(stage => <section key={stage} className={s.lane} data-drop={stage} data-stage={stage}
        data-over={over === stage && dragging && stageOf(dragging) !== stage} aria-label={names[stage]}>
        <div className={s.heading}>
          <span className={s.symbol}><Icon name={stage} /></span>
          <h2>{names[stage]}</h2>
          <b key={groups[stage].length}>{groups[stage].length}</b>
        </div>
        <ul className={s.cards}>
          {groups[stage].map(task => <li key={task.id} className={s.card} data-lifted={dragging?.id === task.id}
            ref={element => { if (element) cards.current.set(task.id, element); else cards.current.delete(task.id); }}
            onPointerDown={event => start(event, task)}>{content(task)}</li>)}
        </ul>
        {!groups[stage].length && <div className={s.empty}><Icon name={stage} />{empty[stage]}</div>}
      </section>)}
    </div>
    <span className={s.sr} role="status">{announcement}</span>
    {dragging && <>
      <div className={s.tray} aria-hidden="true">
        {stages.map(stage => <div key={stage} data-stage={stage} data-drop={stage} data-over={over === stage}>
          <Icon name={stage} />{names[stage]}
        </div>)}
      </div>
      <div ref={ghost} data-stage={stageOf(dragging)} className={`${s.card} ${s.ghost}`} aria-hidden="true"
        style={{ width: gesture.current?.rect.width }}>{content(dragging, true)}</div>
    </>}
  </section>;
}
