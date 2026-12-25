import {
  AlertCircle,
  Check,
  ExternalLink,
  Heart,
  Info,
  Lock,
  PlusCircle,
  Scale,
  X,
} from 'lucide-react';
import { CRITERIA_BY_ID } from '../../data/criteria';
import type { CriterionResult, MatchResult } from '../../types/criteria';
import { CriterionIcon } from '../visuals';

export const FUEL_BADGE_STYLES: Record<string, string> = {
  el: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]/80',
  phev: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/85',
  hybrid: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]/85',
  benzin: 'bg-[#F0F9FF] text-[#0369A1] border border-[#BAE6FD]/80',
  diesel: 'bg-slate-100 text-slate-700 border border-slate-200',
};

export function CriterionPill({ result }: { result: CriterionResult }) {
  const def = CRITERIA_BY_ID[result.criterionId];
  const shortLabel = def?.shortLabelDa ?? result.criterionId;

  if (result.status === 'met') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0]/70 bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-medium text-[#065F46]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}</span>
        {result.mustHave ? (
          <Lock className="h-3 w-3 shrink-0 opacity-75" strokeWidth={2} />
        ) : (
          <Check className="h-3 w-3 shrink-0 text-[#059669]" strokeWidth={2.3} />
        )}
      </span>
    );
  }
  if (result.status === 'met_via_option') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD]/90 bg-[#F0F9FF] px-2.5 py-0.5 text-xs font-medium text-[#0369A1]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}</span>
        <PlusCircle className="h-3 w-3 shrink-0 opacity-85" strokeWidth={2.1} />
      </span>
    );
  }
  if (result.status === 'near_miss') {
    return (
      <span
        title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#FDBA74]/80 bg-[#FFF7ED] px-2.5 py-0.5 text-xs font-medium text-[#9A3412]"
      >
        <CriterionIcon criterionId={result.criterionId} size={13} tone="current" />
        <span>{shortLabel}:</span>
        <span className="font-normal">{result.detailDa}</span>
        <AlertCircle className="h-3 w-3 shrink-0 opacity-80" strokeWidth={2} />
      </span>
    );
  }
  return (
    <span
      title={`${def?.labelDa ?? shortLabel}: ${result.detailDa}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600"
    >
      <CriterionIcon
        criterionId={result.criterionId}
        size={13}
        tone="current"
        className="opacity-65"
      />
      <span className="line-through decoration-slate-400">{shortLabel}</span>
      <X className="h-3 w-3 shrink-0 text-rose-600/75" strokeWidth={2} />
    </span>
  );
}

export function CarCardActionRow({
  match,
  bilbasenUrl,
  isFavorite,
  isCompared,
  canAddCompare,
  onOpenDetail,
  onToggleCompare,
  onToggleFavorite,
}: {
  match: MatchResult;
  bilbasenUrl: string;
  isFavorite: boolean;
  isCompared: boolean;
  canAddCompare: boolean;
  onOpenDetail: (match: MatchResult) => void;
  onToggleCompare: (carId: string) => void;
  onToggleFavorite: (carId: string) => void;
}) {
  const { car } = match;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(match)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#0B0F14] px-3.5 text-xs font-bold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
        >
          <Info className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={2} />
          <span>Detaljer</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleCompare(car.id)}
          disabled={!isCompared && !canAddCompare}
          aria-pressed={isCompared}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors ${
            isCompared
              ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] cursor-pointer'
              : !canAddCompare
                ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A] cursor-pointer'
          }`}
        >
          <Scale className="h-3.5 w-3.5" strokeWidth={1.85} />
          <span>{isCompared ? 'Valgt til sammenligning' : 'Sammenlign'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(car.id)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Fjern fra favoritter' : 'Gem favorit'}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
            isFavorite
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A]'
          }`}
        >
          <Heart
            className="h-3.5 w-3.5"
            strokeWidth={1.85}
            fill={isFavorite ? 'currentColor' : 'none'}
          />
          <span className="hidden sm:inline">{isFavorite ? 'Favorit' : 'Gem favorit'}</span>
        </button>
      </div>

      <a
        href={bilbasenUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA] transition-colors"
      >
        <span>Se på Bilbasen</span>
        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.85} />
      </a>
    </div>
  );
}
