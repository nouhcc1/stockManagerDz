import React, { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Settings,
  LogOut,
} from 'lucide-react';
import { LoginModal } from './components/LoginModal';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { SalesPosView } from './components/SalesPosView';
import { PurchasesView } from './components/PurchasesView';
import { PartnersView } from './components/PartnersView';
import { TreasuryView } from './components/TreasuryView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tableau de Bord & PV', icon: LayoutDashboard },
  { id: 'pos', label: 'Ventes & Comptoir POS', icon: ShoppingCart },
  { id: 'products', label: 'Produits & Stock', icon: Package },
  { id: 'purchases', label: 'Achats & Réceptions', icon: Truck },
  { id: 'partners', label: 'Clients & Fournisseurs', icon: Users },
  { id: 'treasury', label: 'Trésorerie & Charges', icon: Wallet },
  { id: 'settings', label: 'Paramètres & Audit', icon: Settings },
];

export function App() {
  const [user, setUser] = useState<{ username: string; role: string; full_name: string } | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!user) {
    return <LoginModal onLogin={setUser} />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="app-shell">
      <aside className="sidebar no-print">
        <div className="sidebar-brand">
          <h1>StockManagerDZ</h1>
          <span>Gestion Commerciale &amp; Stock</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>
            <div style={{ fontWeight: 600, color: '#fff' }}>{user.username}</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>{user.role}</div>
          </div>
          <button
            className="btn btn-sm"
            style={{ background: '#1e293b', borderColor: '#334155', color: '#e2e8f0' }}
            title="Déconnexion"
            onClick={() => setUser(null)}
          >
            <LogOut size={13} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar no-print">
          <div className="topbar-title">{currentNav?.label}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        <div className="content-scroll">
          {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'pos' && <SalesPosView username={user.username} />}
          {activeTab === 'products' && <ProductsView username={user.username} />}
          {activeTab === 'purchases' && <PurchasesView username={user.username} />}
          {activeTab === 'partners' && <PartnersView username={user.username} />}
          {activeTab === 'treasury' && <TreasuryView username={user.username} />}
          {activeTab === 'settings' && <SettingsView username={user.username} />}
        </div>
      </main>
    </div>
  );
}

export default App;
