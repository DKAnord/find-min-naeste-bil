import { Calendar, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import type { CarTrim } from '../../types/car';
import type { MarketMode, MatchResult } from '../../types/criteria';
import { formatDkk, getCarExternalLinks } from '../../utils/deepLinks';
import {
  CarSilhouette,
  CriterionIcon,
  MatchScoreRing,
  extractCarVisualProps,
} from '../visuals';

export function CarDetailHeroCard({
  match,
  isCompared,
  optionsTotalDkk,
}: {
  match: MatchResult;
  isCompared: boolean;
  optionsTotalDkk: number;
}) {
  const { car } = match;
  return (
    <div className="overflow-hidden rounded-[16px] border border-white/10 bg-gradient-to-br from-[#0B0F14] via-[#111824] to-[#161E2C] text-white shadow-[0_12px_32px_rgba(11,15,20,0.18)]">
      <div className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col items-center sm:items-start">
            <CarSilhouette
              {...extractCarVisualProps(car)}
              theme="dark"
              size="lg"
              selected={isCompared}
              label={`${car.brand} ${car.model} ${car.trim}`}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {car.features.sunroofOpenable?.status === 'standard' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/20 border border-[#10B981]/35 px-2.5 py-0.5 font-semibold text-[#34D399]">
                  <CriterionIcon criterionId="sunroofOpenable" size={12} tone="dark" />
                  <span>Åbent soltag standard</span>
                </span>
              )}
              {car.features.sunroofOpenable?.status === 'optional' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 border border-sky-400/35 px-2.5 py-0.5 font-semibold text-sky-200">
                  <CriterionIcon criterionId="sunroofOpenable" size={12} tone="dark" />
                  <span>Åbent soltag som tilvalg</span>
                </span>
              )}
              {car.features.sunroofOpenable?.status !== 'standard' &&
                car.features.sunroofOpenable?.status !== 'optional' &&
                car.features.panoramicFixedGlass?.status === 'standard' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 font-medium text-slate-200">
                    <CriterionIcon criterionId="panoramicFixedGlass" size={12} tone="dark" />
                    <span>Fast panoramaglastag</span>
                  </span>
                )}
            </div>
          </div>

          <div className="flex flex-col sm:items-end text-left sm:text-right">
            <span className="text-xs font-medium text-slate-300">
              {match.priceBasis === 'new'
                ? 'Estimeret dansk nypris'
                : 'Estimeret brugtpris (1–3 år)'}
            </span>
            <p className="mt-0.5 text-2xl font-bold tracking-[-0.025em] text-white tabular-nums">
              ca. {formatDkk(match.effectivePriceDkk)}
            </p>

            {optionsTotalDkk > 0 && (
              <p className="mt-1 text-xs font-semibold text-sky-300 tabular-nums">
                Basis {formatDkk(match.basePriceDkk)} + {formatDkk(optionsTotalDkk)} i tilvalg
              </p>
            )}

            {car.priceNewDkk !== null && car.priceUsed1To3YrDkk !== null && (
              <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                Ny: {formatDkk(car.priceNewDkk)} · Let brugt:{' '}
                {formatDkk(car.priceUsed1To3YrDkk)}
              </p>
            )}

            {match.totalCount > 0 && (
              <div className="mt-3 flex items-center gap-2.5">
                <MatchScoreRing
                  fulfilled={match.fulfilledCount}
                  total={match.totalCount}
                  nearMiss={match.nearMissCount}
                  surface="dark"
                  size="md"
                />
                <div className="text-left text-xs text-slate-300">
                  <p className="font-bold text-white tabular-nums">
                    {match.fulfilledCount} af {match.totalCount} kriterier
                  </p>
                  {match.nearMissCount > 0 && (
                    <p className="text-xs text-[#FBBF24] tabular-nums">
                      +{match.nearMissCount} tæt på
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CarDetailMarketLinks({
  car,
  marketMode,
}: {
  car: CarTrim;
  marketMode: MarketMode;
}) {
  const links = getCarExternalLinks(car, marketMode);
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
        Se rigtige biler til salg i Danmark nu
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <a
          href={links.bilbasenUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] bg-[#0B0F14] px-4 text-sm font-bold text-white hover:bg-[#1E293B] transition-colors"
        >
          <span>Søg på Bilbasen</span>
          <ExternalLink className="h-4 w-4 text-[#34D399]" strokeWidth={1.9} />
        </a>
        <a
          href={links.biltorvetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-slate-300 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 transition-colors"
        >
          <span>Søg på Biltorvet</span>
          <ExternalLink className="h-4 w-4 text-slate-500" strokeWidth={1.85} />
        </a>
        <a
          href={links.importerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[11px] border border-slate-200 bg-[#F8FAFC] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0F172A] transition-colors"
        >
          <span>Dansk prisliste</span>
          <ExternalLink className="h-4 w-4 text-slate-500" strokeWidth={1.85} />
        </a>
      </div>
    </div>
  );
}

export function CarDetailFooter({ car }: { car: CarTrim }) {
  return (
    <footer className="rounded-[12px] border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600 space-y-1">
      <p className="flex items-start gap-2">
        <Info className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" strokeWidth={1.85} />
        <span>{car.priceNoteDa}</span>
      </p>
      <p className="flex items-center gap-2 text-slate-500 pl-6">
        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
        <span>
          Data & danske priser sidst verificeret:{' '}
          <strong className="font-semibold text-slate-700 tabular-nums">
            {car.dataVerifiedDate}
          </strong>
        </span>
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 ml-1 text-[#059669]" strokeWidth={1.85} />
      </p>
    </footer>
  );
}
