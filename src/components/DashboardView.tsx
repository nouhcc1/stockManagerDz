import React, { useEffect, useState } from 'react';
import { RefreshCw, ShoppingCart, PackagePlus, AlertTriangle } from 'lucide-react';
import type { DashboardStats, PvCaisseRow } from '../types';
import { formatDA, formatNum } from '../utils/format';

interface Props {
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<Props> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pvRows, setPvRows] = useState<PvCaisseRow[]>([]);
  const [pvDate, setPvDate] = useState(new Date().toISOString().slice(0, 10));

  const load = async () => {
    const [s, pv] = await Promise.all([
      window.api.getDashboardStats(),
      window.api.getPvCaisse(pvDate),
    ]);
    setStats(s);
    setPvRows(pv);
  };

  useEffect(() => {
    load();
  }, [pvDate]);

  if (!stats) return <div>Chargement du tableau de bord...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={() => onNavigate('pos')}>
            <ShoppingCart size={15} /> Nouvelle Vente / Comptoir
          </button>
          <button className="btn" onClick={() => onNavigate('purchases')}>
            <PackagePlus size={15} /> Nouvel Achat / Réception
          </button>
          {stats.low_stock_count > 0 && (
            <button className="btn" style={{ borderColor: '#f59e0b', color: '#b45309' }} onClick={() => onNavigate('products')}>
              <AlertTriangle size={15} /> {stats.low_stock_count} Ruptures / Stock Min
            </button>
          )}
        </div>
        <button className="btn" onClick={load}>
          <RefreshCw size={14} /> Actualiser
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Valeur du Stock (Achat)</span>
          <span className="kpi-value" style={{ color: '#2563eb' }}>{formatDA(stats.stock_value)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>{formatNum(stats.product_count)} articles référencés</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ventes du Jour</span>
          <span className="kpi-value" style={{ color: '#16a34a' }}>{formatDA(stats.sales_today)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>Marge brute : {formatDA(stats.profit_today)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ventes du Mois</span>
          <span className="kpi-value">{formatDA(stats.sales_month)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>Achats du jour : {formatDA(stats.purchases_today)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Créances Clients</span>
          <span className="kpi-value" style={{ color: '#d97706' }}>{formatDA(stats.clients_receivable)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>Dettes Fournisseurs : {formatDA(stats.suppliers_payable)}</span>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Caisse Principale</span>
          <span className="kpi-value">{formatDA(stats.caisse_balance)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Coffre 1 / Coffre 2</span>
          <span className="kpi-value">{formatDA(stats.coffre1_balance + stats.coffre2_balance)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>
            C1: {formatDA(stats.coffre1_balance)} | C2: {formatDA(stats.coffre2_balance)}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Banque</span>
          <span className="kpi-value">{formatDA(stats.banque_balance)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Charges &amp; Pertes (Mois)</span>
          <span className="kpi-value" style={{ color: '#dc2626' }}>{formatDA(stats.charges_month + stats.losses_month)}</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>
            Charges: {formatDA(stats.charges_month)} | Pertes: {formatDA(stats.losses_month)}
          </span>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Synthèse &amp; PV de Caisse (Clôture Journée)</h3>
            <p style={{ fontSize: 12, color: '#64748b' }}>État récapitulatif des opérations de la journée</p>
          </div>
          <input
            type="date"
            className="input"
            value={pvDate}
            onChange={(e) => setPvDate(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Désignation</th>
                <th className="num">Montant</th>
              </tr>
            </thead>
            <tbody>
              {pvRows.map((row) => (
                <tr key={row.designation}>
                  <td style={{ fontWeight: row.designation.includes('TOTAL DES BONS') || row.designation.includes('FERMETURE') ? 700 : 400 }}>
                    {row.designation}
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {formatDA(row.montant)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
