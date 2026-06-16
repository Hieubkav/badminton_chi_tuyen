'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { ArrowLeft, LocateFixed, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import { useCustomerAuth } from '@/app/(site)/auth/context';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';

const toTimestamp = (value: string) => new Date(value).getTime();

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

export default function CreateMatchPage() {
  const router = useRouter();
  const moduleData = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: 'matches' });
  const { isAuthenticated, isLoading, token } = useCustomerAuth();
  const createMatch = useMutation(api.matches.create);

  const [title, setTitle] = useState('');
  const [locationName, setLocationName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [pricePerPlayer, setPricePerPlayer] = useState(50000);
  const [levelRequired, setLevelRequired] = useState<MatchLevel>('medium');
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  // Dynamic address configuration
  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

  const [provinceList, setProvinceList] = useState<AddressItem[]>([]);
  const [districtList, setDistrictList] = useState<AddressItem[]>([]);
  const [wardList, setWardList] = useState<AddressItem[]>([]);
  const [twoLevelData, setTwoLevelData] = useState<TwoLevelProvince[]>([]);

  const [provinceCode, setProvinceCode] = useState('');
  const [provinceName, setProvinceName] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [districtName, setDistrictName] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [wardName, setWardName] = useState('');
  const [addressDetail, setAddressDetail] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/account/login?redirectTo=${encodeURIComponent('/matches/create')}`);
    }
  }, [isAuthenticated, isLoading, router]);

  // Load administrative data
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
        toast.error('Không thể tải dữ liệu địa chính.');
      }
    };

    void loadAddressData();
    return () => {
      cancelled = true;
    };
  }, [addressFormat]);

  const handleProvinceChange = (code: string) => {
    const name = provinceList.find((p) => p.code === code)?.name ?? '';
    setProvinceCode(code);
    setProvinceName(name);
    setDistrictCode('');
    setDistrictName('');
    setWardCode('');
    setWardName('');
  };

  const handleDistrictChange = (code: string) => {
    const name = districtList.find((d) => d.code === code)?.name ?? '';
    setDistrictCode(code);
    setDistrictName(name);
    setWardCode('');
    setWardName('');
  };

  const handleWardChange = (code: string) => {
    let name = '';
    if (addressFormat === '2-level') {
      const activeProv = twoLevelData.find((p) => String(p.code) === provinceCode);
      name = activeProv?.wards.find((w) => String(w.code) === String(code))?.name ?? '';
    } else {
      name = wardList.find((w) => w.code === code)?.name ?? '';
    }
    setWardCode(code);
    setWardName(name);
  };

  const availableDistricts = useMemo(() => {
    if (addressFormat !== '3-level') return [];
    return districtList.filter((d) => d.parentCode === provinceCode);
  }, [provinceCode, districtList, addressFormat]);

  const availableWards = useMemo(() => {
    if (addressFormat === '2-level') {
      const activeProv = twoLevelData.find((p) => String(p.code) === provinceCode);
      return activeProv?.wards.map((w) => ({ code: String(w.code), name: w.name })) ?? [];
    }
    return wardList.filter((w) => w.parentCode === districtCode);
  }, [provinceCode, districtCode, wardList, twoLevelData, addressFormat]);

  const useCurrentLocation = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Trình duyệt không hỗ trợ định vị.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setGeoMessage('Đã lưu vị trí hiện tại cho kèo.');
      },
      () => setGeoMessage('Không lấy được vị trí. Kèo vẫn có thể đăng bằng cách nhập địa điểm.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) {
      router.push(`/account/login?redirectTo=${encodeURIComponent('/matches/create')}`);
      return;
    }

    const start = toTimestamp(startTime);
    const end = toTimestamp(endTime);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      toast.error('Vui lòng chọn thời gian hợp lệ');
      return;
    }

    if (!provinceCode) {
      toast.error('Vui lòng chọn Tỉnh/Thành phố');
      return;
    }
    if (addressFormat === '3-level' && !districtCode) {
      toast.error('Vui lòng chọn Quận/Huyện');
      return;
    }
    if (!wardCode) {
      toast.error('Vui lòng chọn Phường/Xã');
      return;
    }
    if (!addressDetail.trim()) {
      toast.error('Vui lòng nhập địa chỉ chi tiết (số nhà, tên đường)');
      return;
    }

    const parts = [
      addressDetail.trim(),
      wardName,
      addressFormat === '3-level' ? districtName : null,
      provinceName,
    ].filter(Boolean);
    const finalAddress = parts.join(', ');

    setIsSubmitting(true);
    try {
      const id = await createMatch({
        address: finalAddress,
        district: addressFormat === '3-level' ? districtName : provinceName,
        provinceCode,
        provinceName,
        districtCode: addressFormat === '3-level' ? districtCode : undefined,
        districtName: addressFormat === '3-level' ? districtName : undefined,
        wardCode,
        wardName,
        addressDetail: addressDetail.trim(),
        endTime: end,
        latitude,
        levelRequired,
        locationName,
        longitude,
        maxPlayers,
        pricePerPlayer,
        startTime: start,
        title,
        token,
      });
      toast.success('Đã đăng kèo');
      router.push(`/matches/${id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể đăng kèo');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (moduleData === undefined || settingsData === undefined || isLoading) {
    return <div className="max-w-2xl mx-auto px-4 py-16 text-center text-slate-500">Đang tải...</div>;
  }

  if (!moduleData?.enabled) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Ghép kèo đang tắt</h1>
        <p className="mt-2 text-slate-500">Vui lòng quay lại sau.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <div className="max-w-2xl mx-auto px-4 py-16 text-center text-slate-500">Đang chuyển tới trang đăng nhập...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-12">
      <Link href="/matches" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-700">
        <ArrowLeft size={16} /> Quay lại
      </Link>

      <div className="mt-5">
        <h1 className="text-3xl font-bold text-slate-950">Tạo kèo mới</h1>
        <p className="mt-2 text-slate-500">Điền thông tin ngắn gọn để tìm vãng lai đúng trình độ.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Tiêu đề buổi giao lưu</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Cần tuyển 2 vãng lai giao lưu tối nay" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Trình độ yêu cầu</label>
            <select value={levelRequired} onChange={(e) => setLevelRequired(e.target.value as MatchLevel)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
              {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Tên sân cụ thể</label>
            <input value={locationName} onChange={(e) => setLocationName(e.target.value)} required placeholder="Sân cầu lông K3" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl bg-slate-50 p-4 border border-slate-100">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Địa chỉ sân đấu</div>
          
          <div className={`grid gap-4 ${addressFormat === '3-level' ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-650">Tỉnh/Thành phố</label>
              <select value={provinceCode} onChange={(e) => handleProvinceChange(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
                <option value="">Chọn Tỉnh/Thành</option>
                {provinceList.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </div>

            {addressFormat === '3-level' && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-650">Quận/Huyện</label>
                <select value={districtCode} onChange={(e) => handleDistrictChange(e.target.value)} required disabled={!provinceCode} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:opacity-50">
                  <option value="">Chọn Quận/Huyện</option>
                  {availableDistricts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-655">Phường/Xã</label>
              <select value={wardCode} onChange={(e) => handleWardChange(e.target.value)} required disabled={addressFormat === '3-level' ? !districtCode : !provinceCode} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:opacity-50">
                <option value="">Chọn Phường/Xã</option>
                {availableWards.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-650">Địa chỉ chi tiết (Số nhà, tên đường...)</label>
            <input value={addressDetail} onChange={(e) => setAddressDetail(e.target.value)} required placeholder="Ví dụ: Số 10, Đường số 5" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 bg-white" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Giờ bắt đầu</label>
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 animate-none" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Giờ kết thúc</label>
            <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Số người cần tuyển</label>
            <input type="number" min={1} max={20} value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} required className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Chi phí / người</label>
            <input type="number" min={0} step={1000} value={pricePerPlayer} onChange={(e) => setPricePerPlayer(Number(e.target.value))} required className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
          </div>
        </div>

        <div className="pt-2">
          <button type="button" onClick={useCurrentLocation} className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800">
            <LocateFixed size={14} /> Gán vị trí bản đồ hiện tại của tôi
          </button>
          {geoMessage && <p className="mt-1 text-xs text-slate-500">{geoMessage}</p>}
        </div>

        <button type="submit" disabled={isSubmitting} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50">
          {isSubmitting && <Loader2 size={16} className="animate-spin" />}
          Đăng kèo
        </button>
      </form>
    </div>
  );
}
