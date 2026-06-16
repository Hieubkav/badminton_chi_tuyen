import React from 'react';
import { Calendar, LocateFixed, MapPin, Search, SlidersHorizontal, Star, Users } from 'lucide-react';
import { RacketIcon } from '@/components/icons/RacketIcon';
import { MATCH_LEVEL_LABELS } from '@/lib/matches/constants';

type MatchesListLayoutStyle = 'grid' | 'sidebar' | 'list';
type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
type PaginationType = 'pagination' | 'infiniteScroll';
type CornerRadius = 'none' | 'sm' | 'lg';
type ColorMode = 'single' | 'dual';

type MatchesListPreviewProps = {
  layoutStyle: MatchesListLayoutStyle;
  gridColumns?: number;
  paginationType?: PaginationType;
  showSearch?: boolean;
  showLocationFilters?: boolean;
  showLevelFilter?: boolean;
  showGeoFilter?: boolean;
  showLevel?: boolean;
  showPrice?: boolean;
  showDistance?: boolean;
  showHostRating?: boolean;
  showDetailButton?: boolean;
  detailButtonText?: string;
  cornerRadius?: CornerRadius;
  brandColor?: string;
  secondaryColor?: string;
  colorMode?: ColorMode;
  device?: PreviewDevice;
};

const mockMatches = [
  {
    id: 1,
    title: 'Giao lưu sân Viettel Quận 10',
    level: MATCH_LEVEL_LABELS.medium,
    price: 55000,
    address: '285 Cách Mạng Tháng Tám, Quận 10',
    host: 'Minh Hoàng',
    trustCount: 24,
    slots: 'Còn 3/8 chỗ',
    time: 'Hôm nay · 18:00 - 20:00',
  },
  {
    id: 2,
    title: 'Kèo đôi nam nữ sân Kỳ Hòa',
    level: MATCH_LEVEL_LABELS.all,
    price: 45000,
    address: 'Sân Kỳ Hòa, Quận 10',
    host: 'Lan Anh',
    trustCount: 18,
    slots: 'Còn 2/6 chỗ',
    time: 'Mai · 19:00 - 21:00',
  },
  {
    id: 3,
    title: 'Tập luyện cuối tuần Thủ Đức',
    level: MATCH_LEVEL_LABELS.beginner,
    price: 0,
    address: 'Phường Linh Trung, TP. Thủ Đức',
    host: 'Quốc Bảo',
    trustCount: 11,
    slots: 'Còn 4/10 chỗ',
    time: 'Thứ 7 · 07:00 - 09:00',
  },
  {
    id: 4,
    title: 'Solo nâng trình sân Phú Nhuận',
    level: MATCH_LEVEL_LABELS.advanced,
    price: 70000,
    address: 'Sân Rạch Miễu, Phú Nhuận',
    host: 'Hải Đăng',
    trustCount: 32,
    slots: 'Còn 1/4 chỗ',
    time: 'Chủ nhật · 16:00 - 18:00',
  },
];

function getRadiusClass(cornerRadius: CornerRadius) {
  if (cornerRadius === 'none') return 'rounded-none';
  if (cornerRadius === 'sm') return 'rounded-md';
  return 'rounded-2xl';
}

function PaginationPreview({ paginationType, brandColor }: { paginationType: PaginationType; brandColor: string }) {
  if (paginationType === 'infiniteScroll') {
    return (
      <div className="mt-5 flex justify-center gap-1.5">
        <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: brandColor }} />
        <span className="h-2 w-2 rounded-full animate-pulse bg-slate-300" />
        <span className="h-2 w-2 rounded-full animate-pulse bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="mt-5 flex justify-center gap-1.5">
      {[1, 2, 3].map((page) => (
        <span
          key={page}
          className="flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold"
          style={page === 1 ? { backgroundColor: brandColor, borderColor: brandColor, color: '#fff' } : undefined}
        >
          {page}
        </span>
      ))}
    </div>
  );
}

