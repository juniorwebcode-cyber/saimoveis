import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, Search, SlidersHorizontal, X } from 'lucide-react';
import { listPublicBrokers, listPublicProperties } from '../lib/repository';
import { updatePageSEO } from '../lib/seo';
import { PROPERTY_TYPES, type BrokerPublic, type PropertyRecord } from '../types/domain';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyAlertModal } from '../components/PropertyAlertModal';

const VALID_SORTS = ['recent', 'price_asc', 'price_desc', 'area_desc'] as const;
type SortOption = (typeof VALID_SORTS)[number];

function parseSort(value: string | null): SortOption {
  return value && (VALID_SORTS as readonly string[]).includes(value) ? (value as SortOption) : 'recent';
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [brokers, setBrokers] = useState<BrokerPublic[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [purpose, setPurpose] = useState(searchParams.get('finalidade') || '');
  const [type, setType] = useState(searchParams.get('tipo') || '');
  const [city, setCity] = useState(searchParams.get('cidade') || '');
  const [brokerSlug, setBrokerSlug] = useState(searchParams.get('corretor') || '');
  const [minBeds, setMinBeds] = useState('');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max') || '');
  const [sort, setSort] = useState<SortOption>(() => parseSort(searchParams.get('sort')));
  const [showFilters, setShowFilters] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);

  const searchKey = searchParams.toString();
  useEffect(() => {
    const params = new URLSearchParams(searchKey);
    setQ(params.get('q') || '');
    setPurpose(params.get('finalidade') || '');
    setType(params.get('tipo') || '');
    setCity(params.get('cidade') || '');
    setBrokerSlug(params.get('corretor') || '');
    setMaxPrice(params.get('max') || '');
    setSort(parseSort(params.get('sort')));
  }, [searchKey]);

  useEffect(() => {
    updatePageSEO({
      title: 'Catálogo de Imóveis — SA Imóveis',
      description: 'Busque e filtre imóveis publicados por corretores parceiros da SA Imóveis.',
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, b] = await Promise.all([listPublicProperties(200), listPublicBrokers(100)]);
        if (!active) return;
        setProperties(p);
        setBrokers(b);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const cityTerm = city.trim().toLowerCase();
    const bedsNum = Number(minBeds) || 0;
    const maxPriceNum = Number(maxPrice) || 0;

    return properties
      .filter((p) => {
        if (purpose && p.purpose !== purpose) return false;
        if (type && p.type.toLowerCase() !== type.toLowerCase()) return false;
        if (brokerSlug && p.brokerSlug !== brokerSlug) return false;
        if (cityTerm && !p.city.toLowerCase().includes(cityTerm)) return false;
        if (bedsNum > 0 && (p.bedrooms || 0) < bedsNum) return false;
        if (maxPriceNum > 0 && !p.priceOnRequest && p.price > maxPriceNum) return false;
        if (term) {
          const hay = `${p.title} ${p.code} ${p.city} ${p.neighborhood} ${p.type} ${p.brokerName}`.toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'price_asc') return (a.price || Infinity) - (b.price || Infinity);
        if (sort === 'price_desc') return (b.price || 0) - (a.price || 0);
        if (sort === 'area_desc') return (b.areaPrivate || b.areaTotal || 0) - (a.areaPrivate || a.areaTotal || 0);
        return (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
      });
  }, [properties, purpose, type, city, brokerSlug, minBeds, maxPrice, q, sort]);

  const activeChips: { label: string; onClear: () => void }[] = [];
  if (purpose) activeChips.push({ label: purpose === 'venda' ? 'Venda' : 'Aluguel', onClear: () => setPurpose('') });
  if (type) activeChips.push({ label: type, onClear: () => setType('') });
  if (city) activeChips.push({ label: city, onClear: () => setCity('') });
  if (brokerSlug) activeChips.push({ label: `Corretor: ${brokerSlug}`, onClear: () => setBrokerSlug('') });
  if (minBeds) activeChips.push({ label: `${minBeds}+ dorm.`, onClear: () => setMinBeds('') });
  if (maxPrice) activeChips.push({ label: `Até R$ ${Number(maxPrice).toLocaleString('pt-BR')}`, onClear: () => setMaxPrice('') });
  if (q) activeChips.push({ label: `“${q}”`, onClear: () => setQ('') });

  const clearAll = () => {
    setQ('');
    setPurpose('');
    setType('');
    setCity('');
    setBrokerSlug('');
    setMinBeds('');
    setMaxPrice('');
    setSort('recent');
    setSearchParams({});
  };

  return (
    <div className="bg-white min-h-[70vh]">
      <PropertyAlertModal open={alertOpen} onClose={() => setAlertOpen(false)} />
      <section className="bg-[#F7F9FC] border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-14 md:py-16">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">
            Acervo público agregado
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-5xl md:text-6xl text-[#0B3A6E] leading-[1.02]">
                Catálogo de imóveis
              </h1>
              <p className="text-sm text-[#64748B] mt-3 tabular-nums">
                {loading
                  ? 'Carregando imóveis...'
                  : `${filtered.length} ${filtered.length === 1 ? 'imóvel publicado encontrado' : 'imóveis publicados encontrados'}`}
              </p>
              <div className="mt-5 inline-flex items-center gap-1 p-1 bg-white border border-[#D6E6F5] rounded-full">
                {[
                  { id: '', label: 'Todos' },
                  { id: 'venda', label: 'Comprar' },
                  { id: 'aluguel', label: 'Alugar' },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setPurpose(opt.id)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                      purpose === opt.id ? 'bg-[#0B3A6E] text-white' : 'text-[#64748B] hover:text-[#0B3A6E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setAlertOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#D6E6F5] hover:border-[#0B3A6E] text-xs font-semibold text-[#0B3A6E] rounded-full cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                Avise-me
              </button>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#D6E6F5] text-sm font-medium text-[#0B3A6E] rounded-full cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filtros
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-11 px-3.5 bg-white border border-[#D6E6F5] text-sm text-[#0F172A] outline-none"
                aria-label="Ordenar imóveis"
              >
                <option value="recent">Ordenar: Destaque</option>
                <option value="price_asc">Menor valor</option>
                <option value="price_desc">Maior valor</option>
                <option value="area_desc">Maior área</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar Filters */}
        <aside className={`lg:col-span-3 space-y-5 ${showFilters ? 'block' : 'hidden lg:block'}`}>
          <div>
            <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Busca</label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Título, bairro ou código"
                className="w-full h-11 pl-9 pr-3 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Finalidade</label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-[#E2E8F0] text-sm outline-none"
            >
              <option value="">Todas</option>
              <option value="venda">Venda</option>
              <option value="aluguel">Aluguel</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Tipo</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-[#E2E8F0] text-sm outline-none"
            >
              <option value="">Todos</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Cidade</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filtrar por cidade"
              className="w-full h-11 px-3 bg-white border border-[#E2E8F0] focus:border-[#0B3A6E] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Corretor</label>
            <select
              value={brokerSlug}
              onChange={(e) => setBrokerSlug(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-[#E2E8F0] text-sm outline-none"
            >
              <option value="">Todos os corretores</option>
              {brokers.map((b) => (
                <option key={b.brokerId} value={b.slug}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Dorm. mín.</label>
              <input
                type="number"
                min="0"
                value={minBeds}
                onChange={(e) => setMinBeds(e.target.value)}
                className="w-full h-11 px-3 bg-white border border-[#E2E8F0] text-sm outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.14em] uppercase text-[#64748B] mb-1.5">Valor máx.</label>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="R$"
                className="w-full h-11 px-3 bg-white border border-[#E2E8F0] text-sm outline-none tabular-nums"
              />
            </div>
          </div>

          {activeChips.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-[#0B3A6E] underline underline-offset-4 cursor-pointer"
            >
              Limpar todos os filtros
            </button>
          )}
        </aside>

        {/* Results */}
        <main className="lg:col-span-9">
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8F1FA] text-[#0B3A6E] text-xs font-medium rounded-full cursor-pointer hover:bg-[#D6E6F5]"
                >
                  {chip.label}
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[380px] bg-[#F0F4F8] animate-pulse border border-[#E2E8F0]" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-[#F7F9FC] border border-[#D6E6F5] rounded-2xl p-12 text-center">
              <h2 className="font-display text-3xl text-[#0B3A6E] mb-3">
                {properties.length === 0
                  ? 'Nenhum imóvel publicado ainda'
                  : 'Nenhum imóvel corresponde aos filtros atuais'}
              </h2>
              <p className="text-sm text-[#64748B] max-w-md mx-auto mb-6 leading-relaxed">
                {properties.length === 0
                  ? 'O catálogo começa vazio e é alimentado exclusivamente pelos imóveis publicados pelos corretores no painel.'
                  : 'Tente remover um ou mais filtros para ampliar a busca.'}
              </p>
              {properties.length === 0 ? (
                <Link
                  to="/login"
                  className="inline-flex px-6 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
                >
                  Publicar como corretor
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex px-6 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A] cursor-pointer"
                >
                  Ver todos os imóveis
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtered.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
