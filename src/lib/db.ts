import fs from "node:fs";
import path from "node:path";
import { createClient as createLibsqlClient, Client as LibsqlClient } from "@libsql/client";
import { SEED_DATA } from "./seed-data";
import {
  CatalogItem,
  Client,
  CompanyProfile,
  Project,
  ProjectStatus,
  Quotation,
  QuotationCategory,
  QuotationItem,
  Talent,
  calcQuotationTotals,
} from "./types";

let clientInstance: LibsqlClient | null = null;
let initPromise: Promise<void> | null = null;

function getRawClient(): LibsqlClient {
  if (clientInstance) return clientInstance;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url) {
    clientInstance = createLibsqlClient({ url, authToken });
  } else {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const dbPath = path.join(dataDir, "arava.db");
    clientInstance = createLibsqlClient({ url: `file:${dbPath}` });
  }

  return clientInstance;
}

export async function getDb(): Promise<LibsqlClient> {
  const db = getRawClient();
  if (!initPromise) {
    initPromise = (async () => {
      await initSchema(db);
      await seedIfEmpty(db);
    })();
  }
  await initPromise;
  return db;
}

async function initSchema(db: LibsqlClient) {
  await db.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS company_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      brand_name TEXT NOT NULL,
      legal_name TEXT NOT NULL,
      logo_url TEXT NOT NULL,
      bank_name TEXT NOT NULL,
      bank_account TEXT NOT NULL,
      bank_holder TEXT NOT NULL,
      default_org_fee_pct REAL NOT NULL DEFAULT 12,
      default_ppn_pct REAL NOT NULL DEFAULT 0,
      default_terms_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      pic_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Draft',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      quote_number TEXT NOT NULL,
      city TEXT NOT NULL,
      event_date TEXT DEFAULT '',
      venue TEXT DEFAULT 'TO BE UPDATE',
      status TEXT NOT NULL DEFAULT 'Draft',
      org_fee_pct REAL NOT NULL DEFAULT 12,
      ppn_pct REAL NOT NULL DEFAULT 0,
      terms_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quotation_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      show_qty_total INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS quotation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES quotation_categories(id) ON DELETE CASCADE,
      parent_id INTEGER REFERENCES quotation_items(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL,
      spec TEXT DEFAULT '',
      qty REAL NOT NULL DEFAULT 1,
      qty_unit TEXT DEFAULT 'Unit',
      duration REAL NOT NULL DEFAULT 1,
      duration_unit TEXT DEFAULT 'Day',
      unit_price REAL NOT NULL DEFAULT 0,
      is_by_client INTEGER NOT NULL DEFAULT 0,
      is_included INTEGER NOT NULL DEFAULT 0,
      client_label TEXT DEFAULT 'By Client'
    );

    CREATE TABLE IF NOT EXISTS catalog_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_name TEXT NOT NULL,
      name TEXT NOT NULL,
      spec TEXT DEFAULT '',
      qty REAL NOT NULL DEFAULT 1,
      qty_unit TEXT DEFAULT 'Pckg',
      duration REAL NOT NULL DEFAULT 1,
      duration_unit TEXT DEFAULT 'Day',
      unit_price REAL NOT NULL DEFAULT 0,
      sub_items_json TEXT DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS talents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      city TEXT DEFAULT '',
      category TEXT DEFAULT 'Narsum / Ustadz',
      notes TEXT DEFAULT ''
    );
  `);
}

async function seedIfEmpty(db: LibsqlClient) {
  const res = await db.execute("SELECT COUNT(*) as cnt FROM company_profile");
  const cnt = Number(res.rows[0]?.cnt ?? 0);
  if (cnt > 0) return;

  const defaultTerms = [
    "Harga tersebut tidak termasuk pajak",
    "Syarat pembayaran :\n- DP 50% Pada saat penandatanganan kontrak atau keluarnya PO\n- Pelunasan 50% Paling lambat 14 hari kerja setelah selesai kegiatan",
    "Pembayaran via transfer melalui Bank Syariah Indonesia (BSI) 2200000776 An PT KREASI MOMENTUM INDONESIA",
  ];

  await db.execute({
    sql: `INSERT INTO company_profile (id, brand_name, legal_name, logo_url, bank_name, bank_account, bank_holder, default_org_fee_pct, default_ppn_pct, default_terms_json)
          VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      "PT. ARAVA",
      "PT KREASI MOMENTUM INDONESIA",
      "/images/arava-logo.jpg",
      "Bank Syariah Indonesia (BSI)",
      "2200000776",
      "PT KREASI MOMENTUM INDONESIA",
      12,
      0,
      JSON.stringify(defaultTerms),
    ],
  });

  const clientRes = await db.execute({
    sql: "INSERT INTO clients (name, pic_name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?, ?)",
    args: ["PT. ANUGERAH PHARMINDO LESTARI", "Tim Procurement / Event APL", "", "", "Jakarta", "Client Event APL NCC 2027"],
  });
  const clientId = Number(clientRes.lastInsertRowid);

  const projectRes = await db.execute({
    sql: "INSERT INTO projects (client_id, name, status, notes) VALUES (?, ?, ?, ?)",
    args: [clientId, "APL NCC 2027", "Sent", "National Conference 2027 - Jakarta & Surabaya"],
  });
  const projectId = Number(projectRes.lastInsertRowid);

  const insertQuotationFromSeed = async (
    quoteNumber: string,
    city: string,
    eventDate: string,
    cats: readonly any[]
  ) => {
    const qRes = await db.execute({
      sql: `INSERT INTO quotations (project_id, quote_number, city, event_date, venue, status, org_fee_pct, ppn_pct, terms_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [projectId, quoteNumber, city, eventDate, "TO BE UPDATE", "Sent", 12, 0, JSON.stringify(defaultTerms)],
    });
    const qId = Number(qRes.lastInsertRowid);

    for (let cIdx = 0; cIdx < cats.length; cIdx++) {
      const cat = cats[cIdx];
      const cRes = await db.execute({
        sql: "INSERT INTO quotation_categories (quotation_id, sort_order, name, show_qty_total) VALUES (?, ?, ?, ?)",
        args: [qId, cIdx + 1, cat.name, cat.show_qty_total ? 1 : 0],
      });
      const catId = Number(cRes.lastInsertRowid);

      for (let iIdx = 0; iIdx < cat.items.length; iIdx++) {
        const item = cat.items[iIdx];
        const iRes = await db.execute({
          sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            catId,
            null,
            iIdx + 1,
            item.name,
            item.spec || "",
            item.qty ?? 1,
            item.qty_unit || "Unit",
            item.duration ?? 1,
            item.duration_unit || "Day",
            item.unit_price ?? 0,
            item.is_by_client ? 1 : 0,
            0,
            item.client_label || "By APL",
          ],
        });
        const parentId = Number(iRes.lastInsertRowid);

        if (item.sub_items && item.sub_items.length > 0) {
          const stmts = item.sub_items.map((sub: any, sIdx: number) => ({
            sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              catId,
              parentId,
              sIdx + 1,
              sub.name,
              sub.spec || "",
              sub.qty ?? 0,
              sub.qty_unit || "",
              sub.duration ?? 0,
              sub.duration_unit || "",
              sub.unit_price ?? 0,
              sub.is_by_client ? 1 : 0,
              sub.is_included ? 1 : 0,
              sub.client_label || "By APL",
            ],
          }));
          await db.batch(stmts, "write");
        }
      }
    }
  };

  await insertQuotationFromSeed("QUO-ARV-2027-001", "JAKARTA", "18 JANUARI 2027", SEED_DATA.jakarta);
  await insertQuotationFromSeed("QUO-ARV-2027-002", "SURABAYA", "20 JANUARI 2027", SEED_DATA.surabaya);

  await db.batch(
    SEED_DATA.catalog.map((item) => ({
      sql: `INSERT INTO catalog_items (category_name, name, spec, qty, qty_unit, duration, duration_unit, unit_price, sub_items_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        item.category_name,
        item.name,
        item.spec || "",
        item.qty || 1,
        item.qty_unit || "Pckg",
        item.duration || 1,
        item.duration_unit || "Day",
        item.unit_price || 0,
        JSON.stringify(item.sub_items || []),
      ],
    })),
    "write"
  );

  await db.batch(
    SEED_DATA.talents.map((t) => ({
      sql: "INSERT INTO talents (name, city, category, notes) VALUES (?, ?, ?, ?)",
      args: [t.name, t.city || "", t.category || "Narsum / Ustadz", ""],
    })),
    "write"
  );
}

