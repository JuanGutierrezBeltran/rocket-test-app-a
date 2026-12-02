"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

const TASKS_PATH = "/protected/tasks";

export async function addTask(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const rawCategory = formData.get("category_id");
  const categoryId = rawCategory ? Number(rawCategory) : null;

  const supabase = await createClient();
  // user_id is filled in by the database (default auth.uid()).
  const { error } = await supabase.from("tasks").insert({
    title: title.slice(0, 200),
    category_id:
      categoryId !== null && Number.isInteger(categoryId) ? categoryId : null,
  });
  if (error) throw new Error(error.message);

  revalidatePath(TASKS_PATH);
}

export async function toggleTask(formData: FormData) {
  const id = Number(formData.get("id"));
  const done = formData.get("done") === "true";

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ done: !done })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(TASKS_PATH);
}

export async function deleteTask(formData: FormData) {
  const id = Number(formData.get("id"));

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(TASKS_PATH);
}
