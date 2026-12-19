import React from "react";
import { CalendarClock, Clock, Pencil, Target, Timer, Trash2, Undo2 } from "lucide-react";
import { categoryOf, priorityOf } from "../../data/constants";
import { useStore } from "../../store/AppStore";
import { useUi } from "../../store/UiStore";
import { minutesLabel, relativeDay } from "../../utils/date";
import { isOverdue } from "../../utils/stats";
import { Checkbox, TONE } from "../ui";

export default function TaskRow({ task, onEdit, compact = false, showDate = false }) {
  const { data, actions, today } = useStore();
  const { setFocusOpen, timerControls } = useUi();
  const cat = categoryOf(task.category);
  const pr = priorityOf(task.priority);
  const overdue = isOverdue(task, today);
  const goal = task.goalId ? data.goals.find((g) => g.id === task.goalId) : null;

  return (
    <div className={`group flex items-start gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-line/[.06] ${task.done ? "opacity-60" : ""}`}>
      <span className={`mt-[3px] h-[18px] w-[3px] shrink-0 rounded-full ${TONE[pr.color].bg}`} title={`${pr.label} priority`} />
      <Checkbox checked={task.done} onChange={() => actions.toggleTask(task.id)} color={cat.color} label={`Mark "${task.title}" ${task.done ? "not done" : "done"}`} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onEdit?.(task)} className={`block max-w-full truncate text-left text-sm font-medium ${task.done ? "line-through decoration-line/50" : ""}`}>{task.title}</button>
        {!compact && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className={`inline-flex items-center gap-1 ${TONE[cat.color].text}`}><span className={`h-1.5 w-1.5 rounded-full ${TONE[cat.color].dot}`} />{cat.label}</span>
            {task.estimate > 0 && <span className="inline-flex items-center gap-1"><Clock size={12} />{minutesLabel(task.estimate)}{task.spent ? ` · ${minutesLabel(task.spent)} spent` : ""}</span>}
            {showDate && <span>{relativeDay(task.date, today)}</span>}
            {task.deadline && (
              <span className={`inline-flex items-center gap-1 ${overdue ? "font-semibold text-rose" : ""}`}>
                <CalendarClock size={12} />{overdue ? "Overdue · " : "Due "}{relativeDay(task.deadline, today)}{task.deadlineTime ? ` ${task.deadlineTime}` : ""}
              </span>
            )}
            {!task.deadline && overdue && <span className="font-semibold text-rose">Missed · {relativeDay(task.date, today)}</span>}
            {goal && <span className="inline-flex max-w-[180px] items-center gap-1 truncate"><Target size={12} />{goal.title}</span>}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {!task.done && <button type="button" className="icon-btn h-8 w-8" aria-label="Focus on this task" title="Focus" onClick={() => { timerControls.setTask(task.id); setFocusOpen(true); }}><Timer size={14} /></button>}
        {overdue && <button type="button" className="icon-btn h-8 w-8" aria-label="Move to today" title="Move to today" onClick={() => actions.updateTask(task.id, { date: today, deadline: task.deadline && task.deadline < today ? today : task.deadline })}><Undo2 size={14} /></button>}
        {onEdit && <button type="button" className="icon-btn h-8 w-8" aria-label="Edit task" title="Edit" onClick={() => onEdit(task)}><Pencil size={14} /></button>}
        <button type="button" className="icon-btn h-8 w-8 hover:!text-rose" aria-label="Delete task" title="Delete" onClick={() => actions.deleteTask(task.id)}><Trash2 size={14} /></button>
      </div>
    </div>
  );
}
