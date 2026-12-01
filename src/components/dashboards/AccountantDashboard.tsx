"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { IndianRupee, Receipt, FileSpreadsheet, Plus, CreditCard, RefreshCw, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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
          <h2 className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9]">
            {user?.displayName || "Accountant Workspace"}
          </h2>
          <p className="text-xs text-[#516472] dark:text-[#9BB4C2] mt-0.5">
            Live Donations, Expenses &amp; 80G Receipts
          </p>
        </div>
        <span className="text-[10px] font-bold text-[#123B4A] dark:text-[#89C9C3] uppercase tracking-wider bg-[#E6F4F3] dark:bg-[#17303C] px-2.5 py-1 rounded-full">
          Accountant
        </span>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-[#DC3545] text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
          <button type="button" onClick={loadFinance} className="font-bold underline flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <span className="text-[11px] font-semibold text-[#15803D] dark:text-emerald-300 block">Total Donations</span>
          <span className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9] block mt-1">{formatCurrency(totalDonations)}</span>
          <span className="text-[10px] font-bold text-[#15803D] dark:text-emerald-300 block mt-1">{donations.length} Receipts Issued</span>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
          <span className="text-[11px] font-semibold text-[#DC3545] block">This Month Expense</span>
          <span className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9] block mt-1">{formatCurrency(Number(expSummary.currentMonthAmount || 0))}</span>
          <span className="text-[10px] font-semibold text-[#516472] dark:text-[#9BB4C2] block mt-1">All-time: {formatCurrency(Number(expSummary.totalAmount || 0))}</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#E6F4F3]/70 dark:bg-[#17303C] border border-[#BBE0DD] dark:border-[#1F3946]">
          <span className="text-[11px] font-semibold text-[#123B4A] dark:text-[#89C9C3] block">Net Ledger Balance</span>
          <span className="text-xl font-black text-[#172B3A] dark:text-[#F0F6F9] block mt-1">{formatCurrency(netBalance)}</span>
          <span className="text-[10px] font-semibold text-[#516472] dark:text-[#9BB4C2] block mt-1">{expensesCount} Expense Vouchers</span>
        </div>

        <Link href="/documents/intelligence" className="p-4 rounded-2xl bg-white dark:bg-[#12232D] border border-[#DCE4EA] dark:border-[#1F3946] flex flex-col justify-between hover:border-[#168C83]">
          <span className="text-[11px] font-semibold text-[#516472] dark:text-[#9BB4C2]">Receipt OCR Drafts</span>
          <span className="text-xs font-black text-[#168C83] mt-2">Open AI Review Center &rarr;</span>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-[#516472] dark:text-[#9BB4C2]">
            Finance Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 text-xs font-bold">
          <Link href="/finance" className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center gap-2 hover:opacity-90">
            <Plus className="h-4 w-4 text-[#168C83]" /> Add Donation / Expense
          </Link>
          <Link href="/reports" className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center gap-2 hover:opacity-90">
            <FileSpreadsheet className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" /> View SQL Reports
          </Link>
          <Link href="/settings/billing" className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center gap-2 hover:opacity-90">
            <CreditCard className="h-4 w-4 text-[#168C83]" /> SaaS Billing &amp; Invoices
          </Link>
          <Link href="/ai-assistant" className="p-3 rounded-xl bg-[#F5F7FA] dark:bg-[#17303C] flex items-center gap-2 hover:opacity-90">
            <Receipt className="h-4 w-4 text-[#123B4A] dark:text-[#89C9C3]" /> Monthly AI Summary
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
