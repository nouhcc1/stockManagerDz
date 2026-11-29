import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Boxes, X } from 'lucide-react';
import type { Family, Product } from '../types';
import { formatDA, formatNum } from '../utils/format';

interface Props {
  username: string;
}

const emptyProduct = (): Partial<Product> => ({
  code_prod: '',
  code_barre: '',
  produit: '',
  famille: 'DIVERS',
  prix_a: 0,
  d_prix_a: 0,
  prix_d: 0,
  prix_g: 0,
  prix_3: 0,
  stock: 0,
  stock_min: 0,
  colisage: 1,
  unite_mesure: 'U',
  tva: 19,
  date_per: '',
  nbr_j_alerte: 30,
  localisation: '',
  depot: 'PRINCIPAL',
  lim_remise: 0,
  blocage: 0,
  favori: 0,
});

export const ProductsView: React.FC<Props> = ({ username }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [tvaRates, setTvaRates] = useState<number[]>([19, 9, 0]);
  const [search, setSearch] = useState('');
  const [famille, setFamille] = useState('TOUTES');
  const [onlyLow, setOnlyLow] = useState(false);

  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [adjusting, setAdjusting] = useState<Product | null>(null);
  const [newStockVal, setNewStockVal] = useState(0);
  const [newFamilyName, setNewFamilyName] = useState('');

  const load = async () => {
    const [prods, fams, tvas] = await Promise.all([
      window.api.getProducts(search, famille, onlyLow),
      window.api.getFamilies(),
      window.api.getTvaRates(),
    ]);
    setProducts(prods);
    setFamilies(fams);
    if (tvas.length > 0) setTvaRates(tvas);
  };

  useEffect(() => {
    load();
  }, [search, famille, onlyLow]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.produit?.trim()) return;
    await window.api.saveProduct(editing, username);
    setEditing(null);
    load();
  };

  const handleDelete = async (p: Product) => {
    if (!confirm(`Supprimer le produit "${p.produit}" ?`)) return;
    await window.api.deleteProduct(p.id, username);
    load();
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    await window.api.adjustStock(adjusting.id, newStockVal, username);
    setAdjusting(null);
    load();
  };

  const handleAddFamily = async () => {
    if (!newFamilyName.trim()) return;
    const fams = await window.api.addFamily(newFamilyName);
    setFamilies(fams);
    setNewFamilyName('');
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 380 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
            <input
              className="input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Rechercher par nom, code-barres, référence..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={famille} onChange={(e) => setFamille(e.target.value)}>
            <option value="TOUTES">Toutes les familles</option>
            {families.map((f) => (
              <option key={f.id} value={f.famille}>
                {f.famille}
              </option>
            ))}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
            Stock faible / Rupture
          </label>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              className="input"
              placeholder="Nouvelle famille..."
              value={newFamilyName}
              onChange={(e) => setNewFamilyName(e.target.value)}
              style={{ width: 150 }}
            />
            <button className="btn" onClick={handleAddFamily}>+ Famille</button>
          </div>
          <button className="btn btn-primary" onClick={() => setEditing(emptyProduct())}>
            <Plus size={15} /> Nouveau Produit
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code-Barres</th>
              <th>Désignation</th>
              <th>Famille</th>
              <th className="num">Prix Achat</th>
              <th className="num">Prix Détail</th>
              <th className="num">Prix Gros</th>
              <th className="num">Stock</th>
              <th className="num">TVA</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const isLow = p.stock <= p.stock_min;
              return (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.code_barre}</td>
                  <td style={{ fontWeight: 500 }}>
                    {p.produit}
                    {p.blocage === 1 && <span className="badge badge-red" style={{ marginLeft: 6 }}>Bloqué</span>}
                  </td>
                  <td><span className="badge badge-blue">{p.famille}</span></td>
                  <td className="num">{formatDA(p.prix_a)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{formatDA(p.prix_d)}</td>
                  <td className="num">{formatDA(p.prix_g)}</td>
                  <td className="num">
                    <span className={`badge ${p.stock <= 0 ? 'badge-red' : isLow ? 'badge-amber' : 'badge-green'}`}>
                      {formatNum(p.stock)} {p.unite_mesure}
                    </span>
                  </td>
                  <td className="num">{p.tva}%</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      className="btn btn-sm"
                      title="Ajuster Stock (Inventaire)"
                      onClick={() => {
                        setAdjusting(p);
                        setNewStockVal(p.stock);
                      }}
                      style={{ marginRight: 4 }}
                    >
                      <Boxes size={13} />
                    </button>
                    <button
                      className="btn btn-sm"
                      title="Modifier"
                      onClick={() => setEditing({ ...p })}
                      style={{ marginRight: 4 }}
                    >
                      <Edit2 size={13} />
                    </button>
                    <button className="btn btn-sm" title="Supprimer" onClick={() => handleDelete(p)}>
                      <Trash2 size={13} color="#dc2626" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                  Aucun produit trouvé.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSave}>
            <div className="modal-header">
              <span>{editing.id ? 'Modifier le produit' : 'Nouveau produit'}</span>
              <button type="button" className="btn btn-sm" onClick={() => setEditing(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label>Désignation *</label>
                  <input
                    className="input"
                    required
                    value={editing.produit ?? ''}
                    onChange={(e) => setEditing({ ...editing, produit: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Code-Barres</label>
                  <input
                    className="input"
                    value={editing.code_barre ?? ''}
                    onChange={(e) => setEditing({ ...editing, code_barre: e.target.value })}
                    placeholder="Auto-généré si vide"
                  />
                </div>
                <div className="field">
                  <label>Référence / Code Produit</label>
                  <input
                    className="input"
                    value={editing.code_prod ?? ''}
                    onChange={(e) => setEditing({ ...editing, code_prod: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Famille</label>
                  <select
                    className="select"
                    value={editing.famille ?? 'DIVERS'}
                    onChange={(e) => setEditing({ ...editing, famille: e.target.value })}
                  >
                    <option value="DIVERS">DIVERS</option>
                    {families.map((f) => (
                      <option key={f.id} value={f.famille}>{f.famille}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>TVA (%)</label>
                  <select
                    className="select"
                    value={editing.tva ?? 19}
                    onChange={(e) => setEditing({ ...editing, tva: Number(e.target.value) })}
                  >
                    {tvaRates.map((t) => (
                      <option key={t} value={t}>{t}%</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Prix d'Achat (DA)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.prix_a ?? 0}
                    onChange={(e) => setEditing({ ...editing, prix_a: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Prix Détail (DA)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.prix_d ?? 0}
                    onChange={(e) => setEditing({ ...editing, prix_d: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Prix Gros (DA)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.prix_g ?? 0}
                    onChange={(e) => setEditing({ ...editing, prix_g: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Prix 3 (DA)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.prix_3 ?? 0}
                    onChange={(e) => setEditing({ ...editing, prix_3: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Stock Actuel</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.stock ?? 0}
                    onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Stock Minimum (Alerte)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={editing.stock_min ?? 0}
                    onChange={(e) => setEditing({ ...editing, stock_min: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Colisage</label>
                  <input
                    type="number"
                    step="1"
                    className="input"
                    value={editing.colisage ?? 1}
                    onChange={(e) => setEditing({ ...editing, colisage: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Date de Péremption</label>
                  <input
                    type="date"
                    className="input"
                    value={editing.date_per ?? ''}
                    onChange={(e) => setEditing({ ...editing, date_per: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setEditing(null)}>Annuler</button>
              <button type="submit" className="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {adjusting && (
        <div className="modal-backdrop">
          <form className="modal" style={{ maxWidth: 420 }} onSubmit={handleAdjust}>
            <div className="modal-header">
              <span>Inventaire / Ajustement Stock</span>
              <button type="button" className="btn btn-sm" onClick={() => setAdjusting(null)}><X size={14} /></button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 10, fontWeight: 600 }}>{adjusting.produit}</p>
              <p style={{ marginBottom: 12, fontSize: 12, color: '#64748b' }}>
                Stock théorique actuel : <strong>{adjusting.stock}</strong>
              </p>
              <div className="field">
                <label>Nouveau Stock Physique</label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={newStockVal}
                  onChange={(e) => setNewStockVal(Number(e.target.value))}
                  autoFocus
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={() => setAdjusting(null)}>Annuler</button>
              <button type="submit" className="btn btn-primary">Valider</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
