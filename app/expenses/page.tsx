
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Expense = {
  id: string;
  description: string;
  category: string;
  amount: number;
  expense_date: string;
  payment_method: string | null;
  notes: string | null;
};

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

const PAYMENT_METHODS = [
  "UPI",
  "Cash",
  "Credit Card",
  "Debit Card",
  "Bank Transfer",
  "Other",
];

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => today().slice(0, 7) + "-01";

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export default function ExpensesPage() {
  const supabase = createClient();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState("");

  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Food");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(today());
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [selectedMonth, setSelectedMonth] = useState(
    today().slice(0, 7)
  );
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  async function loadExpenses(uid?: string) {
    const id = uid || userId;
    if (!id) return;

    setLoading(true);

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", id)
      .order("expense_date", { ascending: false });

    if (error) {
      alert("Could not load expenses: " + error.message);
    } else {
      setExpenses((data || []) as Expense[]);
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
      await loadExpenses(data.user.id);
    }

    initialise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const monthExpenses = useMemo(
    () =>
      expenses.filter((expense) =>
        expense.expense_date.startsWith(selectedMonth)
      ),
    [expenses, selectedMonth]
  );

  const totalExpense = monthExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const filteredExpenses = monthExpenses.filter((expense) => {
    const matchesSearch =
      expense.description.toLowerCase().includes(search.toLowerCase()) ||
      expense.category.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      filterCategory === "All" ||
      expense.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  const categoryTotals = CATEGORIES.map((name) => ({
    name,
    total: monthExpenses
      .filter((expense) => expense.category === name)
      .reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
  }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  function resetForm() {
    setDescription("");
    setCategory("Food");
    setAmount("");
    setExpenseDate(today());
    setPaymentMethod("UPI");
    setNotes("");
    setEditingId(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId) return;

    const numericAmount = Number(amount);

    if (!description.trim() || !numericAmount || numericAmount <= 0) {
      alert("Please enter a description and a valid amount.");
      return;
    }

    setSaving(true);

    const payload = {
      user_id: userId,
      description: description.trim(),
      category,
      amount: numericAmount,
      expense_date: expenseDate,
      payment_method: paymentMethod,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("expenses")
          .update(payload)
          .eq("id", editingId)
          .eq("user_id", userId)
      : await supabase.from("expenses").insert(payload);

    if (result.error) {
      alert("Could not save expense: " + result.error.message);
    } else {
      resetForm();
      await loadExpenses();
    }

    setSaving(false);
  }

  function startEditing(expense: Expense) {
    setEditingId(expense.id);
    setDescription(expense.description);
    setCategory(expense.category);
    setAmount(String(expense.amount));
    setExpenseDate(expense.expense_date);
    setPaymentMethod(expense.payment_method || "Other");
    setNotes(expense.notes || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteExpense(id: string) {
    if (!confirm("Delete this expense?")) return;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert("Could not delete expense: " + error.message);
    } else {
      await loadExpenses();
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-emerald-600";

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-4 py-8 text-gray-900 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
              NIVARA
            </p>
            <h1 className="mt-2 text-3xl font-bold">Expense Tracker</h1>
            <p className="mt-2 text-gray-600">
              Track your spending and understand where your money goes.
            </p>
          </div>

          <a
            href="/dashboard"
            className="rounded-xl border border-gray-300 bg-white px-5 py-3 font-medium hover:bg-gray-50"
          >
            ← Dashboard
          </a>
        </div>

        <section className="mb-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total expenses this month</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {money(totalExpense)}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {monthExpenses.length} recorded expenses
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <label className="text-sm text-gray-500">
              Select month
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className={`${inputClass} mt-2`}
            />
          </div>
        </section>

        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            {editingId ? "Edit Expense" : "Add New Expense"}
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Description
              </label>
              <input
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Grocery shopping"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Amount (₹)
              </label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="e.g. 1500"
                className={inputClass}
              />
            </div>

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
                Expense date
              </label>
              <input
                required
                type="date"
                value={expenseDate}
                onChange={(event) => setExpenseDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Payment method
              </label>
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className={inputClass}
              >
                {PAYMENT_METHODS.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Notes (optional)
              </label>
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Additional details"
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
                    ? "Update Expense"
                    : "Add Expense"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-gray-300 px-6 py-3 font-medium"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">Spending by Category</h2>

          {categoryTotals.length === 0 ? (
            <p className="text-gray-500">No expenses recorded this month.</p>
          ) : (
            <div className="space-y-4">
              {categoryTotals.map((item) => (
                <div key={item.name}>
                  <div className="mb-1 flex justify-between gap-4 text-sm">
                    <span className="font-medium">{item.name}</span>
                    <span className="font-semibold">{money(item.total)}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${totalExpense > 0 ? (item.total / totalExpense) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Expense History</h2>

            <p className="text-sm text-gray-500">
              {filteredExpenses.length} entries
            </p>
          </div>

          <div className="mb-5 grid gap-3 md:grid-cols-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search expenses..."
              className={inputClass}
            />

            <select
              value={filterCategory}
              onChange={(event) => setFilterCategory(event.target.value)}
              className={inputClass}
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">Loading expenses...</p>
          ) : filteredExpenses.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No expenses found for this month.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredExpenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{expense.description}</p>
                    <p className="mt-1 text-sm text-gray-500">
                      {expense.category} · {expense.expense_date} ·{" "}
                      {expense.payment_method || "Other"}
                    </p>
                    {expense.notes && (
                      <p className="mt-1 text-sm text-gray-500">
                        {expense.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="font-bold text-red-600">
                      {money(Number(expense.amount))}
                    </p>
                    <button
                      onClick={() => startEditing(expense)}
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteExpense(expense.id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
