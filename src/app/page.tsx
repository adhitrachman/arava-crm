"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Client, Project, ProjectStatus, Quotation, formatRp } from "@/lib/types";
import {
  Plus,
  FileText,
  Printer,
  Copy,
  MapPin,
  Calendar,
  FolderKanban,
  Trash2,
} from "lucide-react";

type QuotationSummary = Quotation & { grand_total: number; subtotal: number };

const STATUS_OPTIONS: ProjectStatus[] = ["Draft", "Sent", "Revisi", "Approved", "DP 50%", "Lunas"];

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [quotations, setQuotations] = useState<QuotationSummary[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjClientId, setNewProjClientId] = useState<number>(0);
  const [newProjName, setNewProjName] = useState("");
  const [newProjCity, setNewProjCity] = useState("JAKARTA");
  const [newProjDate, setNewProjDate] = useState("");

  const [addCityProjectId, setAddCityProjectId] = useState<number | null>(null);
  const [addCityName, setAddCityName] = useState("");
  const [addCityDate, setAddCityDate] = useState("");
  const [addCityVenue, setAddCityVenue] = useState("TO BE UPDATE");

  const loadAll = async () => {
    setLoading(true);
    const [pRes, qRes, cRes] = await Promise.all([
      fetch("/api/projects"),
      fetch("/api/quotations"),
      fetch("/api/clients"),
    ]);
    const [pData, qData, cData] = await Promise.all([pRes.json(), qRes.json(), cRes.json()]);
    setProjects(pData);
    setQuotations(qData);
    setClients(cData);
    if (cData.length > 0 && newProjClientId === 0) {
      setNewProjClientId(cData[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjClientId || !newProjName.trim()) return;
    const pRes = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: newProjClientId, name: newProjName.trim() }),
    });
    const proj = await pRes.json();
    const qRes = await fetch("/api/quotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: proj.id,
        city: newProjCity || "JAKARTA",
        event_date: newProjDate || "TO BE UPDATE",
        venue: "TO BE UPDATE",
      }),
    });
    const quo = await qRes.json();
    setShowNewProject(false);
    setNewProjName("");
    router.push(`/quotations/${quo.id}`);
  };

  const handleAddCityQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCityProjectId || !addCityName.trim()) return;
    const qRes = await fetch("/api/quotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: addCityProjectId,
        city: addCityName.trim(),
        event_date: addCityDate || "TO BE UPDATE",
        venue: addCityVenue || "TO BE UPDATE",
      }),
    });
    const quo = await qRes.json();
    setAddCityProjectId(null);
    setAddCityName("");
    router.push(`/quotations/${quo.id}`);
  };

  const handleDuplicate = async (qId: number, currentCity: string) => {
    const city = window.prompt("Masukkan nama kota/judul untuk duplikat quotation:", `${currentCity} - REVISI`);
    if (!city) return;
    const res = await fetch(`/api/quotations/${qId}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ city }),
    });
    const copy = await res.json();
    router.push(`/quotations/${copy.id}`);
  };

  const handleDeleteQuotation = async (qId: number, label: string) => {
    if (!window.confirm(`Hapus quotation ${label}?`)) return;
    await fetch(`/api/quotations/${qId}`, { method: "DELETE" });
    loadAll();
  };

  const handleStatusChange = async (projectId: number, status: ProjectStatus) => {
    await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const totalPipeline = quotations.reduce((sum, q) => sum + (q.grand_total || 0), 0);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Project & Quotation</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Kelola event client dan buat penawaran RAB multi-kota tanpa ribet.
            </p>
          </div>
          <button
            onClick={() => setShowNewProject(true)}
            className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Buat Project & Quotation Baru
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Project</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{projects.length}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Quotation</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{quotations.length}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Estimasi Nilai</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">Rp {formatRp(totalPipeline)}</div>
          </div>
        </div>

        {/* Project List */}
        {loading ? (
          <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
            Memuat data project...
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
            Belum ada project. Klik tombol &quot;Buat Project & Quotation Baru&quot; untuk mulai.
          </div>
        ) : (
          <div className="space-y-4">
            {projects.map((proj) => {
              const projQuotes = quotations.filter((q) => q.project_id === proj.id);
              const projTotal = projQuotes.reduce((s, q) => s + q.grand_total, 0);

              return (
                <div key={proj.id} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  {/* Project Header */}
                  <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-slate-900 text-white rounded-lg">
                        <FolderKanban className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2 className="text-lg font-bold text-slate-900">{proj.name}</h2>
                          <StatusBadge status={proj.status} />
                        </div>
                        <div className="text-sm text-slate-600 mt-0.5">{proj.client_name}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="text-right mr-2">
                        <div className="text-[11px] text-slate-500 uppercase">Total Project</div>
                        <div className="text-base font-bold text-slate-900">Rp {formatRp(projTotal)}</div>
                      </div>
                      <select
                        value={proj.status}
                        onChange={(e) => handleStatusChange(proj.id, e.target.value as ProjectStatus)}
                        className="text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white text-slate-700 font-medium"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            Status: {s}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          setAddCityProjectId(proj.id);
                          setAddCityName("");
                          setAddCityDate("");
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Kota
                      </button>
                    </div>
                  </div>

                  {/* Quotations Table */}
                  <div className="divide-y divide-slate-100">
                    {projQuotes.map((q) => (
                      <div
                        key={q.id}
                        className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-slate-400" />
                              {q.city}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">{q.quote_number}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {q.event_date || "Tanggal belum diisi"}
                            </span>
                            <span>Venue: {q.venue || "TO BE UPDATE"}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:justify-end gap-4 flex-wrap">
                          <div className="text-left md:text-right">
                            <div className="text-xs text-slate-500">Grand Total (incl. Fee {q.org_fee_pct}%)</div>
                            <div className="text-base font-bold text-slate-900">Rp {formatRp(q.grand_total)}</div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/quotations/${q.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Buka RAB
                            </Link>
                            <Link
                              href={`/quotations/${q.id}/print`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              PDF
                            </Link>
                            <button
                              onClick={() => handleDuplicate(q.id, q.city)}
                              title="Duplikat ke kota lain"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteQuotation(q.id, `${proj.name} - ${q.city}`)}
                              title="Hapus quotation"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal New Project */}
      {showNewProject && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Buat Project & Quotation Baru</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pilih Client</label>
              <select
                value={newProjClientId}
                onChange={(e) => setNewProjClientId(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Event Project</label>
              <input
                type="text"
                placeholder="Contoh: Gathering Nasional 2027"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kota Pertama</label>
                <input
                  type="text"
                  placeholder="JAKARTA"
                  value={newProjCity}
                  onChange={(e) => setNewProjCity(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Event</label>
                <input
                  type="text"
                  placeholder="25 FEBRUARI 2027"
                  value={newProjDate}
                  onChange={(e) => setNewProjDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewProject(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Buat & Buka RAB
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Add City */}
      {addCityProjectId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCityQuotation}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Tambah Kota / Quotation Baru</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kota</label>
              <input
                type="text"
                placeholder="Contoh: BANDUNG / MEDAN"
                value={addCityName}
                onChange={(e) => setAddCityName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Event</label>
              <input
                type="text"
                placeholder="Contoh: 22 JANUARI 2027"
                value={addCityDate}
                onChange={(e) => setAddCityDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Venue</label>
              <input
                type="text"
                value={addCityVenue}
                onChange={(e) => setAddCityVenue(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddCityProjectId(null)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Buat Quotation
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