function FilterPreview({
  showSearch,
  showLocationFilters,
  showLevelFilter,
  showGeoFilter,
  brandColor,
  radiusClass,
  compact = false,
}: {
  showSearch: boolean;
  showLocationFilters: boolean;
  showLevelFilter: boolean;
  showGeoFilter: boolean;
  brandColor: string;
  radiusClass: string;
  compact?: boolean;
}) {
  if (!showSearch && !showLocationFilters && !showLevelFilter && !showGeoFilter) {
    return null;
  }

  const itemClass = compact ? 'h-8 text-[11px]' : 'h-9 text-xs';

  return (
    <div className={`${radiusClass} border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800`}>
      <div className={compact ? 'space-y-2' : 'grid grid-cols-1 gap-2 md:grid-cols-4'}>
        {showSearch && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <div className={`${itemClass} flex items-center rounded-lg border border-slate-200 pl-8 text-slate-400 dark:border-slate-700`}>
              Tìm sân, khu vực...
            </div>
          </div>
        )}
        {showLocationFilters && (
          <>
            <div className={`${itemClass} flex items-center rounded-lg border border-slate-200 px-3 text-slate-500 dark:border-slate-700`}>
              TP. Hồ Chí Minh
            </div>
            <div className={`${itemClass} flex items-center rounded-lg border border-slate-200 px-3 text-slate-500 dark:border-slate-700`}>
              Quận 10
            </div>
          </>
        )}
        {showLevelFilter && (
          <div className={`${itemClass} flex items-center rounded-lg border border-slate-200 px-3 text-slate-500 dark:border-slate-700`}>
            Trình độ
          </div>
        )}
        {showGeoFilter && (
          <div
            className={`${itemClass} flex items-center justify-center gap-1.5 rounded-lg border px-3 font-semibold`}
            style={{ backgroundColor: `${brandColor}0d`, borderColor: `${brandColor}30`, color: brandColor }}
          >
            <LocateFixed className="h-3.5 w-3.5" />
            Gần tôi
          </div>
        )}
      </div>
    </div>
  );
}