// --- Query Helpers ---

export async function getCompanyProfile(): Promise<CompanyProfile> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM company_profile WHERE id = 1");
  const row = res.rows[0] as any;
  return {
    id: Number(row.id),
    brand_name: String(row.brand_name),
    legal_name: String(row.legal_name),
    logo_url: String(row.logo_url),
    bank_name: String(row.bank_name),
    bank_account: String(row.bank_account),
    bank_holder: String(row.bank_holder),
    default_org_fee_pct: Number(row.default_org_fee_pct),
    default_ppn_pct: Number(row.default_ppn_pct),
    default_terms: JSON.parse(String(row.default_terms_json || "[]")),
  };
}

export async function updateCompanyProfile(data: Partial<CompanyProfile>): Promise<CompanyProfile> {
  const db = await getDb();
  const current = await getCompanyProfile();
  await db.execute({
    sql: `UPDATE company_profile
          SET brand_name = ?, legal_name = ?, bank_name = ?, bank_account = ?, bank_holder = ?,
              default_org_fee_pct = ?, default_ppn_pct = ?, default_terms_json = ?
          WHERE id = 1`,
    args: [
      data.brand_name ?? current.brand_name,
      data.legal_name ?? current.legal_name,
      data.bank_name ?? current.bank_name,
      data.bank_account ?? current.bank_account,
      data.bank_holder ?? current.bank_holder,
      data.default_org_fee_pct ?? current.default_org_fee_pct,
      data.default_ppn_pct ?? current.default_ppn_pct,
      JSON.stringify(data.default_terms ?? current.default_terms),
    ],
  });
  return getCompanyProfile();
}

