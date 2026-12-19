
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Rent",
  "Utilities",
  "Shopping",
  "Healthcare",
  "Education",
  "Entertainment",
  "Travel",
  "EMI",
  "Insurance",
  "Other",
];

type Budget = {
  id: string;
  category: string;
  month_start: string;
  budget_amount: number;
};

type Expense = {
  id: string;
  category: string;
  amount: number;
  expense_date: string;
};

const currentMonth = () => new Date().toISOString().slice(0, 7);

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export default function BudgetsPage() {
  const supabase = createClient();

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [category, setCategory] = useState("Food");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-emerald-600";

  async function loadData(uid: string, month: string) {
    setLoading(true);

    const monthStart = `${month}-01`;
    const lastDay = new Date(
      Number(month.slice(0, 4)),
      Number(month.slice(5, 7)),
      0
    ).getDate();
    const monthEnd = `${month}-${String(lastDay).padStart(2, "0")}`;

    const [budgetResult, expenseResult] = await Promise.all([
      supabase
        .from("monthly_budgets")
        .select("*")
        .eq("user_id", uid)
        .eq("month_start", monthStart)
        .order("category"),

      supabase
        .from("expenses")
        .select("id, category, amount, expense_date")
        .eq("user_id", uid)
        .gte("expense_date", monthStart)
        .lte("expense_date", monthEnd),
    ]);

    if (budgetResult.error) {
      alert("Could not load budgets: " + budgetResult.error.message);
    } else {
      setBudgets((budgetResult.data || []) as Budget[]);
    }

    if (expenseResult.error) {
      alert("Could not load expenses: " + expenseResult.error.message);
    } else {
      setExpenses((expenseResult.data || []) as Expense[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    async function initialise() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/login";
        return;
      }

      setUserId(data.user.id);
      await loadData(data.user.id, selectedMonth);
    }

    initialise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (userId) {
      loadData(userId, selectedMonth);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, userId]);

  const budgetRows = useMemo(() => {
    return budgets.map((budget) => {
      const spent = expenses
        .filter((expense) => expense.category === budget.category)
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

      const limit = Number(budget.budget_amount);
      const remaining = limit - spent;
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;

      return {
        ...budget,
        spent,
        remaining,
        percentage,
        exceeded: spent > limit,
      };
    });
  }, [budgets, expenses]);

  const totalBudget = budgetRows.reduce(
    (sum, item) => sum + Number(item.budget_amount),
    0
  );

  const totalSpent = budgetRows.reduce(
    (sum, item) => sum + item.spent,
    0
  );

  const totalRemaining = totalBudget - totalSpent;

  const totalExpenses = expenses.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const unbudgetedExpenses = Math.max(0, totalExpenses - totalSpent);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(budgetAmount);

    if (!amount || amount <= 0 || !userId) {
      alert("Please enter a valid budget amount.");
      return;
    }

    setSaving(true);

    const payload = {
      user_id: userId,
      category,
      month_start: `${selectedMonth}-01`,
      budget_amount: amount,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("monthly_budgets")
          .update(payload)
          .eq("id", editingId)
          .eq("user_id", userId)
      : await supabase.from("monthly_budgets").upsert(payload, {
          onConflict: "user_id,category,month_start",
        });

    if (result.error) {
      alert("Could not save budget: " + result.error.message);
    } else {
      resetForm();
      await loadData(userId, selectedMonth);
    }

    setSaving(false);
  }

  function resetForm() {
    setCategory("Food");
    setBudgetAmount("");
    setEditingId(null);
  }

  function editBudget(budget: Budget) {
    setEditingId(budget.id);
    setCategory(budget.category);
    setBudgetAmount(String(budget.budget_amount));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteBudget(id: string) {
    if (!confirm("Delete this monthly budget?")) return;

    const { error } = await supabase
      .from("monthly_budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert("Could not delete budget: " + error.message);
    } else {
      await loadData(userId, selectedMonth);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-gray-900 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
              NIVARA
            </p>
            <h1 className="mt-2 text-3xl font-bold">Monthly Budget Tracker</h1>
            <p className="mt-2 text-gray-600">
              Plan your spending and stay within your monthly limits.
            </p>
          </div>

          <a
            href="/dashboard"
            className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-medium hover:bg-gray-50"
          >
            ← Dashboard
          </a>
        </div>

        <section className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-medium">
            Select budget month
          </label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className={inputClass}
          />
        </section>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Budget</p>
            <p className="mt-2 text-2xl font-bold">{money(totalBudget)}</p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Budgeted Spending</p>
            <p className="mt-2 text-2xl font-bold text-red-600">
              {money(totalSpent)}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Budget Remaining</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                totalRemaining < 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {money(totalRemaining)}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Unbudgeted Expenses</p>
            <p className="mt-2 text-2xl font-bold text-orange-600">
              {money(unbudgetedExpenses)}
            </p>
          </div>
        </section>

        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            {editingId ? "Edit Budget" : "Set Monthly Budget"}
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Category
              </label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={inputClass}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Monthly budget amount (₹)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={budgetAmount}
                onChange={(event) => setBudgetAmount(event.target.value)}
                placeholder="e.g. 10000"
                className={inputClass}
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Budget"
                    : "Save Budget"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-gray-300 px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Category Budget Overview</h2>
            <span className="text-sm text-gray-500">
              {selectedMonth}
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">Loading budgets...</p>
          ) : budgetRows.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No budgets set for this month. Add your first budget above.
            </p>
          ) : (
            <div className="space-y-5">
              {budgetRows.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold">{item.category}</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Spent {money(item.spent)} of {money(Number(item.budget_amount))}
                      </p>
                    </div>

                    <div className="text-right">
                      <p
                        className={`font-bold ${
                          item.exceeded ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {item.exceeded
                          ? `${money(Math.abs(item.remaining))} over budget`
                          : `${money(item.remaining)} remaining`}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {Math.round(item.percentage)}% used
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${
                        item.exceeded
                          ? "bg-red-600"
                          : item.percentage >= 80
                            ? "bg-orange-500"
                            : "bg-emerald-600"
                      }`}
                      style={{
                        width: `${Math.min(100, item.percentage)}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <button
                      onClick={() => editBudget(item)}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteBudget(item.id)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="mt-5 text-sm text-gray-500">
          Budget spending is calculated from recorded expenses in the same
          category and month. Expenses without a matching category budget are
          shown as unbudgeted expenses.
        </p>
      </div>
    </main>
  );
}
