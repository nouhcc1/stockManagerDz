import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, PlusCircle, AlertOctagon } from 'lucide-react';
import type { Charge, DashboardStats, LossEntry, Product, TreasuryEntry } from '../types';
import { formatDA } from '../utils/format';

interface Props {
  username: string;
}

export const TreasuryView: React.FC<Props> = ({ username }) => {
  const [tab, setTab] = useState<'TREASURY' | 'CHARGES' | 'LOSSES'>('TREASURY');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [moves, setMoves] = useState<TreasuryEntry[]>([]);
  const [caisseFilter, setCaisseFilter] = useState('TOUTES');

  // Move / Transfer
  const [moveCaisse, setMoveCaisse] = useState<'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE'>('CAISSE');
  const [moveType, setMoveType] = useState<'ENTREE' | 'SORTIE'>('ENTREE');
  const [moveAmount, setMoveAmount] = useState(0);
  const [moveMotif, setMoveMotif] = useState('');

  const [trFrom, setTrFrom] = useState<'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE'>('CAISSE');
  const [trTo, setTrTo] = useState<'CAISSE' | 'COFFRE1' | 'COFFRE2' | 'BANQUE'>('COFFRE1');
  const [trAmount, setTrAmount] = useState(0);
  const [trMotif, setTrMotif] = useState('Versement coffre');

  // Charges
  const [charges, setCharges] = useState<Charge[]>([]);
  const [chgType, setChgType] = useState('LOYER');
  const [chgDesc, setChgDesc] = useState('');
  const [chgAmount, setChgAmount] = useState(0);

  // Losses
  const [losses, setLosses] = useState<LossEntry[]>([]);
  const [lossTypes, setLossTypes] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [lossCb, setLossCb] = useState('');
  const [lossQte, setLossQte] = useState(1);
  const [lossType, setLossType] = useState('CASSE');

  const load = async () => {
    const [st, tr, ch, lo, lt, pr] = await Promise.all([
      window.api.getDashboardStats(),
      window.api.getTreasury(caisseFilter),
      window.api.getCharges(),
      window.api.getLosses(),
      window.api.getLossTypes(),
      window.api.getProducts(''),
    ]);
    setStats(st);
    setMoves(tr);
    setCharges(ch);
    setLosses(lo);
    setLossTypes(lt);
    if (lt.length > 0 && !lt.includes(lossType)) setLossType(lt[0]);
    setProducts(pr);
  };

  useEffect(() => {
    load();
  }, [caisseFilter]);

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (moveAmount <= 0) return;
    await window.api.addTreasuryMove(moveCaisse, moveType, moveAmount, moveMotif || 'Mouvement manuel', 'ESPECE', username);
    setMoveAmount(0);
    setMoveMotif('');
    load();
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trAmount <= 0 || trFrom === trTo) return;
    await window.api.transferTreasury(trFrom, trTo, trAmount, trMotif, username);
    setTrAmount(0);
    load();
  };

  const handleAddCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chgAmount <= 0 || !chgDesc.trim()) return;
    await window.api.addCharge(chgType, chgDesc, chgAmount, 'ESPECE', '', username);
    setChgDesc('');
    setChgAmount(0);
    load();
  };

  const handleAddLoss = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = products.find((x) => x.code_barre === lossCb);
    if (!p || lossQte <= 0) return;
    await window.api.addLoss(p.code_barre, p.produit, lossQte, p.prix_a, lossType, username);
    setLossQte(1);
    load();
  };

  return (
    <div>
      {stats && (
        <div className="kpi-grid">
          <div className="kpi-card"><span className="kpi-label">Caisse</span><span className="kpi-value">{formatDA(stats.caisse_balance)}</span></div>
          <div className="kpi-card"><span className="kpi-label">Coffre 1</span><span className="kpi-value">{formatDA(stats.coffre1_balance)}</span></div>
          <div className="kpi-card"><span className="kpi-label">Coffre 2</span><span className="kpi-value">{formatDA(stats.coffre2_balance)}</span></div>
          <div className="kpi-card"><span className="kpi-label">Banque</span><span className="kpi-value">{formatDA(stats.banque_balance)}</span></div>
        </div>
      )}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'TREASURY' ? 'active' : ''}`} onClick={() => setTab('TREASURY')}>Caisse, Coffres &amp; Banque</button>
        <button className={`tab-btn ${tab === 'CHARGES' ? 'active' : ''}`} onClick={() => setTab('CHARGES')}>Charges &amp; Dépenses</button>
        <button className={`tab-btn ${tab === 'LOSSES' ? 'active' : ''}`} onClick={() => setTab('LOSSES')}>Pertes &amp; Casse Stock</button>
      </div>

      {tab === 'TREASURY' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <form className="card" onSubmit={handleMove}>
              <h4 style={{ marginBottom: 10, fontSize: 13.5 }}>Opération Caisse / Coffre / Banque</h4>
              <div className="form-grid">
                <select className="select" value={moveCaisse} onChange={(e) => setMoveCaisse(e.target.value as any)}>
                  <option value="CAISSE">CAISSE</option>
                  <option value="COFFRE1">COFFRE 1</option>
                  <option value="COFFRE2">COFFRE 2</option>
                  <option value="BANQUE">BANQUE</option>
                </select>
                <select className="select" value={moveType} onChange={(e) => setMoveType(e.target.value as any)}>
                  <option value="ENTREE">ENTREE (+)</option>
                  <option value="SORTIE">SORTIE (-)</option>
                </select>
                <input type="number" step="0.01" className="input" placeholder="Montant (DA)" value={moveAmount || ''} onChange={(e) => setMoveAmount(Number(e.target.value))} />
                <input className="input" placeholder="Motif..." value={moveMotif} onChange={(e) => setMoveMotif(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 10 }}>
                <PlusCircle size={14} /> Enregistrer
              </button>
            </form>

            <form className="card" onSubmit={handleTransfer}>
              <h4 style={{ marginBottom: 10, fontSize: 13.5 }}>Transfert Inter-Comptes</h4>
              <div className="form-grid">
                <select className="select" value={trFrom} onChange={(e) => setTrFrom(e.target.value as any)}>
                  <option value="CAISSE">De : CAISSE</option>
                  <option value="COFFRE1">De : COFFRE 1</option>
                  <option value="COFFRE2">De : COFFRE 2</option>
                  <option value="BANQUE">De : BANQUE</option>
                </select>
                <select className="select" value={trTo} onChange={(e) => setTrTo(e.target.value as any)}>
                  <option value="COFFRE1">Vers : COFFRE 1</option>
                  <option value="COFFRE2">Vers : COFFRE 2</option>
                  <option value="BANQUE">Vers : BANQUE</option>
                  <option value="CAISSE">Vers : CAISSE</option>
                </select>
                <input type="number" step="0.01" className="input" placeholder="Montant (DA)" value={trAmount || ''} onChange={(e) => setTrAmount(Number(e.target.value))} />
                <input className="input" placeholder="Motif..." value={trMotif} onChange={(e) => setTrMotif(e.target.value)} />
              </div>
              <button type="submit" className="btn" style={{ marginTop: 10 }}>
                <ArrowLeftRight size={14} /> Transférer
              </button>
            </form>
          </div>

          <div style={{ marginBottom: 10 }}>
            <select className="select" value={caisseFilter} onChange={(e) => setCaisseFilter(e.target.value)}>
              <option value="TOUTES">Tous les comptes</option>
              <option value="CAISSE">CAISSE</option>
              <option value="COFFRE1">COFFRE 1</option>
              <option value="COFFRE2">COFFRE 2</option>
              <option value="BANQUE">BANQUE</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Compte</th>
                  <th>Type</th>
                  <th>Motif</th>
                  <th className="num">Montant</th>
                  <th>Utilisateur</th>
                </tr>
              </thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td>{m.date} {m.heure}</td>
                    <td><span className="badge badge-blue">{m.caisse}</span></td>
                    <td><span className={`badge ${m.type === 'ENTREE' ? 'badge-green' : 'badge-red'}`}>{m.type}</span></td>
                    <td>{m.motif}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{formatDA(m.montant)}</td>
                    <td>{m.utilisateur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'CHARGES' && (
        <div>
          <form className="card" style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center' }} onSubmit={handleAddCharge}>
            <select className="select" value={chgType} onChange={(e) => setChgType(e.target.value)}>
              <option value="LOYER">LOYER</option>
              <option value="SALAIRES">SALAIRES</option>
              <option value="ELECTRICITE / EAU">ELECTRICITE / EAU</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="DIVERS">DIVERS</option>
            </select>
            <input className="input" style={{ flex: 1 }} placeholder="Désignation de la charge..." value={chgDesc} onChange={(e) => setChgDesc(e.target.value)} required />
            <input type="number" step="0.01" className="input" style={{ width: 150 }} placeholder="Montant (DA)" value={chgAmount || ''} onChange={(e) => setChgAmount(Number(e.target.value))} required />
            <button type="submit" className="btn btn-primary">+ Ajouter Charge</button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Catégorie</th><th>Désignation</th><th className="num">Montant</th><th>Utilisateur</th></tr>
              </thead>
              <tbody>
                {charges.map((c) => (
                  <tr key={c.id}>
                    <td>{c.date} {c.heure}</td>
                    <td><span className="badge badge-amber">{c.type_charge}</span></td>
                    <td>{c.designation}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{formatDA(c.montant)}</td>
                    <td>{c.utilisateur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'LOSSES' && (
        <div>
          <form className="card" style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center' }} onSubmit={handleAddLoss}>
            <select className="select" style={{ flex: 1 }} value={lossCb} onChange={(e) => setLossCb(e.target.value)} required>
              <option value="">-- Sélectionner un produit --</option>
              {products.slice(0, 200).map((p) => (
                <option key={p.id} value={p.code_barre}>{p.produit} (Stock: {p.stock})</option>
              ))}
            </select>
            <select className="select" value={lossType} onChange={(e) => setLossType(e.target.value)}>
              {lossTypes.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
            </select>
            <input type="number" min="1" className="input" style={{ width: 90 }} value={lossQte} onChange={(e) => setLossQte(Number(e.target.value))} />
            <button type="submit" className="btn btn-danger"><AlertOctagon size={14} /> Déclarer Perte</button>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Type</th><th>Produit</th><th className="num">Qté</th><th className="num">P.A</th><th className="num">Total Perte</th><th>Utilisateur</th></tr>
              </thead>
              <tbody>
                {losses.map((l) => (
                  <tr key={l.id}>
                    <td>{l.date}</td>
                    <td><span className="badge badge-red">{l.type_perte}</span></td>
                    <td>{l.produit}</td>
                    <td className="num">{l.qte}</td>
                    <td className="num">{formatDA(l.prix_a)}</td>
                    <td className="num" style={{ fontWeight: 600, color: '#dc2626' }}>{formatDA(l.total)}</td>
                    <td>{l.utilisateur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
