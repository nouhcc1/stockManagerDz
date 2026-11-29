import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Auth & Users
  authenticate: (username: string, password: string) => ipcRenderer.invoke('auth:login', username, password),
  listUsers: () => ipcRenderer.invoke('auth:users'),

  // Config & Reference
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateConfig: (cfg: unknown, user: string) => ipcRenderer.invoke('config:update', cfg, user),
  getWilayas: () => ipcRenderer.invoke('ref:wilayas'),
  getTvaRates: () => ipcRenderer.invoke('ref:tva'),
  getFamilies: () => ipcRenderer.invoke('ref:families'),
  addFamily: (famille: string, remarque?: string) => ipcRenderer.invoke('ref:addFamily', famille, remarque),

  // Dashboard & PV
  getDashboardStats: () => ipcRenderer.invoke('dashboard:stats'),
  getPvCaisse: (date?: string) => ipcRenderer.invoke('dashboard:pv', date),
  getActivityLog: () => ipcRenderer.invoke('log:list'),

  // Products & Stock
  getProducts: (search?: string, famille?: string, onlyLowStock?: boolean) =>
    ipcRenderer.invoke('products:list', search, famille, onlyLowStock),
  saveProduct: (p: unknown, user: string) => ipcRenderer.invoke('products:save', p, user),
  deleteProduct: (id: number, user: string) => ipcRenderer.invoke('products:delete', id, user),
  adjustStock: (id: number, newStock: number, user: string) => ipcRenderer.invoke('products:adjustStock', id, newStock, user),

  // Clients & Suppliers
  getClients: (search?: string) => ipcRenderer.invoke('clients:list', search),
  saveClient: (c: unknown, user: string) => ipcRenderer.invoke('clients:save', c, user),
  getSuppliers: (search?: string) => ipcRenderer.invoke('suppliers:list', search),
  saveSupplier: (f: unknown, user: string) => ipcRenderer.invoke('suppliers:save', f, user),
  getLedger: (entityType: 'CLIENT' | 'FOURNIS', entityCode?: string) =>
    ipcRenderer.invoke('ledger:list', entityType, entityCode),
  addEntityPayment: (
    entityType: 'CLIENT' | 'FOURNIS',
    entityCode: string,
    montant: number,
    modeRg: string,
    remarques: string,
    user: string
  ) => ipcRenderer.invoke('ledger:payment', entityType, entityCode, montant, modeRg, remarques, user),

  // Sales & Purchases
  createSale: (payload: unknown) => ipcRenderer.invoke('sales:create', payload),
  getSales: (typeBon?: string, limit?: number) => ipcRenderer.invoke('sales:list', typeBon, limit),
  getSaleByNum: (numBon: string) => ipcRenderer.invoke('sales:get', numBon),
  createPurchase: (payload: unknown) => ipcRenderer.invoke('purchases:create', payload),
  getPurchases: (typeDoc?: string, limit?: number) => ipcRenderer.invoke('purchases:list', typeDoc, limit),
  getPurchaseByNum: (numBon: string) => ipcRenderer.invoke('purchases:get', numBon),

  // Treasury, Charges, Losses
  getTreasury: (caisse?: string) => ipcRenderer.invoke('treasury:list', caisse),
  addTreasuryMove: (caisse: string, type: string, montant: number, motif: string, modeRg: string, user: string) =>
    ipcRenderer.invoke('treasury:move', caisse, type, montant, motif, modeRg, user),
  transferTreasury: (from: string, to: string, montant: number, motif: string, user: string) =>
    ipcRenderer.invoke('treasury:transfer', from, to, montant, motif, user),
  getCharges: () => ipcRenderer.invoke('charges:list'),
  addCharge: (typeCharge: string, designation: string, montant: number, modeRg: string, pieces: string, user: string) =>
    ipcRenderer.invoke('charges:add', typeCharge, designation, montant, modeRg, pieces, user),
  getLosses: () => ipcRenderer.invoke('losses:list'),
  getLossTypes: () => ipcRenderer.invoke('losses:types'),
  addLoss: (codeBarre: string, produit: string, qte: number, prixA: number, typePerte: string, user: string) =>
    ipcRenderer.invoke('losses:add', codeBarre, produit, qte, prixA, typePerte, user),
};

contextBridge.exposeInMainWorld('api', api);

export type StockManagerApi = typeof api;
