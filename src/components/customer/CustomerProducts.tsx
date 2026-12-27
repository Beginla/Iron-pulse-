import { useState } from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ProductCategory } from '../../types';
import { formatCurrency, safeExternalUrl } from '../../utils/format';
import { SmartImage } from '../SmartImage';

export function CustomerProducts() {
  const { products, gyms, notify } = useApp();
  const [category, setCategory] = useState<'all' | ProductCategory>('all');

  const activeProducts = products.filter((p) => p.active && (category === 'all' || p.category === category));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Curated by Your Gym
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Supplements & training essentials
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 overflow-x-auto no-scrollbar">
          {(['all', 'protein', 'pre-workout', 'recovery', 'accessories', 'wellness'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                category === cat
                  ? 'bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {activeProducts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">No products in this category yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeProducts.map((product) => {
            const gymName = gyms.find((g) => g.id === product.gymId)?.name || 'Gym Desk';
            const link = safeExternalUrl(product.buyLink);
            return (
              <div
                key={product.id}
                className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                  <SmartImage
                    src={product.imageUrl}
                    alt={product.name}
                    fallbackKind="product"
                    title={product.name}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 capitalize">
                      {product.category} · {gymName}
                    </p>
                    <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      {product.name}
                    </h2>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                      {product.description}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2.5 pt-2.5 border-t border-zinc-100 dark:border-[#1C2B45]">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">How to use: </span>
                      {product.usageGuide}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(product.price)}
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          product.stockStatus === 'in_stock'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : product.stockStatus === 'low_stock'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {product.stockStatus === 'in_stock'
                          ? 'Available at gym desk'
                          : product.stockStatus === 'low_stock'
                            ? 'Limited stock'
                            : 'Currently unavailable'}
                      </p>
                    </div>
                    {link ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        Buy link
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => notify(`Inquiry sent for ${product.name}. Pick up at ${gymName} desk.`)}
                        className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Reserve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
