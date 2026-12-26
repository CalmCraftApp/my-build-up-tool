"use client";

import { useEffect, useState, useCallback } from "react";
import { getTodayJST, formatDateJST, getDaysUntilJST, getMonthsUntilJST, getMonthsDaysUntilJST, addDaysJST } from "@/lib/date-utils";

type Task = {
  id: string;
  task_text: string;
  done: boolean;
  position: number;
};

type Title = {
  id: string;
  title: string;
  position: number;
};

type RecurringTask = {
  id: string;
  task_text: string;
  position: number;
};

type WorkHoursRecord = {
  work_hours_part: number | null;
  work_minutes_part: number | null;
  comment: string | null;
};

type DayResponse = {
  tasks: Task[];
  totalPoints: number;
  isRest: boolean;
  workHours: WorkHoursRecord | null;
  titles: Title[];
};

const LIFE_MILESTONES: {
  date: string;
  lines: string[];
  targetDate?: string;
  targetYearMonth?: string;
}[] = [
  {
    date: "2026年12月23日（40歳）：現在",
    lines: ["事業、恋愛、親孝行の3つを目標に動き出す"],
  },
  {
    date: "2027年1月31日（40歳）",
    lines: ["家計が少し安定し、ウィズを始めた(とりあえず10人に合った。確率・量)"],
    targetDate: "2027-01-31",
  },
  {
    date: "2027年10月27日まで（40歳のうち）",
    lines: ["SaaS事業で安定して月5万円を稼いだ"],
    targetDate: "2027-10-27",
  },
  {
    date: "2028年10月27日まで（41歳のうち）",
    lines: ["最高のセフレと定期的に最高のセックスをした"],
    targetDate: "2028-10-27",
  },
  {
    date: "2029年12月23日（43歳）",
    lines: [
      "月手取り100万円、月売上250万円を達成",
      "借金完済(もし月4万2千円を維持/再借入れしないの場合は2031年2月完済)",
      "親をロサンゼルスのドジャース観戦に連れて行った",
      "（大谷翔平は35歳、10年契約の6年目）",
    ],
    targetDate: "2029-12-23",
  },
  {
    date: "2032年12月23日（46歳）",
    lines: [
      "月手取り200万円、月売上500万円を達成",
      "バイトを完全に辞める",
      "大津に移住する（ネバーランド大津グランベイ）",
    ],
    targetDate: "2032-12-23",
  },
  {
    date: "2057年12月23日（71歳）：男性の健康寿命",
    lines: [
      "精神的にも経済的にも豊か",
      "心配がゼロで、ストレスのない生活",
      "時間、お金、人間関係の自由がある",
    ],
    targetDate: "2057-12-23",
  },
];

