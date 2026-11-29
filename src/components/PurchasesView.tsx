import React, { useEffect, useState } from 'react';
import { Search, Trash2, CheckCircle, Eye, X } from 'lucide-react';
import type { DocTypePurchase, PaymentMode, Product, PurchaseDoc, PurchaseItem, Supplier } from '../types';
import { formatDA } from '../utils/format';

interface Props {
  username: string;
}

export const PurchasesView: React.FC<Props> = ({ username }) => {
  const [subTab, setSubTab] = useState<'NEW' | 'HISTORY'>('NEW');
  const [docType, setDocType] = useState<DocTypePurchase>('ACHAT');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedFrsCode, setSelectedFrsCode] = useState('');
  const [refBon, setRefBon] = useState('');
  const [cart, setCart] = useState<PurchaseItem[]>([]);
  const [modeRg, setModeRg] = useState<PaymentMode>('ESPECE');
  const [verser, setVerser] = useState<number | ''>('');
  const [remise, setRemise] = useState(0);

  const [history, setHistory] = useState<PurchaseDoc[]>([]);
  const [previewDoc, setPreviewDoc] = useState<PurchaseDoc | null>(null);

  useEffect(() => {
    window.api.getSuppliers().then((list) => {
      setSuppliers(list);
      if (list.length > 0 && !selectedFrsCode) setSelectedFrsCode(list[0].code_frs);
    });
  }, []);

  useEffect(() => {
    window.api.getProducts(search).then(setProducts);
  }, [search]);

  const loadHistory = async () => {
    setHistory(await window.api.getPurchases('TOUS', 150));
  };

  useEffect(() => {
    if (subTab === 'HISTORY') loadHistory();
  }, [subTab]);

  const selectedFrs = suppliers.find((f) => f.code_frs === selectedFrsCode);

  const addToCart = (p: Product) => {
    const existing = cart.find((i) => i.code_barre === p.code_barre);
    if (existing) {
      updateItem(existing.num_ligne, { qte: existing.qte + 1 });
    } else {
      const total = p.prix_a;
      setCart([
        ...cart,
        {
          num_ligne: cart.length + 1,
          code_barre: p.code_barre,
          produit: p.produit,
          prix_achat: p.prix_a,
          qte: 1,
          colisage: p.colisage || 1,
          nbre_colis: 0,
          tva: 0,
          montant_tva: 0,
          total,
          montant_ttc: total,
        },
      ]);
    }
  };

  const updateItem = (numLigne: number, patch: Partial<PurchaseItem>) => {
    setCart((prev) =>
      prev.map((it) => {
        if (it.num_ligne !== numLigne) return it;
        const next = { ...it, ...patch };
        next.total = next.qte * next.prix_achat;
        next.montant_ttc = next.total;
        return next;
      })
    );
  };

  const ht = cart.reduce((s, i) => s + i.total, 0);
  const netAPayer = Math.max(0, ht - remise);
  const paidVal = modeRg === 'TERME' ? 0 : verser === '' ? netAPayer : Number(verser);

  const handleSave = async () => {
    if (cart.length === 0 || !selectedFrs) return;
    const created = await window.api.createPurchase({
      type_doc: docType,
      code_frs: selectedFrs.code_frs,
      fournis: selectedFrs.fournis,
      ref_bon: refBon,
      nbr_p: cart.length,
      ht,
      tva: 0,
      timbre: 0,
      remise,
      ttc: ht,
      montant: netAPayer,
      verser: paidVal,
      ancien_solde: selectedFrs.montant,
      solde_frs: selectedFrs.montant + (netAPayer - paidVal),
      mode_rg: modeRg,
      utilisateur: username,
      observations: '',
      items: cart,
    });
    setCart([]);
    setRefBon('');
    setRemise(0);
    setVerser('');
    setPreviewDoc(created);
    window.api.getSuppliers().then(setSuppliers);
    window.api.getProducts(search).then(setProducts);
  };

  return (
    <div>
      <div className="tabs">
        <button className={`tab-btn ${subTab === 'NEW' ? 'active' : ''}`} onClick={() => setSubTab('NEW')}>
          Nouveau Bon d'Achat / Réception
        </button>
        <button className={`tab-btn ${subTab === 'HISTORY' ? 'active' : ''}`} onClick={() => setSubTab('HISTORY')}>
          Historique des Achats
        </button>
      </div>

      {subTab === 'NEW' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 14, alignItems: 'start' }}>
          <div className="card">
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
              <input
                className="input"
                style={{ width: '100%', paddingLeft: 32 }}
                placeholder="Rechercher produit à réceptionner..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="table-wrap" style={{ maxHeight: 500, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th className="num">Stock</th>
                    <th className="num">Dernier P.A</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 60).map((p) => (
                    <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => addToCart(p)}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{p.produit}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{p.code_barre}</div>
                      </td>
                      <td className="num">{p.stock}</td>
                      <td className="num">{formatDA(p.prix_a)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="btn btn-sm btn-primary">+</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="form-grid" style={{ marginBottom: 12 }}>
              <div className="field">
                <label>Type de Document</label>
                <select className="select" value={docType} onChange={(e) => setDocType(e.target.value as DocTypePurchase)}>
                  <option value="ACHAT">Bon d'Achat / Entrée Stock</option>
                  <option value="BC">Bon de Commande</option>
                  <option value="AVOIR_ACHAT">Avoir / Retour Fournisseur</option>
                </select>
              </div>
              <div className="field">
                <label>Fournisseur *</label>
                <select className="select" value={selectedFrsCode} onChange={(e) => setSelectedFrsCode(e.target.value)}>
                  {suppliers.map((f) => (
                    <option key={f.id} value={f.code_frs}>
                      {f.fournis} (Solde: {formatDA(f.montant)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>N° Bon Fournisseur (Réf)</label>
                <input className="input" value={refBon} onChange={(e) => setRefBon(e.target.value)} />
              </div>
              <div className="field">
                <label>Mode de Règlement</label>
                <select className="select" value={modeRg} onChange={(e) => setModeRg(e.target.value as PaymentMode)}>
                  <option value="ESPECE">ESPECE</option>
                  <option value="CHEQUE">CHEQUE</option>
                  <option value="VIREMENT">VIREMENT</option>
                  <option value="TERME">A TERME / CREDIT</option>
                </select>
              </div>
            </div>

            <div className="table-wrap" style={{ maxHeight: 250, overflowY: 'auto', marginBottom: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Article</th>
                    <th className="num">Qté</th>
                    <th className="num">P.A</th>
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
                          className="input"
                          style={{ width: 64, textAlign: 'right', padding: '3px 6px' }}
                          value={it.qte}
                          onChange={(e) => updateItem(it.num_ligne, { qte: Math.max(0.01, Number(e.target.value)) })}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          className="input"
                          style={{ width: 85, textAlign: 'right', padding: '3px 6px' }}
                          value={it.prix_achat}
                          onChange={(e) => updateItem(it.num_ligne, { prix_achat: Math.max(0, Number(e.target.value)) })}
                        />
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>{formatDA(it.total)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setCart(cart.filter((c) => c.num_ligne !== it.num_ligne).map((c, idx) => ({ ...c, num_ligne: idx + 1 })))}
                        >
                          <Trash2 size={12} color="#dc2626" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>Aucun article</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="form-grid" style={{ marginBottom: 12 }}>
              <div className="field">
                <label>Remise (DA)</label>
                <input type="number" className="input" value={remise} onChange={(e) => setRemise(Number(e.target.value))} />
              </div>
              <div className="field">
                <label>Montant Versé (DA)</label>
                <input
                  type="number"
                  className="input"
                  placeholder={netAPayer.toFixed(2)}
                  value={modeRg === 'TERME' ? 0 : verser}
                  disabled={modeRg === 'TERME'}
                  onChange={(e) => setVerser(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700, padding: 10, background: '#f8fafc', borderRadius: 8, marginBottom: 12 }}>
              <span>TOTAL ACHAT :</span>
              <span style={{ color: '#2563eb' }}>{formatDA(netAPayer)}</span>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: 10 }}
              disabled={cart.length === 0 || !selectedFrs}
              onClick={handleSave}
            >
              <CheckCircle size={16} /> Enregistrer {docType}
            </button>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>N° Bon</th>
                <th>Type</th>
                <th>Date</th>
                <th>Fournisseur</th>
                <th>Mode</th>
                <th className="num">Montant</th>
                <th className="num">Versé</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.num_bon}</td>
                  <td><span className="badge badge-blue">{p.type_doc}</span></td>
                  <td>{p.date} {p.heure}</td>
                  <td>{p.fournis}</td>
                  <td>{p.mode_rg}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{formatDA(p.montant)}</td>
                  <td className="num">{formatDA(p.verser)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-sm"
                      onClick={async () => {
                        const full = await window.api.getPurchaseByNum(p.num_bon);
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
      )}

      {previewDoc && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <span>{previewDoc.type_doc} N° {previewDoc.num_bon} — {previewDoc.fournis}</span>
              <button className="btn btn-sm" onClick={() => setPreviewDoc(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <table>
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th className="num">Qté</th>
                    <th className="num">P.A</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(previewDoc.items ?? []).map((it, idx) => (
                    <tr key={idx}>
                      <td>{it.produit}</td>
                      <td className="num">{it.qte}</td>
                      <td className="num">{formatDA(it.prix_achat)}</td>
                      <td className="num">{formatDA(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ textAlign: 'right', marginTop: 12, fontWeight: 700, fontSize: 15 }}>
                Total : {formatDA(previewDoc.montant)} | Versé : {formatDA(previewDoc.verser)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
