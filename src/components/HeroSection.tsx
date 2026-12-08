import React, { useState } from 'react';
import { ArrowRight, Package, Store, Truck, Wallet, ArrowUpRight, Search, Sparkles } from 'lucide-react';
import type { UserProfile, SiteThemeConfig, Article } from '../types';
import { HeroVideoBackground } from './HeroVideoBackground';

interface HeroSectionProps {
  onExploreClick: () => void;
  onJoinClick: () => void;
  showJoinAction?: boolean;
  currentUser: UserProfile | null;
  totalProductsCount: number;
  totalStoresCount: number;
  config?: SiteThemeConfig;
  featuredArticles?: Article[];
  onSelectArticle?: (article: Article) => void;
  onTrackSearch: (guide: string) => void;
  onProductSearch: (query: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreClick, onJoinClick, showJoinAction = true, onTrackSearch, onProductSearch, currentUser, totalProductsCount, totalStoresCount, config, featuredArticles = [], onSelectArticle }) => {
  const [guide, setGuide] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const products = featuredArticles.slice(0, 4);
  return <section className="market-hero relative overflow-hidden rounded-[30px] bg-slate-950 text-white my-2 shadow-xl shadow-violet-950/10">
    {config?.heroVideoEnabled && <HeroVideoBackground config={config} />}
    <div className="absolute inset-0 bg-gradient-to-br from-violet-950/90 via-slate-950/95 to-indigo-950/95" />
    <div className="absolute -top-36 -right-20 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-3xl" />
    <div className="relative z-10 grid lg:grid-cols-[1.05fr_.95fr] gap-8 p-6 sm:p-10 xl:p-12 items-center">
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-violet-100"><Sparkles size={14} /> Compra local, fácil y segura</p>
        <h1 className="mt-6 text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-[-0.055em] leading-[1.08]">{config?.siteSlogan || 'Encuentra eso que va contigo.'}</h1>
        <p className="mt-5 text-sm sm:text-base leading-relaxed text-slate-200 max-w-lg">{config?.siteSubtitle || 'Descubre productos de tiendas dominicanas y recibe tus compras donde estés.'}</p>
        <form onSubmit={event => { event.preventDefault(); onProductSearch(productQuery.trim()); }} className="mt-7 flex max-w-xl gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-slate-950/20">
          <label htmlFor="hero-product-search" className="sr-only">Buscar productos</label><div className="relative min-w-0 flex-1"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input id="hero-product-search" value={productQuery} onChange={event => setProductQuery(event.target.value)} placeholder="¿Qué estás buscando hoy?" className="w-full rounded-xl py-3 pl-10 pr-2 text-sm text-slate-900 outline-none" /></div><button type="submit" className="rounded-xl bg-violet-700 px-4 sm:px-6 text-sm font-bold text-white hover:bg-violet-800">Buscar</button>
        </form>
        <div className="mt-7 flex flex-wrap gap-3">
          <button id="hero-explore-cta" onClick={onExploreClick} className="inline-flex items-center gap-3 rounded-xl bg-white text-slate-950 px-5 py-3 text-sm font-bold hover:bg-violet-100 transition-colors">Ver todo el catálogo <ArrowRight size={17} /></button>
          {showJoinAction && <button id="hero-join-cta" onClick={onJoinClick} className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/20 transition-colors">{currentUser ? 'Ir a mi panel' : 'Vender en Sanpi'} <ArrowUpRight size={16} /></button>}
        </div>
        <div className="mt-8 flex gap-7 text-xs text-slate-300"><span><strong className="block text-xl font-bold text-white mb-1">{totalProductsCount.toLocaleString('es-DO')}</strong>Productos disponibles</span><span className="border-l border-white/20 pl-7"><strong className="block text-xl font-bold text-white mb-1">{totalStoresCount.toLocaleString('es-DO')}</strong>Tiendas para descubrir</span></div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center" aria-label="Cuatro productos destacados del marketplace">
        {products.length ? products.map((article) => <button key={article.id} onClick={() => onSelectArticle?.(article)} className="market-feature text-left rounded-2xl bg-white p-2.5 sm:p-3 shadow-xl shadow-black/15 hover:-translate-y-1 transition-transform">
          <div className="relative overflow-hidden rounded-xl bg-slate-100 aspect-[4/3]"><img src={article.image || article.images?.[0]} alt={article.title || article.name} className="w-full h-full object-cover" /><span className="absolute top-2 left-2 rounded-full bg-violet-700 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">Destacado</span></div>
          <p className="mt-2 truncate text-xs font-bold text-slate-900">{article.title || article.name}</p><p className="mt-1 truncate text-[11px] text-slate-500">{article.storeName || 'Tienda Sanpi'}</p><p className="mt-1 text-sm font-extrabold text-violet-800">{new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(article.price)}</p>
        </button>) : <div className="col-span-2 rounded-3xl bg-white p-10 text-center text-slate-900"><Store className="mx-auto h-14 w-14 text-violet-600" /><p className="mt-5 text-xl font-bold">Muchas tiendas. Un solo lugar.</p><p className="mt-2 text-sm text-slate-500">Descubre lo que tiene Sanpi para ti.</p></div>}
      </div>
    </div>
    <div className="relative z-10 border-t border-white/10 bg-white px-6 sm:px-10 py-4"><form onSubmit={event => { event.preventDefault(); if (guide.trim()) onTrackSearch(guide.trim()); }} className="flex flex-col gap-3 sm:flex-row sm:items-center"><label htmlFor="hero-tracking-guide" className="shrink-0 text-sm font-bold text-slate-900">¿Esperas un pedido?</label><div className="relative min-w-0 flex-1"><Package size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input id="hero-tracking-guide" value={guide} onChange={event => setGuide(event.target.value)} placeholder="Escribe tu guía Sanpi o del transportista" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-violet-500" /></div><button type="submit" disabled={!guide.trim()} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">Rastrear paquete</button></form></div>
    <div className="relative z-10 grid sm:grid-cols-3 gap-4 border-t border-slate-200 bg-white px-6 sm:px-10 py-5 text-xs">
      {[{ icon: Truck, title: 'Envíos a todo el país', text: 'Cobertura en las 32 provincias' }, { icon: Wallet, title: 'Pago contra entrega', text: 'Paga al recibir tu pedido' }, { icon: Package, title: 'Sigue cada compra', text: 'Consulta el estado de tu orden' }].map(item => <div key={item.title} className="flex items-center gap-3"><item.icon size={21} strokeWidth={1.5} className="text-violet-700 shrink-0" /><div><p className="font-semibold text-slate-800">{item.title}</p><p className="text-slate-500 mt-1">{item.text}</p></div></div>)}
    </div>
  </section>;
};
