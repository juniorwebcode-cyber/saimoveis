import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { listPublicBrokers } from '../lib/repository';
import { updatePageSEO } from '../lib/seo';
import type { BrokerPublic } from '../types/domain';
import { BrokerCard } from '../components/BrokerCard';

export function BrokersDirectoryPage() {
  const [brokers, setBrokers] = useState<BrokerPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    updatePageSEO({
      title: 'Corretores Parceiros — SA Imóveis',
      description: 'Conheça os corretores ativos na plataforma SA Imóveis e acesse seus portfólios individuais.',
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await listPublicBrokers(100);
        if (active) setBrokers(list);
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
    if (!term) return brokers;
    return brokers.filter((b) =>
      `${b.name} ${b.city} ${b.creci} ${b.neighborhoods}`.toLowerCase().includes(term)
    );
  }, [brokers, q]);

  return (
    <div className="bg-white min-h-[70vh]">
      <section className="bg-[#F7F9FC] border-b border-[#E2E8F0]">
        <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-14 md:py-20 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1E6BB8] mb-3">
              Portfólios individuais
            </p>
            <h1 className="font-display text-5xl md:text-6xl text-[#0B3A6E]">
              Corretores ativos
            </h1>
            <p className="text-sm text-[#64748B] mt-3 tabular-nums">
              {loading ? 'Carregando...' : `${filtered.length} ${filtered.length === 1 ? 'corretor ativo' : 'corretores ativos'}`}
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3.5" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, cidade ou CRECI"
              className="w-full h-11 pl-9 pr-3 bg-white border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm outline-none"
            />
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-5 md:px-10 py-14">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-52 bg-[#F0F4F8] animate-pulse border border-[#E2E8F0]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#F7F9FC] border border-[#D6E6F5] p-12 text-center">
            <h2 className="font-display text-3xl text-[#0B3A6E] mb-3">
              {brokers.length === 0 ? 'Seja o primeiro corretor parceiro' : 'Nenhum corretor encontrado'}
            </h2>
            <p className="text-sm text-[#64748B] max-w-md mx-auto mb-6">
              {brokers.length === 0
                ? 'Crie sua conta em segundos e ganhe seu próprio site editorial em /corretor/seu-nome.'
                : 'Tente buscar por outro termo ou cidade.'}
            </p>
            <Link
              to="/login"
              className="inline-flex px-7 py-3 bg-[#0B3A6E] text-white text-sm font-semibold rounded-full hover:bg-[#0A4A8A]"
            >
              Cadastrar meu perfil
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((b) => (
              <BrokerCard key={b.brokerId} broker={b} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