export default function HomePage() {
  const today = getTodayJST();

  const [selectedDate, setSelectedDate] = useState(today);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [newTask, setNewTask] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [titles, setTitles] = useState<Title[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editTitleText, setEditTitleText] = useState("");
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragTitleId, setDragTitleId] = useState<string | null>(null);
  const [copiedTitleId, setCopiedTitleId] = useState<string | null>(null);
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);
  const [isRest, setIsRest] = useState(false);
  const [workHours, setWorkHours] = useState("");
  const [workMinutes, setWorkMinutes] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [recurringTasks, setRecurringTasks] = useState<RecurringTask[]>([]);
  const [newRecurringTask, setNewRecurringTask] = useState("");
  const [editingRecurringId, setEditingRecurringId] = useState<string | null>(null);
  const [editRecurringText, setEditRecurringText] = useState("");
  const [dragRecurringId, setDragRecurringId] = useState<string | null>(null);
  const [addedRecurringId, setAddedRecurringId] = useState<string | null>(null);

  const fetchRecurringTasks = useCallback(async () => {
    const res = await fetch("/api/recurring-tasks");
    const data: RecurringTask[] = await res.json();
    setRecurringTasks(data ?? []);
  }, []);

  useEffect(() => {
    fetchRecurringTasks();
  }, [fetchRecurringTasks]);

  async function addRecurringTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newRecurringTask.trim()) return;

    const res = await fetch("/api/recurring-tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_text: newRecurringTask.trim() }),
    });

    if (res.ok) {
      const data = await res.json();
      setRecurringTasks((prev) => [...prev, data]);
      setNewRecurringTask("");
    }
  }

  async function deleteRecurringTask(id: string) {
    const res = await fetch(`/api/recurring-tasks/${id}`, { method: "DELETE" });

    if (res.ok) {
      setRecurringTasks((prev) => prev.filter((t) => t.id !== id));
    }
  }

  async function updateRecurringTask(id: string) {
    if (!editRecurringText.trim()) return;
    const res = await fetch(`/api/recurring-tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_text: editRecurringText.trim() }),
    });

    if (res.ok) {
      setRecurringTasks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, task_text: editRecurringText.trim() } : t
        )
      );
      setEditingRecurringId(null);
      setEditRecurringText("");
    }
  }

  async function persistRecurringOrder(ordered: RecurringTask[]) {
    await fetch("/api/recurring-tasks/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: ordered.map((t) => t.id) }),
    });
  }

  function moveRecurringTask(id: string, direction: -1 | 1) {
    setRecurringTasks((prev) => {
      const index = prev.findIndex((t) => t.id === id);
      const targetIndex = index + direction;
      if (index === -1 || targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const updated = [...prev];
      [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
      persistRecurringOrder(updated);
      return updated;
    });
  }

  function handleRecurringDragStart(id: string) {
    setDragRecurringId(id);
  }

  function handleRecurringDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault();
    if (!dragRecurringId || dragRecurringId === overId) return;

    setRecurringTasks((prev) => {
      const dragIndex = prev.findIndex((t) => t.id === dragRecurringId);
      const overIndex = prev.findIndex((t) => t.id === overId);
      if (dragIndex === -1 || overIndex === -1) return prev;

      const updated = [...prev];
      const [moved] = updated.splice(dragIndex, 1);
      updated.splice(overIndex, 0, moved);
      return updated;
    });
  }

  function handleRecurringDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragRecurringId(null);
    persistRecurringOrder(recurringTasks);
  }

  async function addRecurringToToday(recurringId: string, taskText: string) {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date_jst: selectedDate, task_text: taskText }),
    });

    if (res.ok) {
      const data = await res.json();
      setTasks((prev) => [...prev, data]);
      setAddedRecurringId(recurringId);
      setTimeout(() => {
        setAddedRecurringId((prev) => (prev === recurringId ? null : prev));
      }, 1500);
    }
  }

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/day?date=${selectedDate}`);
    const data: DayResponse = await res.json();

    setTasks(data.tasks ?? []);
    setTotalPoints(data.totalPoints ?? 0);
    setTitles(data.titles ?? []);
    setIsRest(data.isRest ?? false);

    if (data.workHours) {
      setWorkHours(data.workHours.work_hours_part?.toString() ?? "");
      setWorkMinutes(data.workHours.work_minutes_part?.toString() ?? "");
      setComment(data.workHours.comment ?? "");
    }

    setLoading(false);
  }, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function changeDate(date: string) {
    setSelectedDate(date);
    setTasks([]);
    setTitles([]);
    setIsRest(false);
    setWorkHours("");
    setWorkMinutes("");
    setComment("");
    setLoading(true);
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date_jst: selectedDate, task_text: newTask.trim() }),
    });

    if (res.ok) {
      const data = await res.json();
      setTasks((prev) => [...prev, data]);
      setNewTask("");
    }
  }

  async function toggleTask(taskId: string, currentDone: boolean) {
    const newDone = !currentDone;
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: newDone }),
    });

    if (res.ok) {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, done: newDone } : t))
      );
      setTotalPoints((prev) => prev + (newDone ? 1 : -1));
    }
  }

  async function deleteTask(taskId: string, wasDone: boolean) {
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });

    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (wasDone) setTotalPoints((prev) => prev - 1);
    }
  }

  async function copyTaskToTomorrow(taskText: string, taskId: string) {
    const tomorrow = addDaysJST(selectedDate, 1);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date_jst: tomorrow, task_text: taskText }),
    });

    if (res.ok) {
      setCopiedTaskId(taskId);
      setTimeout(() => {
        setCopiedTaskId((prev) => (prev === taskId ? null : prev));
      }, 1500);
    }
  }

  async function updateTask(taskId: string) {
    if (!editText.trim()) return;
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_text: editText.trim() }),
    });

    if (res.ok) {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, task_text: editText.trim() } : t))
      );
      setEditingId(null);
      setEditText("");
    }
  }

  async function persistTaskOrder(ordered: Task[]) {
    await fetch("/api/tasks/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: ordered.map((t) => t.id) }),
    });
  }

  function moveTask(id: string, direction: -1 | 1) {
    setTasks((prev) => {
      const index = prev.findIndex((t) => t.id === id);
      const targetIndex = index + direction;
      if (index === -1 || targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const updated = [...prev];
      [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
      persistTaskOrder(updated);
      return updated;
    });
  }

  function handleTaskDragStart(id: string) {
    setDragTaskId(id);
  }

  function handleTaskDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault();
    if (!dragTaskId || dragTaskId === overId) return;

    setTasks((prev) => {
      const dragIndex = prev.findIndex((t) => t.id === dragTaskId);
      const overIndex = prev.findIndex((t) => t.id === overId);
      if (dragIndex === -1 || overIndex === -1) return prev;

      const updated = [...prev];
      const [moved] = updated.splice(dragIndex, 1);
      updated.splice(overIndex, 0, moved);
      return updated;
    });
  }

  function handleTaskDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragTaskId(null);
    persistTaskOrder(tasks);
  }

  async function addTitle(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const res = await fetch("/api/titles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date_jst: selectedDate, title: newTitle.trim() }),
    });

    if (res.ok) {
      const data = await res.json();
      setTitles((prev) => [...prev, data]);
      setNewTitle("");
    }
  }

  async function deleteTitle(titleId: string) {
    const res = await fetch(`/api/titles/${titleId}`, { method: "DELETE" });

    if (res.ok) {
      setTitles((prev) => prev.filter((t) => t.id !== titleId));
    }
  }

  async function copyTitleToTomorrow(titleText: string, titleId: string) {
    const tomorrow = addDaysJST(selectedDate, 1);
    const res = await fetch("/api/titles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date_jst: tomorrow, title: titleText }),
    });

    if (res.ok) {
      setCopiedTitleId(titleId);
      setTimeout(() => {
        setCopiedTitleId((prev) => (prev === titleId ? null : prev));
      }, 1500);
    }
  }

  async function updateTitle(titleId: string) {
    if (!editTitleText.trim()) return;
    const res = await fetch(`/api/titles/${titleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitleText.trim() }),
    });

    if (res.ok) {
      setTitles((prev) =>
        prev.map((t) =>
          t.id === titleId ? { ...t, title: editTitleText.trim() } : t
        )
      );
      setEditingTitleId(null);
      setEditTitleText("");
    }
  }

  async function persistTitleOrder(ordered: Title[]) {
    await fetch("/api/titles/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: ordered.map((t) => t.id) }),
    });
  }

  function moveTitle(id: string, direction: -1 | 1) {
    setTitles((prev) => {
      const index = prev.findIndex((t) => t.id === id);
      const targetIndex = index + direction;
      if (index === -1 || targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const updated = [...prev];
      [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
      persistTitleOrder(updated);
      return updated;
    });
  }

  function handleTitleDragStart(id: string) {
    setDragTitleId(id);
  }

  function handleTitleDragOver(e: React.DragEvent, overId: string) {
    e.preventDefault();
    if (!dragTitleId || dragTitleId === overId) return;

    setTitles((prev) => {
      const dragIndex = prev.findIndex((t) => t.id === dragTitleId);
      const overIndex = prev.findIndex((t) => t.id === overId);
      if (dragIndex === -1 || overIndex === -1) return prev;

      const updated = [...prev];
      const [moved] = updated.splice(dragIndex, 1);
      updated.splice(overIndex, 0, moved);
      return updated;
    });
  }

  function handleTitleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragTitleId(null);
    persistTitleOrder(titles);
  }

  async function toggleRest() {
    if (isRest) {
      await fetch(`/api/rest-days?date=${selectedDate}`, { method: "DELETE" });
      setIsRest(false);
    } else {
      await fetch("/api/rest-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date_jst: selectedDate }),
      });
      setIsRest(true);
    }
  }

  async function saveWorkHours(h: string, m: string) {
    const hoursVal = h === "" ? null : parseInt(h, 10);
    const minsVal = m === "" ? null : parseInt(m, 10);

    await fetch("/api/work-hours", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date_jst: selectedDate,
        work_hours_part: hoursVal,
        work_minutes_part: minsVal,
        comment,
      }),
    });
  }

  async function saveComment(newComment: string) {
    const hoursVal = workHours === "" ? null : parseInt(workHours, 10);
    const minsVal = workMinutes === "" ? null : parseInt(workMinutes, 10);

    await fetch("/api/work-hours", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date_jst: selectedDate,
        work_hours_part: hoursVal,
        work_minutes_part: minsVal,
        comment: newComment,
      }),
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        読み込み中...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div className="rounded border border-gray-300 bg-gray-800 p-4 text-sm font-medium leading-relaxed text-white">
        しんどいけど、めんどくさいけど、残り生きれて40年。自分のやりたいと思うことをやる。
        <br />
        そのためには、「戦略」「行動」「悩まない力」が不可欠。
        <br />
        目標に向けて邁進している時点で、私はすでに成功している。
      </div>

      <div className="space-y-4 rounded border border-gray-200 bg-gray-50 p-4">
        {LIFE_MILESTONES.map((m, i) => {
          let remaining: string | null = null;
          if (m.targetDate) {
            const { months, days } = getMonthsDaysUntilJST(m.targetDate);
            remaining =
              months >= 12
                ? `残り${Math.floor(months / 12)}年${months % 12}か月${days}日`
                : `残り${months}か月${days}日`;
          } else if (m.targetYearMonth) {
            const months = getMonthsUntilJST(m.targetYearMonth);
            remaining =
              months >= 12
                ? `残り${Math.floor(months / 12)}年${months % 12}か月`
                : `残り${months}か月`;
          }

          return (
            <div key={i}>
              <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-bold text-gray-800">
                <span>{m.date}</span>
                {remaining && <span className="text-rose-500">{remaining}</span>}
              </p>
              {m.lines.map((line, j) => (
                <p key={j} className="text-sm text-gray-600">
                  {line}
                </p>
              ))}
            </div>
          );
        })}
      </div>

      <div className="space-y-1 rounded border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
        <p className="font-bold text-gray-800">【私に必要なお金/月】</p>
        <p>家賃：40万円(ネバーランド大津GRANBAY14万円。余裕持って)</p>
        <p>水道光熱費：3万円</p>
        <p>携帯：7,000円</p>
        <p>諸経費・雑費：100,000円</p>
        <p>親への仕送り：100,000円</p>
        <p>食費：465,000円(1日1万5千円使える)</p>
        <p>旅費：20万円(年間240万)</p>
        <p>貯金60万</p>
        <p>・・・・・・・</p>
        <p className="font-bold text-gray-800">
          1,902,000円(月手取り200万必要。月売上500万必要)
        </p>
      </div>

      <div className="text-center space-y-1">
        <span className="text-3xl font-bold">{totalPoints}積上完了</span>
      </div>

      <div className="flex items-center gap-3">
        <h2 className="text-lg font-bold">{formatDateJST(selectedDate)}</h2>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => changeDate(e.target.value)}
          className="rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
        />
        {selectedDate !== today && (
          <button
            onClick={() => changeDate(today)}
            className="text-xs text-blue-600 hover:underline"
          >
            今日に戻す
          </button>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">日のタイトル</h3>
        {titles.map((t) => (
          <div
            key={t.id}
            draggable
            onDragStart={() => handleTitleDragStart(t.id)}
            onDragOver={(e) => handleTitleDragOver(e, t.id)}
            onDrop={handleTitleDrop}
            onDragEnd={handleTitleDrop}
            className={`flex items-center gap-3 rounded border border-gray-200 px-3 py-2 hover:bg-gray-50 cursor-move ${
              dragTitleId === t.id ? "opacity-50" : ""
            }`}
          >
            {editingTitleId === t.id ? (
              <form
                onSubmit={(e) => { e.preventDefault(); updateTitle(t.id); }}
                className="flex flex-1 gap-2"
              >
                <input
                  type="text"
                  value={editTitleText}
                  onChange={(e) => setEditTitleText(e.target.value)}
                  autoFocus
                  className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                />
                <button type="submit" className="text-xs text-blue-600 hover:underline">保存</button>
                <button type="button" onClick={() => setEditingTitleId(null)} className="text-xs text-gray-400 hover:underline">取消</button>
              </form>
            ) : (
              <>
                <span draggable={false} className="flex-1 text-sm font-medium select-text">
                  {t.title}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveTitle(t.id, -1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="上へ"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() => moveTitle(t.id, 1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="下へ"
                  >
                    ▼
                  </button>
                  <button
                    onClick={() => { setEditingTitleId(t.id); setEditTitleText(t.title); }}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => deleteTitle(t.id)}
                    className="text-xs text-gray-400 hover:text-red-600 px-1"
                  >
                    削除
                  </button>
                  <button
                    onClick={() => copyTitleToTomorrow(t.title, t.id)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1 whitespace-nowrap"
                  >
                    {copiedTitleId === t.id ? "✓ 翌日へ" : "コピー"}
                  </button>
                  <span className="text-gray-300 select-none px-1">⠿</span>
                </div>
              </>
            )}
          </div>
        ))}
        <form onSubmit={addTitle} className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="今日やること..."
            className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-gray-700 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 whitespace-nowrap"
          >
            追加
          </button>
        </form>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">日々のタスク</h3>
        {recurringTasks.map((rt) => (
          <div
            key={rt.id}
            draggable
            onDragStart={() => handleRecurringDragStart(rt.id)}
            onDragOver={(e) => handleRecurringDragOver(e, rt.id)}
            onDrop={handleRecurringDrop}
            onDragEnd={handleRecurringDrop}
            className={`flex items-center gap-3 rounded border border-gray-200 px-3 py-2 hover:bg-gray-50 cursor-move ${
              dragRecurringId === rt.id ? "opacity-50" : ""
            }`}
          >
            {editingRecurringId === rt.id ? (
              <form
                onSubmit={(e) => { e.preventDefault(); updateRecurringTask(rt.id); }}
                className="flex flex-1 gap-2"
              >
                <input
                  type="text"
                  value={editRecurringText}
                  onChange={(e) => setEditRecurringText(e.target.value)}
                  autoFocus
                  className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                />
                <button type="submit" className="text-xs text-blue-600 hover:underline">保存</button>
                <button type="button" onClick={() => setEditingRecurringId(null)} className="text-xs text-gray-400 hover:underline">取消</button>
              </form>
            ) : (
              <>
                <span draggable={false} className="flex-1 text-sm font-medium select-text">
                  {rt.task_text}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveRecurringTask(rt.id, -1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="上へ"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() => moveRecurringTask(rt.id, 1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="下へ"
                  >
                    ▼
                  </button>
                  <button
                    onClick={() => { setEditingRecurringId(rt.id); setEditRecurringText(rt.task_text); }}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => deleteRecurringTask(rt.id)}
                    className="text-xs text-gray-400 hover:text-red-600 px-1"
                  >
                    削除
                  </button>
                  <button
                    onClick={() => addRecurringToToday(rt.id, rt.task_text)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1 whitespace-nowrap"
                  >
                    {addedRecurringId === rt.id ? "✓ 追加" : "タスクに追加"}
                  </button>
                  <span className="text-gray-300 select-none px-1">⠿</span>
                </div>
              </>
            )}
          </div>
        ))}
        <form onSubmit={addRecurringTask} className="flex gap-2">
          <input
            type="text"
            value={newRecurringTask}
            onChange={(e) => setNewRecurringTask(e.target.value)}
            placeholder="日々のタスクを入力..."
            className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-gray-700 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 whitespace-nowrap"
          >
            追加
          </button>
        </form>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold">タスク</h3>
        {tasks.length === 0 && (
          <p className="text-sm text-gray-400">タスクがまだありません</p>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            draggable
            onDragStart={() => handleTaskDragStart(task.id)}
            onDragOver={(e) => handleTaskDragOver(e, task.id)}
            onDrop={handleTaskDrop}
            onDragEnd={handleTaskDrop}
            className={`flex items-center gap-3 rounded border border-gray-200 px-3 py-2 hover:bg-gray-50 cursor-move ${
              dragTaskId === task.id ? "opacity-50" : ""
            }`}
          >
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => toggleTask(task.id, task.done)}
              className="h-5 w-5 min-w-[20px] accent-green-600 cursor-pointer"
            />
            {editingId === task.id ? (
              <form
                onSubmit={(e) => { e.preventDefault(); updateTask(task.id); }}
                className="flex flex-1 gap-2"
              >
                <input
                  type="text"
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  autoFocus
                  className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                />
                <button type="submit" className="text-xs text-blue-600 hover:underline">保存</button>
                <button type="button" onClick={() => setEditingId(null)} className="text-xs text-gray-400 hover:underline">取消</button>
              </form>
            ) : (
              <>
                <span
                  draggable={false}
                  className={`flex-1 text-sm select-text ${task.done ? "line-through text-gray-400" : ""}`}
                >
                  {task.task_text}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveTask(task.id, -1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="上へ"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() => moveTask(task.id, 1)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                    aria-label="下へ"
                  >
                    ▼
                  </button>
                  <button
                    onClick={() => { setEditingId(task.id); setEditText(task.task_text); }}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => deleteTask(task.id, task.done)}
                    className="text-xs text-gray-400 hover:text-red-600 px-1"
                  >
                    削除
                  </button>
                  <button
                    onClick={() => copyTaskToTomorrow(task.task_text, task.id)}
                    className="text-xs text-gray-400 hover:text-blue-600 px-1 whitespace-nowrap"
                  >
                    {copiedTaskId === task.id ? "✓ 翌日へ" : "コピー"}
                  </button>
                  <span className="text-gray-300 select-none px-1">⠿</span>
                </div>
              </>
            )}
          </div>
        ))}
        <form onSubmit={addTask} className="flex gap-2">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="新しいタスクを入力..."
            className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap"
          >
            追加
          </button>
        </form>
      </div>

      <button
        onClick={toggleRest}
        className={`w-full rounded py-2 text-sm font-medium ${
          isRest
            ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
            : "border border-gray-300 text-gray-600 hover:bg-gray-50"
        }`}
      >
        {isRest ? "休みを解除する" : "今日は休みにする"}
      </button>

      <div className="space-y-3 rounded border border-gray-200 p-4">
        <h3 className="text-sm font-bold">作業時間</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            max="24"
            value={workHours}
            onChange={(e) => setWorkHours(e.target.value)}
            onBlur={(e) => saveWorkHours(e.target.value, workMinutes)}
            placeholder="0"
            className="w-16 rounded border border-gray-300 px-2 py-1 text-sm text-center focus:border-blue-500 focus:outline-none"
          />
          <span className="text-sm">時間</span>
          <input
            type="number"
            min="0"
            max="59"
            value={workMinutes}
            onChange={(e) => setWorkMinutes(e.target.value)}
            onBlur={(e) => saveWorkHours(workHours, e.target.value)}
            placeholder="0"
            className="w-16 rounded border border-gray-300 px-2 py-1 text-sm text-center focus:border-blue-500 focus:outline-none"
          />
          <span className="text-sm">分</span>
        </div>

        <h3 className="text-sm font-bold">一言コメント</h3>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={(e) => saveComment(e.target.value)}
          placeholder="今日の振り返りなど..."
          rows={2}
          className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none resize-none"
        />
      </div>
    </div>
  );
}
