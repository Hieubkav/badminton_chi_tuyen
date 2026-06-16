'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { 
  Clock, 
  LocateFixed, 
  MapPin, 
  Plus, 
  Search, 
  Star, 
  Activity, 
  AlertTriangle
} from 'lucide-react';
import { RacketIcon } from '@/components/icons/RacketIcon';
import { api } from '@/convex/_generated/api';
import { calculateDistanceKm, type Coordinates } from '@/lib/matches/geo';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';
import { useBrandColor } from '@/components/site/hooks';
import { useMatchesConfig } from '@/lib/experiences';

const formatTimeRange = (start: number, end: number) => {
  const day = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' }).format(new Date(start));
  const startTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(start));
  const endTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(end));
  return `${day} | ${startTime} - ${endTime}`;
};

export default function MatchesPage() {
  const moduleData = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: 'matches' });
  const brandColor = useBrandColor();
  const matchesConfig = useMatchesConfig();

  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<'' | MatchLevel>('');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geoMessage, setGeoMessage] = useState('');

  // Dynamic address configurations
  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

  interface TwoLevelProvince {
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
  }

  interface AddressItem {
    code: string;
    name: string;
    parentCode?: string;
  }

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
          setProvinceList(data.map((p) => ({ code: String(p.code), name: p.name })));
          setDistrictList([]);
          setWardList([]);
        } else {
          const [provincesRes, districtsRes, wardsRes] = await Promise.all([
            fetch('/data/address-provinces.json'),
            fetch('/data/address-districts.json'),
            fetch('/data/address-wards.json'),
          ]);

          const provinces = await provincesRes.json() as { id: string; name: string }[];
          const districtsRaw = await districtsRes.json() as Record<string, { code: string; name: string; parent_code: string }>;
          const wardsRaw = await wardsRes.json() as Record<string, { code: string; name: string; parent_code: string }>;

          if (cancelled) return;
          setProvinceList(provinces.map((p) => ({ code: p.id.padStart(2, '0'), name: p.name })));
          setDistrictList(Object.values(districtsRaw).map((d) => ({
            code: d.code,
            name: d.name,
            parentCode: d.parent_code,
          })));
          setWardList(Object.values(wardsRaw).map((w) => ({
            code: w.code,
            name: w.name,
            parentCode: w.parent_code,
          })));
          setTwoLevelData([]);
        }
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

  const handleWardChange = (code: string) => {
    setWardCode(code);
  };

  const availableDistricts = useMemo(() => {
    if (addressFormat !== '3-level') return [];
    return districtList.filter((d) => d.parentCode === provinceCode);
  }, [provinceCode, districtList, addressFormat]);

  const availableWards = useMemo(() => {
    if (addressFormat === '2-level') {
      const activeProv = twoLevelData.find((p) => String(p.code) === provinceCode);
      return activeProv?.wards.map((w: any) => ({ code: String(w.code), name: w.name })) ?? [];
    }
    return wardList.filter((w) => w.parentCode === districtCode);
  }, [provinceCode, districtCode, wardList, twoLevelData, addressFormat]);

  const resolvedDistrict = useMemo(() => {
    if (addressFormat === '2-level') {
      return provinceCode ? (provinceList.find(p => p.code === provinceCode)?.name || '') : '';
    } else {
      return districtCode ? (districtList.find(d => d.code === districtCode)?.name || '') : '';
    }
  }, [addressFormat, provinceCode, districtCode, provinceList, districtList]);

  const matchesPerPage = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'matchesPerPage')?.value;
    return typeof value === 'number' ? value : 20;
  }, [settingsData]);
  
  const defaultRadiusKm = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'defaultRadiusKm')?.value;
    return typeof value === 'number' ? value : 5;
  }, [settingsData]);

  const matches = useQuery(api.matches.listPublic, {
    district: resolvedDistrict || undefined,
    levelRequired: level || undefined,
    limit: matchesPerPage,
    search: search.trim() || undefined,
  });

  const visibleMatches = useMemo(() => {
    let items = matches ?? [];

    if (provinceCode) {
      const selectedProvName = provinceList.find(p => p.code === provinceCode)?.name;
      items = items.filter(match => 
        match.provinceCode === provinceCode || 
        (match.provinceName && match.provinceName === selectedProvName)
      );
    }

    if (addressFormat === '3-level' && districtCode) {
      const selectedDistName = districtList.find(d => d.code === districtCode)?.name;
      items = items.filter(match => 
        match.districtCode === districtCode || 
        (match.districtName && match.districtName === selectedDistName)
      );
    }

    if (wardCode) {
      let selectedWardName = '';
      if (addressFormat === '2-level') {
        const activeProv = twoLevelData.find((p) => String(p.code) === provinceCode);
        selectedWardName = activeProv?.wards.find((w: any) => String(w.code) === String(wardCode))?.name ?? '';
      } else {
        selectedWardName = wardList.find((w) => w.code === wardCode)?.name ?? '';
      }
      items = items.filter(match => 
        match.wardCode === wardCode || 
        (match.wardName && match.wardName === selectedWardName)
      );
    }

    if (!coords) {
      return items;
    }
    return items
      .map((match) => {
        if (typeof match.latitude !== 'number' || typeof match.longitude !== 'number') {
          return { ...match, distanceKm: null };
        }
        return {
          ...match,
          distanceKm: calculateDistanceKm(coords, { latitude: match.latitude, longitude: match.longitude }),
        };
      })
      .filter((match) => match.distanceKm === null || match.distanceKm <= defaultRadiusKm)
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [coords, defaultRadiusKm, matches, provinceCode, districtCode, wardCode, addressFormat, provinceList, districtList, wardList, twoLevelData]);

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

  if (moduleData === undefined || settingsData === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" style={{ borderColor: `${brandColor} transparent ${brandColor} transparent` }} />
          <span className="text-sm font-medium">Đang tải danh sách kèo đấu...</span>
        </div>
      </div>
    );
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
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-6 md:p-10 shadow-xl shadow-slate-900/10">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_0%,#1e293b_100%)] opacity-95" />
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl" style={{ backgroundColor: `${brandColor}15` }} />
        
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div 
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400"
              style={{ color: brandColor }}
            >
              <Activity className="w-3.5 h-3.5" />
              Giao lưu cầu lông
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Săn kèo cầu lông hôm nay</h1>
            <p className="text-slate-300 text-sm md:text-base">
              Tìm các nhóm đấu gần bạn, ghép cặp nhanh chóng, đúng trình độ và tự do giao lưu thỏa đam mê.
            </p>
          </div>
          
          <div className="flex-shrink-0">
            <Link 
              href="/matches/create" 
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-white font-bold text-sm md:text-base transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
              style={{ backgroundColor: brandColor, boxShadow: `0 8px 20px -6px ${brandColor}` }}
            >
              <Plus className="w-5 h-5" />
              Tạo kèo giao lưu mới
            </Link>
          </div>
        </div>
      </div>

      {/* Filter and Search Panel */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="relative lg:col-span-3">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sân đấu, tên kèo, khu vực..."
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 pl-11 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:text-slate-100"
            />
          </div>
          
          <div className={`lg:col-span-6 grid gap-2 ${
            addressFormat === '3-level' 
              ? 'grid-cols-2 sm:grid-cols-4' 
              : 'grid-cols-1 sm:grid-cols-3'
          }`}>
            <select 
              value={provinceCode} 
              onChange={(e) => handleProvinceChange(e.target.value)} 
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 px-3 text-sm outline-none focus:border-emerald-500 dark:text-slate-300"
            >
              <option value="">Tỉnh/Thành</option>
              {provinceList.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
            
            {addressFormat === '3-level' && (
              <select 
                value={districtCode} 
                onChange={(e) => handleDistrictChange(e.target.value)} 
                disabled={!provinceCode} 
                className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 px-3 text-sm outline-none focus:border-emerald-500 disabled:opacity-50 dark:text-slate-300"
              >
                <option value="">Quận/Huyện</option>
                {availableDistricts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            )}

            <select 
              value={wardCode} 
              onChange={(e) => handleWardChange(e.target.value)} 
              disabled={addressFormat === '3-level' ? !districtCode : !provinceCode} 
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 px-3 text-sm outline-none focus:border-emerald-500 disabled:opacity-50 dark:text-slate-300"
            >
              <option value="">Phường/Xã</option>
              {availableWards.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>

            <select 
              value={level} 
              onChange={(e) => setLevel(e.target.value as '' | MatchLevel)} 
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 px-3 text-sm outline-none focus:border-emerald-500 dark:text-slate-300"
            >
              <option value="">Trình độ</option>
              {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <button 
              type="button" 
              onClick={requestLocation} 
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-100 dark:border-emerald-950 bg-emerald-50/50 dark:bg-emerald-950/20 px-4 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
              style={{ color: brandColor, borderColor: `${brandColor}25`, backgroundColor: `${brandColor}08` }}
            >
              <LocateFixed size={18} />
              Định vị gần tôi
            </button>
          </div>
        </div>

        {geoMessage && (
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 px-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" style={{ backgroundColor: brandColor }} />
            <span>{geoMessage}</span>
          </div>
        )}
      </div>

      {/* Matches Grid */}
      <div className="space-y-6">
        {matches === undefined ? (
          <div className={`grid gap-6 ${matchesConfig.gridColumns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div 
                key={i} 
                className={`bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm p-6 space-y-4 animate-pulse h-52 ${matchesConfig.cornerRadius === 'none' ? 'rounded-none' : matchesConfig.cornerRadius === 'sm' ? 'rounded-md' : 'rounded-2xl'}`}
              />
            ))}
          </div>
        ) : visibleMatches.length === 0 ? (
          <div className={`text-center py-20 bg-white dark:bg-slate-800 border border-dashed border-slate-200 dark:border-slate-700 ${matchesConfig.cornerRadius === 'none' ? 'rounded-none' : matchesConfig.cornerRadius === 'sm' ? 'rounded-md' : 'rounded-3xl'}`}>
            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <RacketIcon size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-950 dark:text-slate-100">Chưa có kèo phù hợp</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Hãy thử thay đổi trình độ, khu vực tìm kiếm hoặc tạo ngay một kèo đấu mới để kết nối với mọi người.
            </p>
            <Link 
              href="/matches/create" 
              className={`mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold shadow-sm transition-all hover:opacity-90 ${matchesConfig.cornerRadius === 'none' ? 'rounded-none' : matchesConfig.cornerRadius === 'sm' ? 'rounded-md' : 'rounded-xl'}`}
              style={{ backgroundColor: brandColor }}
            >
              <Plus className="w-4 h-4" />
              Tạo kèo ngay
            </Link>
          </div>
        ) : (
          <div className={`grid gap-6 ${matchesConfig.gridColumns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {visibleMatches.map((match) => {
              const totalSlots = match.maxPlayers;
              const leftSlots = match.availableSlots;
              const isFull = leftSlots <= 0 || match.status === 'full';

              // Generate mock host ratings for premium UI look
              const hash = match.hostId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
              const mockRating = (4.5 + (hash % 6) * 0.1).toFixed(1);
              const mockReviews = 5 + (hash % 30);

              return (
                <div 
                  key={match._id} 
                  className={`bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden ${matchesConfig.cornerRadius === 'none' ? 'rounded-none' : matchesConfig.cornerRadius === 'sm' ? 'rounded-md' : 'rounded-2xl'}`}
                >
                  <div className="p-6 pb-4">
                    {/* Level and Category Badges */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span 
                          className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
                          style={{ backgroundColor: `${brandColor}12`, color: brandColor }}
                        >
                          Cầu lông
                        </span>
                        {matchesConfig.showLevel && (
                          <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400">
                            {MATCH_LEVEL_LABELS[match.levelRequired]}
                          </span>
                        )}
                      </div>
                      
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isFull 
                          ? 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400' 
                          : 'bg-emerald-100/60 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400'
                      }`}>
                        {isFull ? 'Đã đủ' : `Còn ${leftSlots}/${totalSlots} chỗ`}
                      </span>
                    </div>

                    {/* Match Title */}
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base md:text-lg hover:text-emerald-600 transition-colors line-clamp-2 min-h-[48px]">
                      <Link href={`/matches/${match._id}`}>
                        {match.title}
                      </Link>
                    </h3>

                    {/* Meta info (Address & Time) */}
                    <div className="mt-4 space-y-2.5 text-xs md:text-sm text-slate-500 dark:text-slate-400">
                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <span>{formatTimeRange(match.startTime, match.endTime)}</span>
                      </div>
                      {matchesConfig.showDistance && (
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                          <span className="line-clamp-1">{match.address || match.locationName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer section (Host profile + CTA button) */}
                  <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/50 border-t border-slate-50 dark:border-slate-700/80 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300"
                        style={{ backgroundColor: `${brandColor}12`, color: brandColor }}
                      >
                        {match.hostName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{match.hostName}</p>
                        {matchesConfig.showHostRating && (
                          <div className="flex items-center gap-0.5 text-[10px] text-amber-500 font-medium">
                            <Star className="w-3 h-3 fill-current" />
                            <span>{mockRating} ({mockReviews})</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end gap-1">
                      {matchesConfig.showPrice && (
                        <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400" style={{ color: brandColor }}>
                          {match.pricePerPlayer === 0 ? 'Miễn phí' : `${match.pricePerPlayer.toLocaleString('vi-VN')}đ`}
                        </p>
                      )}
                      
                      <Link 
                        href={`/matches/${match._id}`}
                        className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-0.5"
                        style={{ color: brandColor }}
                      >
                        Chi tiết →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
