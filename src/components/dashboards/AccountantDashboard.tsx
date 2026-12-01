"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CreditCard, FileSpreadsheet, Plus, Receipt, RefreshCw } from "lucide-react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatedCard, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/utils";

export function AccountantDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState<any[]>([]);
  const [expSummary, setExpSummary] = useState<any>({ totalAmount: 0, currentMonthAmount: 0 });
  const [expensesCount, setExpensesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFinance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dRes, eRes] = await Promise.all([
        fetch("/api/finance/donations"),
        fetch("/api/finance/expenses"),
      ]);
      if (dRes.ok) {
        const dj = await dRes.json();
        setDonations(dj.donations || []);
      }
      if (eRes.ok) {
        const ej = await eRes.json();
        setExpSummary(ej.summary || { totalAmount: 0, currentMonthAmount: 0 });
        setExpensesCount((ej.expenses || []).length);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load ledger summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  if (loading) return <DashboardSkeleton />;

  const totalDonations = donations.reduce((acc, d) => acc + Number(d.amount || 0), 0);
  const netBalance = totalDonations - Number(expSummary.totalAmount || 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA]">
            {user?.displayName || "Accountant Workspace"}
          </h2>
          <p className="text-xs text-[#4F6B7A] dark:text-[#8EB7C2] mt-0.5">
            Live Donations, Expenses &amp; 80G Receipts
          </p>
        </div>
        <span className="text-[10px] font-extrabold text-[#006C78] dark:text-[#10BDB9] uppercase tracking-wider bg-[#DDF7F8] dark:bg-[#123341] px-3 py-1 rounded-full">
          Accountant
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[#EF5350]/12 border border-[#EF5350]/40 text-[#C62828] dark:text-[#FF8A80] text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
          <button type="button" onClick={loadFinance} className="font-bold underline flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <AnimatedCard index={0} className="p-4">
          <span className="text-[11px] font-bold text-[#4DBD75] block">Total Donations</span>
          <span className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA] block mt-1">
            ₹<AnimatedCounter value={Math.round(totalDonations)} />
          </span>
          <span className="text-[10px] font-bold text-[#4DBD75] block mt-1">{donations.length} Receipts Issued</span>
        </AnimatedCard>

        <AnimatedCard index={1} className="p-4">
          <span className="text-[11px] font-bold text-[#EF5350] block">This Month Expense</span>
          <span className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA] block mt-1">
            {formatCurrency(Number(expSummary.currentMonthAmount || 0))}
          </span>
          <span className="text-[10px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block mt-1">
            All-time: {formatCurrency(Number(expSummary.totalAmount || 0))}
          </span>
        </AnimatedCard>

        <AnimatedCard index={2} className="p-4 bg-[#DDF7F8]/55 dark:bg-[#123341]">
          <span className="text-[11px] font-bold text-[#006C78] dark:text-[#10BDB9] block">Net Ledger Balance</span>
          <span className="text-xl font-black text-[#102B3B] dark:text-[#EBF9FA] block mt-1">
            {formatCurrency(netBalance)}
          </span>
          <span className="text-[10px] font-semibold text-[#4F6B7A] dark:text-[#8EB7C2] block mt-1">
            {expensesCount} Expense Vouchers
          </span>
        </AnimatedCard>

        <Link href="/documents/intelligence" className="block">
          <AnimatedCard index={3} hoverLift className="p-4 h-full flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#4F6B7A] dark:text-[#8EB7C2]">Receipt OCR Drafts</span>
            <span className="text-xs font-black text-[#008C95] dark:text-[#10BDB9] mt-2">
              Open AI Review Center →
            </span>
          </AnimatedCard>
        </Link>
      </div>

      <AnimatedCard index={4}>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-[#4F6B7A] dark:text-[#8EB7C2]">
            Finance Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 text-xs font-bold">
          <Link href="/finance" className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center gap-2 hover:border-[#008C95] transition-colors">
            <Plus className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Add Donation / Expense
          </Link>
          <Link href="/reports" className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center gap-2 hover:border-[#008C95] transition-colors">
            <FileSpreadsheet className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> View SQL Reports
          </Link>
          <Link href="/settings/billing" className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center gap-2 hover:border-[#008C95] transition-colors">
            <CreditCard className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> SaaS Billing &amp; Invoices
          </Link>
          <Link href="/ai-assistant" className="p-3 rounded-2xl bg-[#F5FCFD] dark:bg-[#123341] border border-[#CBEAEC] dark:border-[#173B4B] flex items-center gap-2 hover:border-[#008C95] transition-colors">
            <Receipt className="h-4 w-4 text-[#008C95] dark:text-[#10BDB9]" /> Monthly AI Summary
          </Link>
        </CardContent>
      </AnimatedCard>
    </div>
  );
}
