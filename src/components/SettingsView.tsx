import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type { ActivityLog, AppConfig } from '../types';

interface Props {
  username: string;
}

export const SettingsView: React.FC<Props> = ({ username }) => {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    window.api.getConfig().then(setCfg);
    window.api.getActivityLog().then(setLogs);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg) return;
    const updated = await window.api.updateConfig(cfg, username);
    setCfg(updated);
    setSavedMsg('Paramètres enregistrés.');
    setTimeout(() => setSavedMsg(''), 2500);
    window.api.getActivityLog().then(setLogs);
  };

  if (!cfg) return <div>Chargement...</div>;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
      <form className="card" onSubmit={handleSave}>
        <h3 style={{ marginBottom: 14, fontSize: 14.5 }}>Configuration de l'Entreprise &amp; Facturation</h3>
        <div className="form-grid">
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Nom de l'entreprise</label>
            <input className="input" value={cfg.company_name} onChange={(e) => setCfg({ ...cfg, company_name: e.target.value })} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Adresse</label>
            <input className="input" value={cfg.address} onChange={(e) => setCfg({ ...cfg, address: e.target.value })} />
          </div>
          <div className="field"><label>Téléphone</label><input className="input" value={cfg.tel} onChange={(e) => setCfg({ ...cfg, tel: e.target.value })} /></div>
          <div className="field"><label>N° RC</label><input className="input" value={cfg.rc} onChange={(e) => setCfg({ ...cfg, rc: e.target.value })} /></div>
          <div className="field"><label>NIF</label><input className="input" value={cfg.nif} onChange={(e) => setCfg({ ...cfg, nif: e.target.value })} /></div>
          <div className="field"><label>NIS</label><input className="input" value={cfg.nis} onChange={(e) => setCfg({ ...cfg, nis: e.target.value })} /></div>
          <div className="field"><label>Article d'Imposition</label><input className="input" value={cfg.art} onChange={(e) => setCfg({ ...cfg, art: e.target.value })} /></div>
          <div className="field"><label>Fond de Caisse Ouverture (DA)</label><input type="number" className="input" value={cfg.caisse_ouverture} onChange={(e) => setCfg({ ...cfg, caisse_ouverture: Number(e.target.value) })} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Entête Ticket / Facture</label>
            <input className="input" value={cfg.invoice_header} onChange={(e) => setCfg({ ...cfg, invoice_header: e.target.value })} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Pied de page Facture</label>
            <input className="input" value={cfg.invoice_footer} onChange={(e) => setCfg({ ...cfg, invoice_footer: e.target.value })} />
          </div>
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={cfg.timbre_enabled === 1} onChange={(e) => setCfg({ ...cfg, timbre_enabled: e.target.checked ? 1 : 0 })} />
              Appliquer le Timbre Fiscal (1% espèces sur Factures)
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
          <button type="submit" className="btn btn-primary"><Save size={14} /> Enregistrer</button>
          {savedMsg && <span style={{ color: '#16a34a', fontWeight: 600 }}>{savedMsg}</span>}
        </div>
      </form>

      <div className="card">
        <h3 style={{ marginBottom: 12, fontSize: 14.5 }}>Journal d'Activité (Audit)</h3>
        <div className="table-wrap" style={{ maxHeight: 500, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr><th>Date</th><th>Utilisateur</th><th>Action</th></tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 11.5 }}>{l.date} {l.heure}</td>
                  <td><span className="badge badge-blue">{l.utilisateur}</span></td>
                  <td style={{ fontSize: 12 }}>{l.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
