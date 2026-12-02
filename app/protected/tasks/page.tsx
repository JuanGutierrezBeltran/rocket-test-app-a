import { redirect } from "next/navigation";
import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addTask, deleteTask, toggleTask } from "./actions";

type Category = { id: number; name: string };
type Task = {
  id: number;
  title: string;
  done: boolean;
  category_id: number | null;
};

async function TaskBoard() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  const [categoriesResult, tasksResult] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    supabase
      .from("tasks")
      .select("id, title, done, category_id")
      .order("created_at", { ascending: false }),
  ]);

  const loadError = categoriesResult.error ?? tasksResult.error;
  if (loadError) {
    return (
      <p className="text-sm text-red-500">
        Could not load data from Supabase: {loadError.message}
      </p>
    );
  }

  const categories = (categoriesResult.data ?? []) as Category[];
  const tasks = (tasksResult.data ?? []) as Task[];
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-8">
      <form
        action={addTask}
        className="flex flex-col gap-4 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="title">New task</Label>
          <Input
            id="title"
            name="title"
            placeholder="What needs doing?"
            required
            maxLength={200}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="category_id">Category</Label>
          <select
            id="category_id"
            name="category_id"
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Add task</Button>
      </form>

      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No tasks yet. Add your first one above.
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-md border">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex items-center justify-between gap-4 p-3"
            >
              <div className="flex flex-col">
                <span
                  className={
                    task.done ? "line-through text-muted-foreground" : ""
                  }
                >
                  {task.title}
                </span>
                <span className="text-xs text-muted-foreground">
                  {task.category_id
                    ? (categoryName.get(task.category_id) ?? "Unknown")
                    : "No category"}
                </span>
              </div>
              <div className="flex gap-2">
                <form action={toggleTask}>
                  <input type="hidden" name="id" value={task.id} />
                  <input type="hidden" name="done" value={String(task.done)} />
                  <Button type="submit" size="sm" variant="outline">
                    {task.done ? "Undo" : "Done"}
                  </Button>
                </form>
                <form action={deleteTask}>
                  <input type="hidden" name="id" value={task.id} />
                  <Button type="submit" size="sm" variant="ghost">
                    Delete
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TasksPage() {
  return (
    <div className="flex-1 w-full flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-bold text-2xl">Your tasks</h1>
        <p className="text-sm text-muted-foreground">
          Stored in Supabase. Each task belongs to the signed-in user.
        </p>
      </div>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Loading…</p>}
      >
        <TaskBoard />
      </Suspense>
    </div>
  );
}
