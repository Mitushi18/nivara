
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type EmiPayment = {
  id: string;
  emi_number: number;
  payment_date: string;
  emi_amount: number;
  principal_amount: number;
  interest_amount: number;
  outstanding_balance: number;
};

export default function EmiPaymentHistoryPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const supabase = createClient();

  const [payments, setPayments] = useState<EmiPayment[]>([]);
  const [loanName, setLoanName] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: liability, error: liabilityError } =
        await supabase
          .from("liabilities")
          .select("name")
          .eq("id", id)
          .eq("user_id", user.id)
          .single();

      if (liabilityError) {
        setErrorMessage(liabilityError.message);
        setLoading(false);
        return;
      }

      setLoanName(liability.name);

      const { data, error } = await supabase
        .from("emi_payment_history")
        .select("*")
        .eq("liability_id", id)
        .eq("user_id", user.id)
        .order("emi_number", { ascending: false });

      if (error) {
        setErrorMessage(error.message);
      } else {
        setPayments(data || []);
      }

      setLoading(false);
    };

    loadHistory();
  }, [id, router]);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));

  const totalPrincipal = payments.reduce(
    (total, payment) =>
      total + Number(payment.principal_amount || 0),
    0
  );

  const totalInterest = payments.reduce(
    (total, payment) =>
      total + Number(payment.interest_amount || 0),
    0
  );

  const totalPaid = payments.reduce(
    (total, payment) =>
      total + Number(payment.emi_amount || 0),
    0
  );

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
        <div className="mx-auto max-w-6xl">
          <p className="text-gray-600">Loading payment history...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-[#5d8a68] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold text-[#26352b]">
            EMI Payment History
          </h1>
          <p className="mt-2 text-gray-500">
            {loanName || "Loan payment records"}
          </p>
        </div>

        {errorMessage && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {errorMessage}
          </div>
        )}

        {!errorMessage && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Total EMI Paid</p>
                <p className="mt-2 text-2xl font-bold text-[#26352b]">
                  {formatCurrency(totalPaid)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Total Principal Paid</p>
                <p className="mt-2 text-2xl font-bold text-[#26352b]">
                  {formatCurrency(totalPrincipal)}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Total Interest Paid</p>
                <p className="mt-2 text-2xl font-bold text-[#26352b]">
                  {formatCurrency(totalInterest)}
                </p>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="border-b border-gray-200 p-5">
                <h2 className="text-lg font-semibold text-[#26352b]">
                  Payment Records
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {payments.length} recorded instalments
                </p>
              </div>

              {payments.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-medium text-gray-700">
                    No EMI payments recorded yet.
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    Confirm an EMI payment on your Dashboard to see it here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="whitespace-nowrap px-5 py-4">EMI No.</th>
                        <th className="whitespace-nowrap px-5 py-4">Date</th>
                        <th className="whitespace-nowrap px-5 py-4">EMI Amount</th>
                        <th className="whitespace-nowrap px-5 py-4">Principal</th>
                        <th className="whitespace-nowrap px-5 py-4">Interest</th>
                        <th className="whitespace-nowrap px-5 py-4">Balance After Payment</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {payments.map((payment) => (
                        <tr key={payment.id}>
                          <td className="whitespace-nowrap px-5 py-4 font-medium">
                            #{payment.emi_number}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4">
                            {new Date(
                              `${payment.payment_date}T12:00:00`
                            ).toLocaleDateString("en-IN")}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 font-medium">
                            {formatCurrency(payment.emi_amount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-green-700">
                            {formatCurrency(payment.principal_amount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-orange-600">
                            {formatCurrency(payment.interest_amount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4">
                            {formatCurrency(payment.outstanding_balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