export async function listClients(): Promise<Client[]> {
  const db = await getDb();
  const res = await db.execute(`
    SELECT c.*, COUNT(p.id) as project_count
    FROM clients c
    LEFT JOIN projects p ON p.client_id = c.id
    GROUP BY c.id
    ORDER BY c.id DESC
  `);
  return res.rows.map((r: any) => ({
    id: Number(r.id),
    name: String(r.name),
    pic_name: String(r.pic_name || ""),
    phone: String(r.phone || ""),
    email: String(r.email || ""),
    address: String(r.address || ""),
    notes: String(r.notes || ""),
    created_at: String(r.created_at || ""),
    project_count: Number(r.project_count || 0),
  }));
}

export async function createClient(data: Omit<Client, "id" | "created_at">): Promise<Client> {
  const db = await getDb();
  const res = await db.execute({
    sql: "INSERT INTO clients (name, pic_name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?, ?)",
    args: [data.name, data.pic_name || "", data.phone || "", data.email || "", data.address || "", data.notes || ""],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM clients WHERE id = ?", args: [Number(res.lastInsertRowid)] });
  return rowRes.rows[0] as unknown as Client;
}

export async function updateClient(id: number, data: Partial<Client>): Promise<Client | null> {
  const db = await getDb();
  const curRes = await db.execute({ sql: "SELECT * FROM clients WHERE id = ?", args: [id] });
  const cur = curRes.rows[0] as any;
  if (!cur) return null;
  await db.execute({
    sql: "UPDATE clients SET name = ?, pic_name = ?, phone = ?, email = ?, address = ?, notes = ? WHERE id = ?",
    args: [
      data.name ?? cur.name,
      data.pic_name ?? cur.pic_name,
      data.phone ?? cur.phone,
      data.email ?? cur.email,
      data.address ?? cur.address,
      data.notes ?? cur.notes,
      id,
    ],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM clients WHERE id = ?", args: [id] });
  return rowRes.rows[0] as unknown as Client;
}

export async function deleteClient(id: number) {
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM clients WHERE id = ?", args: [id] });
}

export async function listProjects(): Promise<Project[]> {
  const db = await getDb();
  const res = await db.execute(`
    SELECT p.*, c.name as client_name
    FROM projects p
    JOIN clients c ON c.id = p.client_id
    ORDER BY p.id DESC
  `);

  const projects: Project[] = [];
  for (const r of res.rows as any[]) {
    const qRes = await db.execute({ sql: "SELECT id FROM quotations WHERE project_id = ?", args: [Number(r.id)] });
    let totalValue = 0;
    for (const q of qRes.rows as any[]) {
      const fullQ = await getQuotationById(Number(q.id));
      if (fullQ) totalValue += calcQuotationTotals(fullQ).grandTotal;
    }
    projects.push({
      id: Number(r.id),
      client_id: Number(r.client_id),
      client_name: String(r.client_name),
      name: String(r.name),
      status: r.status as ProjectStatus,
      notes: String(r.notes || ""),
      created_at: String(r.created_at || ""),
      quotation_count: qRes.rows.length,
      total_value: totalValue,
    });
  }
  return projects;
}

export async function createProject(data: {
  client_id: number;
  name: string;
  status?: ProjectStatus;
  notes?: string;
}): Promise<Project> {
  const db = await getDb();
  const res = await db.execute({
    sql: "INSERT INTO projects (client_id, name, status, notes) VALUES (?, ?, ?, ?)",
    args: [data.client_id, data.name, data.status || "Draft", data.notes || ""],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM projects WHERE id = ?", args: [Number(res.lastInsertRowid)] });
  return rowRes.rows[0] as unknown as Project;
}

export async function updateProjectStatus(id: number, status: ProjectStatus) {
  const db = await getDb();
  await db.execute({ sql: "UPDATE projects SET status = ? WHERE id = ?", args: [status, id] });
}

export async function listQuotations(
  projectId?: number
): Promise<(Quotation & { grand_total: number; subtotal: number })[]> {
  const db = await getDb();
  const res = projectId
    ? await db.execute({
        sql: `SELECT q.id FROM quotations q WHERE q.project_id = ? ORDER BY q.id DESC`,
        args: [projectId],
      })
    : await db.execute(`SELECT q.id FROM quotations q ORDER BY q.id DESC`);

  const out: (Quotation & { grand_total: number; subtotal: number })[] = [];
  for (const r of res.rows as any[]) {
    const full = await getQuotationById(Number(r.id));
    if (full) {
      const totals = calcQuotationTotals(full);
      out.push({ ...full, subtotal: totals.subtotal, grand_total: totals.grandTotal });
    }
  }
  return out;
}

export async function getQuotationById(id: number): Promise<Quotation | null> {
  const db = await getDb();
  const qRes = await db.execute({
    sql: `SELECT q.*, p.name as project_name, c.id as client_id, c.name as client_name
          FROM quotations q
          JOIN projects p ON p.id = q.project_id
          JOIN clients c ON c.id = p.client_id
          WHERE q.id = ?`,
    args: [id],
  });
  const q = qRes.rows[0] as any;
  if (!q) return null;

  const catsRes = await db.execute({
    sql: "SELECT * FROM quotation_categories WHERE quotation_id = ? ORDER BY sort_order ASC, id ASC",
    args: [id],
  });

  const categories: QuotationCategory[] = [];
  for (const cat of catsRes.rows as any[]) {
    const itemsRes = await db.execute({
      sql: "SELECT * FROM quotation_items WHERE category_id = ? ORDER BY sort_order ASC, id ASC",
      args: [Number(cat.id)],
    });

    const mapped: QuotationItem[] = (itemsRes.rows as any[]).map((it) => ({
      id: Number(it.id),
      category_id: Number(it.category_id),
      parent_id: it.parent_id ? Number(it.parent_id) : null,
      sort_order: Number(it.sort_order),
      name: String(it.name),
      spec: String(it.spec || ""),
      qty: Number(it.qty),
      qty_unit: String(it.qty_unit || ""),
      duration: Number(it.duration),
      duration_unit: String(it.duration_unit || ""),
      unit_price: Number(it.unit_price),
      is_by_client: Boolean(it.is_by_client),
      is_included: Boolean(it.is_included),
      client_label: String(it.client_label || "By Client"),
      sub_items: [],
    }));

    const byId = new Map<number, QuotationItem>();
    mapped.forEach((it) => byId.set(it.id, it));

    const roots: QuotationItem[] = [];
    mapped.forEach((it) => {
      if (it.parent_id && byId.has(it.parent_id)) {
        byId.get(it.parent_id)!.sub_items!.push(it);
      } else {
        roots.push(it);
      }
    });

    categories.push({
      id: Number(cat.id),
      quotation_id: Number(cat.quotation_id),
      sort_order: Number(cat.sort_order),
      name: String(cat.name),
      show_qty_total: Boolean(cat.show_qty_total),
      items: roots,
    });
  }

  return {
    id: Number(q.id),
    project_id: Number(q.project_id),
    project_name: String(q.project_name),
    client_id: Number(q.client_id),
    client_name: String(q.client_name),
    quote_number: String(q.quote_number),
    city: String(q.city),
    event_date: String(q.event_date || ""),
    venue: String(q.venue || "TO BE UPDATE"),
    status: q.status as ProjectStatus,
    org_fee_pct: Number(q.org_fee_pct),
    ppn_pct: Number(q.ppn_pct),
    terms: JSON.parse(String(q.terms_json || "[]")),
    created_at: String(q.created_at || ""),
    updated_at: String(q.updated_at || ""),
    categories,
  };
}

export async function createBlankQuotation(data: {
  project_id: number;
  city: string;
  event_date: string;
  venue: string;
}): Promise<Quotation> {
  const db = await getDb();
  const profile = await getCompanyProfile();
  const countRes = await db.execute("SELECT COUNT(*) as cnt FROM quotations");
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);
  const quoteNumber = `QUO-ARV-${new Date().getFullYear()}-${String(cnt + 1).padStart(3, "0")}`;

  const res = await db.execute({
    sql: `INSERT INTO quotations (project_id, quote_number, city, event_date, venue, status, org_fee_pct, ppn_pct, terms_json)
          VALUES (?, ?, ?, ?, ?, 'Draft', ?, ?, ?)`,
    args: [
      data.project_id,
      quoteNumber,
      data.city.toUpperCase(),
      data.event_date,
      data.venue || "TO BE UPDATE",
      profile.default_org_fee_pct,
      profile.default_ppn_pct,
      JSON.stringify(profile.default_terms),
    ],
  });

  const qId = Number(res.lastInsertRowid);
  const defaultCats = ["Ideas", "Venue", "Production", "Equipment", "Multimedia", "Manpower", "Talent", "Documentation", "F&B", "Event Support"];
  await db.batch(
    defaultCats.map((name, idx) => ({
      sql: "INSERT INTO quotation_categories (quotation_id, sort_order, name, show_qty_total) VALUES (?, ?, ?, ?)",
      args: [qId, idx + 1, name, ["Manpower", "Talent", "Documentation"].includes(name) ? 1 : 0],
    })),
    "write"
  );

  return (await getQuotationById(qId))!;
}

export async function duplicateQuotation(sourceId: number, newCity?: string): Promise<Quotation | null> {
  const src = await getQuotationById(sourceId);
  if (!src) return null;

  const db = await getDb();
  const countRes = await db.execute("SELECT COUNT(*) as cnt FROM quotations");
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);
  const quoteNumber = `QUO-ARV-${new Date().getFullYear()}-${String(cnt + 1).padStart(3, "0")}`;

  const qRes = await db.execute({
    sql: `INSERT INTO quotations (project_id, quote_number, city, event_date, venue, status, org_fee_pct, ppn_pct, terms_json)
          VALUES (?, ?, ?, ?, ?, 'Draft', ?, ?, ?)`,
    args: [
      src.project_id,
      quoteNumber,
      (newCity || `${src.city} (COPY)`).toUpperCase(),
      src.event_date,
      src.venue,
      src.org_fee_pct,
      src.ppn_pct,
      JSON.stringify(src.terms),
    ],
  });
  const newQId = Number(qRes.lastInsertRowid);

  for (const cat of src.categories || []) {
    const cRes = await db.execute({
      sql: "INSERT INTO quotation_categories (quotation_id, sort_order, name, show_qty_total) VALUES (?, ?, ?, ?)",
      args: [newQId, cat.sort_order, cat.name, cat.show_qty_total ? 1 : 0],
    });
    const newCatId = Number(cRes.lastInsertRowid);

    for (const item of cat.items) {
      const iRes = await db.execute({
        sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          newCatId,
          null,
          item.sort_order,
          item.name,
          item.spec,
          item.qty,
          item.qty_unit,
          item.duration,
          item.duration_unit,
          item.unit_price,
          item.is_by_client ? 1 : 0,
          item.is_included ? 1 : 0,
          item.client_label,
        ],
      });
      const newParentId = Number(iRes.lastInsertRowid);

      if (item.sub_items && item.sub_items.length > 0) {
        await db.batch(
          item.sub_items.map((sub) => ({
            sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              newCatId,
              newParentId,
              sub.sort_order,
              sub.name,
              sub.spec,
              sub.qty,
              sub.qty_unit,
              sub.duration,
              sub.duration_unit,
              sub.unit_price,
              sub.is_by_client ? 1 : 0,
              sub.is_included ? 1 : 0,
              sub.client_label,
            ],
          })),
          "write"
        );
      }
    }
  }

  return getQuotationById(newQId);
}

export async function saveQuotationFull(id: number, payload: Quotation): Promise<Quotation | null> {
  const db = await getDb();
  const existing = await db.execute({ sql: "SELECT id FROM quotations WHERE id = ?", args: [id] });
  if (existing.rows.length === 0) return null;

  await db.execute({
    sql: `UPDATE quotations
          SET city = ?, event_date = ?, venue = ?, status = ?, org_fee_pct = ?, ppn_pct = ?, terms_json = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
    args: [
      payload.city,
      payload.event_date,
      payload.venue,
      payload.status,
      payload.org_fee_pct,
      payload.ppn_pct,
      JSON.stringify(payload.terms || []),
      id,
    ],
  });

  await db.execute({ sql: "DELETE FROM quotation_categories WHERE quotation_id = ?", args: [id] });

  const cats = payload.categories || [];
  for (let cIdx = 0; cIdx < cats.length; cIdx++) {
    const cat = cats[cIdx];
    const cRes = await db.execute({
      sql: "INSERT INTO quotation_categories (quotation_id, sort_order, name, show_qty_total) VALUES (?, ?, ?, ?)",
      args: [id, cIdx + 1, cat.name, cat.show_qty_total ? 1 : 0],
    });
    const catId = Number(cRes.lastInsertRowid);

    const items = cat.items || [];
    for (let iIdx = 0; iIdx < items.length; iIdx++) {
      const item = items[iIdx];
      const iRes = await db.execute({
        sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          catId,
          null,
          iIdx + 1,
          item.name,
          item.spec || "",
          Number(item.qty) || 0,
          item.qty_unit || "Unit",
          Number(item.duration) || 0,
          item.duration_unit || "Day",
          Number(item.unit_price) || 0,
          item.is_by_client ? 1 : 0,
          item.is_included ? 1 : 0,
          item.client_label || "By Client",
        ],
      });
      const parentId = Number(iRes.lastInsertRowid);

      if (item.sub_items && item.sub_items.length > 0) {
        await db.batch(
          item.sub_items.map((sub, sIdx) => ({
            sql: `INSERT INTO quotation_items (category_id, parent_id, sort_order, name, spec, qty, qty_unit, duration, duration_unit, unit_price, is_by_client, is_included, client_label)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              catId,
              parentId,
              sIdx + 1,
              sub.name,
              sub.spec || "",
              Number(sub.qty) || 0,
              sub.qty_unit || "",
              Number(sub.duration) || 0,
              sub.duration_unit || "",
              Number(sub.unit_price) || 0,
              sub.is_by_client ? 1 : 0,
              sub.is_included ? 1 : 0,
              sub.client_label || "By Client",
            ],
          })),
          "write"
        );
      }
    }
  }

  return getQuotationById(id);
}

