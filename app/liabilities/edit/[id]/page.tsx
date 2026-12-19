
"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function EditLiabilityPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const supabase = createClient();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Home Loan");
  const [value, setValue] = useState("");

  const [emiEnabled, setEmiEnabled] = useState(false);
  const [emiAmount, setEmiAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [totalEmis, setTotalEmis] = useState("");
  const [paidEmis, setPaidEmis] = useState("0");
  const [nextEmiDate, setNextEmiDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const loadLiability = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("liabilities")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
        return;
      }

      setName(data.name || "");
      setCategory(data.category || "Home Loan");
      setValue(String(data.value ?? ""));

      setEmiEnabled(Boolean(data.emi_enabled));
      setEmiAmount(
        data.emi_amount != null ? String(data.emi_amount) : ""
      );
      setInterestRate(
        data.annual_interest_rate != null
          ? String(data.annual_interest_rate)
          : ""
      );
      setTotalEmis(
        data.total_emi_count != null
          ? String(data.total_emi_count)
          : ""
      );
      setPaidEmis(String(data.paid_emi_count ?? 0));
      setNextEmiDate(data.next_emi_date || "");

      setLoading(false);
    };

    loadLiability();
  }, [id, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      setErrorMessage("Please enter a liability name.");
      return;
    }

    const numericValue = Number(value);

    if (
      value === "" ||
      !Number.isFinite(numericValue) ||
      numericValue < 0
    ) {
      setErrorMessage("Please enter a valid outstanding amount.");
      return;
    }

    let emiData = {
      emi_enabled: false,
      emi_amount: null as number | null,
      annual_interest_rate: null as number | null,
      total_emi_count: null as number | null,
      paid_emi_count: 0,
      next_emi_date: null as string | null,
    };

    if (emiEnabled) {
      const monthlyAmount = Number(emiAmount);
      const rate = Number(interestRate);
      const total = Number(totalEmis);
      const paid = Number(paidEmis);

      if (
        emiAmount === "" ||
        !Number.isFinite(monthlyAmount) ||
        monthlyAmount <= 0
      ) {
        setErrorMessage("Please enter a valid monthly EMI amount.");
        return;
      }

      if (
        interestRate === "" ||
        !Number.isFinite(rate) ||
        rate < 0 ||
        rate > 100
      ) {
        setErrorMessage("Please enter a valid annual interest rate (0–100%).");
        return;
      }

      if (
        totalEmis === "" ||
        !Number.isInteger(total) ||
        total <= 0
      ) {
        setErrorMessage("Please enter a valid total number of EMIs.");
        return;
      }

      if (
        paidEmis === "" ||
        !Number.isInteger(paid) ||
        paid < 0 ||
        paid > total
      ) {
        setErrorMessage(
          "Paid EMIs must be between zero and the total number of EMIs."
        );
        return;
      }

      if (paid < total && !nextEmiDate) {
        setErrorMessage("Please select your next EMI date.");
        return;
      }

      emiData = {
        emi_enabled: true,
        emi_amount: monthlyAmount,
        annual_interest_rate: rate,
        total_emi_count: total,
        paid_emi_count: paid,
        next_emi_date: paid < total ? nextEmiDate : null,
      };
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

    const { error } = await supabase
      .from("liabilities")
      .update({
        name: name.trim(),
        category,
        value: numericValue,
        currency: "INR",
        ...emiData,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setErrorMessage(error.message);
      setSaving(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
        <div className="mx-auto max-w-xl">
          <p className="text-gray-600">Loading liability...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
      <div className="mx-auto max-w-xl">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-[#5d8a68] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-bold text-[#26352b]">
            Edit Liability
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Update your loan, outstanding balance and EMI information.
          </p>

          {errorMessage && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Liability Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Home Loan"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#5d8a68]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68]"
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
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Outstanding Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 500000"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#5d8a68]"
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#f8faf7] p-5">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={emiEnabled}
                  onChange={(e) => setEmiEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#5d8a68]"
                />
                <span className="font-semibold text-[#26352b]">
                  Enable EMI Tracking
                </span>
              </label>

              {emiEnabled && (
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Monthly EMI Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={emiAmount}
                      onChange={(e) => setEmiAmount(e.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Annual Interest Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.001"
                      value={interestRate}
                      onChange={(e) => setInterestRate(e.target.value)}
                      placeholder="e.g. 9.5"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Total Number of EMIs
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={totalEmis}
                      onChange={(e) => setTotalEmis(e.target.value)}
                      placeholder="e.g. 120"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      EMIs Already Paid
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={paidEmis}
                      onChange={(e) => setPaidEmis(e.target.value)}
                      placeholder="e.g. 31"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Next EMI Date
                    </label>
                    <input
                      type="date"
                      value={nextEmiDate}
                      onChange={(e) => setNextEmiDate(e.target.value)}
                      disabled={
                        totalEmis !== "" &&
                        paidEmis !== "" &&
                        Number(paidEmis) >= Number(totalEmis)
                      }
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#5d8a68] disabled:bg-gray-100"
                    />
                  </div>

                  <p className="text-xs text-gray-500">
                    Update the next EMI date whenever your repayment schedule changes.
                    Bank deductions are not performed automatically.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#5d8a68] px-5 py-3 font-semibold text-white hover:bg-[#4f7759] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
