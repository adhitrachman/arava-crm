"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CompanyProfile } from "@/lib/types";
import { Save, CheckCircle2 } from "lucide-react";

export default function SettingsPage() {
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then(setProfile);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!profile) {
    return (
      <AppShell>
        <div className="p-8 text-sm text-slate-500">Memuat profil perusahaan...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profil Perusahaan (Single Profile)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Data ini dipakai otomatis sebagai kop surat, rekening, dan default perhitungan setiap Quotation baru.
          </p>
        </div>

        <form onSubmit={handleSave} className="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <img
              src={profile.logo_url}
              alt={profile.brand_name}
              className="w-16 h-16 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <div className="font-bold text-slate-900">{profile.brand_name}</div>
              <div className="text-sm text-slate-500">{profile.legal_name}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Brand (Tanda Tangan)</label>
              <input
                type="text"
                value={profile.brand_name}
                onChange={(e) => setProfile({ ...profile, brand_name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Badan Usaha (PT)</label>
              <input
                type="text"
                value={profile.legal_name}
                onChange={(e) => setProfile({ ...profile, legal_name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Bank</label>
              <input
                type="text"
                value={profile.bank_name}
                onChange={(e) => setProfile({ ...profile, bank_name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Rekening</label>
              <input
                type="text"
                value={profile.bank_account}
                onChange={(e) => setProfile({ ...profile, bank_account: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Organizing Fee (%)</label>
              <input
                type="number"
                step="0.5"
                value={profile.default_org_fee_pct}
                onChange={(e) => setProfile({ ...profile, default_org_fee_pct: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default PPN (%)</label>
              <input
                type="number"
                step="0.5"
                value={profile.default_ppn_pct}
                onChange={(e) => setProfile({ ...profile, default_ppn_pct: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default Term &amp; Condition</label>
            <div className="space-y-2">
              {profile.default_terms.map((term, idx) => (
                <textarea
                  key={idx}
                  rows={term.includes("\n") ? 3 : 1}
                  value={term}
                  onChange={(e) => {
                    const next = [...profile.default_terms];
                    next[idx] = e.target.value;
                    setProfile({ ...profile, default_terms: next });
                  }}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" /> Tersimpan!
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
