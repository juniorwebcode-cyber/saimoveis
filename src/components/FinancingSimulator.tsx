import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatBRL } from '../lib/utils';

export function FinancingSimulator({
  initialPrice = 850000,
  compact = false,
}: {
  initialPrice?: number;
  compact?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice > 0 ? initialPrice : 850000);
  const [downPct, setDownPct] = useState(20);
  const [years, setYears] = useState(30);
  const [annualRate, setAnnualRate] = useState(10.5);
  const [table, setTable] = useState<'SAC' | 'PRICE'>('SAC');

  const result = useMemo(() => {
    const safePrice = Math.max(50000, Number(price) || 0);
    const downPayment = safePrice * (Math.min(80, Math.max(10, downPct)) / 100);
    const loan = Math.max(0, safePrice - downPayment);
    const months = Math.max(12, Math.min(420, years * 12));
    const monthlyRate = Math.pow(1 + Math.max(0.1, annualRate) / 100, 1 / 12) - 1;

    if (table === 'SAC') {
      const amortization = loan / months;
      const firstInstallment = amortization + loan * monthlyRate;
      const lastInstallment = amortization + amortization * monthlyRate;
      const totalInterest = (loan * monthlyRate * (months + 1)) / 2;
      return {
        downPayment,
        loan,
        firstInstallment,
        lastInstallment,
        totalPaid: downPayment + loan + totalInterest,
        totalInterest,
      };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const pmt = (loan * (monthlyRate * factor)) / (factor - 1);
    const totalInterest = pmt * months - loan;
    return {
      downPayment,
      loan,
      firstInstallment: pmt,
      lastInstallment: pmt,
      totalPaid: downPayment + pmt * months,
      totalInterest,
    };
  }, [price, downPct, years, annualRate, table]);

  const downRatio = result.totalPaid > 0 ? Math.min(100, (result.downPayment / result.totalPaid) * 100) : 20;
  const loanRatio = result.totalPaid > 0 ? Math.min(100 - downRatio, (result.loan / result.totalPaid) * 100) : 40;

  return (
    <div className={`bg-white border border-[#D6E6F5] ${compact ? 'p-6' : 'p-6 md:p-10'}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#E8F1FA] text-[#0B3A6E] flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-2xl md:text-3xl text-[#0B3A6E] leading-none">
              Simulador de financiamento
            </h3>
            <p className="text-xs text-[#64748B] mt-1">Estimativa educacional nos sistemas SAC e PRICE</p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F0F4F8] rounded-full">
          {(['SAC', 'PRICE'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTable(mode)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                table === mode
                  ? 'bg-[#0B3A6E] text-white'
                  : 'text-[#64748B] hover:text-[#0B3A6E]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'gap-6' : 'lg:grid-cols-12 gap-10'}`}>
        <div className={`${compact ? '' : 'lg:col-span-6'} space-y-5`}>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-medium text-[#0F172A]">Valor do imóvel</span>
              <span className="font-semibold text-[#0B3A6E] tabular-nums">{formatBRL(price)}</span>
            </div>
            <input
              type="number"
              min={50000}
              step={10000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full h-11 px-3.5 border border-[#D6E6F5] focus:border-[#0B3A6E] text-sm tabular-nums outline-none"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-medium text-[#0F172A]">Entrada</span>
              <span className="font-semibold text-[#0B3A6E] tabular-nums">
                {downPct}% · {formatBRL(result.downPayment)}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={80}
              step={5}
              value={downPct}
              onChange={(e) => setDownPct(Number(e.target.value))}
              className="w-full accent-[#0B3A6E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-[#0F172A]">Prazo</span>
                <span className="font-semibold text-[#0B3A6E] tabular-nums">{years} anos</span>
              </div>
              <input
                type="range"
                min={5}
                max={35}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="w-full accent-[#0B3A6E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Taxa (% a.a.)</label>
              <input
                type="number"
                min={1}
                max={25}
                step={0.1}
                value={annualRate}
                onChange={(e) => setAnnualRate(Number(e.target.value))}
                className="w-full h-10 px-3 border border-[#D6E6F5] text-sm tabular-nums outline-none"
              />
            </div>
          </div>
        </div>

        <div className={`${compact ? '' : 'lg:col-span-6'} bg-[#F7F9FC] border border-[#E2E8F0] p-6 flex flex-col justify-between`}>
          <div className="grid grid-cols-2 gap-5 mb-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#64748B] mb-1">
                {table === 'SAC' ? '1ª Parcela estimada' : 'Parcela fixa estimada'}
              </p>
              <p className="font-display text-3xl md:text-4xl text-[#0B3A6E] tabular-nums leading-none">
                {formatBRL(result.firstInstallment)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#64748B] mb-1">
                {table === 'SAC' ? 'Última parcela' : 'Valor financiado'}
              </p>
              <p className="font-display text-3xl md:text-4xl text-[#1E6BB8] tabular-nums leading-none">
                {formatBRL(table === 'SAC' ? result.lastInstallment : result.loan)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="h-2.5 w-full bg-[#D6E6F5] flex overflow-hidden">
              <div className="bg-[#0B3A6E]" style={{ width: `${downRatio}%` }} />
              <div className="bg-[#1E6BB8]" style={{ width: `${loanRatio}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-xs text-[#64748B] tabular-nums">
              <span>Entrada: <strong className="text-[#0B3A6E]">{formatBRL(result.downPayment)}</strong></span>
              <span>Financiado: <strong className="text-[#1E6BB8]">{formatBRL(result.loan)}</strong></span>
              <span>Juros est.: <strong>{formatBRL(result.totalInterest)}</strong></span>
            </div>
          </div>

          <p className="text-[11px] text-[#64748B] mt-5 leading-relaxed">
            Valores referenciais para planejamento inicial. Não inclui seguros (MIP/DFI) nem taxas bancárias. Consulte condições reais com o corretor ou banco de sua preferência.
          </p>
        </div>
      </div>
    </div>
  );
}
