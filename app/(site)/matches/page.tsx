'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { useInView } from 'react-intersection-observer';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  LocateFixed,
  MapPin,
  Plus,
  Star,
  Users,
} from 'lucide-react';
import { api } from '@/convex/_generated/api';
import type { Doc } from '@/convex/_generated/dataModel';
import { calculateDistanceKm, type Coordinates } from '@/lib/matches/geo';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';
import { useBrandColor, useSiteSettings } from '@/components/site/hooks';
import { useMatchesConfig, type MatchesConfig } from '@/lib/experiences';
import { SharedListLayout } from '@/components/shared/SharedListLayout';
import { SearchableSelect } from '@/components/matches/SearchableSelect';
import { MatchCountdown } from '@/components/matches/MatchCountdown';


type MatchItem = Doc<'matches'> & {
  availableSlots: number;
  hostLikeCount: number;
  distanceKm?: number | null;
};

type MatchSortOption = 'soonest' | 'price_asc' | 'price_desc' | 'slots';

type TwoLevelProvince = {
  code: number;
  name: string;
  codename: string;
  division_type: string;
  phone_code: number;
  wards: {
    name: string;
    code: number;
    codename: string;
    division_type: string;
    short_codename: string;
  }[];
};

type AddressItem = {
  code: string;
  name: string;
  parentCode?: string;
};

const SORT_OPTIONS: { value: MatchSortOption; label: string }[] = [
  { value: 'soonest', label: 'Sớm nhất' },
  { value: 'slots', label: 'Còn chỗ nhiều' },
  { value: 'price_asc', label: 'Giá thấp' },
  { value: 'price_desc', label: 'Giá cao' },
];

const LEVEL_OPTIONS = Object.entries(MATCH_LEVEL_LABELS).map(([code, name]) => ({ code, name }));

const formatTimeRange = (start: number, end: number) => {
  const day = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' }).format(new Date(start));
  const startTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(start));
  const endTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(end));
  return `${day} | ${startTime} - ${endTime}`;
};

function getRadiusClass(radius: MatchesConfig['cornerRadius']) {
  if (radius === 'none') return 'rounded-none';
  if (radius === 'sm') return 'rounded-md';
  return 'rounded-2xl';
}

function generatePaginationItems(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  const items: (number | 'ellipsis')[] = [];
  const siblingCount = 1;

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) items.push(i);
    return items;
  }

  const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
  const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);
  const shouldShowLeftDots = leftSiblingIndex > 2;
  const shouldShowRightDots = rightSiblingIndex < totalPages - 2;

  if (!shouldShowLeftDots && shouldShowRightDots) {
    for (let i = 1; i <= 5; i++) items.push(i);
    items.push('ellipsis', totalPages);
    return items;
  }

  if (shouldShowLeftDots && !shouldShowRightDots) {
    items.push(1, 'ellipsis');
    for (let i = totalPages - 4; i <= totalPages; i++) items.push(i);
    return items;
  }

  items.push(1, 'ellipsis');
  for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) items.push(i);
  items.push('ellipsis', totalPages);
  return items;
}

function normalizePage(value: string | null) {
  const page = Number(value || 1);
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

function MatchesLoadingState() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        <span className="text-sm font-medium">Đang tải danh sách kèo đấu...</span>
      </div>
    </div>
  );
}

