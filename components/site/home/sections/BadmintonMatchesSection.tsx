'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SectionHeader } from '@/app/admin/home-components/_shared/components/SectionHeader';
import { extractSectionHeaderConfig } from '@/app/admin/home-components/_shared/hooks/useSectionHeaderState';
import { getSectionSpacingClassName } from '@/app/admin/home-components/_shared/types/sectionSpacing';
import type { HomeComponentSectionProps } from '../types';
import { useMatchesConfig } from '@/lib/experiences';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';
import { Calendar, MapPin, Star, Users, ArrowRight, ChevronLeft, ChevronRight, Search, Plus, LocateFixed } from 'lucide-react';
import { calculateDistanceKm, type Coordinates } from '@/lib/matches/geo';

import { RacketIcon } from '@/components/icons/RacketIcon';
import useEmblaCarousel from 'embla-carousel-react';
import { getMatchesColorTokens } from '@/app/admin/home-components/badminton-matches/_lib/colors';
import { SearchableSelect } from '@/components/matches/SearchableSelect';
import { MatchCountdown } from '@/components/matches/MatchCountdown';


type TwoLevelProvince = {
  code: number;
  name: string;
  wards: { code: number; name: string }[];
};

type AddressItem = {
  code: string;
  name: string;
  parentCode?: string;
};

type MatchLevelFilter = '' | MatchLevel;

const LEVEL_OPTIONS: { code: MatchLevelFilter; name: string }[] = [
  { code: '', name: 'Trình độ' },
  ...Object.entries(MATCH_LEVEL_LABELS).map(([code, name]) => ({ code: code as MatchLevel, name })),
];

