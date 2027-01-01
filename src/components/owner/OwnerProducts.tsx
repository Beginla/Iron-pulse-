import { useEffect, useState } from 'react';
import { Edit3, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Product, ProductCategory, StockStatus } from '../../types';
import { formatCurrency, safeExternalUrl } from '../../utils/format';
import { SmartImage } from '../SmartImage';

const PRODUCT_PRESETS = [
  { label: 'Whey Tub', url: '/src/assets/images/supp_whey_protein_1798098705216.jpg' },
  { label: 'Pre-Workout & Shaker', url: '/src/assets/images/supp_pre_workout_1798098707185.jpg' },
  { label: 'Typographic Card', url: '' },
];

export function OwnerProducts() {
  const { activeOwnerGym, products, saveProduct, deleteProduct, notify } = useApp();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('protein');
  const [price, setPrice] = useState(1990);
  const [description, setDescription] = useState('');
  const [usageGuide, setUsageGuide] = useState('');
  const [stockStatus, setStockStatus] = useState<StockStatus>('in_stock');
  const [imageUrl, setImageUrl] = useState('');
  const [buyLink, setBuyLink] = useState('');

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  const gymProducts = products.filter((p) => p.gymId === activeOwnerGym?.id);

  const openCreate = () => {
    setEditingId(undefined);
    setName('');
    setCategory('protein');
    setPrice(1990);
    setDescription('');
    setUsageGuide('');
    setStockStatus('in_stock');
    setImageUrl('');
    setBuyLink('');
    setEditorOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setPrice(p.price);
    setDescription(p.description);
    setUsageGuide(p.usageGuide);
    setStockStatus(p.stockStatus);
    setImageUrl(p.imageUrl || '');
    setBuyLink(p.buyLink || '');
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOwnerGym) return;
    if (name.trim().length < 2) {
      notify('Product name must be at least 2 characters.', 'error');
      return;
    }
    const cleanPrice = Number(price);
    if (!Number.isFinite(cleanPrice) || cleanPrice < 0 || cleanPrice > 50000) {
      notify('Price must be between ₹0 and ₹50,000.', 'error');
      return;
    }
    await saveProduct({
      id: editingId,
      gymId: activeOwnerGym.id,
      name: name.trim(),
      category,
      price: Math.round(cleanPrice),
      description: description.trim() || 'Coach-recommended gym essential.',
      usageGuide: usageGuide.trim() || 'Follow label directions or ask your trainer.',
      stockStatus,
      imageUrl: imageUrl || undefined,
      buyLink: safeExternalUrl(buyLink) || undefined,
      featured: false,
      active: true,
    });
    setEditorOpen(false);
  };

  if (!activeOwnerGym) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          List your gym first
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
          Create your gym profile before adding recommended supplements and gym gear.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Gym Storefront · {activeOwnerGym.name}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Recommended supplements & gear
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add product
        </button>
      </div>

      {gymProducts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-10 text-center">
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
            No recommended products added for this gym yet.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="h-10 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium"
          >
            Add first product
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {gymProducts.map((product) => {
          const validLink = safeExternalUrl(product.buyLink);
          return (
            <div
              key={product.id}
              className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                <SmartImage
                  src={product.imageUrl}
                  alt={product.name}
                  fallbackKind="product"
                  title={product.name}
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 capitalize">
                      {product.category}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        product.stockStatus === 'in_stock'
                          ? 'text-[#0066FF] dark:text-emerald-400'
                          : product.stockStatus === 'low_stock'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {product.stockStatus === 'in_stock'
                        ? 'In stock'
                        : product.stockStatus === 'low_stock'
                          ? 'Low stock'
                          : 'Out of stock'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                    {product.name}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                    Usage: {product.usageGuide}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-[#1C2B45] flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatCurrency(product.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    {validLink && (
                      <a
                        href={validLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        title="Open buy link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      aria-label="Edit product"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteProduct(product.id)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit product' : 'Add recommended product'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditorOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
              <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {editingId ? 'Edit product' : 'Add recommended product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close product editor"
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="p-6 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Product name *</label>
                <input
                  required
                  minLength={2}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full h-10 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="protein">Protein</option>
                    <option value="pre-workout">Pre-workout</option>
                    <option value="recovery">Recovery</option>
                    <option value="accessories">Accessories</option>
                    <option value="wellness">Wellness</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Stock</label>
                  <select
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                    className="w-full h-10 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="in_stock">In stock</option>
                    <option value="low_stock">Low stock</option>
                    <option value="out_of_stock">Out of stock</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Usage guideline</label>
                <input
                  type="text"
                  value={usageGuide}
                  onChange={(e) => setUsageGuide(e.target.value)}
                  placeholder="1 scoop in 250ml water post-workout"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Buy / inquiry link (https://)</label>
                <input
                  type="url"
                  value={buyLink}
                  onChange={(e) => setBuyLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">Product photo style</label>
                <div className="flex gap-2">
                  {PRODUCT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        imageUrl === preset.url
                          ? 'border-[#00A3FF] bg-blue-50/80 dark:bg-[#0066FF]/12 text-zinc-900 dark:text-zinc-100'
                          : 'border-zinc-200 dark:border-[#1C2B45] text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors"
                >
                  {editingId ? 'Save product' : 'Add product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
