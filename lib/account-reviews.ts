import { auth } from "./account";
import { getExerciseById, isDrill } from "./catalog";

export const accountToday = () => new Date().toISOString().slice(0, 10);

export async function readReviews(learner: string, id?: string) {
  if (!auth) throw new Error("Account unavailable");
  const query = auth.from("practice_reviews").select("exercise_id,due_date")
    .eq("learner_id", learner);
  if (id) query.eq("exercise_id", id);
  const { data, error } = await query.order("due_date").order("exercise_id");
  if (error) throw error;
  return data.flatMap(row => {
    const question = getExerciseById(row.exercise_id);
    return question && !isDrill(question) && typeof row.due_date === "string"
      ? [{ question, date: row.due_date as string }] : [];
  });
}
