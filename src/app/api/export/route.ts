import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateJST, getTodayJST } from "@/lib/date-utils";

export async function GET() {
  const supabase = createAdminClient();

  const [titlesRes, tasksRes, restRes, workRes] =
    await Promise.all([
      supabase
        .from("daily_titles")
        .select("date_jst, title, position")
        .order("date_jst", { ascending: true })
        .order("position", { ascending: true }),
      supabase
        .from("daily_tasks")
        .select("date_jst, task_text, done, position")
        .order("date_jst", { ascending: true })
        .order("position", { ascending: true }),
      supabase
        .from("rest_days")
        .select("date_jst")
        .order("date_jst", { ascending: true }),
      supabase
        .from("work_hours")
        .select("date_jst, work_hours_part, work_minutes_part, comment")
        .order("date_jst", { ascending: true }),
    ]);

  const titles = titlesRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const restDays = restRes.data ?? [];
  const workHours = workRes.data ?? [];

  const dateSet = new Set<string>();
  titles.forEach((t) => dateSet.add(t.date_jst));
  tasks.forEach((t) => dateSet.add(t.date_jst));
  restDays.forEach((r) => dateSet.add(r.date_jst));
  workHours.forEach((w) => dateSet.add(w.date_jst));

  const dates = Array.from(dateSet).sort();

  const titlesByDate = new Map<string, typeof titles>();
  const tasksByDate = new Map<string, typeof tasks>();
  const workByDate = new Map<string, (typeof workHours)[number]>();
  const restSet = new Set(restDays.map((r) => r.date_jst));

  for (const t of titles) {
    const list = titlesByDate.get(t.date_jst) ?? [];
    list.push(t);
    titlesByDate.set(t.date_jst, list);
  }
  for (const t of tasks) {
    const list = tasksByDate.get(t.date_jst) ?? [];
    list.push(t);
    tasksByDate.set(t.date_jst, list);
  }
  for (const w of workHours) {
    workByDate.set(w.date_jst, w);
  }

  const lines: string[] = [];
  lines.push("=".repeat(40));
  lines.push("my-build-up-tool 全データエクスポート");
  lines.push(`出力日時: ${getTodayJST()}`);
  lines.push("=".repeat(40));
  lines.push("");
  lines.push("■ 日次記録");
  lines.push("");

  for (const date of dates) {
    lines.push("-".repeat(30));
    lines.push(formatDateJST(date));
    lines.push("-".repeat(30));

    if (restSet.has(date)) {
      lines.push("休み");
    }

    const dayTitles = titlesByDate.get(date) ?? [];
    if (dayTitles.length > 0) {
      lines.push("[タイトル]");
      for (const t of dayTitles) lines.push(`- ${t.title}`);
    }

    const dayTasks = tasksByDate.get(date) ?? [];
    if (dayTasks.length > 0) {
      lines.push("[タスク]");
      for (const t of dayTasks) {
        lines.push(`${t.done ? "[x]" : "[ ]"} ${t.task_text}`);
      }
    }

    const work = workByDate.get(date);
    if (work) {
      const parts: string[] = [];
      if (work.work_hours_part) parts.push(`${work.work_hours_part}時間`);
      if (work.work_minutes_part) parts.push(`${work.work_minutes_part}分`);
      if (parts.length > 0) lines.push(`作業時間: ${parts.join("")}`);
      if (work.comment) lines.push(`コメント: ${work.comment}`);
    }

    lines.push("");
  }

  const body = lines.join("\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="all-data_${getTodayJST()}.txt"`,
    },
  });
}
