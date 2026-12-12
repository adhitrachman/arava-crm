"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  CatalogItem,
  Quotation,
  QuotationCategory,
  QuotationItem,
  calcCategorySubtotal,
  calcItemPrice,
  calcQuotationTotals,
  formatRp,
} from "@/lib/types";
import {
  ArrowLeft,
  Save,
  Printer,
  Plus,
  Trash2,
  BookOpen,
  Copy,
  CheckCircle2,
  CornerDownRight,
} from "lucide-react";

export default function QuotationBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [q, setQ] = useState<Quotation | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Catalog picker modal
  const [pickerCatIdx, setPickerCatIdx] = useState<number | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");

  useEffect(() => {
    Promise.all([fetch(`/api/quotations/${id}`), fetch("/api/catalog")])
      .then(([qRes, cRes]) => Promise.all([qRes.json(), cRes.json()]))
      .then(([qData, cData]) => {
        setQ(qData);
        setCatalog(cData);
      });
  }, [id]);

  const updateQ = (updater: (prev: Quotation) => Quotation) => {
    setQ((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!q) return;
    setSaving(true);
    const res = await fetch(`/api/quotations/${q.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(q),
    });
    const updated = await res.json();
    setQ(updated);
    setSaving(false);
    setDirty(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const handleDuplicate = async () => {
    if (!q) return;
    if (dirty) await handleSave();
    const city = window.prompt("Masukkan nama kota/judul untuk duplikat:", `${q.city} - COPY`);
    if (!city) return;
    const res = await fetch(`/api/quotations/${q.id}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ city }),
    });
    const copy = await res.json();
    router.push(`/quotations/${copy.id}`);
  };

  const addCategory = () => {
    const name = window.prompt("Nama Kategori Baru (misal: Survey, Accomodation, Production):");
    if (!name?.trim()) return;
    updateQ((prev) => ({
      ...prev,
      categories: [
        ...(prev.categories || []),
        {
          id: Date.now(),
          quotation_id: prev.id,
          sort_order: (prev.categories?.length || 0) + 1,
          name: name.trim(),
          show_qty_total: false,
          items: [],
        },
      ],
    }));
  };

  const removeCategory = (catIdx: number) => {
    if (!window.confirm("Hapus kategori beserta semua item di dalamnya?")) return;
    updateQ((prev) => ({
      ...prev,
      categories: (prev.categories || []).filter((_, i) => i !== catIdx),
    }));
  };

  const addItem = (catIdx: number) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const newItem: QuotationItem = {
        id: Date.now(),
        category_id: cat.id,
        parent_id: null,
        sort_order: cat.items.length + 1,
        name: "Item Baru",
        spec: "",
        qty: 1,
        qty_unit: "Pckg",
        duration: 1,
        duration_unit: "Day",
        unit_price: 0,
        is_by_client: false,
        is_included: false,
        client_label: "By Client",
        sub_items: [],
      };
      cat.items = [...cat.items, newItem];
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  const addCatalogItemToCategory = (catIdx: number, catItem: CatalogItem) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const parentId = Date.now();
      const newItem: QuotationItem = {
        id: parentId,
        category_id: cat.id,
        parent_id: null,
        sort_order: cat.items.length + 1,
        name: catItem.name,
        spec: catItem.spec || "",
        qty: catItem.qty || 1,
        qty_unit: catItem.qty_unit || "Pckg",
        duration: catItem.duration || 1,
        duration_unit: catItem.duration_unit || "Day",
        unit_price: catItem.unit_price || 0,
        is_by_client: false,
        is_included: false,
        client_label: "By Client",
        sub_items: (catItem.sub_items || []).map((s, sIdx) => ({
          id: parentId + sIdx + 1,
          category_id: cat.id,
          parent_id: parentId,
          sort_order: sIdx + 1,
          name: s.name,
          spec: s.spec || "",
          qty: s.qty || 0,
          qty_unit: s.qty_unit || "",
          duration: 0,
          duration_unit: "",
          unit_price: 0,
          is_by_client: false,
          is_included: true,
          client_label: "By Client",
        })),
      };
      cat.items = [...cat.items, newItem];
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
    setPickerCatIdx(null);
  };

  const updateItemField = (catIdx: number, itemIdx: number, patch: Partial<QuotationItem>) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const items = [...cat.items];
      items[itemIdx] = { ...items[itemIdx], ...patch };
      cat.items = items;
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  const removeItem = (catIdx: number, itemIdx: number) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      cat.items = cat.items.filter((_, i) => i !== itemIdx);
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  const addSubItem = (catIdx: number, itemIdx: number) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const items = [...cat.items];
      const parent = { ...items[itemIdx] };
      const subs = [...(parent.sub_items || [])];
      subs.push({
        id: Date.now(),
        category_id: cat.id,
        parent_id: parent.id,
        sort_order: subs.length + 1,
        name: "Rincian Baru",
        spec: "",
        qty: 0,
        qty_unit: "",
        duration: 0,
        duration_unit: "",
        unit_price: 0,
        is_by_client: false,
        is_included: true,
        client_label: "By Client",
      });
      parent.sub_items = subs;
      items[itemIdx] = parent;
      cat.items = items;
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  const updateSubItemField = (catIdx: number, itemIdx: number, subIdx: number, patch: Partial<QuotationItem>) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const items = [...cat.items];
      const parent = { ...items[itemIdx] };
      const subs = [...(parent.sub_items || [])];
      subs[subIdx] = { ...subs[subIdx], ...patch };
      parent.sub_items = subs;
      items[itemIdx] = parent;
      cat.items = items;
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  const removeSubItem = (catIdx: number, itemIdx: number, subIdx: number) => {
    updateQ((prev) => {
      const cats = [...(prev.categories || [])];
      const cat = { ...cats[catIdx] };
      const items = [...cat.items];
      const parent = { ...items[itemIdx] };
      parent.sub_items = (parent.sub_items || []).filter((_, i) => i !== subIdx);
      items[itemIdx] = parent;
      cat.items = items;
      cats[catIdx] = cat;
      return { ...prev, categories: cats };
    });
  };

  if (!q) {
    return (
      <AppShell>
        <div className="p-8 text-sm text-slate-500">Memuat Quotation Builder...</div>
      </AppShell>
    );
  }

  const totals = calcQuotationTotals(q);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-5 pb-20">
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur py-3 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">
                  {q.project_name} — {q.city}
                </h1>
                <span className="text-xs font-mono text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded">
                  {q.quote_number}
                </span>
              </div>
              <div className="text-xs text-slate-500">{q.client_name}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium mr-1">
                <CheckCircle2 className="w-4 h-4" /> Tersimpan
              </span>
            )}
            <button
              onClick={handleDuplicate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Duplikat Kota
            </button>
            <Link
              href={`/quotations/${q.id}/print`}
              onClick={async (e) => {
                if (dirty) {
                  e.preventDefault();
                  await handleSave();
                  router.push(`/quotations/${q.id}/print`);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              Preview &amp; Cetak PDF
            </Link>
            <button
              onClick={handleSave}
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors ${
                dirty ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-900 hover:bg-slate-800"
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Menyimpan..." : dirty ? "Simpan Perubahan *" : "Tersimpan"}
            </button>
          </div>
        </div>

        {/* Header Info */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Kota</label>
            <input
              type="text"
              value={q.city}
              onChange={(e) => updateQ((p) => ({ ...p, city: e.target.value.toUpperCase() }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Tanggal Event</label>
            <input
              type="text"
              value={q.event_date}
              onChange={(e) => updateQ((p) => ({ ...p, event_date: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Venue</label>
            <input
              type="text"
              value={q.venue}
              onChange={(e) => updateQ((p) => ({ ...p, venue: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Organizing Fee (%)</label>
            <input
              type="number"
              step="0.5"
              value={q.org_fee_pct}
              onChange={(e) => updateQ((p) => ({ ...p, org_fee_pct: Number(e.target.value) }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">PPN (%)</label>
            <select
              value={q.ppn_pct}
              onChange={(e) => updateQ((p) => ({ ...p, ppn_pct: Number(e.target.value) }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value={0}>0% (Exclude Pajak)</option>
              <option value={11}>11% (Include PPN)</option>
            </select>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-4">
          {(q.categories || []).map((cat: QuotationCategory, catIdx: number) => {
            const catSubtotal = calcCategorySubtotal(cat);
            return (
              <div key={cat.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                {/* Category Header */}
                <div className="px-4 py-3 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-white/15 text-xs font-bold flex items-center justify-center">
                      {catIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) =>
                        updateQ((prev) => {
                          const cats = [...(prev.categories || [])];
                          cats[catIdx] = { ...cats[catIdx], name: e.target.value };
                          return { ...prev, categories: cats };
                        })
                      }
                      className="bg-transparent font-bold text-sm border-b border-transparent focus:border-white/50 outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xs text-slate-300">
                      Sub Total: <strong className="text-white text-sm">Rp {formatRp(catSubtotal)}</strong>
                    </span>
                    <button
                      onClick={() => {
                        setPickerCatIdx(catIdx);
                        setPickerSearch("");
                      }}
                      className="inline-flex items-center gap-1 text-xs bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Dari Katalog
                    </button>
                    <button
                      onClick={() => addItem(catIdx)}
                      className="inline-flex items-center gap-1 text-xs bg-emerald-500 hover:bg-emerald-600 text-white px-2.5 py-1 rounded font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Item
                    </button>
                    <button
                      onClick={() => removeCategory(catIdx)}
                      className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                      title="Hapus kategori"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Items */}
                {cat.items.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 text-center">
                    Belum ada item di kategori ini. Klik &quot;+ Item&quot; atau &quot;Dari Katalog&quot;.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {cat.items.map((item, itemIdx) => {
                      const linePrice = calcItemPrice(item);
                      return (
                        <div key={item.id} className="p-3 sm:px-4 space-y-2 hover:bg-slate-50/60">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
                            {/* Name & Spec */}
                            <div className="lg:col-span-4 space-y-1">
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { name: e.target.value })}
                                placeholder="Nama Item"
                                className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                              />
                              <input
                                type="text"
                                value={item.spec}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { spec: e.target.value })}
                                placeholder="Spesifikasi / ukuran / catatan..."
                                className="w-full border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-600"
                              />
                            </div>

                            {/* Qty */}
                            <div className="lg:col-span-2 flex gap-1">
                              <input
                                type="number"
                                value={item.qty}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { qty: Number(e.target.value) })}
                                className="w-16 border border-slate-200 rounded px-2 py-1.5 text-sm text-right"
                              />
                              <input
                                type="text"
                                value={item.qty_unit}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { qty_unit: e.target.value })}
                                placeholder="Unit"
                                className="w-full border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-600"
                              />
                            </div>

                            {/* Duration */}
                            <div className="lg:col-span-2 flex gap-1">
                              <input
                                type="number"
                                value={item.duration}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { duration: Number(e.target.value) })}
                                className="w-14 border border-slate-200 rounded px-2 py-1.5 text-sm text-right"
                              />
                              <input
                                type="text"
                                value={item.duration_unit}
                                onChange={(e) => updateItemField(catIdx, itemIdx, { duration_unit: e.target.value })}
                                placeholder="Day"
                                className="w-full border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-600"
                              />
                            </div>

                            {/* Unit Price or By Client */}
                            <div className="lg:col-span-2 space-y-1">
                              {item.is_by_client ? (
                                <input
                                  type="text"
                                  value={item.client_label}
                                  onChange={(e) => updateItemField(catIdx, itemIdx, { client_label: e.target.value })}
                                  className="w-full border border-amber-300 bg-amber-50 text-amber-800 rounded px-2.5 py-1.5 text-xs font-semibold text-center"
                                />
                              ) : (
                                <input
                                  type="number"
                                  value={item.unit_price}
                                  onChange={(e) => updateItemField(catIdx, itemIdx, { unit_price: Number(e.target.value) })}
                                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-sm text-right font-medium"
                                />
                              )}
                              <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={item.is_by_client}
                                  onChange={(e) => updateItemField(catIdx, itemIdx, { is_by_client: e.target.checked })}
                                />
                                Ditanggung Client
                              </label>
                            </div>

                            {/* Line Price & Actions */}
                            <div className="lg:col-span-2 flex items-center justify-between lg:justify-end gap-2">
                              <div className="text-right">
                                <div className="text-sm font-bold text-slate-900">
                                  {item.is_by_client ? item.client_label : `Rp ${formatRp(linePrice)}`}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => addSubItem(catIdx, itemIdx)}
                                  title="Tambah sub-rincian"
                                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => removeItem(catIdx, itemIdx)}
                                  title="Hapus item"
                                  className="p-1.5 rounded border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Sub-items */}
                          {item.sub_items && item.sub_items.length > 0 && (
                            <div className="pl-6 space-y-1.5 border-l-2 border-slate-200 ml-2 pt-1">
                              {item.sub_items.map((sub, subIdx) => (
                                <div key={sub.id} className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center text-xs">
                                  <div className="lg:col-span-4 flex items-center gap-1.5">
                                    <CornerDownRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                    <input
                                      type="text"
                                      value={sub.name}
                                      onChange={(e) => updateSubItemField(catIdx, itemIdx, subIdx, { name: e.target.value })}
                                      className="w-full border border-slate-200 rounded px-2 py-1 text-xs"
                                    />
                                    <input
                                      type="text"
                                      value={sub.spec}
                                      onChange={(e) => updateSubItemField(catIdx, itemIdx, subIdx, { spec: e.target.value })}
                                      placeholder="Spec"
                                      className="w-28 border border-slate-200 rounded px-2 py-1 text-xs text-slate-500"
                                    />
                                  </div>
                                  <div className="lg:col-span-2 flex gap-1">
                                    <input
                                      type="number"
                                      value={sub.qty}
                                      onChange={(e) => updateSubItemField(catIdx, itemIdx, subIdx, { qty: Number(e.target.value) })}
                                      className="w-14 border border-slate-200 rounded px-1.5 py-1 text-right"
                                    />
                                    <input
                                      type="text"
                                      value={sub.qty_unit}
                                      onChange={(e) => updateSubItemField(catIdx, itemIdx, subIdx, { qty_unit: e.target.value })}
                                      placeholder="Unit"
                                      className="w-full border border-slate-200 rounded px-1.5 py-1"
                                    />
                                  </div>
                                  <div className="lg:col-span-2 flex gap-1">
                                    {!sub.is_included && (
                                      <>
                                        <input
                                          type="number"
                                          value={sub.duration}
                                          onChange={(e) =>
                                            updateSubItemField(catIdx, itemIdx, subIdx, { duration: Number(e.target.value) })
                                          }
                                          className="w-14 border border-slate-200 rounded px-1.5 py-1 text-right"
                                        />
                                        <input
                                          type="text"
                                          value={sub.duration_unit}
                                          onChange={(e) =>
                                            updateSubItemField(catIdx, itemIdx, subIdx, { duration_unit: e.target.value })
                                          }
                                          placeholder="Day"
                                          className="w-full border border-slate-200 rounded px-1.5 py-1"
                                        />
                                      </>
                                    )}
                                  </div>
                                  <div className="lg:col-span-2 flex items-center gap-2">
                                    <label className="flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={sub.is_included}
                                        onChange={(e) =>
                                          updateSubItemField(catIdx, itemIdx, subIdx, { is_included: e.target.checked })
                                        }
                                      />
                                      Include
                                    </label>
                                    {!sub.is_included && (
                                      <input
                                        type="number"
                                        value={sub.unit_price}
                                        onChange={(e) =>
                                          updateSubItemField(catIdx, itemIdx, subIdx, { unit_price: Number(e.target.value) })
                                        }
                                        className="w-full border border-slate-200 rounded px-2 py-1 text-right"
                                      />
                                    )}
                                  </div>
                                  <div className="lg:col-span-2 flex items-center justify-end gap-2">
                                    <span className="font-semibold text-slate-700">
                                      {sub.is_included
                                        ? "Include"
                                        : sub.is_by_client
                                        ? sub.client_label
                                        : `Rp ${formatRp(calcItemPrice(sub))}`}
                                    </span>
                                    <button
                                      onClick={() => removeSubItem(catIdx, itemIdx, subIdx)}
                                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <button
            onClick={addCategory}
            className="w-full py-3 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Kategori Baru
          </button>
        </div>

        {/* Summary & Terms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm">Term &amp; Condition</h3>
            {q.terms.map((t, idx) => (
              <textarea
                key={idx}
                rows={t.includes("\n") ? 3 : 2}
                value={t}
                onChange={(e) =>
                  updateQ((prev) => {
                    const next = [...prev.terms];
                    next[idx] = e.target.value;
                    return { ...prev, terms: next };
                  })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700"
              />
            ))}
          </div>

          <div className="bg-slate-900 text-white p-6 rounded-xl space-y-3">
            <div className="flex justify-between text-sm text-slate-300">
              <span>TOTAL</span>
              <span className="font-semibold text-white">Rp {formatRp(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-300">
              <span>ORGANIZING FEE ({q.org_fee_pct}%)</span>
              <span className="font-semibold text-white">Rp {formatRp(totals.orgFee)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-300 border-t border-white/15 pt-2">
              <span>GRAND TOTAL (Before Tax)</span>
              <span className="font-bold text-white">Rp {formatRp(totals.grandTotalBeforeTax)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-300">
              <span>PPN ({q.ppn_pct}%)</span>
              <span className="font-semibold text-white">Rp {formatRp(totals.ppn)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t border-white/25 pt-3 text-emerald-400">
              <span>GRAND TOTAL</span>
              <span>Rp {formatRp(totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Picker Modal */}
      {pickerCatIdx !== null && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Pilih Item dari Master Katalog</h3>
              <button
                onClick={() => setPickerCatIdx(null)}
                className="text-sm text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="p-3 border-b border-slate-100">
              <input
                type="text"
                autoFocus
                placeholder="Cari item (misal: Stage, Sound, LED, Manpower)..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100 p-2">
              {catalog
                .filter(
                  (c) =>
                    c.name.toLowerCase().includes(pickerSearch.toLowerCase()) ||
                    c.category_name.toLowerCase().includes(pickerSearch.toLowerCase())
                )
                .map((item) => (
                  <div
                    key={item.id}
                    onClick={() => addCatalogItemToCategory(pickerCatIdx, item)}
                    className="p-3 hover:bg-slate-50 rounded-lg cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-[11px] font-medium text-slate-400 uppercase">{item.category_name}</div>
                      <div className="font-semibold text-sm text-slate-900">{item.name}</div>
                      {item.spec && <div className="text-xs text-slate-500">{item.spec}</div>}
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900">Rp {formatRp(item.unit_price)}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.qty} {item.qty_unit} / {item.duration} {item.duration_unit}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
