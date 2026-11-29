import React, { useEffect, useState } from 'react';
import { Plus, Search, Wallet, BookOpen, X } from 'lucide-react';
import type { Client, LedgerEntry, Supplier, Wilaya } from '../types';
import { formatDA } from '../utils/format';

interface Props {
  username: string;
}

export const PartnersView: React.FC<Props> = ({ username }) => {
  const [tab, setTab] = useState<'CLIENTS' | 'FOURNISSEURS'>('CLIENTS');
  const [search, setSearch] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);

  const [editClient, setEditClient] = useState<Partial<Client> | null>(null);
  const [editSupplier, setEditSupplier] = useState<Partial<Supplier> | null>(null);

  const [payTarget, setPayTarget] = useState<{ type: 'CLIENT' | 'FOURNIS'; code: string; name: string; solde: number } | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState('ESPECE');
  const [payNote, setPayNote] = useState('');

  const [ledgerTarget, setLedgerTarget] = useState<{ type: 'CLIENT' | 'FOURNIS'; code: string; name: string } | null>(null);
  const [ledgerRows, setLedgerRows] = useState<LedgerEntry[]>([]);

  const load = async () => {
    const [c, f, w] = await Promise.all([
      window.api.getClients(search),
      window.api.getSuppliers(search),
      window.api.getWilayas(),
    ]);
    setClients(c);
    setSuppliers(f);
    setWilayas(w);
  };

  useEffect(() => {
    load();
  }, [search]);

  const openLedger = async (type: 'CLIENT' | 'FOURNIS', code: string, name: string) => {
    const rows = await window.api.getLedger(type, code);
    setLedgerRows(rows);
    setLedgerTarget({ type, code, name });
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editClient?.client) return;
    await window.api.saveClient(editClient, username);
    setEditClient(null);
    load();
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSupplier?.fournis) return;
    await window.api.saveSupplier(editSupplier, username);
    setEditSupplier(null);
    load();
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget || payAmount <= 0) return;
    await window.api.addEntityPayment(payTarget.type, payTarget.code, payAmount, payMode, payNote, username);
    setPayTarget(null);
    setPayAmount(0);
    setPayNote('');
    load();
  };

  return (
    <div>
      <div className="tabs">
        <button className={`tab-btn ${tab === 'CLIENTS' ? 'active' : ''}`} onClick={() => setTab('CLIENTS')}>
          Clients ({clients.length})
        </button>
        <button className={`tab-btn ${tab === 'FOURNISSEURS' ? 'active' : ''}`} onClick={() => setTab('FOURNISSEURS')}>
          Fournisseurs ({suppliers.length})
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, gap: 10 }}>
        <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: 380 }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
          <input
            className="input"
            style={{ width: '100%', paddingLeft: 32 }}
            placeholder="Rechercher par nom, téléphone, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {tab === 'CLIENTS' ? (
          <button className="btn btn-primary" onClick={() => setEditClient({ client: '', wilaya: '<Aucune>', mode_tarif: 0 })}>
            <Plus size={15} /> Nouveau Client
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => setEditSupplier({ fournis: '', wilaya: '<Aucune>' })}>
            <Plus size={15} /> Nouveau Fournisseur
          </button>
        )}
      </div>

      {tab === 'CLIENTS' ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Tél</th>
                <th>Wilaya</th>
                <th className="num">Ventes</th>
                <th className="num">Versé</th>
                <th className="num">Solde</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.client}</td>
                  <td>{c.tel}</td>
                  <td>{c.wilaya}</td>
                  <td className="num">{formatDA(c.ventes)}</td>
                  <td className="num">{formatDA(c.verser)}</td>
                  <td className="num">
                    <span className={`badge ${c.montant > 0 ? 'badge-amber' : 'badge-green'}`}>
                      {formatDA(c.montant)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => setPayTarget({ type: 'CLIENT', code: c.code_client, name: c.client, solde: c.montant })}
                      style={{ marginRight: 4 }}
                    >
                      <Wallet size={13} /> Versement
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => openLedger('CLIENT', c.code_client, c.client)}
                      style={{ marginRight: 4 }}
                    >
                      <BookOpen size={13} /> Carnet
                    </button>
                    <button className="btn btn-sm" onClick={() => setEditClient({ ...c })}>Modifier</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fournisseur</th>
                <th>Tél</th>
                <th>Wilaya</th>
                <th className="num">Achats</th>
                <th className="num">Versé</th>
                <th className="num">Solde Dû</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((f) => (
                <tr key={f.id}>
                  <td style={{ fontWeight: 600 }}>{f.fournis}</td>
                  <td>{f.tel}</td>
                  <td>{f.wilaya}</td>
                  <td className="num">{formatDA(f.achats)}</td>
                  <td className="num">{formatDA(f.verser)}</td>
                  <td className="num">
                    <span className={`badge ${f.montant > 0 ? 'badge-red' : 'badge-green'}`}>
                      {formatDA(f.montant)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => setPayTarget({ type: 'FOURNIS', code: f.code_frs, name: f.fournis, solde: f.montant })}
                      style={{ marginRight: 4 }}
                    >
                      <Wallet size={13} /> Règlement
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => openLedger('FOURNIS', f.code_frs, f.fournis)}
                      style={{ marginRight: 4 }}
                    >
                      <BookOpen size={13} /> Carnet
                    </button>
                    <button className="btn btn-sm" onClick={() => setEditSupplier({ ...f })}>Modifier</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editClient && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSaveClient}>
            <div className="modal-header">
              <span>{editClient.id ? 'Modifier Client' : 'Nouveau Client'}</span>
              <button type="button" className="btn btn-sm" onClick={() => setEditClient(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field"><label>Nom / Raison Sociale *</label><input className="input" required value={editClient.client ?? ''} onChange={(e) => setEditClient({ ...editClient, client: e.target.value })} /></div>
                <div className="field"><label>Téléphone</label><input className="input" value={editClient.tel ?? ''} onChange={(e) => setEditClient({ ...editClient, tel: e.target.value })} /></div>
                <div className="field"><label>Adresse</label><input className="input" value={editClient.adresse ?? ''} onChange={(e) => setEditClient({ ...editClient, adresse: e.target.value })} /></div>
                <div className="field">
                  <label>Wilaya</label>
                  <select className="select" value={editClient.wilaya ?? '<Aucune>'} onChange={(e) => setEditClient({ ...editClient, wilaya: e.target.value })}>
                    <option value="<Aucune>">&lt;Aucune&gt;</option>
                    {wilayas.map((w) => <option key={w.code_wilaya} value={w.wilaya}>{w.code_wilaya} - {w.wilaya}</option>)}
                  </select>
                </div>
                <div className="field"><label>N° RC</label><input className="input" value={editClient.num_rc ?? ''} onChange={(e) => setEditClient({ ...editClient, num_rc: e.target.value })} /></div>
                <div className="field"><label>NIF</label><input className="input" value={editClient.num_if ?? ''} onChange={(e) => setEditClient({ ...editClient, num_if: e.target.value })} /></div>
                <div className="field"><label>NIS</label><input className="input" value={editClient.num_is ?? ''} onChange={(e) => setEditClient({ ...editClient, num_is: e.target.value })} /></div>
                <div className="field"><label>Article d'Imposition</label><input className="input" value={editClient.num_art ?? ''} onChange={(e) => setEditClient({ ...editClient, num_art: e.target.value })} /></div>
                <div className="field">
                  <label>Tarif Appliqué</label>
                  <select className="select" value={editClient.mode_tarif ?? 0} onChange={(e) => setEditClient({ ...editClient, mode_tarif: Number(e.target.value) })}>
                    <option value={0}>Prix Détail</option>
                    <option value={1}>Prix Gros</option>
                    <option value={2}>Prix 3</option>
                  </select>
                </div>
                {!editClient.id && (
                  <div className="field"><label>Solde Initial (DA)</label><input type="number" className="input" value={editClient.solde_ini ?? 0} onChange={(e) => setEditClient({ ...editClient, solde_ini: Number(e.target.value) })} /></div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setEditClient(null)}>Annuler</button>
              <button type="submit" className="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {editSupplier && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSaveSupplier}>
            <div className="modal-header">
              <span>{editSupplier.id ? 'Modifier Fournisseur' : 'Nouveau Fournisseur'}</span>
              <button type="button" className="btn btn-sm" onClick={() => setEditSupplier(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field"><label>Nom / Raison Sociale *</label><input className="input" required value={editSupplier.fournis ?? ''} onChange={(e) => setEditSupplier({ ...editSupplier, fournis: e.target.value })} /></div>
                <div className="field"><label>Téléphone</label><input className="input" value={editSupplier.tel ?? ''} onChange={(e) => setEditSupplier({ ...editSupplier, tel: e.target.value })} /></div>
                <div className="field"><label>Adresse</label><input className="input" value={editSupplier.adresse ?? ''} onChange={(e) => setEditSupplier({ ...editSupplier, adresse: e.target.value })} /></div>
                <div className="field">
                  <label>Wilaya</label>
                  <select className="select" value={editSupplier.wilaya ?? '<Aucune>'} onChange={(e) => setEditSupplier({ ...editSupplier, wilaya: e.target.value })}>
                    <option value="<Aucune>">&lt;Aucune&gt;</option>
                    {wilayas.map((w) => <option key={w.code_wilaya} value={w.wilaya}>{w.code_wilaya} - {w.wilaya}</option>)}
                  </select>
                </div>
                <div className="field"><label>N° RC</label><input className="input" value={editSupplier.num_rc ?? ''} onChange={(e) => setEditSupplier({ ...editSupplier, num_rc: e.target.value })} /></div>
                <div className="field"><label>NIF</label><input className="input" value={editSupplier.num_if ?? ''} onChange={(e) => setEditSupplier({ ...editSupplier, num_if: e.target.value })} /></div>
                {!editSupplier.id && (
                  <div className="field"><label>Solde Initial (DA)</label><input type="number" className="input" value={editSupplier.solde_ini ?? 0} onChange={(e) => setEditSupplier({ ...editSupplier, solde_ini: Number(e.target.value) })} /></div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setEditSupplier(null)}>Annuler</button>
              <button type="submit" className="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {payTarget && (
        <div className="modal-backdrop">
          <form className="modal" style={{ maxWidth: 420 }} onSubmit={handlePayment}>
            <div className="modal-header">
              <span>{payTarget.type === 'CLIENT' ? 'Encaissement Client' : 'Règlement Fournisseur'}</span>
              <button type="button" className="btn btn-sm" onClick={() => setPayTarget(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <p style={{ fontWeight: 600, marginBottom: 4 }}>{payTarget.name}</p>
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>Solde actuel : {formatDA(payTarget.solde)}</p>
              <div className="field" style={{ marginBottom: 10 }}>
                <label>Montant Versé (DA)</label>
                <input type="number" step="0.01" required className="input" value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} autoFocus />
              </div>
              <div className="field" style={{ marginBottom: 10 }}>
                <label>Mode</label>
                <select className="select" value={payMode} onChange={(e) => setPayMode(e.target.value)}>
                  <option value="ESPECE">ESPECE</option>
                  <option value="CHEQUE">CHEQUE</option>
                  <option value="VIREMENT">VIREMENT</option>
                </select>
              </div>
              <div className="field">
                <label>Remarque</label>
                <input className="input" value={payNote} onChange={(e) => setPayNote(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setPayTarget(null)}>Annuler</button>
              <button type="submit" className="btn btn-success">Valider</button>
            </div>
          </form>
        </div>
      )}

      {ledgerTarget && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 820 }}>
            <div className="modal-header">
              <span>Carnet — {ledgerTarget.name}</span>
              <button className="btn btn-sm" onClick={() => setLedgerTarget(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>N° Bon</th>
                      <th>Remarques</th>
                      <th className="num">Débit</th>
                      <th className="num">Crédit / Versé</th>
                      <th className="num">Solde</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerRows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date} {r.heure}</td>
                        <td>{r.num_bon}</td>
                        <td>{r.remarques}</td>
                        <td className="num">{formatDA(r.debit)}</td>
                        <td className="num">{formatDA(r.credit)}</td>
                        <td className="num" style={{ fontWeight: 600 }}>{formatDA(r.solde)}</td>
                      </tr>
                    ))}
                    {ledgerRows.length === 0 && (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>Aucun mouvement</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