function MatchCard({
  match,
  isList,
  radiusClass,
  brandColor,
  accentColor,
  showLevel,
  showPrice,
  showDistance,
  showHostRating,
  showDetailButton,
  detailButtonText,
}: {
  match: typeof mockMatches[number];
  isList: boolean;
  radiusClass: string;
  brandColor: string;
  accentColor: string;
  showLevel: boolean;
  showPrice: boolean;
  showDistance: boolean;
  showHostRating: boolean;
  showDetailButton: boolean;
  detailButtonText: string;
}) {
  return (
    <div
      className={`${radiusClass} border border-slate-100 bg-white shadow-sm transition-all dark:border-slate-700 dark:bg-slate-800 ${
        isList ? 'flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between' : 'flex h-full flex-col overflow-hidden'
      }`}
    >
      <div className={isList ? 'min-w-0 flex-1' : 'flex flex-1 flex-col p-4'}>
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
            style={{ backgroundColor: `${brandColor}12`, color: brandColor }}
          >
            <RacketIcon size={12} />
            Cầu lông
          </span>
          {showLevel && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
              {match.level}
            </span>
          )}
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
            {match.slots}
          </span>
        </div>

        <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-slate-100">{match.title}</h3>

        <div className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{match.time}</span>
          </div>
          {showDistance && (
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="line-clamp-1">{match.address}</span>
            </div>
          )}
        </div>
      </div>

      <div className={isList ? 'flex shrink-0 items-center justify-between gap-4 md:justify-end' : 'border-t border-slate-100 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-800/50'}>
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
            style={{ backgroundColor: `${accentColor}14`, color: accentColor }}
          >
            {match.host.charAt(0)}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{match.host}</p>
            {showHostRating && (
              <p className="flex items-center gap-1 text-[10px] font-semibold text-amber-500">
                <Star className="h-3 w-3 fill-current" />
                Uy tín {match.trustCount}
              </p>
            )}
          </div>
        </div>

        <div className={isList ? 'text-right' : 'mt-3 flex items-end justify-between gap-3'}>
          {showPrice && (
            <p className="text-sm font-extrabold" style={{ color: brandColor }}>
              {match.price === 0 ? 'Miễn phí' : `${match.price.toLocaleString('vi-VN')}đ`}
            </p>
          )}
          {!showPrice && (
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5" />
              {match.slots}
            </p>
          )}
          {showDetailButton && (
            <button
              type="button"
              className="mt-2 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
              style={{ backgroundColor: brandColor }}
            >
              {detailButtonText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function MatchesListPreview({
  layoutStyle,
  gridColumns = 3,
  paginationType = 'pagination',
  showSearch = true,
  showLocationFilters = true,
  showLevelFilter = true,
  showGeoFilter = true,
  showLevel = true,
  showPrice = true,
  showDistance = true,
  showHostRating = true,
  showDetailButton = false,
  detailButtonText = 'Chi tiết',
  cornerRadius = 'lg',
  brandColor = '#10b981',
  secondaryColor,
  colorMode = 'single',
  device = 'desktop',
}: MatchesListPreviewProps) {
  const radiusClass = getRadiusClass(cornerRadius);
  const accentColor = colorMode === 'dual' && secondaryColor ? secondaryColor : brandColor;
  const isMobile = device === 'mobile';
  const isList = layoutStyle === 'list';
  const visibleMatches = mockMatches.slice(0, isMobile ? 2 : 4);
  const hasFilters = showSearch || showLocationFilters || showLevelFilter || showGeoFilter;
  const gridClass = device === 'mobile'
    ? 'grid-cols-1'
    : gridColumns === 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 md:grid-cols-3';

  const cards = (
    <div className={isList ? 'space-y-3' : `grid gap-3 ${gridClass}`}>
      {visibleMatches.map((match) => (
        <MatchCard
          key={match.id}
          match={match}
          isList={isList}
          radiusClass={radiusClass}
          brandColor={brandColor}
          accentColor={accentColor}
          showLevel={showLevel}
          showPrice={showPrice}
          showDistance={showDistance}
          showHostRating={showHostRating}
          showDetailButton={showDetailButton}
          detailButtonText={detailButtonText}
        />
      ))}
    </div>
  );

  return (
    <div className="bg-slate-50 px-4 py-6 dark:bg-slate-900">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Săn kèo cầu lông hôm nay</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Tìm nhóm đấu phù hợp trình độ, khu vực và thời gian của bạn.</p>
        </div>

        {isMobile && (
          <div className={`${radiusClass} border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800`}>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Bộ lọc ghép kèo
              </span>
              <span style={{ color: brandColor }}>Mở</span>
            </div>
          </div>
        )}

        {!isMobile && layoutStyle !== 'sidebar' && (
          <FilterPreview
            showSearch={showSearch}
            showLocationFilters={showLocationFilters}
            showLevelFilter={showLevelFilter}
            showGeoFilter={showGeoFilter}
            brandColor={brandColor}
            radiusClass={radiusClass}
          />
        )}

        {layoutStyle === 'sidebar' && !isMobile && hasFilters ? (
          <div className="grid grid-cols-[220px_1fr] gap-4">
            <FilterPreview
              showSearch={showSearch}
              showLocationFilters={showLocationFilters}
              showLevelFilter={showLevelFilter}
              showGeoFilter={showGeoFilter}
              brandColor={brandColor}
              radiusClass={radiusClass}
              compact
            />
            {cards}
          </div>
        ) : (
          cards
        )}

        <PaginationPreview paginationType={paginationType} brandColor={brandColor} />
      </div>
    </div>
  );
}
