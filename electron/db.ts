import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import fs from 'fs';
import path from 'path';
import type {
  AppConfig,
  Client,
  DashboardStats,
  DocTypePurchase,
  DocTypeSale,
  LossEntry,
  Product,
  PurchaseDoc,
  PvCaisseRow,
  SaleDoc,
  Supplier,
} from '../src/types';

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;
let dbFilePath = '';

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export async function initDatabase(userDataDir: string): Promise<void> {
  if (!SQL) {
    const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
    SQL = await initSqlJs({
      locateFile: () => wasmPath,
    });
  }
  dbFilePath = path.join(userDataDir, 'stockmanagerdz.sqlite');
  if (fs.existsSync(dbFilePath)) {
    const buf = fs.readFileSync(dbFilePath);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }
  createSchema();
  seedIfEmpty();
  persist();
}

export function persist(): void {
  if (!db || !dbFilePath) return;
  const data = db.export();
  fs.writeFileSync(dbFilePath, Buffer.from(data));
}

function getDb(): Database {
  if (!db) throw new Error('Database not initialized');
  return db;
}

function queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  const stmt = getDb().prepare(sql);
  stmt.bind(params as (string | number | Uint8Array | null)[]);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | null {
  const rows = queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function exec(sql: string, params: unknown[] = []): void {
  getDb().run(sql, params as (string | number | Uint8Array | null)[]);
}

function createSchema(): void {
  getDb().run(`
    CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      company_name TEXT NOT NULL DEFAULT 'StockManagerDZ',
      address TEXT NOT NULL DEFAULT '',
      tel TEXT NOT NULL DEFAULT '',
      rc TEXT NOT NULL DEFAULT '',
      nif TEXT NOT NULL DEFAULT '',
      nis TEXT NOT NULL DEFAULT '',
      art TEXT NOT NULL DEFAULT '',
      invoice_header TEXT NOT NULL DEFAULT 'MERCI DE VOTRE VISITE',
      invoice_footer TEXT NOT NULL DEFAULT 'Les marchandises vendues ne sont ni reprises ni échangées après 48h.',
      default_tva REAL NOT NULL DEFAULT 19,
      timbre_enabled INTEGER NOT NULL DEFAULT 1,
      caisse_ouverture REAL NOT NULL DEFAULT 20000
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'CAISSIER',
      full_name TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tva_rates (
      tva REAL PRIMARY KEY
    );

    CREATE TABLE IF NOT EXISTS wilayas (
      code_wilaya TEXT PRIMARY KEY,
      wilaya TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS familles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      famille TEXT UNIQUE NOT NULL,
      remarque TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS perte_types (
      type_perte TEXT PRIMARY KEY
    );

    CREATE TABLE IF NOT EXISTS produits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_prod TEXT NOT NULL DEFAULT '',
      code_barre TEXT UNIQUE NOT NULL,
      produit TEXT NOT NULL,
      famille TEXT NOT NULL DEFAULT 'DIVERS',
      prix_a REAL NOT NULL DEFAULT 0,
      d_prix_a REAL NOT NULL DEFAULT 0,
      prix_d REAL NOT NULL DEFAULT 0,
      prix_g REAL NOT NULL DEFAULT 0,
      prix_3 REAL NOT NULL DEFAULT 0,
      stock REAL NOT NULL DEFAULT 0,
      stock_min REAL NOT NULL DEFAULT 0,
      stock_ini REAL NOT NULL DEFAULT 0,
      colisage REAL NOT NULL DEFAULT 1,
      unite_mesure TEXT NOT NULL DEFAULT 'U',
      tva REAL NOT NULL DEFAULT 19,
      date_per TEXT NOT NULL DEFAULT '',
      nbr_j_alerte INTEGER NOT NULL DEFAULT 30,
      localisation TEXT NOT NULL DEFAULT '',
      depot TEXT NOT NULL DEFAULT 'PRINCIPAL',
      lim_remise REAL NOT NULL DEFAULT 0,
      blocage INTEGER NOT NULL DEFAULT 0,
      favori INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_client TEXT UNIQUE NOT NULL,
      client TEXT NOT NULL,
      adresse TEXT NOT NULL DEFAULT '',
      tel TEXT NOT NULL DEFAULT '',
      wilaya TEXT NOT NULL DEFAULT '<Aucune>',
      commune TEXT NOT NULL DEFAULT '<Aucune>',
      num_rc TEXT NOT NULL DEFAULT '',
      num_if TEXT NOT NULL DEFAULT '',
      num_is TEXT NOT NULL DEFAULT '',
      num_art TEXT NOT NULL DEFAULT '',
      compte TEXT NOT NULL DEFAULT '',
      rib TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      credit_limit REAL NOT NULL DEFAULT 0,
      mode_tarif INTEGER NOT NULL DEFAULT 0,
      nbr_bon INTEGER NOT NULL DEFAULT 0,
      ventes REAL NOT NULL DEFAULT 0,
      verser REAL NOT NULL DEFAULT 0,
      montant REAL NOT NULL DEFAULT 0,
      solde_ini REAL NOT NULL DEFAULT 0,
      activite TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS fournisseurs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_frs TEXT UNIQUE NOT NULL,
      fournis TEXT NOT NULL,
      adresse TEXT NOT NULL DEFAULT '',
      tel TEXT NOT NULL DEFAULT '',
      wilaya TEXT NOT NULL DEFAULT '<Aucune>',
      commune TEXT NOT NULL DEFAULT '<Aucune>',
      num_rc TEXT NOT NULL DEFAULT '',
      num_if TEXT NOT NULL DEFAULT '',
      num_is TEXT NOT NULL DEFAULT '',
      num_art TEXT NOT NULL DEFAULT '',
      compte TEXT NOT NULL DEFAULT '',
      rib TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      achats REAL NOT NULL DEFAULT 0,
      verser REAL NOT NULL DEFAULT 0,
      montant REAL NOT NULL DEFAULT 0,
      solde_ini REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      num_bon TEXT NOT NULL,
      type_bon TEXT NOT NULL DEFAULT 'VENTE',
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      code_client TEXT NOT NULL DEFAULT '',
      client TEXT NOT NULL DEFAULT 'ANONYME',
      nbr_p INTEGER NOT NULL DEFAULT 0,
      montant_a REAL NOT NULL DEFAULT 0,
      ht REAL NOT NULL DEFAULT 0,
      tva REAL NOT NULL DEFAULT 0,
      timbre REAL NOT NULL DEFAULT 0,
      remise REAL NOT NULL DEFAULT 0,
      ttc REAL NOT NULL DEFAULT 0,
      montant REAL NOT NULL DEFAULT 0,
      verser REAL NOT NULL DEFAULT 0,
      ancien_solde REAL NOT NULL DEFAULT 0,
      solde_cli REAL NOT NULL DEFAULT 0,
      mode_rg TEXT NOT NULL DEFAULT 'ESPECE',
      code_banque TEXT NOT NULL DEFAULT '',
      num_cheque TEXT NOT NULL DEFAULT '',
      utilisateur TEXT NOT NULL DEFAULT 'admin',
      observations TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      num_bon TEXT NOT NULL,
      num_ligne INTEGER NOT NULL,
      code_barre TEXT NOT NULL,
      produit TEXT NOT NULL,
      prix_achat REAL NOT NULL DEFAULT 0,
      prix_unite REAL NOT NULL DEFAULT 0,
      qte REAL NOT NULL DEFAULT 1,
      colisage REAL NOT NULL DEFAULT 1,
      nbre_colis REAL NOT NULL DEFAULT 0,
      tva REAL NOT NULL DEFAULT 0,
      montant_tva REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      montant_ttc REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      num_bon TEXT NOT NULL,
      type_doc TEXT NOT NULL DEFAULT 'ACHAT',
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      code_frs TEXT NOT NULL DEFAULT '',
      fournis TEXT NOT NULL,
      ref_bon TEXT NOT NULL DEFAULT '',
      nbr_p INTEGER NOT NULL DEFAULT 0,
      ht REAL NOT NULL DEFAULT 0,
      tva REAL NOT NULL DEFAULT 0,
      timbre REAL NOT NULL DEFAULT 0,
      remise REAL NOT NULL DEFAULT 0,
      ttc REAL NOT NULL DEFAULT 0,
      montant REAL NOT NULL DEFAULT 0,
      verser REAL NOT NULL DEFAULT 0,
      ancien_solde REAL NOT NULL DEFAULT 0,
      solde_frs REAL NOT NULL DEFAULT 0,
      mode_rg TEXT NOT NULL DEFAULT 'ESPECE',
      utilisateur TEXT NOT NULL DEFAULT 'admin',
      observations TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      num_bon TEXT NOT NULL,
      num_ligne INTEGER NOT NULL,
      code_barre TEXT NOT NULL,
      produit TEXT NOT NULL,
      prix_achat REAL NOT NULL DEFAULT 0,
      qte REAL NOT NULL DEFAULT 1,
      colisage REAL NOT NULL DEFAULT 1,
      nbre_colis REAL NOT NULL DEFAULT 0,
      tva REAL NOT NULL DEFAULT 0,
      montant_tva REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      montant_ttc REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_code TEXT NOT NULL,
      entity_name TEXT NOT NULL,
      num_bon TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      debit REAL NOT NULL DEFAULT 0,
      credit REAL NOT NULL DEFAULT 0,
      solde REAL NOT NULL DEFAULT 0,
      mode_rg TEXT NOT NULL DEFAULT 'ESPECE',
      remarques TEXT NOT NULL DEFAULT '',
      utilisateur TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS treasury (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      caisse TEXT NOT NULL DEFAULT 'CAISSE',
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      montant REAL NOT NULL DEFAULT 0,
      motif TEXT NOT NULL DEFAULT '',
      mode_rg TEXT NOT NULL DEFAULT 'ESPECE',
      num_piece TEXT NOT NULL DEFAULT '',
      utilisateur TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS charges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      type_charge TEXT NOT NULL DEFAULT 'DIVERS',
      designation TEXT NOT NULL,
      ht REAL NOT NULL DEFAULT 0,
      tva REAL NOT NULL DEFAULT 0,
      timbre REAL NOT NULL DEFAULT 0,
      montant REAL NOT NULL DEFAULT 0,
      mode_rg TEXT NOT NULL DEFAULT 'ESPECE',
      pieces TEXT NOT NULL DEFAULT '',
      utilisateur TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS losses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      code_barre TEXT NOT NULL DEFAULT '',
      produit TEXT NOT NULL,
      qte REAL NOT NULL DEFAULT 1,
      prix_a REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      type_perte TEXT NOT NULL DEFAULT 'CASSE',
      utilisateur TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      utilisateur TEXT NOT NULL,
      date TEXT NOT NULL,
      heure TEXT NOT NULL,
      action TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_prod_cb ON produits(code_barre);
    CREATE INDEX IF NOT EXISTS idx_prod_name ON produits(produit);
    CREATE INDEX IF NOT EXISTS idx_sales_num ON sales(num_bon);
    CREATE INDEX IF NOT EXISTS idx_sale_items_num ON sale_items(num_bon);
    CREATE INDEX IF NOT EXISTS idx_purchases_num ON purchases(num_bon);
    CREATE INDEX IF NOT EXISTS idx_purchase_items_num ON purchase_items(num_bon);
  `);
}

function seedIfEmpty(): void {
  const cfg = queryOne('SELECT id FROM config WHERE id = 1');
  if (!cfg) {
    exec(`INSERT INTO config (id, company_name, address, tel, rc, nif, nis, art) VALUES (1, 'StockManagerDZ', 'Alger, Algérie', '0550 00 00 00', '16/00-0000000B23', '000016000000000', '000016000000000', '16000000000')`);
  }

  const userCount = queryOne<{ c: number }>('SELECT COUNT(*) as c FROM users')?.c ?? 0;
  if (userCount === 0) {
    exec(`INSERT INTO users (username, password, role, full_name) VALUES ('admin', 'admin', 'ADMIN', 'Administrateur')`);
    exec(`INSERT INTO users (username, password, role, full_name) VALUES ('AMEUR', '1234', 'CAISSIER', 'Ameur (Vendeur)')`);
  }

  const prodCount = queryOne<{ c: number }>('SELECT COUNT(*) as c FROM produits')?.c ?? 0;
  if (prodCount > 0) return;

  const candidates = [
    path.join(__dirname, 'seed.json'),
    path.join(__dirname, '../electron/seed.json'),
    path.join(__dirname, '../../electron/seed.json'),
  ];
  const finalSeedPath = candidates.find((p) => fs.existsSync(p));
  if (!finalSeedPath) return;

  const seed = JSON.parse(fs.readFileSync(finalSeedPath, 'utf-8'));
  const d = getDb();
  d.run('BEGIN TRANSACTION');
  try {
    for (const t of seed.tva ?? [19, 9, 0]) {
      d.run('INSERT OR IGNORE INTO tva_rates (tva) VALUES (?)', [t]);
    }
    for (const w of seed.wilayas ?? []) {
      d.run('INSERT OR IGNORE INTO wilayas (code_wilaya, wilaya) VALUES (?, ?)', [w.code_wilaya, w.wilaya]);
    }
    for (const f of seed.familles ?? []) {
      d.run('INSERT OR IGNORE INTO familles (famille, remarque) VALUES (?, ?)', [f.famille, f.remarque ?? '']);
    }
    for (const pt of seed.perte_types ?? ['CASSE', 'PERIME', 'VOL', 'DIVERS']) {
      d.run('INSERT OR IGNORE INTO perte_types (type_perte) VALUES (?)', [pt]);
    }
    const seenCb = new Set<string>();
    for (let i = 0; i < (seed.produits ?? []).length; i++) {
      const p = seed.produits[i];
      let cb = (p.code_barre || '').trim() || `GEN-${i + 1}`;
      if (seenCb.has(cb)) cb = `${cb}-${i}`;
      seenCb.add(cb);
      d.run(
        `INSERT INTO produits (code_prod, code_barre, produit, famille, prix_a, d_prix_a, prix_d, prix_g, prix_3, stock, stock_min, stock_ini, colisage, unite_mesure, tva, date_per, nbr_j_alerte, localisation, depot, lim_remise, blocage, favori)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.code_prod ?? '', cb, p.produit ?? 'Produit', p.famille ?? 'DIVERS',
          p.prix_a ?? 0, p.d_prix_a ?? 0, p.prix_d ?? 0, p.prix_g ?? 0, p.prix_3 ?? 0,
          p.stock ?? 0, p.stock_min ?? 0, p.stock_ini ?? 0, p.colisage ?? 1,
          p.unite_mesure ?? 'U', p.tva ?? 19, p.date_per ?? '', p.nbr_j_alerte ?? 30,
          p.localisation ?? '', p.depot ?? 'PRINCIPAL', p.lim_remise ?? 0,
          p.blocage ?? 0, p.favori ?? 0,
        ]
      );
    }
    for (let i = 0; i < (seed.clients ?? []).length; i++) {
      const c = seed.clients[i];
      const code = (c.code_client || '').trim() || `CLI-${i + 1}`;
      d.run(
        `INSERT OR IGNORE INTO clients (code_client, client, adresse, tel, wilaya, commune, num_rc, num_if, num_is, num_art, compte, rib, email, credit_limit, mode_tarif, nbr_bon, ventes, verser, montant, solde_ini, activite)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          code, c.client ?? 'Client', c.adresse ?? '', c.tel ?? '', c.wilaya ?? '<Aucune>',
          c.commune ?? '<Aucune>', c.num_rc ?? '', c.num_if ?? '', c.num_is ?? '', c.num_art ?? '',
          c.compte ?? '', c.rib ?? '', c.email ?? '', c.credit_limit ?? 0, c.mode_tarif ?? 0,
          c.nbr_bon ?? 0, c.ventes ?? 0, c.verser ?? 0, c.montant ?? 0, c.solde_ini ?? 0, c.activite ?? '',
        ]
      );
    }
    for (let i = 0; i < (seed.fournisseurs ?? []).length; i++) {
      const f = seed.fournisseurs[i];
      const code = (f.code_frs || '').trim() || `FRS-${i + 1}`;
      d.run(
        `INSERT OR IGNORE INTO fournisseurs (code_frs, fournis, adresse, tel, wilaya, commune, num_rc, num_if, num_is, num_art, compte, rib, email, achats, verser, montant, solde_ini)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          code, f.fournis ?? 'Fournisseur', f.adresse ?? '', f.tel ?? '', f.wilaya ?? '<Aucune>',
          f.commune ?? '<Aucune>', f.num_rc ?? '', f.num_if ?? '', f.num_is ?? '', f.num_art ?? '',
          f.compte ?? '', f.rib ?? '', f.email ?? '', f.achats ?? 0, f.verser ?? 0, f.montant ?? 0, f.solde_ini ?? 0,
        ]
      );
    }
    for (const s of seed.sales ?? []) {
      d.run(
        `INSERT INTO sales (num_bon, type_bon, date, heure, code_client, client, nbr_p, montant_a, ht, tva, timbre, remise, ttc, montant, verser, ancien_solde, solde_cli, mode_rg, code_banque, num_cheque, utilisateur, observations)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.num_bon, s.type_bon || 'VENTE', s.date || todayISO(), s.heure || '12:00:00',
          s.code_client || '', s.client || 'ANONYME', s.nbr_p || 0, s.montant_a || 0,
          s.ht || 0, s.tva || 0, s.timbre || 0, s.remise || 0, s.ttc || 0, s.montant || 0,
          s.verser || 0, s.ancien_solde || 0, s.solde_cli || 0, s.mode_rg || 'ESPECE',
          s.code_banque || '', s.num_cheque || '', s.utilisateur || 'admin', s.observations || '',
        ]
      );
    }
    for (const si of seed.sale_items ?? []) {
      d.run(
        `INSERT INTO sale_items (num_bon, num_ligne, code_barre, produit, prix_achat, prix_unite, qte, colisage, nbre_colis, tva, montant_tva, total, montant_ttc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          si.num_bon, si.num_ligne || 1, si.code_barre || '', si.produit || '',
          si.prix_achat || 0, si.prix_unite || 0, si.qte || 1, si.colisage || 1,
          si.nbre_colis || 0, si.tva || 0, si.montant_tva || 0, si.total || 0, si.montant_ttc || 0,
        ]
      );
    }
    for (const p of seed.purchases ?? []) {
      d.run(
        `INSERT INTO purchases (num_bon, type_doc, date, heure, code_frs, fournis, ref_bon, nbr_p, ht, tva, timbre, remise, ttc, montant, verser, ancien_solde, solde_frs, mode_rg, utilisateur, observations)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.num_bon, p.type_doc || 'ACHAT', p.date || todayISO(), p.heure || '12:00:00',
          p.code_frs || '', p.fournis || '', p.ref_bon || '', p.nbr_p || 0,
          p.ht || 0, p.tva || 0, p.timbre || 0, p.remise || 0, p.ttc || 0, p.montant || 0,
          p.verser || 0, p.ancien_solde || 0, p.solde_frs || 0, p.mode_rg || 'ESPECE',
          p.utilisateur || 'admin', p.observations || '',
        ]
      );
    }
    for (const pi of seed.purchase_items ?? []) {
      d.run(
        `INSERT INTO purchase_items (num_bon, num_ligne, code_barre, produit, prix_achat, qte, colisage, nbre_colis, tva, montant_tva, total, montant_ttc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pi.num_bon, pi.num_ligne || 1, pi.code_barre || '', pi.produit || '',
          pi.prix_achat || 0, pi.qte || 1, pi.colisage || 1, pi.nbre_colis || 0,
          pi.tva || 0, pi.montant_tva || 0, pi.total || 0, pi.montant_ttc || 0,
        ]
      );
    }
    for (const l of seed.losses ?? []) {
      d.run(
        `INSERT INTO losses (date, code_barre, produit, qte, prix_a, total, type_perte, utilisateur)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [l.date || todayISO(), l.code_barre || '', l.produit || '', l.qte || 1, l.prix_a || 0, l.total || 0, l.type_perte || 'DIVERS', l.utilisateur || 'admin']
      );
    }
    d.run('COMMIT');
  } catch (err) {
    d.run('ROLLBACK');
    throw err;
  }
}

