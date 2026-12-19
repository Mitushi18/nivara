
"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AddLiabilityPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Personal Loan");
  const [value, setValue] = useState("");

  const [emiEnabled, setEmiEnabled] = useState(false);
  const [emiAmount, setEmiAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [totalEmis, setTotalEmis] = useState("");
  const [paidEmis, setPaidEmis] = useState("0");
  const [nextEmiDate, setNextEmiDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    const numericValue = Number(value);

    if (!name.trim()) {
      setError("Please enter a liability name.");
      setLoading(false);
      return;
    }

    if (!value || !Number.isFinite(numericValue) || numericValue <= 0) {
      setError("Please enter a valid outstanding amount.");
      setLoading(false);
      return;
    }

    let emiDetails = {
      emi_enabled: false,
      emi_amount: null as number | null,
      annual_interest_rate: null as number | null,
      total_emi_count: null as number | null,
      paid_emi_count: 0,
      next_emi_date: null as string | null,
    };

    if (emiEnabled) {
      const monthlyEmi = Number(emiAmount);
      const annualRate = Number(interestRate);
      const total = Number(totalEmis);
      const paid = Number(paidEmis);

      if (
        !emiAmount ||
        !Number.isFinite(monthlyEmi) ||
        monthlyEmi <= 0
      ) {
        setError("Enter a valid monthly EMI amount.");
        setLoading(false);
        return;
      }

      if (
        interestRate === "" ||
        !Number.isFinite(annualRate) ||
        annualRate < 0 ||
        annualRate > 100
      ) {
        setError("Enter a valid annual interest rate between 0 and 100.");
        setLoading(false);
        return;
      }

      if (
        !totalEmis ||
        !Number.isInteger(total) ||
        total <= 0
      ) {
        setError("Enter a valid total number of EMIs.");
        setLoading(false);
        return;
      }

      if (
        !Number.isInteger(paid) ||
        paid < 0 ||
        paid > total
      ) {
        setError("Paid EMIs must be between zero and total EMIs.");
        setLoading(false);
        return;
      }

      if (!nextEmiDate && paid < total) {
        setError("Please enter the next EMI deduction date.");
        setLoading(false);
        return;
      }

      emiDetails = {
        emi_enabled: true,
        emi_amount: monthlyEmi,
        annual_interest_rate: annualRate,
        total_emi_count: total,
        paid_emi_count: paid,
        next_emi_date: nextEmiDate || null,
      };
    }

    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { error } = await supabase.from("liabilities").insert({
        user_id: user.id,
        name: name.trim(),
        category,
        value: numericValue,
        currency: "INR",
        ...emiDetails,
      });

      if (error) {
        throw new Error(error.message);
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save liability."
      );
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f4]">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Nivara<span className="text-[#5d8a68]">.</span>
          </Link>

          <Link
            href="/dashboard"
            className="text-sm font-medium hover:text-[#5d8a68]"
          >
            ← Dashboard
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-2xl px-6 py-12">
        <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-widest text-red-600">
            Liabilities
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Add a liability
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            Add loans, credit-card debt or any other amount that you
            currently owe.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-medium">
                Liability name
              </label>

              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. HDFC Home Loan"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#5d8a68] focus:ring-2 focus:ring-[#5d8a68]/20"
              />
            </div>

            <div>
              <label
                htmlFor="category"
                className="mb-2 block text-sm font-medium"
              >
                Category
              </label>

              <select
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68] focus:ring-2 focus:ring-[#5d8a68]/20"
              >
                <option value="Home Loan">Home Loan</option>
                <option value="Car Loan">Car Loan</option>
                <option value="Personal Loan">Personal Loan</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Education Loan">Education Loan</option>
                <option value="Business Loan">Business Loan</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="value"
                className="mb-2 block text-sm font-medium"
              >
                Outstanding amount (₹)
              </label>

              <input
                id="value"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="e.g. 250000"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#5d8a68] focus:ring-2 focus:ring-[#5d8a68]/20"
              />

              <p className="mt-2 text-xs text-gray-500">
                Enter the amount that you currently still owe.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 p-5">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={emiEnabled}
                  onChange={(event) => setEmiEnabled(event.target.checked)}
                  className="h-5 w-5 accent-[#5d8a68]"
                />

                <span className="font-semibold">
                  Enable EMI tracking for this liability
                </span>
              </label>

              {emiEnabled && (
                <div className="mt-5 space-y-5">
                  <div>
                    <label
                      htmlFor="emiAmount"
                      className="mb-2 block text-sm font-medium"
                    >
                      Monthly EMI amount (₹)
                    </label>

                    <input
                      id="emiAmount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={emiAmount}
                      onChange={(event) => setEmiAmount(event.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="interestRate"
                      className="mb-2 block text-sm font-medium"
                    >
                      Annual interest rate (%)
                    </label>

                    <input
                      id="interestRate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.001"
                      required
                      value={interestRate}
                      onChange={(event) => setInterestRate(event.target.value)}
                      placeholder="e.g. 8.5"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3"
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="totalEmis"
                        className="mb-2 block text-sm font-medium"
                      >
                        Total number of EMIs
                      </label>

                      <input
                        id="totalEmis"
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={totalEmis}
                        onChange={(event) => setTotalEmis(event.target.value)}
                        placeholder="e.g. 120"
                        className="w-full rounded-xl border border-gray-300 px-4 py-3"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="paidEmis"
                        className="mb-2 block text-sm font-medium"
                      >
                        EMIs already paid
                      </label>

                      <input
                        id="paidEmis"
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={paidEmis}
                        onChange={(event) => setPaidEmis(event.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="nextEmiDate"
                      className="mb-2 block text-sm font-medium"
                    >
                      Next EMI deduction date
                    </label>

                    <input
                      id="nextEmiDate"
                      type="date"
                      required={Number(paidEmis) < Number(totalEmis)}
                      value={nextEmiDate}
                      onChange={(event) => setNextEmiDate(event.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3"
                    />
                  </div>

                  <p className="text-xs leading-5 text-gray-500">
                    Enter your current loan balance, interest rate and EMI
                    details. Nivara will use these details for EMI tracking.
                    Automatic bank deductions are not performed.
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#172019] px-5 py-3.5 font-medium text-white transition hover:bg-[#2a382d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Saving..." : "Save liability"}
            </button>
          </form>

          <div className="mt-8 rounded-2xl bg-[#f7f8f4] p-5">
            <h2 className="text-sm font-semibold text-gray-900">
              Why this matters
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Nivara subtracts your outstanding liabilities from your
              total assets to calculate your actual net worth.
            </p>

            <div className="mt-4 rounded-xl bg-white p-4 text-sm">
              <span className="font-medium">Net Worth</span>
              <span className="mx-2 text-gray-400">=</span>
              <span className="text-[#5d8a68]">Total Assets</span>
              <span className="mx-2 text-gray-400">−</span>
              <span className="text-red-600">Total Liabilities</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
