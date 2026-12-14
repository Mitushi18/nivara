
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Income = {
  id: string;
  user_id: string;
  source_name: string;
  category: string;
  amount: number;
  frequency: string;
  received_date: string | null;
  next_expected_date: string | null;
  is_active: boolean;
  notes: string | null;
};

export default function IncomePage() {
  const supabase = createClient();
  const router = useRouter();

  const [income, setIncome] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [sourceName, setSourceName] = useState("");
  const [category, setCategory] = useState("Salary");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [receivedDate, setReceivedDate] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadIncome = async () => {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("income_sources")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setIncome((data || []) as Income[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadIncome();
  }, []);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const monthlyIncome = income
    .filter((item) => item.is_active)
    .reduce((total, item) => {
      const value = Number(item.amount || 0);

      if (item.frequency === "monthly") return total + value;
      if (item.frequency === "quarterly") return total + value / 3;

      // Support older weekly records already saved in the database.
      if (item.frequency === "weekly") return total + (value * 52) / 12;

      if (item.frequency === "yearly") return total + value / 12;

      return total;
    }, 0);

  const annualIncome = monthlyIncome * 12;

  const resetForm = () => {
    setSourceName("");
    setAmount("");
    setCategory("Salary");
    setFrequency("monthly");
    setReceivedDate("");
    setNextDate("");
    setNotes("");
    setEditingId(null);
  };

  const handleAddIncome = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      setSaving(false);
      return;
    }

    const value = Number(amount);

    if (!sourceName.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter a valid income source and amount.");
      setSaving(false);
      return;
    }

    const record = {
      source_name: sourceName.trim(),
      category,
      amount: value,
      frequency,
      received_date: receivedDate || null,
      next_expected_date: nextDate || null,
      notes: notes.trim() || null,
    };

    const result = editingId
      ? await supabase
          .from("income_sources")
          .update(record)
          .eq("id", editingId)
          .eq("user_id", user.id)
          .select("id")
      : await supabase
          .from("income_sources")
          .insert({
            ...record,
            user_id: user.id,
          })
          .select("id");

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    if (editingId && (!result.data || result.data.length === 0)) {
      setError("No record was updated. Please refresh and try again.");
      setSaving(false);
      return;
    }

    const wasEditing = Boolean(editingId);

    resetForm();

    setMessage(
      wasEditing
        ? "Income updated successfully."
        : "Income added successfully."
    );

    await loadIncome();
    setSaving(false);
  };

  const handleEdit = (item: Income) => {
    setError("");
    setMessage("");

    setEditingId(item.id);
    setSourceName(item.source_name);
    setCategory(item.category);
    setAmount(String(item.amount));
    setFrequency(item.frequency);
    setReceivedDate(item.received_date || "");
    setNextDate(item.next_expected_date || "");
    setNotes(item.notes || "");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleCancelEdit = () => {
    resetForm();
    setError("");
    setMessage("Editing cancelled.");
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this income record?")) return;

    setError("");
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("income_sources")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setError(error.message);
      return;
    }

    if (editingId === id) {
      resetForm();
    }

    setMessage("Income record deleted.");
    await loadIncome();
  };

  const handleToggle = async (item: Income) => {
    setError("");
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("income_sources")
      .update({ is_active: !item.is_active })
      .eq("id", item.id)
      .eq("user_id", user.id);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage(
      item.is_active
        ? "Income source deactivated."
        : "Income source activated."
    );

    await loadIncome();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f5] p-8">
        Loading your income records...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5]">
      <nav className="border-b bg-white px-5 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link
            href="/dashboard"
            className="text-2xl font-bold text-[#26352b]"
          >
            Nivara
          </Link>

          <Link
            href="/dashboard"
            className="text-sm font-medium text-[#5d8a68]"
          >
            Back to Dashboard
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-5 py-8">
        <div>
          <p className="text-sm font-medium text-[#5d8a68]">
            Manage your earnings
          </p>

          <h1 className="mt-1 text-3xl font-bold text-[#26352b]">
            Income Tracker
          </h1>

          <p className="mt-2 text-gray-600">
            Track salary, business income, rental income and more.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {message}
          </div>
        )}

        <section className="mt-7 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl bg-[#315c3b] p-6 text-white">
            <p className="text-sm text-white/70">
              Estimated Monthly Recurring Income
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              {formatCurrency(monthlyIncome)}
            </h2>
          </div>

          <div className="rounded-2xl border bg-white p-6">
            <p className="text-sm text-gray-500">
              Estimated Annual Recurring Income
            </p>
            <h2 className="mt-3 text-3xl font-bold text-[#26352b]">
              {formatCurrency(annualIncome)}
            </h2>
          </div>
        </section>

        <section className="mt-7 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#26352b]">
            {editingId ? "Edit Income" : "Add New Income"}
          </h2>

          <form onSubmit={handleAddIncome} className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Income source
                </label>
                <input
                  required
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g. Monthly salary"
                  className="w-full rounded-xl border p-3 outline-none focus:border-[#5d8a68]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border bg-white p-3"
                >
                  <option>Salary</option>
                  <option>Business</option>
                  <option>Rental Income</option>
                  <option>Freelance</option>
                  <option>Interest</option>
                  <option>Dividends</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Amount (₹)
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="w-full rounded-xl border bg-white p-3"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                  <option value="one_time">One time</option>
                  <option value="weekly" disabled>
                    Weekly (old records only)
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Received date
                </label>
                <input
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Next expected date
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full rounded-xl border p-3"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional information"
                rows={3}
                className="w-full rounded-xl border p-3"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#315c3b] px-6 py-3 font-semibold text-white hover:bg-[#264a30] disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Income"
                    : "+ Add Income"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="rounded-xl border px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#26352b]">
            Your Income Records
          </h2>

          <div className="mt-4 space-y-3">
            {income.length === 0 ? (
              <div className="rounded-2xl border border-dashed bg-white p-8 text-center text-gray-500">
                No income records yet. Add your first income above.
              </div>
            ) : (
              income.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="font-semibold text-[#26352b]">
                      {item.source_name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {item.category} · {item.frequency.replace("_", " ")}
                    </p>

                    {item.next_expected_date && (
                      <p className="mt-1 text-xs text-gray-500">
                        Next expected: {item.next_expected_date}
                      </p>
                    )}

                    <p className="mt-1 text-xs">
                      {item.is_active ? (
                        <span className="text-green-700">Active</span>
                      ) : (
                        <span className="text-gray-500">Inactive</span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <p className="font-bold text-[#26352b]">
                      {formatCurrency(Number(item.amount))}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-100"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      className="text-sm text-[#5d8a68] hover:underline"
                    >
                      {item.is_active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-sm text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