export async function deleteQuotation(id: number) {
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM quotations WHERE id = ?", args: [id] });
}

export async function listCatalog(): Promise<CatalogItem[]> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM catalog_items ORDER BY category_name ASC, name ASC");
  return (res.rows as any[]).map((r) => ({
    id: Number(r.id),
    category_name: String(r.category_name),
    name: String(r.name),
    spec: String(r.spec || ""),
    qty: Number(r.qty),
    qty_unit: String(r.qty_unit || "Pckg"),
    duration: Number(r.duration),
    duration_unit: String(r.duration_unit || "Day"),
    unit_price: Number(r.unit_price),
    sub_items: JSON.parse(String(r.sub_items_json || "[]")),
  }));
}

export async function createCatalogItem(data: Omit<CatalogItem, "id">): Promise<CatalogItem> {
  const db = await getDb();
  const res = await db.execute({
    sql: `INSERT INTO catalog_items (category_name, name, spec, qty, qty_unit, duration, duration_unit, unit_price, sub_items_json)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.category_name,
      data.name,
      data.spec || "",
      data.qty || 1,
      data.qty_unit || "Pckg",
      data.duration || 1,
      data.duration_unit || "Day",
      data.unit_price || 0,
      JSON.stringify(data.sub_items || []),
    ],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM catalog_items WHERE id = ?", args: [Number(res.lastInsertRowid)] });
  const r = rowRes.rows[0] as any;
  return { ...r, sub_items: JSON.parse(String(r.sub_items_json || "[]")) };
}

export async function deleteCatalogItem(id: number) {
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM catalog_items WHERE id = ?", args: [id] });
}

export async function listTalents(): Promise<Talent[]> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM talents ORDER BY id DESC");
  return (res.rows as any[]).map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    city: String(r.city || ""),
    category: String(r.category || "Narsum / Ustadz"),
    notes: String(r.notes || ""),
  }));
}

export async function createTalent(data: Omit<Talent, "id">): Promise<Talent> {
  const db = await getDb();
  const res = await db.execute({
    sql: "INSERT INTO talents (name, city, category, notes) VALUES (?, ?, ?, ?)",
    args: [data.name, data.city || "", data.category || "Narsum / Ustadz", data.notes || ""],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM talents WHERE id = ?", args: [Number(res.lastInsertRowid)] });
  return rowRes.rows[0] as unknown as Talent;
}

export async function deleteTalent(id: number) {
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM talents WHERE id = ?", args: [id] });
}
