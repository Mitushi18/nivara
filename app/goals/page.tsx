
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Goal = {
  id: string;
  goal_name: string;
  target_amount: number;
  saved_amount: number;
  target_date: string | null;
  notes: string | null;
};

export default function GoalsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [goalName, setGoalName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [savedAmount, setSavedAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  async function loadGoals() {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("financial_goals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setGoals(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadGoals();
  }, []);

  function resetForm() {
    setGoalName("");
    setTargetAmount("");
    setSavedAmount("");
    setTargetDate("");
    setNotes("");
    setEditingId(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const target = Number(targetAmount);
    const saved = Number(savedAmount || 0);

    if (!goalName.trim() || target <= 0 || saved < 0 || !Number.isFinite(target) || !Number.isFinite(saved)) {
      setError("Enter a valid goal name and amounts.");
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      setSaving(false);
      return;
    }

    const goalData = {
      goal_name: goalName.trim(),
      target_amount: target,
      saved_amount: saved,
      target_date: targetDate || null,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("financial_goals")
          .update(goalData)
          .eq("id", editingId)
          .eq("user_id", user.id)
      : await supabase
          .from("financial_goals")
          .insert({ ...goalData, user_id: user.id });

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(editingId ? "Goal updated successfully!" : "Goal created successfully!");
      resetForm();
      await loadGoals();
    }

    setSaving(false);
  }

  function handleEdit(goal: Goal) {
    setEditingId(goal.id);
    setGoalName(goal.goal_name);
    setTargetAmount(String(goal.target_amount));
    setSavedAmount(String(goal.saved_amount));
    setTargetDate(goal.target_date || "");
    setNotes(goal.notes || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this goal?")) return;

    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("financial_goals")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      setSuccess("Goal deleted successfully.");
      await loadGoals();
    }
  }

  const totalTarget = goals.reduce(
    (sum, goal) => sum + Number(goal.target_amount || 0),
    0
  );

  const totalSaved = goals.reduce(
    (sum, goal) => sum + Number(goal.saved_amount || 0),
    0
  );

  const completedGoals = goals.filter(
    (goal) => Number(goal.target_amount) > 0 &&
      Number(goal.saved_amount) >= Number(goal.target_amount)
  ).length;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="mb-3 inline-block text-sm text-slate-400 hover:text-white">
              ← Back to Dashboard
            </Link>
            <h1 className="text-3xl font-bold">Financial Goals</h1>
            <p className="mt-2 text-slate-400">
              Plan your savings and track your financial dreams.
            </p>
          </div>
          <Link href="/dashboard" className="rounded-xl border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800">
            Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
            {success}
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Target</p>
            <p className="mt-2 text-2xl font-bold">{formatCurrency(totalTarget)}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Saved</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">{formatCurrency(totalSaved)}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Goals Completed</p>
            <p className="mt-2 text-2xl font-bold">{completedGoals} / {goals.length}</p>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold">
            {editingId ? "Edit Financial Goal" : "Create a New Goal"}
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-slate-300">Goal Name</label>
              <input
                required
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="e.g. Emergency Fund"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Target Amount (₹)</label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="500000"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Already Saved (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={savedAmount}
                onChange={(e) => setSavedAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">Notes (Optional)</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add details about your goal..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                disabled={saving}
                type="submit"
                className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Update Goal" : "Create Goal"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-700 px-6 py-3 hover:bg-slate-800"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <h2 className="mb-5 text-xl font-semibold">Your Savings Goals</h2>

          {loading ? (
            <p className="text-slate-400">Loading goals...</p>
          ) : goals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center">
              <p className="text-lg font-semibold">No goals added yet</p>
              <p className="mt-2 text-sm text-slate-400">
                Create your first financial goal above.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {goals.map((goal) => {
                const target = Number(goal.target_amount || 0);
                const saved = Number(goal.saved_amount || 0);
                const percentage = target > 0
                  ? Math.min(100, Math.max(0, (saved / target) * 100))
                  : 0;
                const completed = target > 0 && saved >= target;

                return (
                  <div key={goal.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{goal.goal_name}</h3>
                        {goal.target_date && (
                          <p className="mt-1 text-xs text-slate-400">
                            Target date: {new Date(goal.target_date + "T00:00:00").toLocaleDateString("en-IN")}
                          </p>
                        )}
                      </div>
                      {completed && (
                        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex justify-between gap-3 text-sm">
                      <span className="text-slate-400">Saved: {formatCurrency(saved)}</span>
                      <span className="font-medium">Target: {formatCurrency(target)}</span>
                    </div>

                    <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="mt-2 flex justify-between text-xs text-slate-400">
                      <span>{percentage.toFixed(1)}% completed</span>
                      <span>{formatCurrency(Math.max(0, target - saved))} remaining</span>
                    </div>

                    {goal.notes && (
                      <p className="mt-4 whitespace-pre-wrap text-sm text-slate-400">
                        {goal.notes}
                      </p>
                    )}

                    <div className="mt-5 flex gap-3 border-t border-slate-800 pt-4">
                      <button
                        onClick={() => handleEdit(goal)}
                        className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(goal.id)}
                        className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