export function BadmintonMatchesSection({ config, brandColor, secondary, mode, title, isDark = false }: HomeComponentSectionProps & { isDark?: boolean }) {
  const sectionConfig = config as any;
  const matchesModule = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: 'matches' });
  const matchesConfig = useMatchesConfig();
  
  const matchesLimit = sectionConfig.itemCount ?? 3;
  const layoutStyle = sectionConfig.layoutStyle ?? 'grid';
  const desktopColumns = (sectionConfig.desktopColumns === 3 || sectionConfig.desktopColumns === 4) ? sectionConfig.desktopColumns : 3;
  const showSearch = sectionConfig.showSearch !== false;
  const showLocationFilters = sectionConfig.showLocationFilters !== false;
  const showLevelFilter = sectionConfig.showLevelFilter !== false;
  const [searchQuery, setSearchQuery] = useState('');
  const [level, setLevel] = useState<MatchLevelFilter>('');
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [provinceList, setProvinceList] = useState<AddressItem[]>([]);
  const [districtList, setDistrictList] = useState<AddressItem[]>([]);
  const [wardList, setWardList] = useState<AddressItem[]>([]);
  const [twoLevelData, setTwoLevelData] = useState<TwoLevelProvince[]>([]);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geoMessage, setGeoMessage] = useState('');


  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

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
    if (!showLocationFilters) return '';
    if (addressFormat === '2-level') {
      return provinceCode ? provinceList.find((province) => province.code === provinceCode)?.name ?? '' : '';
    }
    return districtCode ? districtList.find((district) => district.code === districtCode)?.name ?? '' : '';
  }, [addressFormat, districtCode, districtList, provinceCode, provinceList, showLocationFilters]);

  const effectiveSearch = showSearch ? searchQuery.trim() : '';
  const effectiveLevel = showLevelFilter ? level : '';
  const matchesData = useQuery(api.matches.listPublic, {
    district: resolvedDistrict || undefined,
    levelRequired: effectiveLevel || undefined,
    limit: showSearch || showLocationFilters || showLevelFilter ? 100 : matchesLimit,
    search: effectiveSearch || undefined,
  });

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true,
  });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;
    const updateScrollState = () => {
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
    };
    updateScrollState();
    emblaApi.on('select', updateScrollState);
    emblaApi.on('reInit', updateScrollState);
    return () => {
      emblaApi.off('select', updateScrollState);
      emblaApi.off('reInit', updateScrollState);
    };
  }, [emblaApi, matchesData]);

  const defaultRadiusKm = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'defaultRadiusKm')?.value;
    return typeof value === 'number' ? value : 5;
  }, [settingsData]);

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
        setGeoMessage(`Định vị thành công! Bán kính ${defaultRadiusKm}km.`);
      },
      () => setGeoMessage('Không thể lấy vị trí. Vui lòng bật GPS và thử lại.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    level ||
    provinceCode ||
    districtCode ||
    wardCode ||
    coords
  );

  const clearFilters = () => {
    setSearchQuery('');
    setLevel('');
    setProvinceCode('');
    setDistrictCode('');
    setWardCode('');
    setCoords(null);
    setGeoMessage('');
  };


  useEffect(() => {
    let cancelled = false;


    const loadAddressData = async () => {
      if (!showLocationFilters) return;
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
  }, [addressFormat, showLocationFilters]);

  const tokens = useMemo(
    () => getMatchesColorTokens({ primary: brandColor, secondary: secondary || '', mode: mode as any, isDark }),
    [brandColor, secondary, mode, isDark]
  );

  const headerConfig = extractSectionHeaderConfig(sectionConfig);
  const spacingValue = sectionConfig.noVerticalMargin ? 'none' : (sectionConfig.spacing || 'md');
  const sectionSpacingClassName = getSectionSpacingClassName(spacingValue);

  const getLevelLabel = (level?: string) => {
    return MATCH_LEVEL_LABELS[level as MatchLevel] ?? MATCH_LEVEL_LABELS.all;
  };

  const formatTime = (timeMs: number) => {
    const date = new Date(timeMs);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${hours}:${minutes} · ${day}/${month}`;
  };

  const handleProvinceChange = (code: string) => {
    setProvinceCode(code);
    setDistrictCode('');
    setWardCode('');
  };

  const handleDistrictChange = (code: string) => {
    setDistrictCode(code);
    setWardCode('');
  };

  const displayMatches = useMemo(() => {
    let items = (matchesData ?? []).slice();

    if (showLocationFilters && provinceCode) {
      const selectedProvinceName = provinceList.find((province) => province.code === provinceCode)?.name;
      items = items.filter((match: any) =>
        match.provinceCode === provinceCode ||
        (match.provinceName && match.provinceName === selectedProvinceName)
      );
    }

    if (showLocationFilters && addressFormat === '3-level' && districtCode) {
      const selectedDistrictName = districtList.find((district) => district.code === districtCode)?.name;
      items = items.filter((match: any) =>
        match.districtCode === districtCode ||
        (match.districtName && match.districtName === selectedDistrictName)
      );
    }

    if (showLocationFilters && wardCode) {
      const selectedWardName = addressFormat === '2-level'
        ? twoLevelData.find((province) => String(province.code) === provinceCode)?.wards.find((ward) => String(ward.code) === wardCode)?.name ?? ''
        : wardList.find((ward) => ward.code === wardCode)?.name ?? '';
      items = items.filter((match: any) =>
        match.wardCode === wardCode ||
        (match.wardName && match.wardName === selectedWardName)
      );
    }

    // Lọc theo khoảng cách GPS nếu có coords
    if (coords) {
      items = items
        .map((match: any) => {
          if (typeof match.latitude !== 'number' || typeof match.longitude !== 'number') {
            return { ...match, distanceKm: null };
          }
          return {
            ...match,
            distanceKm: calculateDistanceKm(coords, { latitude: match.latitude, longitude: match.longitude }),
          };
        })
        .filter((match: any) => match.distanceKm === null || match.distanceKm <= defaultRadiusKm);

      // Sắp xếp theo khoảng cách gần nhất
      items.sort((a: any, b: any) => {
        if (typeof a.distanceKm === 'number' && typeof b.distanceKm === 'number') {
          return a.distanceKm - b.distanceKm;
        }
        return 0;
      });
    }

    return items.slice(0, matchesLimit);
  }, [addressFormat, districtCode, districtList, matchesData, matchesLimit, provinceCode, provinceList, showLocationFilters, twoLevelData, wardCode, wardList, coords, defaultRadiusKm]);


  const hasFilterBar = showSearch || showLocationFilters || showLevelFilter;

  if (matchesModule === undefined) return null;
  if (!matchesModule || !matchesModule.enabled) return null;

  const renderMatchCard = (match: any, isHorizontal: boolean, isSlider = false) => {
    const totalSlots = match.maxPlayers;
    const leftSlots = match.availableSlots;

    return (
      <div 
        key={match._id}
        className={`rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all duration-300 flex ${
          isHorizontal ? 'flex-row items-center justify-between gap-6' : 'flex-col justify-between'
        } ${isSlider ? 'w-full h-full' : 'w-full'}`}
        style={{ 
          backgroundColor: tokens.cardBg, 
          borderColor: tokens.cardBorder 
        }}
      >
        <div className={isHorizontal ? 'flex-1 min-w-0' : 'w-full'}>
          <div className="flex items-center gap-2 mb-3.5">
            <span 
              className="px-2.5 py-1 text-xs font-semibold rounded-full"
              style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
            >
              Cầu lông
            </span>
            {matchesConfig.showLevel && (
              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400">
                {getLevelLabel(match.levelRequired)}
              </span>
            )}
            <MatchCountdown startTime={match.startTime} endTime={match.endTime} status={match.status} />


          </div>

          <h3 className="font-bold text-base md:text-lg mb-2.5 line-clamp-2 hover:text-emerald-600 transition-colors" style={{ color: tokens.titleText }}>
            <Link href={`/matches`}>
              {match.title}
            </Link>
          </h3>

          <div className="space-y-2.5 text-xs md:text-sm mb-5" style={{ color: tokens.bodyText }}>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              <span>{formatTime(match.startTime)}</span>
            </div>
            {matchesConfig.showDistance && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                <span className="line-clamp-1">{match.address || match.locationName}</span>
              </div>
            )}
            {typeof match.distanceKm === 'number' && (
              <div className="flex items-center gap-2 font-semibold" style={{ color: brandColor }}>
                <LocateFixed className="w-4 h-4 flex-shrink-0" style={{ color: brandColor }} />
                <span>Cách bạn khoảng {match.distanceKm.toFixed(1)}km</span>
              </div>
            )}

          </div>
        </div>

        <div className={`flex justify-between items-center ${isHorizontal ? 'gap-6 shrink-0' : 'border-t pt-4 mt-auto'}`} style={{ borderTopColor: isHorizontal ? 'transparent' : tokens.cardBorder }}>
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs"
              style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
            >
              {match.hostName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: tokens.titleText }}>{match.hostName}</p>
              {matchesConfig.showHostRating && (
                <div className="flex items-center gap-1 text-[10px] text-amber-500 font-semibold">
                  <Star className="w-3 h-3 fill-current" />
                  <span>Uy tín {match.hostLikeCount ?? 0}</span>
                </div>
              )}
            </div>
          </div>

          <div className="text-right">
            {matchesConfig.showPrice && (
              <p className="text-sm font-bold" style={{ color: tokens.priceText }}>
                {match.pricePerPlayer === 0 ? 'Miễn phí' : `${match.pricePerPlayer.toLocaleString('vi-VN')}đ`}
              </p>
            )}
            <p className="text-xs flex items-center gap-1 justify-end mt-0.5" style={{ color: tokens.bodyText }}>
              <Users className="w-3.5 h-3.5" />
              Còn {leftSlots}/{totalSlots} chỗ
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section 
      className={`${sectionSpacingClassName} px-4 md:px-8 transition-colors duration-300`}
      style={{ backgroundColor: tokens.sectionBg }}
    >
      <div className="max-w-7xl tv:max-w-[1600px] mx-auto">
        <SectionHeader
          title={title || 'Ghép kèo Cầu lông'}
          subtitle={headerConfig.subtitle}
          badgeText={headerConfig.badgeText}
          hideHeader={headerConfig.hideHeader}
          showTitle={headerConfig.showTitle}
          showSubtitle={headerConfig.showSubtitle}
          showBadge={headerConfig.showBadge}
          headerAlign={headerConfig.headerAlign}
          titleColorPrimary={headerConfig.titleColorPrimary}
          subtitleAboveTitle={headerConfig.subtitleAboveTitle}
          uppercaseText={headerConfig.uppercaseText}
          brandColor={brandColor}
        />

        {hasFilterBar && (
          <div className="mt-6 rounded-2xl border p-2" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-grow sm:flex-grow-0">
                {showSearch && (
                  <div className="relative w-full flex-none sm:w-[220px]">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Tìm sân, kèo..."
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-slate-400 dark:border-zinc-700 dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
                    />
                  </div>
                )}
                <Link
                  href="/matches/create"
                  className="h-9 inline-flex items-center justify-center gap-1 px-3.5 rounded-lg text-xs font-bold text-white shadow-sm hover:opacity-90 transition-all shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo kèo</span>
                </Link>
                <button
                  type="button"
                  onClick={requestLocation}
                  className="h-9 inline-flex items-center justify-center gap-1 px-3 rounded-lg border text-xs font-bold transition-all shrink-0 hover:bg-slate-50 dark:hover:bg-slate-900"
                  style={{ color: brandColor, borderColor: `${brandColor}25`, backgroundColor: `${brandColor}08` }}
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>Định vị gần tôi</span>
                </button>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-9 inline-flex items-center justify-center gap-1 px-3.5 rounded-lg border text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-[#f5f5f7] dark:hover:bg-slate-900 transition-colors shrink-0"
                    style={{ borderColor: tokens.cardBorder }}
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
              <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
                {showLocationFilters && (
                  <>
                    <div className="w-[150px] flex-none">
                      <SearchableSelect
                        value={provinceCode}
                        onChange={handleProvinceChange}
                        options={[{ code: '', name: 'Tất cả tỉnh' }, ...provinceList]}
                        placeholder="Tỉnh/Thành"
                        brandColor={brandColor}
                      />
                    </div>
                    {addressFormat === '3-level' && (
                      <div className="w-[150px] flex-none">
                        <SearchableSelect
                          value={districtCode}
                          onChange={handleDistrictChange}
                          options={[{ code: '', name: 'Tất cả huyện' }, ...availableDistricts]}
                          placeholder="Quận/Huyện"
                          disabled={!provinceCode}
                          brandColor={brandColor}
                        />
                      </div>
                    )}
                    <div className="w-[150px] flex-none">
                      <SearchableSelect
                        value={wardCode}
                        onChange={setWardCode}
                        options={[{ code: '', name: 'Tất cả xã' }, ...availableWards]}
                        placeholder="Phường/Xã"
                        disabled={addressFormat === '3-level' ? !districtCode : !provinceCode}
                        brandColor={brandColor}
                      />
                    </div>
                  </>
                )}
                {showLevelFilter && (
                  <div className="w-[140px] flex-none">
                    <SearchableSelect
                      value={level}
                      onChange={(value) => setLevel(value as MatchLevelFilter)}
                      options={LEVEL_OPTIONS}
                      placeholder="Trình độ"
                      brandColor={brandColor}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {geoMessage && (
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: brandColor }} />
            <span>{geoMessage}</span>
          </div>
        )}


        {matchesData === undefined ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {[1, 2, 3].slice(0, matchesLimit).map((i) => (
              <div key={i} className="rounded-2xl p-6 border shadow-sm animate-pulse h-48" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }} />
            ))}
          </div>
        ) : displayMatches.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-dashed mt-8" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }}>
            <RacketIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm" style={{ color: tokens.bodyText }}>Hiện chưa có kèo ghép nào đang mở.</p>
            <Link 
              href="/matches/create" 
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90"
              style={{ backgroundColor: tokens.ctaBg, color: tokens.ctaText }}
            >
              Tạo kèo ngay
            </Link>
          </div>
        ) : layoutStyle === 'slider' ? (
          <div className="relative mt-8">
            <div className="overflow-hidden w-full" ref={emblaRef}>
              <div className="flex -ml-6">
                {displayMatches.map((match) => (
                  <div key={match._id} className={`flex-none pl-6 min-w-0 ${desktopColumns === 4 ? 'w-[85%] sm:w-[45%] md:w-1/2 lg:w-1/4' : 'w-[85%] sm:w-[45%] md:w-1/3 lg:w-1/3'}`}>
                    {renderMatchCard(match, false, true)}
                  </div>
                ))}
              </div>
            </div>
            {(canScrollPrev || canScrollNext) && (
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollPrev()}
                  disabled={!canScrollPrev}
                  className="h-8 w-8 rounded-full border flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-900"
                  style={{ 
                    borderColor: tokens.cardBorder, 
                    color: tokens.titleText,
                    backgroundColor: tokens.cardBg 
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => emblaApi?.scrollNext()}
                  disabled={!canScrollNext}
                  className="h-8 w-8 rounded-full border flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-900"
                  style={{ 
                    borderColor: tokens.cardBorder, 
                    color: tokens.titleText,
                    backgroundColor: tokens.cardBg 
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={
            layoutStyle === 'list' 
              ? 'space-y-4 mt-8' 
              : desktopColumns === 4
                ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mt-8'
                : 'grid grid-cols-1 md:grid-cols-3 gap-6 mt-8'
          }>
            {displayMatches.map((match) =>
              renderMatchCard(match, layoutStyle === 'list', false)
            )}
          </div>
        )}

        {sectionConfig.buttonText && (
          <div className="mt-10 text-center">
            <Link 
              href="/matches" 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-semibold text-sm shadow-sm hover:shadow hover:opacity-95 transition-all"
              style={{ backgroundColor: tokens.ctaBg, color: tokens.ctaText }}
            >
              <span>{sectionConfig.buttonText}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
