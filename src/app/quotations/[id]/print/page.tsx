"use client";

import { Fragment, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  CompanyProfile,
  Quotation,
  calcCategorySubtotal,
  calcItemPrice,
  calcQuotationTotals,
  formatRp,
} from "@/lib/types";
import { ArrowLeft, Printer } from "lucide-react";

export default function QuotationPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [q, setQ] = useState<Quotation | null>(null);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);

  useEffect(() => {
    Promise.all([fetch(`/api/quotations/${id}`), fetch("/api/profile")])
      .then(([qRes, pRes]) => Promise.all([qRes.json(), pRes.json()]))
      .then(([qData, pData]) => {
        setQ(qData);
        setProfile(pData);
      });
  }, [id]);

  if (!q || !profile) {
    return <div className="p-8 text-sm text-slate-500">Memuat dokumen quotation...</div>;
  }

  const totals = calcQuotationTotals(q);

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar (hidden on print) */}
      <div className="no-print max-w-4xl mx-auto mb-4 flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <Link
          href={`/quotations/${q.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Editor RAB
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Cetak / Simpan PDF
        </button>
      </div>

      {/* Printable A4 Sheet */}
      <div className="max-w-4xl mx-auto bg-white p-8 md:p-10 shadow-sm print:shadow-none print:p-0 text-slate-900 text-xs">
        {/* Kop & Metadata */}
        <div className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-4 mb-5">
          <div className="space-y-1">
            <table className="text-xs">
              <tbody>
                <tr>
                  <td className="font-bold pr-4 py-0.5 w-32">CLIENT</td>
                  <td className="font-bold">: {q.client_name}</td>
                </tr>
                <tr>
                  <td className="font-bold pr-4 py-0.5">EVENT PROJECT</td>
                  <td className="font-semibold">: {q.project_name}</td>
                </tr>
                <tr>
                  <td className="font-bold pr-4 py-0.5">PROJECT DATE</td>
                  <td>: {q.event_date || "-"}</td>
                </tr>
                <tr>
                  <td className="font-bold pr-4 py-0.5">CITY</td>
                  <td>: {q.city}</td>
                </tr>
                <tr>
                  <td className="font-bold pr-4 py-0.5">VENUE</td>
                  <td>: {q.venue || "TO BE UPDATE"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="text-right flex flex-col items-end">
            <img src={profile.logo_url} alt={profile.brand_name} className="h-14 object-contain mb-1" />
            <div className="text-[10px] text-slate-500 font-mono">{q.quote_number}</div>
          </div>
        </div>

        <div className="font-bold text-sm mb-3 tracking-wide">RE : ESTIMATE EVENT QUOTATION</div>

        {/* Main Table */}
        <table className="w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-slate-900 text-white text-center">
              <th className="border border-slate-400 px-2 py-2 w-8">No</th>
              <th className="border border-slate-400 px-2 py-2 w-28">Description</th>
              <th className="border border-slate-400 px-2 py-2">Item</th>
              <th className="border border-slate-400 px-2 py-2 w-20">Qty</th>
              <th className="border border-slate-400 px-2 py-2 w-20">Duration</th>
              <th className="border border-slate-400 px-2 py-2 w-24">Unit Price (Rp)</th>
              <th className="border border-slate-400 px-2 py-2 w-24">Price (Rp)</th>
              <th className="border border-slate-400 px-2 py-2 w-28">Sub total (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {(q.categories || []).map((cat, cIdx) => {
              const catSubtotal = calcCategorySubtotal(cat);
              const flatRows: {
                isFirstOfCat: boolean;
                isSub: boolean;
                name: string;
                spec: string;
                qty: string;
                duration: string;
                unitPrice: string;
                price: string;
              }[] = [];

              cat.items.forEach((item, iIdx) => {
                flatRows.push({
                  isFirstOfCat: iIdx === 0,
                  isSub: false,
                  name: item.name,
                  spec: item.spec,
                  qty: item.qty ? `${item.qty} ${item.qty_unit}` : "",
                  duration: item.duration ? `${item.duration} ${item.duration_unit}` : "",
                  unitPrice: item.is_by_client
                    ? item.client_label
                    : item.unit_price > 0
                    ? formatRp(item.unit_price)
                    : "",
                  price: item.is_by_client
                    ? item.client_label
                    : calcItemPrice(item) > 0
                    ? formatRp(calcItemPrice(item))
                    : "",
                });

                (item.sub_items || []).forEach((sub) => {
                  flatRows.push({
                    isFirstOfCat: false,
                    isSub: true,
                    name: `- ${sub.name}`,
                    spec: sub.spec,
                    qty: sub.qty ? `${sub.qty} ${sub.qty_unit}` : "",
                    duration: !sub.is_included && sub.duration ? `${sub.duration} ${sub.duration_unit}` : "",
                    unitPrice: sub.is_included
                      ? ""
                      : sub.is_by_client
                      ? sub.client_label
                      : sub.unit_price > 0
                      ? formatRp(sub.unit_price)
                      : "",
                    price: sub.is_included
                      ? ""
                      : sub.is_by_client
                      ? sub.client_label
                      : calcItemPrice(sub) > 0
                      ? formatRp(calcItemPrice(sub))
                      : "",
                  });
                });
              });

              if (flatRows.length === 0) {
                flatRows.push({
                  isFirstOfCat: true,
                  isSub: false,
                  name: "-",
                  spec: "",
                  qty: "",
                  duration: "",
                  unitPrice: "",
                  price: "",
                });
              }

              return (
                <Fragment key={cat.id}>
                  {flatRows.map((row, rIdx) => (
                    <tr key={`${cat.id}-${rIdx}`} className={row.isSub ? "text-slate-600" : "font-medium"}>
                      <td className="border-x border-slate-300 px-2 py-1 text-center align-top">
                        {row.isFirstOfCat ? cIdx + 1 : ""}
                      </td>
                      <td className="border-x border-slate-300 px-2 py-1 font-semibold align-top">
                        {row.isFirstOfCat ? cat.name : ""}
                      </td>
                      <td className={`border-x border-slate-300 px-2 py-1 ${row.isSub ? "pl-4" : ""}`}>
                        <div className="flex justify-between gap-2">
                          <span>{row.name}</span>
                          {row.spec && <span className="text-slate-500 text-[10px]">{row.spec}</span>}
                        </div>
                      </td>
                      <td className="border-x border-slate-300 px-2 py-1 text-center whitespace-nowrap">{row.qty}</td>
                      <td className="border-x border-slate-300 px-2 py-1 text-center whitespace-nowrap">
                        {row.duration}
                      </td>
                      <td className="border-x border-slate-300 px-2 py-1 text-right whitespace-nowrap">
                        {row.unitPrice}
                      </td>
                      <td className="border-x border-slate-300 px-2 py-1 text-right whitespace-nowrap">
                        {row.price}
                      </td>
                      <td className="border-x border-slate-300 px-2 py-1 text-right whitespace-nowrap"></td>
                    </tr>
                  ))}
                  <tr key={`${cat.id}-sub`} className="bg-slate-50 font-bold border-b border-slate-400">
                    <td colSpan={7} className="border border-slate-300 px-2 py-1 text-right text-[10px] text-slate-600">
                      Sub Total {cat.name}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-right">
                      {catSubtotal > 0 ? formatRp(catSubtotal) : "-"}
                    </td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <td colSpan={7} className="border border-slate-400 px-3 py-1.5 text-left">
                TOTAL
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-right">{formatRp(totals.subtotal)}</td>
            </tr>
            <tr className="font-semibold">
              <td colSpan={7} className="border border-slate-400 px-3 py-1.5 text-right">
                ORGANIZING FEE {q.org_fee_pct}%
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-right">{formatRp(totals.orgFee)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold">
              <td colSpan={7} className="border border-slate-400 px-3 py-1.5 text-left">
                GRAND TOTAL
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-right">
                {formatRp(totals.grandTotalBeforeTax)}
              </td>
            </tr>
            <tr className="font-semibold">
              <td colSpan={7} className="border border-slate-400 px-3 py-1.5 text-left">
                PPN {q.ppn_pct > 0 ? `${q.ppn_pct}%` : "11%"}
              </td>
              <td className="border border-slate-400 px-2 py-1.5 text-right">{formatRp(totals.ppn)}</td>
            </tr>
            <tr className="bg-slate-900 text-white font-bold text-xs">
              <td colSpan={7} className="border border-slate-400 px-3 py-2 text-left">
                GRAND TOTAL
              </td>
              <td className="border border-slate-400 px-2 py-2 text-right">{formatRp(totals.grandTotal)}</td>
            </tr>
          </tfoot>
        </table>

        {/* Term & Condition */}
        <div className="mt-6 space-y-1.5">
          <div className="font-bold underline">Term &amp; Condition :</div>
          <ol className="list-decimal pl-5 space-y-1">
            {q.terms.map((t, idx) => (
              <li key={idx} className="whitespace-pre-line">
                {t}
              </li>
            ))}
          </ol>
        </div>

        {/* Signature */}
        <div className="mt-10 grid grid-cols-2 gap-12 text-center pt-4">
          <div className="space-y-16">
            <div className="font-semibold">Tanda Tangan</div>
            <div className="font-bold">({profile.brand_name})</div>
          </div>
          <div className="space-y-16">
            <div className="font-semibold">Tanda Tangan</div>
            <div className="font-bold">(CLIENT)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
