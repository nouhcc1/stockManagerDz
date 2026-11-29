export type DocTypeSale = 'VENTE' | 'FACTURE' | 'PROFORMA' | 'AVOIR';
export type DocTypePurchase = 'ACHAT' | 'AVOIR_ACHAT' | 'BC';
export type PaymentMode = 'ESPECE' | 'CHEQUE' | 'VIREMENT' | 'TERME';

export interface Product {
  id: number;
  code_prod: string;
  code_barre: string;
  produit: string;
  famille: string;
  prix_a: number;
  d_prix_a: number;
  prix_d: number;
  prix_g: number;
  prix_3: number;
  stock: number;
  stock_min: number;
  stock_ini: number;
  colisage: number;
  unite_mesure: string;
  tva: number;
  date_per: string;
  nbr_j_alerte: number;
  localisation: string;
  depot: string;
  lim_remise: number;
  blocage: number;
  favori: number;
}

export interface Family {
  id: number;
  famille: string;
  remarque: string;
}

export interface Client {
  id: number;
  code_client: string;
  client: string;
  adresse: string;
  tel: string;
  wilaya: string;
  commune: string;
  num_rc: string;
  num_if: string;
  num_is: string;
  num_art: string;
  compte: string;
  rib: string;
  email: string;
  credit_limit: number;
  mode_tarif: number; // 0 = Detail, 1 = Gros, 2 = Prix 3
  nbr_bon: number;
  ventes: number;
  verser: number;
  montant: number; // current balance (receivable)
  solde_ini: number;
  activite: string;
}

export interface Supplier {
  id: number;
  code_frs: string;
  fournis: string;
  adresse: string;
  tel: string;
  wilaya: string;
  commune: string;
  num_rc: string;
  num_if: string;
  num_is: string;
  num_art: string;
  compte: string;
  rib: string;
  email: string;
  achats: number;
  verser: number;
  montant: number; // current balance (payable)
  solde_ini: number;
}

export interface SaleItem {
  id?: number;
  num_bon?: string;
  num_ligne: number;
  code_barre: string;
  produit: string;
  prix_achat: number;
  prix_unite: number;
  qte: number;
  colisage: number;
  nbre_colis: number;
  tva: number;
  montant_tva: number;
  total: number;
  montant_ttc: number;
}

export interface SaleDoc {
  id: number;
  num_bon: string;
  type_bon: DocTypeSale;
  date: string;
  heure: string;
  code_client: string;
  client: string;
  nbr_p: number;
  montant_a: number;
  ht: number;
  tva: number;
  timbre: number;
  remise: number;
  ttc: number;
  montant: number;
  verser: number;
  ancien_solde: number;
  solde_cli: number;
  mode_rg: PaymentMode;
  code_banque: string;
  num_cheque: string;
  utilisateur: string;
  observations: string;
  items?: SaleItem[];
}

export interface PurchaseItem {
  id?: number;
  num_bon?: string;
  num_ligne: number;
  code_barre: string;
  produit: string;
  prix_achat: number;
  qte: number;
  colisage: number;
  nbre_colis: number;
  tva: number;
  montant_tva: number;
  total: number;
  montant_ttc: number;
}

export interface PurchaseDoc {
  id: number;
  num_bon: string;
  type_doc: DocTypePurchase;
  date: string;
  heure: string;
  code_frs: string;
  fournis: string;
  ref_bon: string;
  nbr_p: number;
  ht: number;
  tva: number;
  timbre: number;
  remise: number;
  ttc: number;
  montant: number;
  verser: number;
  ancien_solde: number;
  solde_frs: number;
  mode_rg: PaymentMode;
  utilisateur: string;
  observations: string;
  items?: PurchaseItem[];
}

export interface LedgerEntry {
  id: number;
  entity_type: 'CLIENT' | 'FOURNIS';
  entity_code: string;
  entity_name: string;
  num_bon: string;
  date: string;
  heure: string;
  debit: number;
  credit: number;
  solde: number;
  mode_rg: string;
  remarques: string;
  utilisateur: string;
}

export interface TreasuryEntry {
  id: number;
  caisse: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE';
  type: 'ENTREE' | 'SORTIE';
  date: string;
  heure: string;
  montant: number;
  motif: string;
  mode_rg: string;
  num_piece: string;
  utilisateur: string;
}

export interface Charge {
  id: number;
  date: string;
  heure: string;
  type_charge: string;
  designation: string;
  ht: number;
  tva: number;
  timbre: number;
  montant: number;
  mode_rg: string;
  pieces: string;
  utilisateur: string;
}

export interface LossEntry {
  id: number;
  date: string;
  code_barre: string;
  produit: string;
  qte: number;
  prix_a: number;
  total: number;
  type_perte: string;
  utilisateur: string;
}

export interface AppConfig {
  company_name: string;
  address: string;
  tel: string;
  rc: string;
  nif: string;
  nis: string;
  art: string;
  invoice_header: string;
  invoice_footer: string;
  default_tva: number;
  timbre_enabled: number;
  caisse_ouverture: number;
}

export interface DashboardStats {
  stock_value: number;
  product_count: number;
  low_stock_count: number;
  clients_receivable: number;
  suppliers_payable: number;
  sales_today: number;
  sales_month: number;
  purchases_today: number;
  profit_today: number;
  caisse_balance: number;
  coffre1_balance: number;
  coffre2_balance: number;
  banque_balance: number;
  charges_month: number;
  losses_month: number;
}

export interface PvCaisseRow {
  designation: string;
  montant: number;
}

export interface ActivityLog {
  id: number;
  utilisateur: string;
  date: string;
  heure: string;
  action: string;
}

export interface Wilaya {
  code_wilaya: string;
  wilaya: string;
}