export function logActivity(utilisateur: string, action: string): void {
  exec(`INSERT INTO activity_log (utilisateur, date, heure, action) VALUES (?, ?, ?, ?)`, [
    utilisateur,
    todayISO(),
    nowTime(),
    action,
  ]);
}

export function authenticate(username: string, password: string) {
  const user = queryOne<{ id: number; username: string; role: string; full_name: string }>(
    `SELECT id, username, role, full_name FROM users WHERE username = ? AND password = ? AND active = 1`,
    [username, password]
  );
  if (user) {
    logActivity(user.username, 'CONNEXION AU SYSTEME');
    persist();
  }
  return user;
}

export function listUsers() {
  return queryAll<{ id: number; username: string; role: string; full_name: string }>(`SELECT id, username, role, full_name FROM users WHERE active = 1`);
}

export function getConfig(): AppConfig {
  return queryOne<AppConfig>(`SELECT * FROM config WHERE id = 1`)!;
}

export function updateConfig(cfg: Partial<AppConfig>, utilisateur: string): AppConfig {
  exec(
    `UPDATE config SET company_name=?, address=?, tel=?, rc=?, nif=?, nis=?, art=?, invoice_header=?, invoice_footer=?, default_tva=?, timbre_enabled=?, caisse_ouverture=? WHERE id = 1`,
    [
      cfg.company_name, cfg.address, cfg.tel, cfg.rc, cfg.nif, cfg.nis, cfg.art,
      cfg.invoice_header, cfg.invoice_footer, cfg.default_tva, cfg.timbre_enabled, cfg.caisse_ouverture,
    ]
  );
  logActivity(utilisateur, 'MODIFICATION PARAMETRES APPLICATION');
  persist();
  return getConfig();
}

