import React, { useEffect, useState } from 'react';
import { Search, ShoppingCart, Trash2, Printer, CheckCircle, Eye, X } from 'lucide-react';
import type { AppConfig, Client, DocTypeSale, PaymentMode, Product, SaleDoc, SaleItem } from '../types';
import { calculateTimbre, formatDA } from '../utils/format';

interface Props {
  username: string;
}

export const SalesPosView: React.FC<Props> = ({ username }) => {
  const [subTab, setSubTab] = useState<'POS' | 'HISTORY'>('POS');
  const [docType, setDocType] = useState<DocTypeSale>('VENTE');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientCode, setSelectedClientCode] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [remise, setRemise] = useState(0);
  const [modeRg, setModeRg] = useState<PaymentMode>('ESPECE');
  const [verser, setVerser] = useState<number | ''>('');
  const [observations, setObservations] = useState('');
  const [config, setConfig] = useState<AppConfig | null>(null);

  const [history, setHistory] = useState<SaleDoc[]>([]);
  const [historyFilter, setHistoryFilter] = useState('TOUS');
  const [previewDoc, setPreviewDoc] = useState<SaleDoc | null>(null);

  useEffect(() => {
    window.api.getClients().then(setClients);
    window.api.getConfig().then(setConfig);
  }, []);

  useEffect(() => {
    window.api.getProducts(search).then(setResults);
  }, [search]);

  const loadHistory = async () => {
    const list = await window.api.getSales(historyFilter, 150);
    setHistory(list);
  };

  useEffect(() => {
    if (subTab === 'HISTORY') loadHistory();
  }, [subTab, historyFilter]);

  const selectedClient = clients.find((c) => c.code_client === selectedClientCode);

  const addToCart = (p: Product) => {
    const existing = cart.find((i) => i.code_barre === p.code_barre);
    const tarif =
      selectedClient?.mode_tarif === 1 && p.prix_g > 0
        ? p.prix_g
        : selectedClient?.mode_tarif === 2 && p.prix_3 > 0
        ? p.prix_3
        : p.prix_d;

    if (existing) {
      updateItem(existing.num_ligne, { qte: existing.qte + 1 });
    } else {
      const qte = 1;
      const total = qte * tarif;
      const tvaRate = docType === 'FACTURE' || docType === 'PROFORMA' ? p.tva : 0;
      const mTva = (total * tvaRate) / 100;
      setCart([
        ...cart,
        {
          num_ligne: cart.length + 1,
          code_barre: p.code_barre,
          produit: p.produit,
          prix_achat: p.prix_a,
          prix_unite: tarif,
          qte,
          colisage: p.colisage || 1,
          nbre_colis: p.colisage > 1 ? qte / p.colisage : 0,
          tva: tvaRate,
          montant_tva: mTva,
          total,
          montant_ttc: total + mTva,
        },
      ]);
    }
  };

  const updateItem = (numLigne: number, patch: Partial<SaleItem>) => {
    setCart((prev) =>
      prev.map((it) => {
        if (it.num_ligne !== numLigne) return it;
        const next = { ...it, ...patch };
        next.total = next.qte * next.prix_unite;
        next.montant_tva = (next.total * next.tva) / 100;
        next.montant_ttc = next.total + next.montant_tva;
        next.nbre_colis = next.colisage > 1 ? next.qte / next.colisage : 0;
        return next;
      })
    );
  };

  const removeItem = (numLigne: number) => {
    setCart((prev) =>
      prev
        .filter((i) => i.num_ligne !== numLigne)
        .map((i, idx) => ({ ...i, num_ligne: idx + 1 }))
    );
  };

  const ht = cart.reduce((s, i) => s + i.total, 0);
  const tvaTotal = cart.reduce((s, i) => s + i.montant_tva, 0);
  const ttc = ht + tvaTotal;
  const timbre =
    docType === 'FACTURE' ? calculateTimbre(ttc - remise, modeRg, Boolean(config?.timbre_enabled)) : 0;
  const netAPayer = Math.max(0, ttc - remise + timbre);
  const montantAchat = cart.reduce((s, i) => s + i.prix_achat * i.qte, 0);
  const paidVal = modeRg === 'TERME' ? 0 : verser === '' ? netAPayer : Number(verser);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const created = await window.api.createSale({
      type_bon: docType,
      code_client: selectedClient?.code_client ?? '',
      client: selectedClient?.client ?? 'ANONYME',
      nbr_p: cart.length,
      montant_a: montantAchat,
      ht,
      tva: tvaTotal,
      timbre,
      remise,
      ttc,
      montant: netAPayer,
      verser: paidVal,
      ancien_solde: selectedClient?.montant ?? 0,
      solde_cli: (selectedClient?.montant ?? 0) + (netAPayer - paidVal),
      mode_rg: modeRg,
      code_banque: '',
      num_cheque: '',
      utilisateur: username,
      observations,
      items: cart,
    });
    setCart([]);
    setRemise(0);
    setVerser('');
    setObservations('');
    setPreviewDoc(created);
    window.api.getClients().then(setClients);
    window.api.getProducts(search).then(setResults);
  };

  return (
    <div>
      <div className="tabs">
        <button className={`tab-btn ${subTab === 'POS' ? 'active' : ''}`} onClick={() => setSubTab('POS')}>
          Comptoir / Nouveau Bon
        </button>
        <button className={`tab-btn ${subTab === 'HISTORY' ? 'active' : ''}`} onClick={() => setSubTab('HISTORY')}>
          Historique des Ventes &amp; Factures
        </button>
      </div>

      {subTab === 'POS' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 14, alignItems: 'start' }}>
          {/* Left: Product search & picker */}
          <div className="card">
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
              <input
                className="input"
                style={{ width: '100%', paddingLeft: 32 }}
                placeholder="Scanner code-barres ou rechercher un produit..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results.length > 0) {
                    const exact = results.find((r) => r.code_barre === search.trim()) ?? results[0];
                    addToCart(exact);
                    setSearch('');
                  }
                }}
                autoFocus
              />
            </div>

            <div className="table-wrap" style={{ maxHeight: 520, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th className="num">Stock</th>
                    <th className="num">Prix</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {results.slice(0, 60).map((p) => (
                    <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => addToCart(p)}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{p.produit}</div>
                        <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>{p.code_barre}</div>
                      </td>
                      <td className="num">
                        <span className={`badge ${p.stock <= 0 ? 'badge-red' : 'badge-green'}`}>{p.stock}</span>
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>{formatDA(p.prix_d)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="btn btn-sm btn-primary">+</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Cart & Checkout */}
          <div className="card">
            <div className="form-grid" style={{ marginBottom: 12 }}>
              <div className="field">
                <label>Type de Document</label>
                <select className="select" value={docType} onChange={(e) => setDocType(e.target.value as DocTypeSale)}>
                  <option value="VENTE">Bon de Livraison / Comptoir</option>
                  <option value="FACTURE">Facture (avec TVA &amp; Timbre)</option>
                  <option value="PROFORMA">Facture Proforma</option>
                  <option value="AVOIR">Bon de Retour / Avoir</option>
                </select>
              </div>
              <div className="field">
                <label>Client</label>
                <select className="select" value={selectedClientCode} onChange={(e) => setSelectedClientCode(e.target.value)}>
                  <option value="">ANONYME (Comptoir)</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.code_client}>
                      {c.client} (Solde: {formatDA(c.montant)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-wrap" style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Article</th>
                    <th className="num">Qté</th>
                    <th className="num">P.U</th>
                    <th className="num">Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((it) => (
                    <tr key={it.num_ligne}>
                      <td style={{ fontSize: 12 }}>{it.produit}</td>
                      <td className="num">
                        <input
                          type="number"
                          min="0.01"
                          step="1"
                          className="input"
                          style={{ width: 64, textAlign: 'right', padding: '3px 6px' }}
                          value={it.qte}
                          onChange={(e) => updateItem(it.num_ligne, { qte: Math.max(0.01, Number(e.target.value)) })}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          step="1"
                          className="input"
                          style={{ width: 85, textAlign: 'right', padding: '3px 6px' }}
                          value={it.prix_unite}
                          onChange={(e) => updateItem(it.num_ligne, { prix_unite: Math.max(0, Number(e.target.value)) })}
                        />
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>{formatDA(it.montant_ttc)}</td>
                      <td>
                        <button type="button" className="btn btn-sm" onClick={() => removeItem(it.num_ligne)}>
                          <Trash2 size={12} color="#dc2626" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>
                        Panier vide — cliquez sur un produit à gauche
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="form-grid" style={{ marginBottom: 12 }}>
              <div className="field">
                <label>Mode de Règlement</label>
                <select className="select" value={modeRg} onChange={(e) => setModeRg(e.target.value as PaymentMode)}>
                  <option value="ESPECE">ESPECE</option>
                  <option value="CHEQUE">CHEQUE</option>
                  <option value="VIREMENT">VIREMENT</option>
                  <option value="TERME">A TERME / CREDIT</option>
                </select>
              </div>
              <div className="field">
                <label>Remise (DA)</label>
                <input type="number" min="0" className="input" value={remise} onChange={(e) => setRemise(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Montant Versé (DA)</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  placeholder={netAPayer.toFixed(2)}
                  value={modeRg === 'TERME' ? 0 : verser}
                  disabled={modeRg === 'TERME'}
                  onChange={(e) => setVerser(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label>Observations</label>
                <input className="input" value={observations} onChange={(e) => setObservations(e.target.value)} />
              </div>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12, marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Total HT :</span>
                <strong>{formatDA(ht)}</strong>
              </div>
              {tvaTotal > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>TVA :</span>
                  <strong>{formatDA(tvaTotal)}</strong>
                </div>
              )}
              {timbre > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>Timbre Fiscal :</span>
                  <strong>{formatDA(timbre)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, fontWeight: 700, color: '#2563eb', borderTop: '1px solid #cbd5e1', paddingTop: 6 }}>
                <span>NET À PAYER :</span>
                <span>{formatDA(netAPayer)}</span>
              </div>
            </div>

            <button
              className="btn btn-success"
              style={{ width: '100%', justifyContent: 'center', padding: '10px 14px', fontSize: 14 }}
              disabled={cart.length === 0}
              onClick={handleCheckout}
            >
              <CheckCircle size={16} /> Valider &amp; Imprimer ({docType})
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select className="select" value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)}>
              <option value="TOUS">Tous les documents</option>
              <option value="VENTE">Bons de Livraison / Ventes</option>
              <option value="FACTURE">Factures</option>
              <option value="PROFORMA">Proformas</option>
              <option value="AVOIR">Avoirs</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>N° Bon</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Mode</th>
                  <th className="num">Montant</th>
                  <th className="num">Versé</th>
                  <th>Vendeur</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {history.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.num_bon}</td>
                    <td><span className="badge badge-blue">{s.type_bon}</span></td>
                    <td>{s.date} {s.heure}</td>
                    <td>{s.client}</td>
                    <td>{s.mode_rg}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{formatDA(s.montant)}</td>
                    <td className="num">{formatDA(s.verser)}</td>
                    <td>{s.utilisateur}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-sm"
                        onClick={async () => {
                          const full = await window.api.getSaleByNum(s.num_bon);
                          if (full) setPreviewDoc(full);
                        }}
                      >
                        <Eye size={13} /> Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {previewDoc && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 680 }}>
            <div className="modal-header no-print">
              <span>{previewDoc.type_bon} N° {previewDoc.num_bon}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-sm btn-primary" onClick={() => window.print()}>
                  <Printer size={13} /> Imprimer
                </button>
                <button className="btn btn-sm" onClick={() => setPreviewDoc(null)}><X size={14} /></button>
              </div>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 700 }}>{config?.company_name ?? 'StockManagerDZ'}</h2>
                  <p style={{ fontSize: 12, color: '#475569' }}>{config?.address}</p>
                  <p style={{ fontSize: 12, color: '#475569' }}>Tél : {config?.tel} | RC : {config?.rc}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{previewDoc.type_bon} N° {previewDoc.num_bon}</div>
                  <div style={{ fontSize: 12 }}>Date : {previewDoc.date} {previewDoc.heure}</div>
                  <div style={{ fontSize: 12 }}>Client : <strong>{previewDoc.client}</strong></div>
                </div>
              </div>

              <table style={{ marginBottom: 14 }}>
                <thead>
                  <tr>
                    <th>Désignation</th>
                    <th className="num">Qté</th>
                    <th className="num">P.U</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(previewDoc.items ?? []).map((it, idx) => (
                    <tr key={idx}>
                      <td>{it.produit}</td>
                      <td className="num">{it.qte}</td>
                      <td className="num">{formatDA(it.prix_unite)}</td>
                      <td className="num">{formatDA(it.montant_ttc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ textAlign: 'right', fontSize: 13 }}>
                <div>Total HT : <strong>{formatDA(previewDoc.ht)}</strong></div>
                {previewDoc.tva > 0 && <div>TVA : <strong>{formatDA(previewDoc.tva)}</strong></div>}
                {previewDoc.timbre > 0 && <div>Timbre : <strong>{formatDA(previewDoc.timbre)}</strong></div>}
                {previewDoc.remise > 0 && <div>Remise : <strong>-{formatDA(previewDoc.remise)}</strong></div>}
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                  Net à Payer : {formatDA(previewDoc.montant)}
                </div>
                <div>Versé ({previewDoc.mode_rg}) : {formatDA(previewDoc.verser)}</div>
              </div>
              <p style={{ marginTop: 18, fontSize: 11, textAlign: 'center', color: '#64748b' }}>
                {config?.invoice_header} — {config?.invoice_footer}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
