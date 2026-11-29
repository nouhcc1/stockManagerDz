import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import * as db from './db';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    title: 'StockManagerDZ — Gestion Commerciale & Stock',
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL || !app.isPackaged && process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

function registerIpc(): void {
  ipcMain.handle('auth:login', (_e, u: string, p: string) => db.authenticate(u, p));
  ipcMain.handle('auth:users', () => db.listUsers());

  ipcMain.handle('config:get', () => db.getConfig());
  ipcMain.handle('config:update', (_e, cfg, u: string) => db.updateConfig(cfg, u));
  ipcMain.handle('ref:wilayas', () => db.getWilayas());
  ipcMain.handle('ref:tva', () => db.getTvaRates());
  ipcMain.handle('ref:families', () => db.getFamilies());
  ipcMain.handle('ref:addFamily', (_e, f: string, r?: string) => db.addFamily(f, r));

  ipcMain.handle('dashboard:stats', () => db.getDashboardStats());
  ipcMain.handle('dashboard:pv', (_e, date?: string) => db.getPvCaisse(date));
  ipcMain.handle('log:list', () => db.getActivityLog());

  ipcMain.handle('products:list', (_e, s?: string, f?: string, low?: boolean) => db.getProducts(s, f, low));
  ipcMain.handle('products:save', (_e, p, u: string) => db.saveProduct(p, u));
  ipcMain.handle('products:delete', (_e, id: number, u: string) => db.deleteProduct(id, u));
  ipcMain.handle('products:adjustStock', (_e, id: number, s: number, u: string) => db.adjustStock(id, s, u));

  ipcMain.handle('clients:list', (_e, s?: string) => db.getClients(s));
  ipcMain.handle('clients:save', (_e, c, u: string) => db.saveClient(c, u));
  ipcMain.handle('suppliers:list', (_e, s?: string) => db.getSuppliers(s));
  ipcMain.handle('suppliers:save', (_e, f, u: string) => db.saveSupplier(f, u));
  ipcMain.handle('ledger:list', (_e, t: 'CLIENT' | 'FOURNIS', c?: string) => db.getLedger(t, c));
  ipcMain.handle('ledger:payment', (_e, t: 'CLIENT' | 'FOURNIS', c: string, m: number, mode: string, rem: string, u: string) =>
    db.addEntityPayment(t, c, m, mode, rem, u)
  );

  ipcMain.handle('sales:create', (_e, payload) => db.createSale(payload));
  ipcMain.handle('sales:list', (_e, t?: string, l?: number) => db.getSales(t, l));
  ipcMain.handle('sales:get', (_e, num: string) => db.getSaleByNum(num));

  ipcMain.handle('purchases:create', (_e, payload) => db.createPurchase(payload));
  ipcMain.handle('purchases:list', (_e, t?: string, l?: number) => db.getPurchases(t, l));
  ipcMain.handle('purchases:get', (_e, num: string) => db.getPurchaseByNum(num));

  ipcMain.handle('treasury:list', (_e, c?: string) => db.getTreasury(c));
  ipcMain.handle('treasury:move', (_e, c: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE', t: 'ENTREE' | 'SORTIE', m: number, motif: string, mode: string, u: string) =>
    db.addTreasuryMove(c, t, m, motif, mode, u)
  );
  ipcMain.handle('treasury:transfer', (_e, f: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE', to: 'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE', m: number, motif: string, u: string) =>
    db.transferTreasury(f, to, m, motif, u)
  );
  ipcMain.handle('charges:list', () => db.getCharges());
  ipcMain.handle('charges:add', (_e, tc: string, d: string, m: number, mode: string, p: string, u: string) =>
    db.addCharge(tc, d, m, mode, p, u)
  );
  ipcMain.handle('losses:list', () => db.getLosses());
  ipcMain.handle('losses:types', () => db.getLossTypes());
  ipcMain.handle('losses:add', (_e, cb: string, prod: string, qte: number, pa: number, tp: string, u: string) =>
    db.addLoss(cb, prod, qte, pa, tp, u)
  );
}

app.whenReady().then(async () => {
  await db.initDatabase(app.getPath('userData'));
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  db.persist();
  if (process.platform !== 'darwin') app.quit();
});