function MatchesSkeleton({ config }: { config: MatchesConfig }) {
  const radiusClass = getRadiusClass(config.cornerRadius);
  const count = config.layoutStyle === 'list' ? 4 : 6;

  if (config.layoutStyle === 'list') {
    return (
      <div className="space-y-4">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className={`h-32 animate-pulse border border-slate-100 bg-white dark:border-slate-700 dark:bg-slate-800 ${radiusClass}`} />
        ))}
      </div>
    );
  }

  return (
    <div className={`grid gap-6 ${config.gridColumns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={`h-56 animate-pulse border border-slate-100 bg-white dark:border-slate-700 dark:bg-slate-800 ${radiusClass}`} />
      ))}
    </div>
  );
}

function MatchCard({ match, config, brandColor }: { match: MatchItem; config: MatchesConfig; brandColor: string }) {
  const isList = config.layoutStyle === 'list';
  const radiusClass = getRadiusClass(config.cornerRadius);
  const isFull = match.availableSlots <= 0 || match.status === 'full';
  const cardStyle = config.darkModePremiumBorder ? { borderColor: `${brandColor}33` } : undefined;
  const detailButtonText = config.detailButtonText?.trim() || 'Chi tiết';

  return (
    <article
      className={`bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden ${radiusClass} ${
        isList ? 'flex flex-col md:flex-row md:items-stretch' : 'flex h-full flex-col justify-between hover:-translate-y-1'
      }`}
      style={cardStyle}
    >
      <div className={isList ? 'flex-1 p-5 md:p-6' : 'p-6 pb-4'}>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
              style={{ backgroundColor: `${brandColor}12`, color: brandColor }}
            >
              Cầu lông
            </span>
            {config.showLevel && (
              <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400">
                {MATCH_LEVEL_LABELS[match.levelRequired]}
              </span>
            )}
            <MatchCountdown startTime={match.startTime} endTime={match.endTime} status={match.status} />


          </div>

          <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
            isFull
              ? 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
              : 'bg-emerald-100/60 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400'
          }`}>
            {isFull ? 'Đã đủ' : `Còn ${match.availableSlots}/${match.maxPlayers} chỗ`}
          </span>
        </div>

        <h3 className={`font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600 transition-colors line-clamp-2 ${isList ? 'text-lg' : 'text-base md:text-lg min-h-[48px]'}`}>
          <Link href={`/matches/${match._id}`}>
            {match.title}
          </Link>
        </h3>

        <div className="mt-4 space-y-2.5 text-xs md:text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
            <span>{formatTimeRange(match.startTime, match.endTime)}</span>
          </div>
          {config.showDistance && (
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <span className="line-clamp-1">{match.address || match.locationName}</span>
            </div>
          )}
          {typeof match.distanceKm === 'number' && (
            <div className="flex items-center gap-2.5" style={{ color: brandColor }}>
              <LocateFixed className="w-4 h-4" />
              <span>Cách bạn khoảng {match.distanceKm.toFixed(1)}km</span>
            </div>
          )}
        </div>
      </div>

      <div className={`${isList ? 'md:w-72 md:border-l' : 'border-t'} border-slate-50 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50 px-5 py-4 flex ${isList ? 'md:flex-col md:justify-between' : 'items-center justify-between'} gap-4`}>
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300"
            style={{ backgroundColor: `${brandColor}12`, color: brandColor }}
          >
            {match.hostName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{match.hostName}</p>
            {config.showHostRating && (
              <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                <Star className="w-3 h-3 fill-current" />
                <span>Uy tín {match.hostLikeCount}</span>
              </div>
            )}
          </div>
        </div>

        <div className="text-right flex flex-col items-end gap-1.5">
          {config.showPrice ? (
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400" style={{ color: brandColor }}>
              {match.pricePerPlayer === 0 ? 'Miễn phí' : `${match.pricePerPlayer.toLocaleString('vi-VN')}đ`}
            </p>
          ) : (
            <p className="flex items-center gap-1 text-xs text-slate-400">
              <Users className="w-3.5 h-3.5" />
              {match.availableSlots}/{match.maxPlayers} chỗ
            </p>
          )}

          {config.showDetailButton && (
            <Link
              href={`/matches/${match._id}`}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm hover:opacity-90"
              style={{ backgroundColor: brandColor }}
            >
              {detailButtonText}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default function MatchesPage() {
  return (
    <Suspense fallback={<MatchesLoadingState />}>
      <MatchesContent />
    </Suspense>
  );
}

function MatchesContent() {
  const moduleData = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: 'matches' });
  const brandColor = useBrandColor();
  const { isDark } = useSiteSettings();
  const matchesConfig = useMatchesConfig();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlPage = normalizePage(searchParams.get('page'));

  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<'' | MatchLevel>('');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geoMessage, setGeoMessage] = useState('');
  const [sortBy, setSortBy] = useState<MatchSortOption>('soonest');
  const [visibleLimit, setVisibleLimit] = useState(matchesConfig.postsPerPage);

  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

  const [provinceList, setProvinceList] = useState<AddressItem[]>([]);
  const [districtList, setDistrictList] = useState<AddressItem[]>([]);
  const [wardList, setWardList] = useState<AddressItem[]>([]);
  const [twoLevelData, setTwoLevelData] = useState<TwoLevelProvince[]>([]);
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [wardCode, setWardCode] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadAddressData = async () => {
      try {
        if (addressFormat === '2-level') {
          const response = await fetch('/data/address-2-level.json');
          const data = await response.json() as TwoLevelProvince[];
          if (cancelled) return;
          setTwoLevelData(data);
          setProvinceList(data.map((province) => ({ code: String(province.code), name: province.name })));
          setDistrictList([]);
          setWardList([]);
          return;
        }

        const [provincesRes, districtsRes, wardsRes] = await Promise.all([
          fetch('/data/address-provinces.json'),
          fetch('/data/address-districts.json'),
          fetch('/data/address-wards.json'),
        ]);

        const provinces = await provincesRes.json() as { id: string; name: string }[];
        const districtsRaw = await districtsRes.json() as Record<string, { code: string; name: string; parent_code: string }>;
        const wardsRaw = await wardsRes.json() as Record<string, { code: string; name: string; parent_code: string }>;

        if (cancelled) return;
        setProvinceList(provinces.map((province) => ({ code: province.id.padStart(2, '0'), name: province.name })));
        setDistrictList(Object.values(districtsRaw).map((district) => ({
          code: district.code,
          name: district.name,
          parentCode: district.parent_code,
        })));
        setWardList(Object.values(wardsRaw).map((ward) => ({
          code: ward.code,
          name: ward.name,
          parentCode: ward.parent_code,
        })));
        setTwoLevelData([]);
      } catch (error) {
        console.error(error);
      }
    };

    void loadAddressData();
    return () => {
      cancelled = true;
    };
  }, [addressFormat]);

  const handleProvinceChange = (code: string) => {
    setProvinceCode(code);
    setDistrictCode('');
    setWardCode('');
  };

  const handleDistrictChange = (code: string) => {
    setDistrictCode(code);
    setWardCode('');
  };

  const availableDistricts = useMemo(() => {
    if (addressFormat !== '3-level') return [];
    return districtList.filter((district) => district.parentCode === provinceCode);
  }, [addressFormat, districtList, provinceCode]);

  const availableWards = useMemo(() => {
    if (addressFormat === '2-level') {
      const activeProvince = twoLevelData.find((province) => String(province.code) === provinceCode);
      return activeProvince?.wards.map((ward) => ({ code: String(ward.code), name: ward.name })) ?? [];
    }
    return wardList.filter((ward) => ward.parentCode === districtCode);
  }, [addressFormat, districtCode, provinceCode, twoLevelData, wardList]);

  const resolvedDistrict = useMemo(() => {
    if (!matchesConfig.showLocationFilters) return '';
    if (addressFormat === '2-level') {
      return provinceCode ? (provinceList.find((province) => province.code === provinceCode)?.name || '') : '';
    }
    return districtCode ? (districtList.find((district) => district.code === districtCode)?.name || '') : '';
  }, [addressFormat, districtCode, districtList, matchesConfig.showLocationFilters, provinceCode, provinceList]);

  const defaultRadiusKm = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'defaultRadiusKm')?.value;
    return typeof value === 'number' ? value : 5;
  }, [settingsData]);

  const effectiveSearch = matchesConfig.showSearch ? search.trim() : '';
  const effectiveLevel = matchesConfig.showLevelFilter ? level : '';
  const postsPerPage = matchesConfig.postsPerPage;

  const matches = useQuery(api.matches.listPublic, {
    district: resolvedDistrict || undefined,
    levelRequired: effectiveLevel || undefined,
    limit: 100,
    search: effectiveSearch || undefined,
  });

  const visibleMatches = useMemo(() => {
    let items = ((matches ?? []) as MatchItem[]).slice();

    if (matchesConfig.showLocationFilters && provinceCode) {
      const selectedProvinceName = provinceList.find((province) => province.code === provinceCode)?.name;
      items = items.filter((match) =>
        match.provinceCode === provinceCode ||
        (match.provinceName && match.provinceName === selectedProvinceName)
      );
    }

    if (matchesConfig.showLocationFilters && addressFormat === '3-level' && districtCode) {
      const selectedDistrictName = districtList.find((district) => district.code === districtCode)?.name;
      items = items.filter((match) =>
        match.districtCode === districtCode ||
        (match.districtName && match.districtName === selectedDistrictName)
      );
    }

    if (matchesConfig.showLocationFilters && wardCode) {
      const selectedWardName = addressFormat === '2-level'
        ? twoLevelData.find((province) => String(province.code) === provinceCode)?.wards.find((ward) => String(ward.code) === wardCode)?.name ?? ''
        : wardList.find((ward) => ward.code === wardCode)?.name ?? '';

      items = items.filter((match) =>
        match.wardCode === wardCode ||
        (match.wardName && match.wardName === selectedWardName)
      );
    }

    if (matchesConfig.showGeoFilter && coords) {
      items = items
        .map((match) => {
          if (typeof match.latitude !== 'number' || typeof match.longitude !== 'number') {
            return { ...match, distanceKm: null };
          }
          return {
            ...match,
            distanceKm: calculateDistanceKm(coords, { latitude: match.latitude, longitude: match.longitude }),
          };
        })
        .filter((match) => match.distanceKm === null || match.distanceKm <= defaultRadiusKm);
    }

    items.sort((a, b) => {
      if (matchesConfig.showGeoFilter && coords && typeof a.distanceKm === 'number' && typeof b.distanceKm === 'number') {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'price_asc') return a.pricePerPlayer - b.pricePerPlayer;
      if (sortBy === 'price_desc') return b.pricePerPlayer - a.pricePerPlayer;
      if (sortBy === 'slots') return b.availableSlots - a.availableSlots;
      return a.startTime - b.startTime;
    });

    return items;
  }, [addressFormat, coords, defaultRadiusKm, districtCode, districtList, matches, matchesConfig.showGeoFilter, matchesConfig.showLocationFilters, provinceCode, provinceList, sortBy, twoLevelData, wardCode, wardList]);

  const totalPages = Math.max(1, Math.ceil(visibleMatches.length / postsPerPage));
  const safePage = Math.min(urlPage, totalPages);
  const paginatedMatches = matchesConfig.paginationType === 'infiniteScroll'
    ? visibleMatches.slice(0, visibleLimit)
    : visibleMatches.slice((safePage - 1) * postsPerPage, safePage * postsPerPage);

  const handlePageChange = useCallback((page: number) => {
    const nextPage = Math.max(1, Math.min(page, totalPages));
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage === 1) {
      params.delete('page');
    } else {
      params.set('page', String(nextPage));
    }
    const nextQuery = params.toString();
    router.push(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }, [pathname, router, searchParams, totalPages]);

  useEffect(() => {
    if (matches !== undefined && matchesConfig.paginationType === 'pagination' && urlPage > totalPages) {
      handlePageChange(totalPages);
    }
  }, [handlePageChange, matches, matchesConfig.paginationType, totalPages, urlPage]);

  const filterKey = `${effectiveSearch}|${effectiveLevel}|${provinceCode}|${districtCode}|${wardCode}|${coords ? 'geo' : ''}|${sortBy}|${postsPerPage}`;
  const previousFilterKeyRef = useRef(filterKey);

  useEffect(() => {
    const hasChanged = previousFilterKeyRef.current !== filterKey;
    if (!hasChanged) return;
    previousFilterKeyRef.current = filterKey;
    setVisibleLimit(postsPerPage);
    if (matchesConfig.paginationType === 'pagination' && urlPage !== 1) {
      handlePageChange(1);
    }
  }, [filterKey, handlePageChange, matchesConfig.paginationType, postsPerPage, urlPage]);

  const { ref: loadMoreRef, inView } = useInView({ threshold: 0.1, rootMargin: '120px' });
  const canLoadMore = matchesConfig.paginationType === 'infiniteScroll' && visibleLimit < visibleMatches.length;

  useEffect(() => {
    if (!inView || !canLoadMore) return;
    setVisibleLimit((current) => Math.min(current + postsPerPage, visibleMatches.length));
  }, [canLoadMore, inView, postsPerPage, visibleMatches.length]);

  const requestLocation = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Trình duyệt không hỗ trợ định vị. Hãy lọc theo khu vực.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setGeoMessage(`Đang định vị thành công! Lọc kèo trong bán kính ${defaultRadiusKm}km.`);
      },
      () => setGeoMessage('Không thể lấy vị trí của bạn. Vui lòng bật GPS và thử lại.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const clearFilters = useCallback(() => {
    setSearch('');
    setLevel('');
    setProvinceCode('');
    setDistrictCode('');
    setWardCode('');
    setCoords(null);
    setGeoMessage('');
    setSortBy('soonest');
  }, []);

  const hasActiveFilters = Boolean(
    (matchesConfig.showSearch && search.trim()) ||
    (matchesConfig.showLevelFilter && level) ||
    (matchesConfig.showLocationFilters && (provinceCode || districtCode || wardCode)) ||
    (matchesConfig.showGeoFilter && coords) ||
    sortBy !== 'soonest'
  );
  const hasStructuredFilters = matchesConfig.showLocationFilters || matchesConfig.showLevelFilter || matchesConfig.showGeoFilter;

  const renderFilterControls = (mode: 'toolbar' | 'panel') => {
    const isPanel = mode === 'panel';
    return (
      <div className={isPanel ? 'space-y-3' : 'flex flex-wrap items-center gap-2'}>
        {matchesConfig.showLocationFilters && (
          <>
            <div className={isPanel ? 'w-full' : 'w-[170px]'}>
              <SearchableSelect
                value={provinceCode}
                onChange={handleProvinceChange}
                options={[{ code: '', name: 'Tất cả tỉnh/thành' }, ...provinceList]}
                placeholder="Tỉnh/Thành"
                brandColor={brandColor}
              />
            </div>

            {addressFormat === '3-level' && (
              <div className={isPanel ? 'w-full' : 'w-[170px]'}>
                <SearchableSelect
                  value={districtCode}
                  onChange={handleDistrictChange}
                  options={[{ code: '', name: 'Tất cả quận/huyện' }, ...availableDistricts]}
                  placeholder="Quận/Huyện"
                  disabled={!provinceCode}
                  brandColor={brandColor}
                />
              </div>
            )}

            <div className={isPanel ? 'w-full' : 'w-[170px]'}>
              <SearchableSelect
                value={wardCode}
                onChange={setWardCode}
                options={[{ code: '', name: 'Tất cả phường/xã' }, ...availableWards]}
                placeholder="Phường/Xã"
                disabled={addressFormat === '3-level' ? !districtCode : !provinceCode}
                brandColor={brandColor}
              />
            </div>
          </>
        )}

        {matchesConfig.showLevelFilter && (
          <div className={isPanel ? 'w-full' : 'w-[150px]'}>
            <SearchableSelect
              value={level}
              onChange={(value) => setLevel(value as '' | MatchLevel)}
              options={[{ code: '', name: 'Tất cả trình độ' }, ...LEVEL_OPTIONS]}
              placeholder="Trình độ"
              brandColor={brandColor}
            />
          </div>
        )}

        {matchesConfig.showGeoFilter && (
          <button
            type="button"
            onClick={requestLocation}
            className={`${isPanel ? 'w-full' : ''} h-10 inline-flex items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors`}
            style={{ color: brandColor, borderColor: `${brandColor}25`, backgroundColor: `${brandColor}08` }}
          >
            <LocateFixed size={16} />
            Định vị gần tôi
          </button>
        )}

        {geoMessage && isPanel && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{geoMessage}</p>
        )}
      </div>
    );
  };

  const paginationNode = matchesConfig.paginationType === 'pagination' && totalPages > 1 ? (
    <div className="mt-8 flex justify-center">
      <nav className="flex items-center gap-1.5" aria-label="Phân trang ghép kèo">
        <button
          onClick={() => handlePageChange(safePage - 1)}
          disabled={safePage === 1}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
          aria-label="Trang trước"
        >
          <ChevronDown className="h-4 w-4 rotate-90" />
        </button>

        {generatePaginationItems(safePage, totalPages).map((item, index) => item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="flex h-8 w-8 items-center justify-center text-slate-400">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => handlePageChange(item)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-sm font-semibold transition ${item !== safePage ? 'border-slate-200 bg-white text-slate-600 dark:border-zinc-800 dark:bg-[#1c1c1e] dark:text-[#f5f5f7]' : ''}`}
            style={item === safePage ? { backgroundColor: brandColor, borderColor: brandColor, color: '#fff' } : undefined}
          >
            {item}
          </button>
        ))}

        <button
          onClick={() => handlePageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
          aria-label="Trang sau"
        >
          <ChevronDown className="h-4 w-4 -rotate-90" />
        </button>
      </nav>
    </div>
  ) : null;

  const infiniteScrollTriggerNode = matchesConfig.paginationType === 'infiniteScroll' ? (
    <div ref={loadMoreRef} className="mt-6 py-8 text-center">
      {canLoadMore ? (
        <div className="flex justify-center gap-1">
          <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: brandColor }} />
          <span className="h-2 w-2 rounded-full animate-pulse bg-slate-300" />
          <span className="h-2 w-2 rounded-full animate-pulse bg-slate-200" />
        </div>
      ) : visibleMatches.length > 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Đã hiển thị tất cả {visibleMatches.length} kèo</p>
      ) : null}
    </div>
  ) : null;

  if (moduleData === undefined || settingsData === undefined) {
    return <MatchesLoadingState />;
  }

  if (!moduleData?.enabled) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Tính năng Ghép kèo đang tạm đóng</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Hệ thống đang bảo trì hoặc tắt module ghép kèo. Vui lòng liên hệ ban quản trị để biết thêm chi tiết.
        </p>
        <Link href="/" className="mt-6 inline-flex items-center justify-center px-6 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50 transition-colors">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-8">
        <div
          className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80"
          style={{ borderColor: `${brandColor}24` }}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: brandColor }}>
                Ghép kèo cầu lông
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-slate-50 md:text-3xl">
                Tìm kèo phù hợp hôm nay
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
                Lọc theo khu vực, trình độ và thời gian để tham gia nhanh.
              </p>
            </div>

            <Link
              href="/matches/create"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ backgroundColor: brandColor, boxShadow: `0 8px 18px -10px ${brandColor}` }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <Plus className="w-4 h-4" />
              </span>
              Tạo kèo
            </Link>
          </div>
        </div>
      </section>

      {geoMessage && matchesConfig.showGeoFilter && matchesConfig.layoutStyle !== 'sidebar' && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: brandColor }} />
          <span>{geoMessage}</span>
        </div>
      )}

      <SharedListLayout
        items={paginatedMatches}
        totalCount={visibleMatches.length}
        isLoading={matches === undefined}
        unit="kèo"
        layoutStyle={matchesConfig.layoutStyle}
        gridColumns={matchesConfig.gridColumns}
        cornerRadius={matchesConfig.cornerRadius}
        showSearch={matchesConfig.showSearch}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm sân đấu, tên kèo, khu vực..."
        sortBy={sortBy}
        onSortChange={(value) => setSortBy(value as MatchSortOption)}
        sortOptions={SORT_OPTIONS}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        renderItem={(match) => <MatchCard key={match._id} match={match} config={matchesConfig} brandColor={brandColor} />}
        renderSkeleton={() => <MatchesSkeleton config={matchesConfig} />}
        emptyMessage="Chưa có kèo phù hợp. Hãy thử thay đổi trình độ, khu vực tìm kiếm hoặc tạo ngay một kèo mới."
        renderToolbarFilters={matchesConfig.layoutStyle === 'sidebar' || !hasStructuredFilters ? undefined : () => renderFilterControls('toolbar')}
        renderSidebarFilters={hasStructuredFilters ? () => renderFilterControls('panel') : undefined}
        renderMobileFilters={hasStructuredFilters ? () => renderFilterControls('panel') : undefined}
        paginationNode={paginationNode}
        infiniteScrollTriggerNode={infiniteScrollTriggerNode}
        headerTitle="Danh sách kèo đấu"
        headerDescription="Lọc theo khu vực, trình độ, thời gian và chi phí để tìm nhóm phù hợp."
        brandColor={brandColor}
        isDark={isDark}
      />
    </div>
  );
}