export function getProducts(search = '', famille = '', onlyLowStock = false): Product[] {
  let sql = `SELECT * FROM produits WHERE 1=1`;
  const params: unknown[] = [];
  if (search.trim()) {
    sql += ` AND (produit LIKE ? OR code_barre LIKE ? OR code_prod LIKE ?)`;
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }
  if (famille && famille !== 'TOUTES') {
    sql += ` AND famille = ?`;
    params.push(famille);
  }
  if (onlyLowStock) {
    sql += ` AND stock <= stock_min`;
  }
  sql += ` ORDER BY favori DESC, produit ASC LIMIT 500`;
  return queryAll<Product>(sql, params);
}

export function saveProduct(p: Partial<Product>, utilisateur: string): Product {
  if (p.id) {
    exec(
      `UPDATE produits SET code_prod=?, code_barre=?, produit=?, famille=?, prix_a=?, d_prix_a=?, prix_d=?, prix_g=?, prix_3=?, stock=?, stock_min=?, colisage=?, unite_mesure=?, tva=?, date_per=?, nbr_j_alerte=?, localisation=?, depot=?, lim_remise=?, blocage=?, favori=? WHERE id=?`,
      [
        p.code_prod ?? '', p.code_barre ?? '', p.produit ?? '', p.famille ?? 'DIVERS',
        p.prix_a ?? 0, p.d_prix_a ?? p.prix_a ?? 0, p.prix_d ?? 0, p.prix_g ?? 0, p.prix_3 ?? 0,
        p.stock ?? 0, p.stock_min ?? 0, p.colisage ?? 1, p.unite_mesure ?? 'U', p.tva ?? 19,
        p.date_per ?? '', p.nbr_j_alerte ?? 30, p.localisation ?? '', p.depot ?? 'PRINCIPAL',
        p.lim_remise ?? 0, p.blocage ?? 0, p.favori ?? 0, p.id,
      ]
    );
    logActivity(utilisateur, `MODIFICATION PRODUIT: ${p.produit}`);
    persist();
    return queryOne<Product>(`SELECT * FROM produits WHERE id = ?`, [p.id])!;
  } else {
    const cb = (p.code_barre || '').trim() || `200${Date.now().toString().slice(-10)}`;
    exec(
      `INSERT INTO produits (code_prod, code_barre, produit, famille, prix_a, d_prix_a, prix_d, prix_g, prix_3, stock, stock_min, stock_ini, colisage, unite_mesure, tva, date_per, nbr_j_alerte, localisation, depot, lim_remise, blocage, favori)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.code_prod ?? '', cb, p.produit ?? 'Nouveau Produit', p.famille ?? 'DIVERS',
        p.prix_a ?? 0, p.d_prix_a ?? p.prix_a ?? 0, p.prix_d ?? 0, p.prix_g ?? 0, p.prix_3 ?? 0,
        p.stock ?? 0, p.stock_min ?? 0, p.stock ?? 0, p.colisage ?? 1, p.unite_mesure ?? 'U',
        p.tva ?? 19, p.date_per ?? '', p.nbr_j_alerte ?? 30, p.localisation ?? '',
        p.depot ?? 'PRINCIPAL', p.lim_remise ?? 0, p.blocage ?? 0, p.favori ?? 0,
      ]
    );
    logActivity(utilisateur, `AJOUT PRODUIT: ${p.produit}`);
    persist();
    return queryOne<Product>(`SELECT * FROM produits WHERE code_barre = ?`, [cb])!;
  }
}

export function deleteProduct(id: number, utilisateur: string): void {
  const p = queryOne<Product>(`SELECT produit FROM produits WHERE id = ?`, [id]);
  exec(`DELETE FROM produits WHERE id = ?`, [id]);
  logActivity(utilisateur, `SUPPRESSION PRODUIT: ${p?.produit ?? id}`);
  persist();
}

export function adjustStock(id: number, newStock: number, utilisateur: string): void {
  const p = queryOne<Product>(`SELECT produit, stock FROM produits WHERE id = ?`, [id]);
  exec(`UPDATE produits SET stock = ? WHERE id = ?`, [newStock, id]);
  logActivity(utilisateur, `INVENTAIRE ${p?.produit}: ${p?.stock} -> ${newStock}`);
  persist();
}

export function getFamilies() {
  return queryAll<{ id: number; famille: string; remarque: string }>(`SELECT * FROM familles ORDER BY famille ASC`);
}

export function addFamily(famille: string, remarque = '') {
  exec(`INSERT OR IGNORE INTO familles (famille, remarque) VALUES (?, ?)`, [famille.trim().toUpperCase(), remarque]);
  persist();
  return getFamilies();
}

export function getWilayas() {
  return queryAll<{ code_wilaya: string; wilaya: string }>(`SELECT * FROM wilayas ORDER BY code_wilaya ASC`);
}

export function getTvaRates() {
  return queryAll<{ tva: number }>(`SELECT tva FROM tva_rates ORDER BY tva DESC`).map((r) => r.tva);
}

export function getClients(search = ''): Client[] {
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    return queryAll<Client>(`SELECT * FROM clients WHERE client LIKE ? OR tel LIKE ? OR code_client LIKE ? ORDER BY client ASC`, [q, q, q]);
  }
  return queryAll<Client>(`SELECT * FROM clients ORDER BY client ASC`);
}

export function saveClient(c: Partial<Client>, utilisateur: string): Client {
  if (c.id) {
    exec(
      `UPDATE clients SET client=?, adresse=?, tel=?, wilaya=?, commune=?, num_rc=?, num_if=?, num_is=?, num_art=?, compte=?, rib=?, email=?, credit_limit=?, mode_tarif=?, activite=? WHERE id=?`,
      [
        c.client, c.adresse ?? '', c.tel ?? '', c.wilaya ?? '<Aucune>', c.commune ?? '<Aucune>',
        c.num_rc ?? '', c.num_if ?? '', c.num_is ?? '', c.num_art ?? '', c.compte ?? '',
        c.rib ?? '', c.email ?? '', c.credit_limit ?? 0, c.mode_tarif ?? 0, c.activite ?? '', c.id,
      ]
    );
    logActivity(utilisateur, `MODIFICATION CLIENT: ${c.client}`);
    persist();
    return queryOne<Client>(`SELECT * FROM clients WHERE id = ?`, [c.id])!;
  } else {
    const code = (c.code_client || '').trim() || `CLI-${Date.now().toString().slice(-8)}`;
    exec(
      `INSERT INTO clients (code_client, client, adresse, tel, wilaya, commune, num_rc, num_if, num_is, num_art, compte, rib, email, credit_limit, mode_tarif, solde_ini, montant, activite)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code, c.client ?? 'Nouveau Client', c.adresse ?? '', c.tel ?? '', c.wilaya ?? '<Aucune>',
        c.commune ?? '<Aucune>', c.num_rc ?? '', c.num_if ?? '', c.num_is ?? '', c.num_art ?? '',
        c.compte ?? '', c.rib ?? '', c.email ?? '', c.credit_limit ?? 0, c.mode_tarif ?? 0,
        c.solde_ini ?? 0, c.solde_ini ?? 0, c.activite ?? '',
      ]
    );
    logActivity(utilisateur, `AJOUT CLIENT: ${c.client}`);
    persist();
    return queryOne<Client>(`SELECT * FROM clients WHERE code_client = ?`, [code])!;
  }
}

