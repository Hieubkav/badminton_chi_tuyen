'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { Clock, LocateFixed, MapPin, Plus, Search, Users } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { calculateDistanceKm, type Coordinates } from '@/lib/matches/geo';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';

const formatTimeRange = (start: number, end: number) => {
  const day = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' }).format(new Date(start));
  const startTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(start));
  const endTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(end));
  return `${day} | ${startTime} - ${endTime}`;
};

export default function MatchesPage() {
  const moduleData = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: 'matches' });
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<'' | MatchLevel>('');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [geoMessage, setGeoMessage] = useState('');

  // Dynamic address configurations
  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

  const [provinceList, setProvinceList] = useState<{ code: string; name: string }[]>([]);
  const [districtList, setDistrictList] = useState<{ code: string; name: string; parentCode: string }[]>([]);
  
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');

  useEffect(() => {
    let cancelled = false;
    const loadAddressData = async () => {
      try {
        if (addressFormat === '2-level') {
          const response = await fetch('/data/address-2-level.json');
          const data = await response.json() as { name: string; code: number }[];
          if (cancelled) return;
          setProvinceList(data.map((p) => ({ code: String(p.code), name: p.name })));
          setDistrictList([]);
        } else {
          const [provincesRes, districtsRes] = await Promise.all([
            fetch('/data/address-provinces.json'),
            fetch('/data/address-districts.json'),
          ]);

          const provinces = await provincesRes.json() as { id: string; name: string }[];
          const districtsRaw = await districtsRes.json() as Record<string, { code: string; name: string; parent_code: string }>;

          if (cancelled) return;
          setProvinceList(provinces.map((p) => ({ code: p.id.padStart(2, '0'), name: p.name })));
          setDistrictList(Object.values(districtsRaw).map((d) => ({
            code: d.code,
            name: d.name,
            parentCode: d.parent_code,
          })));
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

  const availableDistricts = useMemo(() => {
    if (addressFormat !== '3-level') return [];
    return districtList.filter((d) => d.parentCode === provinceCode);
  }, [provinceCode, districtList, addressFormat]);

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
    const items = matches ?? [];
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
  }, [coords, defaultRadiusKm, matches]);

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
        setGeoMessage(`Đang lọc kèo trong bán kính ${defaultRadiusKm}km.`);
      },
      () => setGeoMessage('Bạn đã từ chối định vị. Hãy dùng bộ lọc khu vực.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (moduleData === undefined || settingsData === undefined) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500">Đang tải...</div>;
  }

  if (!moduleData?.enabled) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Ghép kèo đang tắt</h1>
        <p className="mt-2 text-slate-500">Vui lòng quay lại sau.</p>
      </div>
    );
  }

  return (
    <div className="relative max-w-3xl mx-auto px-4 py-8 pb-24">
      <div className="mb-6">
        <div className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Badminton Matching
        </div>
        <h1 className="mt-3 text-3xl font-bold text-slate-950">Săn kèo cầu lông hôm nay</h1>
        <p className="mt-2 text-slate-500">Tìm nhóm gần bạn, đúng trình độ và còn chỗ trống.</p>
      </div>

      <div className="sticky top-0 z-10 -mx-4 mb-5 border-y border-slate-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="grid gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sân, tiêu đề, khu vực..."
              className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className={`grid gap-2 ${addressFormat === '3-level' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <select value={provinceCode} onChange={(e) => { setProvinceCode(e.target.value); setDistrictCode(''); }} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <option value="">Chọn Tỉnh/Thành</option>
              {provinceList.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
            {addressFormat === '3-level' && (
              <select value={districtCode} onChange={(e) => setDistrictCode(e.target.value)} disabled={!provinceCode} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:opacity-50">
                <option value="">Chọn Quận/Huyện</option>
                {availableDistricts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            )}
            <select value={level} onChange={(e) => setLevel(e.target.value as '' | MatchLevel)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <option value="">Trình độ</option>
              {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <button type="button" onClick={requestLocation} className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            <LocateFixed size={16} />
            Lọc kèo gần tôi
          </button>
          {geoMessage && <div className="text-xs text-slate-500">{geoMessage}</div>}
        </div>
      </div>

      <div className="space-y-3">
        {matches === undefined && <div className="rounded-2xl border border-slate-200 p-6 text-center text-slate-500">Đang tải danh sách kèo...</div>}
        {matches !== undefined && visibleMatches.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <div className="font-semibold text-slate-900">Chưa có kèo phù hợp</div>
            <p className="mt-1 text-sm text-slate-500">Thử đổi bộ lọc hoặc tạo kèo mới.</p>
          </div>
        )}
        {visibleMatches.map((match) => (
          <Link key={match._id} href={`/matches/${match._id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-950">{match.title}</h2>
                <div className="mt-2 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin size={15} /> {match.locationName}, {match.district}
                </div>
                <div className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                  <Clock size={15} /> {formatTimeRange(match.startTime, match.endTime)}
                </div>
              </div>
              <div className={`rounded-full px-3 py-1 text-xs font-semibold ${match.status === 'full' ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700'}`}>
                {match.availableSlots > 0 ? `Còn ${match.availableSlots}/${match.maxPlayers}` : 'Đã full'}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{MATCH_LEVEL_LABELS[match.levelRequired]}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{match.pricePerPlayer.toLocaleString('vi-VN')}đ/người</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                <Users size={13} /> {match.approvedCount} đã tham gia
              </span>
              {'distanceKm' in match && typeof match.distanceKm === 'number' && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">{match.distanceKm.toFixed(1)}km</span>
              )}
            </div>
          </Link>
        ))}
      </div>

      <Link href="/matches/create" className="fixed bottom-6 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-600/30 transition hover:bg-emerald-500" aria-label="Tạo kèo mới">
        <Plus size={26} />
      </Link>
    </div>
  );
}
