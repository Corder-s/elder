"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { IndianRupee, Search, Plus, ArrowLeft, AlertCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/utils";

export default function FinancePage() {
  const { hasPermission } = useAuth();
  const [donations, setDonations] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [tab, setTab] = useState<"donations" | "expenses">("donations");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openAdd, setOpenAdd] = useState(false);
  const [donForm, setDonForm] = useState({ donorName: "", amount: "", paymentMethod: "upi" });
  const [expForm, setExpForm] = useState({ title: "", category: "medical", amount: "", paidTo: "" });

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
        setExpenses(ej.expenses || []);
      }
      if (!dRes.ok && !eRes.ok) {
        const errJson = await dRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Access denied to finance ledger");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  const handleSaveDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance/donations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(donForm),
    });
    const j = await res.json();
    if (!res.ok) setError(j.error || "Failed to record donation");
    else {
      setOpenAdd(false);
      setDonForm({ donorName: "", amount: "", paymentMethod: "upi" });
      await loadFinance();
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expForm),
    });
    const j = await res.json();
    if (!res.ok) setError(j.error || "Failed to record expense");
    else {
      setOpenAdd(false);
      setExpForm({ title: "", category: "medical", amount: "", paidTo: "" });
      await loadFinance();
    }
  };

  const totalDon = donations.reduce((acc, d) => acc + Number(d.amount || 0), 0);
  const totalExp = expenses.reduce((acc, x) => acc + Number(x.amount || 0), 0);

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#DCE4EA] text-[#172B3A]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black text-[#172B3A]">Donations &amp; Expenses</h1>
              <p className="text-[11px] text-[#556B7A]">Live tenant ledger &amp; 80G receipts</p>
            </div>
          </div>
          {(hasPermission("finance:donation:create") || hasPermission("finance:expense:create")) && (
            <Button size="sm" onClick={() => setOpenAdd(true)} className="bg-[#123B4A] text-white text-xs h-9 rounded-xl font-bold px-3 flex items-center gap-1">
              <Plus className="h-4 w-4" /> Add {tab === "donations" ? "Donation" : "Expense"}
            </Button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-[#FFE4E6] text-[#E11D48] text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <span className="text-[10px] font-bold uppercase text-[#556B7A]">Total Donations</span>
            <p className="text-lg font-black text-[#16A34A] mt-0.5">{formatCurrency(totalDon)}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card">
            <span className="text-[10px] font-bold uppercase text-[#556B7A]">Total Expenses</span>
            <p className="text-lg font-black text-[#EA580C] mt-0.5">{formatCurrency(totalExp)}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => setTab("donations")} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${tab === "donations" ? "bg-[#123B4A] text-white border-[#123B4A]" : "bg-white text-[#556B7A] border-[#DCE4EA]"}`}>
            Donations ({donations.length})
          </button>
          <button type="button" onClick={() => setTab("expenses")} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${tab === "expenses" ? "bg-[#123B4A] text-white border-[#123B4A]" : "bg-white text-[#556B7A] border-[#DCE4EA]"}`}>
            Expenses ({expenses.length})
          </button>
        </div>

        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search donor, receipt, or expense title..."
          icon={<Search className="h-4 w-4 text-[#556B7A]" />}
          className="h-11 rounded-2xl bg-white border-[#DCE4EA] text-xs"
        />

        {loading ? (
          <div className="p-6 rounded-3xl bg-white border border-[#DCE4EA] text-center text-xs text-[#556B7A]">Loading finance ledger...</div>
        ) : tab === "donations" ? (
          <div className="space-y-2.5">
            {donations
              .filter((d) => (d.donor_name || "").toLowerCase().includes(searchQuery.toLowerCase()) || (d.receipt_number || "").toLowerCase().includes(searchQuery.toLowerCase()))
              .map((d) => (
                <div key={d.id} className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
                      <IndianRupee className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#172B3A]">{d.donor_name}</p>
                      <p className="text-[10px] text-[#556B7A]">{d.receipt_number} • {d.payment_method}</p>
                    </div>
                  </div>
                  <Badge variant="success" className="text-xs font-black">{formatCurrency(Number(d.amount))}</Badge>
                </div>
              ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {expenses
              .filter((x) => (x.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
              .map((x) => (
                <div key={x.id} className="p-3.5 rounded-2xl bg-white border border-[#DCE4EA] shadow-card flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-[#172B3A]">{x.title}</p>
                    <p className="text-[10px] text-[#556B7A]">{x.category} • {x.paid_to || "Vendor"}</p>
                  </div>
                  <Badge variant="warning" className="text-xs font-black">{formatCurrency(Number(x.amount))}</Badge>
                </div>
              ))}
          </div>
        )}

        <Modal isOpen={openAdd} onClose={() => setOpenAdd(false)} title={tab === "donations" ? "Record Donation" : "Record Expense"}>
          {tab === "donations" ? (
            <form onSubmit={handleSaveDonation} className="space-y-3 pt-2">
              <Input required placeholder="Donor Full Name" value={donForm.donorName} onChange={(e) => setDonForm({ ...donForm, donorName: e.target.value })} />
              <Input required type="number" min="1" placeholder="Amount (INR)" value={donForm.amount} onChange={(e) => setDonForm({ ...donForm, amount: e.target.value })} />
              <select value={donForm.paymentMethod} onChange={(e) => setDonForm({ ...donForm, paymentMethod: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 text-xs">
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
              </select>
              <Button type="submit" className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs">Save Donation</Button>
            </form>
          ) : (
            <form onSubmit={handleSaveExpense} className="space-y-3 pt-2">
              <Input required placeholder="Expense Title" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
              <Input required type="number" min="1" placeholder="Amount (INR)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} />
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full h-10 rounded-xl border border-[#DCE4EA] bg-[#F5F7FA] px-3 text-xs">
                <option value="medical">Medical</option>
                <option value="food">Food</option>
                <option value="utilities">Utilities</option>
                <option value="maintenance">Maintenance</option>
                <option value="staff">Staff</option>
                <option value="other">Other</option>
              </select>
              <Input placeholder="Paid To / Vendor" value={expForm.paidTo} onChange={(e) => setExpForm({ ...expForm, paidTo: e.target.value })} />
              <Button type="submit" className="w-full h-11 rounded-2xl bg-[#123B4A] text-white font-bold text-xs">Save Expense</Button>
            </form>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}