export function getSuppliers(search = ''): Supplier[] {
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    return queryAll<Supplier>(`SELECT * FROM fournisseurs WHERE fournis LIKE ? OR tel LIKE ? OR code_frs LIKE ? ORDER BY fournis ASC`, [q, q, q]);
  }
  return queryAll<Supplier>(`SELECT * FROM fournisseurs ORDER BY fournis ASC`);
}

export function saveSupplier(f: Partial<Supplier>, utilisateur: string): Supplier {
  if (f.id) {
    exec(
      `UPDATE fournisseurs SET fournis=?, adresse=?, tel=?, wilaya=?, commune=?, num_rc=?, num_if=?, num_is=?, num_art=?, compte=?, rib=?, email=? WHERE id=?`,
      [
        f.fournis, f.adresse ?? '', f.tel ?? '', f.wilaya ?? '<Aucune>', f.commune ?? '<Aucune>',
        f.num_rc ?? '', f.num_if ?? '', f.num_is ?? '', f.num_art ?? '', f.compte ?? '',
        f.rib ?? '', f.email ?? '', f.id,
      ]
    );
    logActivity(utilisateur, `MODIFICATION FOURNISSEUR: ${f.fournis}`);
    persist();
    return queryOne<Supplier>(`SELECT * FROM fournisseurs WHERE id = ?`, [f.id])!;
  } else {
    const code = (f.code_frs || '').trim() || `FRS-${Date.now().toString().slice(-8)}`;
    exec(
      `INSERT INTO fournisseurs (code_frs, fournis, adresse, tel, wilaya, commune, num_rc, num_if, num_is, num_art, compte, rib, email, solde_ini, montant)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code, f.fournis ?? 'Nouveau Fournisseur', f.adresse ?? '', f.tel ?? '', f.wilaya ?? '<Aucune>',
        f.commune ?? '<Aucune>', f.num_rc ?? '', f.num_if ?? '', f.num_is ?? '', f.num_art ?? '',
        f.compte ?? '', f.rib ?? '', f.email ?? '', f.solde_ini ?? 0, f.solde_ini ?? 0,
      ]
    );
    logActivity(utilisateur, `AJOUT FOURNISSEUR: ${f.fournis}`);
    persist();
    return queryOne<Supplier>(`SELECT * FROM fournisseurs WHERE code_frs = ?`, [code])!;
  }
}

function nextDocNumber(table: 'sales' | 'purchases', prefix: string): string {
  const row = queryOne<{ c: number }>(`SELECT COUNT(*) as c FROM ${table}`);
  const num = (row?.c ?? 0) + 1;
  return `${prefix}${String(num).padStart(5, '0')}`;
}

export function createSale(payload: Omit<SaleDoc, 'id' | 'num_bon' | 'date' | 'heure'> & { type_bon: DocTypeSale }): SaleDoc {
  const d = getDb();
  const prefix = payload.type_bon === 'FACTURE' ? 'FAC-' : payload.type_bon === 'PROFORMA' ? 'PRO-' : payload.type_bon === 'AVOIR' ? 'AVR-' : 'BL-';
  const num_bon = nextDocNumber('sales', prefix);
  const date = todayISO();
  const heure = nowTime();
  const items = payload.items ?? [];

  d.run('BEGIN TRANSACTION');
  try {
    let ancien_solde = 0;
    let solde_cli = 0;
    if (payload.code_client) {
      const cli = queryOne<Client>(`SELECT * FROM clients WHERE code_client = ?`, [payload.code_client]);
      if (cli) {
        ancien_solde = cli.montant;
        if (payload.type_bon !== 'PROFORMA') {
          const delta = payload.type_bon === 'AVOIR' ? -(payload.montant - payload.verser) : (payload.montant - payload.verser);
          solde_cli = ancien_solde + delta;
          d.run(`UPDATE clients SET nbr_bon = nbr_bon + 1, ventes = ventes + ?, verser = verser + ?, montant = ? WHERE code_client = ?`, [
            payload.type_bon === 'AVOIR' ? -payload.montant : payload.montant,
            payload.verser,
            solde_cli,
            payload.code_client,
          ]);
          d.run(
            `INSERT INTO ledger (entity_type, entity_code, entity_name, num_bon, date, heure, debit, credit, solde, mode_rg, remarques, utilisateur)
             VALUES ('CLIENT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              payload.code_client, payload.client, num_bon, date, heure,
              payload.type_bon === 'AVOIR' ? 0 : payload.montant,
              payload.type_bon === 'AVOIR' ? payload.montant : payload.verser,
              solde_cli, payload.mode_rg, `[${payload.type_bon} N° ${num_bon}]`, payload.utilisateur,
            ]
          );
        }
      }
    }

    d.run(
      `INSERT INTO sales (num_bon, type_bon, date, heure, code_client, client, nbr_p, montant_a, ht, tva, timbre, remise, ttc, montant, verser, ancien_solde, solde_cli, mode_rg, code_banque, num_cheque, utilisateur, observations)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        num_bon, payload.type_bon, date, heure, payload.code_client, payload.client || 'ANONYME',
        items.length, payload.montant_a, payload.ht, payload.tva, payload.timbre, payload.remise,
        payload.ttc, payload.montant, payload.verser, ancien_solde, solde_cli,
        payload.mode_rg, payload.code_banque || '', payload.num_cheque || '',
        payload.utilisateur, payload.observations || '',
      ]
    );

    for (const it of items) {
      d.run(
        `INSERT INTO sale_items (num_bon, num_ligne, code_barre, produit, prix_achat, prix_unite, qte, colisage, nbre_colis, tva, montant_tva, total, montant_ttc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          num_bon, it.num_ligne, it.code_barre, it.produit, it.prix_achat, it.prix_unite,
          it.qte, it.colisage, it.nbre_colis, it.tva, it.montant_tva, it.total, it.montant_ttc,
        ]
      );
      if (payload.type_bon !== 'PROFORMA') {
        const stockDelta = payload.type_bon === 'AVOIR' ? it.qte : -it.qte;
        d.run(`UPDATE produits SET stock = stock + ? WHERE code_barre = ?`, [stockDelta, it.code_barre]);
      }
    }

    if (payload.type_bon !== 'PROFORMA' && payload.verser > 0) {
      const caisse = payload.mode_rg === 'ESPECE' ? 'CAISSE' : 'BANQUE';
      d.run(
        `INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur)
         VALUES (?, 'ENTREE', ?, ?, ?, ?, ?, ?, ?)`,
        [caisse, date, heure, payload.verser, `${payload.type_bon} ${num_bon} (${payload.client || 'ANONYME'})`, payload.mode_rg, num_bon, payload.utilisateur]
      );
    }

    logActivity(payload.utilisateur, `${payload.type_bon} ${num_bon} - ${payload.montant.toFixed(2)} DA`);
    d.run('COMMIT');
    persist();
    return getSaleByNum(num_bon)!;
  } catch (err) {
    d.run('ROLLBACK');
    throw err;
  }
}

