"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CatalogItem, Talent, formatRp } from "@/lib/types";
import { Search, Plus, Trash2, Package, Mic } from "lucide-react";

export default function CatalogPage() {
  const [tab, setTab] = useState<"catalog" | "talents">("catalog");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [talents, setTalents] = useState<Talent[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showAddTalent, setShowAddTalent] = useState(false);
  const [newTalent, setNewTalent] = useState({
    name: "",
    category: "Narsum / Ustadz",
    city: "",
    notes: "",
  });
  const [newItem, setNewItem] = useState({
    category_name: "Production",
    name: "",
    spec: "",
    qty: 1,
    qty_unit: "Pckg",
    duration: 1,
    duration_unit: "Day",
    unit_price: 0,
  });

  const load = async () => {
    const [cRes, tRes] = await Promise.all([fetch("/api/catalog"), fetch("/api/talents")]);
    setCatalog(await cRes.json());
    setTalents(await tRes.json());
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name.trim()) return;
    await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newItem, sub_items: [] }),
    });
    setShowAdd(false);
    setNewItem({ ...newItem, name: "", spec: "", unit_price: 0 });
    load();
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Hapus "${name}" dari katalog?`)) return;
    await fetch(`/api/catalog/${id}`, { method: "DELETE" });
    load();
  };

  const handleAddTalent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTalent.name.trim()) return;
    await fetch("/api/talents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTalent),
    });
    setShowAddTalent(false);
    setNewTalent({ name: "", category: "Narsum / Ustadz", city: "", notes: "" });
    load();
  };

  const handleDeleteTalent = async (id: number, name: string) => {
    if (!window.confirm(`Hapus "${name}" dari database talent/narsum?`)) return;
    await fetch(`/api/talents/${id}`, { method: "DELETE" });
    load();
  };

  const filteredCatalog = catalog.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.category_name.toLowerCase().includes(search.toLowerCase()) ||
      c.spec.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTalents = talents.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Master Katalog & Talent</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Referensi item produksi, harga standar, dan database 95 narasumber/talent.
            </p>
          </div>
          {tab === "catalog" ? (
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Item Katalog
            </button>
          ) : (
            <button
              onClick={() => setShowAddTalent(!showAddTalent)}
              className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Talent / Narsum
            </button>
          )}
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex bg-slate-200/70 p-1 rounded-lg">
            <button
              onClick={() => setTab("catalog")}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
                tab === "catalog" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Package className="w-4 h-4" />
              Katalog Item ({catalog.length})
            </button>
            <button
              onClick={() => setTab("talents")}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium cursor-pointer ${
                tab === "talents" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Mic className="w-4 h-4" />
              Database Talent/Narsum ({talents.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari item, kategori, atau nama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>

        {showAdd && tab === "catalog" && (
          <form onSubmit={handleAdd} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <h3 className="font-semibold text-slate-900">Tambah Item Katalog Baru</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                <input
                  type="text"
                  value={newItem.category_name}
                  onChange={(e) => setNewItem({ ...newItem, category_name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Item</label>
                <input
                  type="text"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="Contoh: LED Screen P2.9"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Unit Price (Rp)</label>
                <input
                  type="number"
                  value={newItem.unit_price}
                  onChange={(e) => setNewItem({ ...newItem, unit_price: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Spesifikasi / Notes</label>
                <input
                  type="text"
                  value={newItem.spec}
                  onChange={(e) => setNewItem({ ...newItem, spec: e.target.value })}
                  placeholder="Contoh: 10m x 4m"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Satuan Qty</label>
                <input
                  type="text"
                  value={newItem.qty_unit}
                  onChange={(e) => setNewItem({ ...newItem, qty_unit: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Satuan Durasi</label>
                <input
                  type="text"
                  value={newItem.duration_unit}
                  onChange={(e) => setNewItem({ ...newItem, duration_unit: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Simpan ke Katalog
              </button>
            </div>
          </form>
        )}

        {showAddTalent && tab === "talents" && (
          <form onSubmit={handleAddTalent} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <h3 className="font-semibold text-slate-900">Tambah Talent / Narasumber Baru</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Talent / Narsum *</label>
                <input
                  type="text"
                  value={newTalent.name}
                  onChange={(e) => setNewTalent({ ...newTalent, name: e.target.value })}
                  placeholder="Contoh: Ust. Fulan / MC / Band"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                <select
                  value={newTalent.category}
                  onChange={(e) => setNewTalent({ ...newTalent, category: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Narsum / Ustadz">Narsum / Ustadz</option>
                  <option value="MC / Host">MC / Host</option>
                  <option value="Artist / Band">Artist / Band</option>
                  <option value="Stand Up Comedy">Stand Up Comedy</option>
                  <option value="Dancer / Performer">Dancer / Performer</option>
                  <option value="Usher / SPG">Usher / SPG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Domisili / Kota</label>
                <input
                  type="text"
                  value={newTalent.city}
                  onChange={(e) => setNewTalent({ ...newTalent, city: e.target.value })}
                  placeholder="Contoh: Jakarta / Bandung"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">Catatan / Kontak / Estimasi Fee</label>
                <input
                  type="text"
                  value={newTalent.notes}
                  onChange={(e) => setNewTalent({ ...newTalent, notes: e.target.value })}
                  placeholder="Opsional: No manajemen, riders, atau range fee..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddTalent(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Simpan Talent
              </button>
            </div>
          </form>
        )}

        {tab === "catalog" ? (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Item & Rincian</th>
                    <th className="px-4 py-3">Spesifikasi</th>
                    <th className="px-4 py-3">Default Qty/Dur</th>
                    <th className="px-4 py-3 text-right">Harga Standar (Rp)</th>
                    <th className="px-4 py-3 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCatalog.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">{item.category_name}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        {item.sub_items?.length > 0 && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            Include: {item.sub_items.map((s) => s.name).join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{item.spec || "-"}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs whitespace-nowrap">
                        {item.qty} {item.qty_unit} × {item.duration} {item.duration_unit}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                        Rp {formatRp(item.unit_price)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(item.id, item.name)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 w-14">No</th>
                    <th className="px-4 py-3">Nama Narasumber / Talent</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Domisili / Kota</th>
                    <th className="px-4 py-3">Catatan</th>
                    <th className="px-4 py-3 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTalents.map((t, idx) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{t.name}</td>
                      <td className="px-4 py-2.5 text-slate-600 text-xs">{t.category}</td>
                      <td className="px-4 py-2.5 text-slate-600">{t.city || "-"}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs">{t.notes || "-"}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => handleDeleteTalent(t.id, t.name)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Hapus talent"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