export function getSales(type_bon = '', limit = 150): SaleDoc[] {
  let sql = `SELECT * FROM sales`;
  const params: unknown[] = [];
  if (type_bon && type_bon !== 'TOUS') {
    sql += ` WHERE type_bon = ?`;
    params.push(type_bon);
  }
  sql += ` ORDER BY id DESC LIMIT ?`;
  params.push(limit);
  return queryAll<SaleDoc>(sql, params);
}

export function getSaleByNum(num_bon: string): SaleDoc | null {
  const doc = queryOne<SaleDoc>(`SELECT * FROM sales WHERE num_bon = ?`, [num_bon]);
  if (!doc) return null;
  doc.items = queryAll(`SELECT * FROM sale_items WHERE num_bon = ? ORDER BY num_ligne ASC`, [num_bon]);
  return doc;
}

export function createPurchase(payload: Omit<PurchaseDoc, 'id' | 'num_bon' | 'date' | 'heure'> & { type_doc: DocTypePurchase }): PurchaseDoc {
  const d = getDb();
  const prefix = payload.type_doc === 'BC' ? 'BC-' : payload.type_doc === 'AVOIR_ACHAT' ? 'AVA-' : 'ACH-';
  const num_bon = nextDocNumber('purchases', prefix);
  const date = todayISO();
  const heure = nowTime();
  const items = payload.items ?? [];

  d.run('BEGIN TRANSACTION');
  try {
    let ancien_solde = 0;
    let solde_frs = 0;
    if (payload.code_frs) {
      const frs = queryOne<Supplier>(`SELECT * FROM fournisseurs WHERE code_frs = ?`, [payload.code_frs]);
      if (frs) {
        ancien_solde = frs.montant;
        if (payload.type_doc !== 'BC') {
          const delta = payload.type_doc === 'AVOIR_ACHAT' ? -(payload.montant - payload.verser) : (payload.montant - payload.verser);
          solde_frs = ancien_solde + delta;
          d.run(`UPDATE fournisseurs SET achats = achats + ?, verser = verser + ?, montant = ? WHERE code_frs = ?`, [
            payload.type_doc === 'AVOIR_ACHAT' ? -payload.montant : payload.montant,
            payload.verser,
            solde_frs,
            payload.code_frs,
          ]);
          d.run(
            `INSERT INTO ledger (entity_type, entity_code, entity_name, num_bon, date, heure, debit, credit, solde, mode_rg, remarques, utilisateur)
             VALUES ('FOURNIS', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              payload.code_frs, payload.fournis, num_bon, date, heure,
              payload.type_doc === 'AVOIR_ACHAT' ? 0 : payload.montant,
              payload.type_doc === 'AVOIR_ACHAT' ? payload.montant : payload.verser,
              solde_frs, payload.mode_rg, `[${payload.type_doc} N° ${num_bon}]`, payload.utilisateur,
            ]
          );
        }
      }
    }

    d.run(
      `INSERT INTO purchases (num_bon, type_doc, date, heure, code_frs, fournis, ref_bon, nbr_p, ht, tva, timbre, remise, ttc, montant, verser, ancien_solde, solde_frs, mode_rg, utilisateur, observations)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        num_bon, payload.type_doc, date, heure, payload.code_frs, payload.fournis, payload.ref_bon || '',
        items.length, payload.ht, payload.tva, payload.timbre, payload.remise,
        payload.ttc, payload.montant, payload.verser, ancien_solde, solde_frs,
        payload.mode_rg, payload.utilisateur, payload.observations || '',
      ]
    );

    for (const it of items) {
      d.run(
        `INSERT INTO purchase_items (num_bon, num_ligne, code_barre, produit, prix_achat, qte, colisage, nbre_colis, tva, montant_tva, total, montant_ttc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          num_bon, it.num_ligne, it.code_barre, it.produit, it.prix_achat,
          it.qte, it.colisage, it.nbre_colis, it.tva, it.montant_tva, it.total, it.montant_ttc,
        ]
      );
      if (payload.type_doc !== 'BC') {
        const stockDelta = payload.type_doc === 'AVOIR_ACHAT' ? -it.qte : it.qte;
        d.run(`UPDATE produits SET stock = stock + ?, d_prix_a = ?, prix_a = ? WHERE code_barre = ?`, [
          stockDelta,
          it.prix_achat,
          it.prix_achat,
          it.code_barre,
        ]);
      }
    }

    if (payload.type_doc !== 'BC' && payload.verser > 0) {
      const caisse = payload.mode_rg === 'ESPECE' ? 'CAISSE' : 'BANQUE';
      d.run(
        `INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur)
         VALUES (?, 'SORTIE', ?, ?, ?, ?, ?, ?, ?)`,
        [caisse, date, heure, payload.verser, `${payload.type_doc} ${num_bon} (${payload.fournis})`, payload.mode_rg, num_bon, payload.utilisateur]
      );
    }

    logActivity(payload.utilisateur, `${payload.type_doc} ${num_bon} - ${payload.montant.toFixed(2)} DA`);
    d.run('COMMIT');
    persist();
    return getPurchaseByNum(num_bon)!;
  } catch (err) {
    d.run('ROLLBACK');
    throw err;
  }
}

export function getPurchases(type_doc = '', limit = 150): PurchaseDoc[] {
  let sql = `SELECT * FROM purchases`;
  const params: unknown[] = [];
  if (type_doc && type_doc !== 'TOUS') {
    sql += ` WHERE type_doc = ?`;
    params.push(type_doc);
  }
  sql += ` ORDER BY id DESC LIMIT ?`;
  params.push(limit);
  return queryAll<PurchaseDoc>(sql, params);
}

export function getPurchaseByNum(num_bon: string): PurchaseDoc | null {
  const doc = queryOne<PurchaseDoc>(`SELECT * FROM purchases WHERE num_bon = ?`, [num_bon]);
  if (!doc) return null;
  doc.items = queryAll(`SELECT * FROM purchase_items WHERE num_bon = ? ORDER BY num_ligne ASC`, [num_bon]);
  return doc;
}

export function getLedger(entity_type: 'CLIENT' | 'FOURNIS', entity_code = '') {
  if (entity_code) {
    return queryAll(`SELECT * FROM ledger WHERE entity_type = ? AND entity_code = ? ORDER BY id DESC LIMIT 200`, [entity_type, entity_code]);
  }
  return queryAll(`SELECT * FROM ledger WHERE entity_type = ? ORDER BY id DESC LIMIT 200`, [entity_type]);
}

export function addEntityPayment(
  entity_type: 'CLIENT' | 'FOURNIS',
  entity_code: string,
  montant: number,
  mode_rg: string,
  remarques: string,
  utilisateur: string
): void {
  const date = todayISO();
  const heure = nowTime();
  const d = getDb();
  d.run('BEGIN TRANSACTION');
  try {
    let name = '';
    let newSolde = 0;
    if (entity_type === 'CLIENT') {
      const c = queryOne<Client>(`SELECT * FROM clients WHERE code_client = ?`, [entity_code]);
      if (!c) throw new Error('Client introuvable');
      name = c.client;
      newSolde = c.montant - montant;
      d.run(`UPDATE clients SET verser = verser + ?, montant = ? WHERE code_client = ?`, [montant, newSolde, entity_code]);
      d.run(`INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, 'ENTREE', ?, ?, ?, ?, ?, '', ?)`, [
        mode_rg === 'ESPECE' ? 'CAISSE' : 'BANQUE', date, heure, montant, `Règlement client ${name}`, mode_rg, utilisateur,
      ]);
    } else {
      const f = queryOne<Supplier>(`SELECT * FROM fournisseurs WHERE code_frs = ?`, [entity_code]);
      if (!f) throw new Error('Fournisseur introuvable');
      name = f.fournis;
      newSolde = f.montant - montant;
      d.run(`UPDATE fournisseurs SET verser = verser + ?, montant = ? WHERE code_frs = ?`, [montant, newSolde, entity_code]);
      d.run(`INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, 'SORTIE', ?, ?, ?, ?, ?, '', ?)`, [
        mode_rg === 'ESPECE' ? 'CAISSE' : 'BANQUE', date, heure, montant, `Règlement fournisseur ${name}`, mode_rg, utilisateur,
      ]);
    }
    d.run(
      `INSERT INTO ledger (entity_type, entity_code, entity_name, num_bon, date, heure, debit, credit, solde, mode_rg, remarques, utilisateur)
       VALUES (?, ?, ?, '', ?, ?, 0, ?, ?, ?, ?, ?)`,
      [entity_type, entity_code, name, date, heure, montant, newSolde, mode_rg, remarques || `VERSEMENT ${mode_rg}`, utilisateur]
    );
    logActivity(utilisateur, `VERSEMENT ${entity_type} ${name}: ${montant.toFixed(2)} DA`);
    d.run('COMMIT');
    persist();
  } catch (err) {
    d.run('ROLLBACK');
    throw err;
  }
}

export function getTreasury(caisse = '') {
  if (caisse && caisse !== 'TOUTES') {
    return queryAll(`SELECT * FROM treasury WHERE caisse = ? ORDER BY id DESC LIMIT 200`, [caisse]);
  }
  return queryAll(`SELECT * FROM treasury ORDER BY id DESC LIMIT 200`);
}

export function addTreasuryMove(
  caisse: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE',
  type: 'ENTREE' | 'SORTIE',
  montant: number,
  motif: string,
  mode_rg: string,
  utilisateur: string
) {
  exec(
    `INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?)`,
    [caisse, type, todayISO(), nowTime(), montant, motif, mode_rg, utilisateur]
  );
  logActivity(utilisateur, `TRESORERIE ${caisse} ${type}: ${montant.toFixed(2)} DA (${motif})`);
  persist();
}

export function transferTreasury(
  from: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE',
  to: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE',
  montant: number,
  motif: string,
  utilisateur: string
) {
  const date = todayISO();
  const heure = nowTime();
  exec(`INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, 'SORTIE', ?, ?, ?, ?, 'TRANSFERT', '', ?)`, [
    from, date, heure, montant, `Transfert vers ${to}: ${motif}`, utilisateur,
  ]);
  exec(`INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, 'ENTREE', ?, ?, ?, ?, 'TRANSFERT', '', ?)`, [
    to, date, heure, montant, `Transfert depuis ${from}: ${motif}`, utilisateur,
  ]);
  logActivity(utilisateur, `TRANSFERT ${from} -> ${to}: ${montant.toFixed(2)} DA`);
  persist();
}

export function getCharges() {
  return queryAll(`SELECT * FROM charges ORDER BY id DESC LIMIT 200`);
}

export function addCharge(type_charge: string, designation: string, montant: number, mode_rg: string, pieces: string, utilisateur: string) {
  const date = todayISO();
  const heure = nowTime();
  exec(`INSERT INTO charges (date, heure, type_charge, designation, ht, tva, timbre, montant, mode_rg, pieces, utilisateur) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`, [
    date, heure, type_charge, designation, montant, montant, mode_rg, pieces, utilisateur,
  ]);
  exec(`INSERT INTO treasury (caisse, type, date, heure, montant, motif, mode_rg, num_piece, utilisateur) VALUES (?, 'SORTIE', ?, ?, ?, ?, ?, ?, ?)`, [
    mode_rg === 'ESPECE' ? 'CAISSE' : 'BANQUE', date, heure, montant, `Charge: ${designation}`, mode_rg, pieces, utilisateur,
  ]);
  logActivity(utilisateur, `CHARGE ${type_charge}: ${montant.toFixed(2)} DA`);
  persist();
}

export function getLosses(): LossEntry[] {
  return queryAll<LossEntry>(`SELECT * FROM losses ORDER BY id DESC LIMIT 200`);
}

export function getLossTypes(): string[] {
  return queryAll<{ type_perte: string }>(`SELECT type_perte FROM perte_types ORDER BY type_perte ASC`).map((r) => r.type_perte);
}

export function addLoss(code_barre: string, produit: string, qte: number, prix_a: number, type_perte: string, utilisateur: string) {
  const total = qte * prix_a;
  exec(`INSERT INTO losses (date, code_barre, produit, qte, prix_a, total, type_perte, utilisateur) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
    todayISO(), code_barre, produit, qte, prix_a, total, type_perte, utilisateur,
  ]);
  if (code_barre) {
    exec(`UPDATE produits SET stock = stock - ? WHERE code_barre = ?`, [qte, code_barre]);
  }
  logActivity(utilisateur, `PERTE ${produit} x${qte} (${total.toFixed(2)} DA)`);
  persist();
}

export function getActivityLog() {
  return queryAll(`SELECT * FROM activity_log ORDER BY id DESC LIMIT 200`);
}

export function getDashboardStats(): DashboardStats {
  const today = todayISO();
  const month = today.slice(0, 7);

  const prodStats = queryOne<{ val: number; cnt: number; low: number }>(
    `SELECT COALESCE(SUM(CASE WHEN stock > 0 THEN stock * prix_a ELSE 0 END), 0) as val, COUNT(*) as cnt, SUM(CASE WHEN stock <= stock_min THEN 1 ELSE 0 END) as low FROM produits`
  );
  const cliRec = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM clients WHERE montant > 0`)?.s ?? 0;
  const frsPay = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM fournisseurs WHERE montant > 0`)?.s ?? 0;
  const salesToday = queryOne<{ s: number; p: number }>(
    `SELECT COALESCE(SUM(montant), 0) as s, COALESCE(SUM(montant - montant_a), 0) as p FROM sales WHERE date = ? AND type_bon IN ('VENTE', 'FACTURE')`,
    [today]
  );
  const salesMonth = queryOne<{ s: number }>(
    `SELECT COALESCE(SUM(montant), 0) as s FROM sales WHERE date LIKE ? AND type_bon IN ('VENTE', 'FACTURE')`,
    [`${month}%`]
  )?.s ?? 0;
  const purchasesToday = queryOne<{ s: number }>(
    `SELECT COALESCE(SUM(montant), 0) as s FROM purchases WHERE date = ? AND type_doc = 'ACHAT'`,
    [today]
  )?.s ?? 0;

  const bal = (c: string) =>
    queryOne<{ b: number }>(
      `SELECT COALESCE(SUM(CASE WHEN type='ENTREE' THEN montant ELSE -montant END), 0) as b FROM treasury WHERE caisse = ?`,
      [c]
    )?.b ?? 0;

  const cfg = getConfig();
  const chargesMonth = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM charges WHERE date LIKE ?`, [`${month}%`])?.s ?? 0;
  const lossesMonth = queryOne<{ s: number }>(`SELECT COALESCE(SUM(total), 0) as s FROM losses WHERE date LIKE ?`, [`${month}%`])?.s ?? 0;

  return {
    stock_value: prodStats?.val ?? 0,
    product_count: prodStats?.cnt ?? 0,
    low_stock_count: prodStats?.low ?? 0,
    clients_receivable: cliRec,
    suppliers_payable: frsPay,
    sales_today: salesToday?.s ?? 0,
    sales_month: salesMonth,
    purchases_today: purchasesToday,
    profit_today: salesToday?.p ?? 0,
    caisse_balance: (cfg?.caisse_ouverture ?? 0) + bal('CAISSE'),
    coffre1_balance: bal('COFFRE1'),
    coffre2_balance: bal('COFFRE2'),
    banque_balance: bal('BANQUE'),
    charges_month: chargesMonth,
    losses_month: lossesMonth,
  };
}

export function getPvCaisse(date = todayISO()): PvCaisseRow[] {
  const cfg = getConfig();
  const achats = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM purchases WHERE date = ? AND type_doc = 'ACHAT'`, [date])?.s ?? 0;
  const regFrs = queryOne<{ s: number }>(`SELECT COALESCE(SUM(credit), 0) as s FROM ledger WHERE date = ? AND entity_type = 'FOURNIS'`, [date])?.s ?? 0;
  const ventesAnon = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM sales WHERE date = ? AND (client = 'ANONYME' OR code_client = '') AND type_bon IN ('VENTE', 'FACTURE')`, [date])?.s ?? 0;
  const ventesCli = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM sales WHERE date = ? AND client != 'ANONYME' AND code_client != '' AND type_bon IN ('VENTE', 'FACTURE')`, [date])?.s ?? 0;
  const encCli = queryOne<{ s: number }>(`SELECT COALESCE(SUM(credit), 0) as s FROM ledger WHERE date = ? AND entity_type = 'CLIENT'`, [date])?.s ?? 0;
  const chg = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM charges WHERE date = ?`, [date])?.s ?? 0;
  const c1In = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM treasury WHERE date = ? AND caisse = 'COFFRE1' AND type = 'ENTREE'`, [date])?.s ?? 0;
  const c1Out = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM treasury WHERE date = ? AND caisse = 'COFFRE1' AND type = 'SORTIE'`, [date])?.s ?? 0;
  const c2In = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM treasury WHERE date = ? AND caisse = 'COFFRE2' AND type = 'ENTREE'`, [date])?.s ?? 0;
  const c2Out = queryOne<{ s: number }>(`SELECT COALESCE(SUM(montant), 0) as s FROM treasury WHERE date = ? AND caisse = 'COFFRE2' AND type = 'SORTIE'`, [date])?.s ?? 0;
  const pertes = queryOne<{ s: number }>(`SELECT COALESCE(SUM(total), 0) as s FROM losses WHERE date = ?`, [date])?.s ?? 0;
  const ouv = cfg?.caisse_ouverture ?? 0;
  const caisseMove = queryOne<{ s: number }>(`SELECT COALESCE(SUM(CASE WHEN type='ENTREE' THEN montant ELSE -montant END), 0) as s FROM treasury WHERE date = ? AND caisse = 'CAISSE'`, [date])?.s ?? 0;
  const prevue = ouv + caisseMove;

  return [
    { designation: 'TOTAL DES ACHATS', montant: achats },
    { designation: 'TOTAL REGLEMENTS FOURNISSEURS', montant: regFrs },
    { designation: 'TOTAL DES VENTES ANONYMES', montant: ventesAnon },
    { designation: 'TOTAL DES VENTES CLIENTS', montant: ventesCli },
    { designation: 'TOTAL DES BONS VENDUS', montant: ventesAnon + ventesCli },
    { designation: 'TOTAL DES ENCAISSEMENTS CLIENT', montant: encCli },
    { designation: 'TOTAL CHARGES', montant: chg },
    { designation: 'TOTAL DES ENTREES COFFRE1', montant: c1In },
    { designation: 'TOTAL DES SORTIES COFFRE1', montant: c1Out },
    { designation: 'TOTAL DES ENTREES COFFRE2', montant: c2In },
    { designation: 'TOTAL DES SORTIES COFFRE2', montant: c2Out },
    { designation: 'TOTAL PERTES', montant: pertes },
    { designation: "MONTANT DE L'OUVERTURE", montant: ouv },
    { designation: 'FERMETURE PREVUE', montant: prevue },
  ];
}
