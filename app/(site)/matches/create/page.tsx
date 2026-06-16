'use client';

import React, { useEffect, useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { ArrowLeft, LocateFixed, Loader2, ChevronDown, Search, Check } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import { useCustomerAuth } from '@/app/(site)/auth/context';
import { MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';
import { useBrandColor } from '@/components/site/hooks';

const toTimestamp = (value: string) => new Date(value).getTime();

// Format datetime-local min value (YYYY-MM-DDTHH:mm)
const getNowLocalString = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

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

type ReverseGeocodeAddress = {
  house_number?: string;
  road?: string;
  suburb?: string;
  quarter?: string;
  neighbourhood?: string;
  village?: string;
  hamlet?: string;
  ward?: string;
  city_district?: string;
  district?: string;
  county?: string;
  municipality?: string;
  town?: string;
  city?: string;
  province?: string;
  state?: string;
  region?: string;
};

type ReverseGeocodeResult = {
  address?: ReverseGeocodeAddress;
  display_name?: string;
};

const removeAccents = (str: string) => str
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d")
  .replace(/Đ/g, "D");

const normalizeAddressName = (value?: string) => {
  if (!value) return '';
  return removeAccents(value)
    .toLowerCase()
    .replace(/\b(thanh pho|tp\.?|tinh|quan|huyen|thi xa|thi tran|phuong|xa)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
};

const findUniqueAddressMatch = (items: AddressItem[], names: (string | undefined)[]) => {
  const normalizedNames = names.map(normalizeAddressName).filter(Boolean);
  if (normalizedNames.length === 0) return undefined;

  const matches = items.filter((item) => {
    const normalizedItem = normalizeAddressName(item.name);
    return normalizedNames.some((name) => normalizedItem === name || normalizedItem.includes(name) || name.includes(normalizedItem));
  });
  const uniqueCodes = [...new Set(matches.map((item) => item.code))];
  return uniqueCodes.length === 1 ? matches.find((item) => item.code === uniqueCodes[0]) : undefined;
};

const reverseGeocode = async (latitude: number, longitude: number): Promise<ReverseGeocodeResult | null> => {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'vi');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));

  const response = await fetch(url.toString());
  if (!response.ok) return null;
  return await response.json() as ReverseGeocodeResult;
};

function SearchableSelect({ 
  value, 
  onChange, 
  options, 
  placeholder, 
  disabled = false 
}: { 
  value: string; 
  onChange: (value: string) => void; 
  options: { code: string; name: string }[]; 
  placeholder: string; 
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const brandColor = useBrandColor();

  const selectedName = useMemo(() => {
    return options.find(opt => opt.code === value)?.name || '';
  }, [value, options]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const cleanSearch = removeAccents(search.trim().toLowerCase());
    if (!cleanSearch) return options;
    return options.filter(opt => 
      removeAccents(opt.name.toLowerCase()).includes(cleanSearch)
    );
  }, [options, search]);

  const handleSelect = (code: string) => {
    onChange(code);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          borderColor: isOpen ? brandColor : undefined,
          boxShadow: isOpen ? `0 0 0 1px ${brandColor}` : undefined
        }}
        className={`flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 text-xs outline-none transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed text-left hover:bg-slate-50/50`}
      >
        <span className={selectedName ? "text-slate-800 font-medium" : "text-slate-400"}>
          {selectedName || placeholder}
        </span>
        <ChevronDown 
          size={14} 
          style={{ color: isOpen ? brandColor : undefined }}
          className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-30 mt-1.5 w-full rounded-md border border-slate-200 bg-white p-1.5 shadow-md max-h-72 flex flex-col animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="relative mb-1.5 shrink-0">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm nhanh..."
              className="h-8 w-full rounded-md border border-slate-200 pl-8 pr-2.5 text-xs outline-none focus:border-slate-400 transition-all bg-slate-50/30 placeholder-slate-400"
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1 max-h-44 pr-0.5 space-y-0.5 scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-350 scrollbar-track-transparent">
            {filteredOptions.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-400">Không tìm thấy kết quả</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.code === value;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleSelect(opt.code)}
                    style={{
                      backgroundColor: isSelected ? `${brandColor}09` : undefined,
                      color: isSelected ? brandColor : undefined
                    }}
                    className={`flex items-center justify-between w-full text-left px-2.5 py-1.5 text-xs rounded transition-all ${
                      isSelected 
                        ? 'font-semibold' 
                        : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{opt.name}</span>
                    {isSelected && <Check size={12} className="stroke-[2.5]" style={{ color: brandColor }} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateMatchPage() {
  const router = useRouter();
  const brandColor = useBrandColor();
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
  const [isLocating, setIsLocating] = useState(false);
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

  const applyGeocodedAddress = (result: ReverseGeocodeResult | null) => {
    const address = result?.address;
    if (!address) {
      setGeoMessage('Đã lưu vị trí bản đồ. Chưa tự nhận diện được địa chỉ, vui lòng chọn thủ công.');
      return;
    }

    const provinceCandidates = [address.state, address.province, address.city, address.region];
    const districtCandidates = [address.county, address.city_district, address.district, address.municipality, address.town];
    const wardCandidates = [address.ward, address.suburb, address.quarter, address.neighbourhood, address.village, address.hamlet];
    const matchedProvince = findUniqueAddressMatch(provinceList, provinceCandidates);
    if (!matchedProvince) {
      setGeoMessage('Đã lưu vị trí bản đồ. Chưa khớp được tỉnh/thành, vui lòng chọn thủ công.');
      return;
    }

    setProvinceCode(matchedProvince.code);
    setProvinceName(matchedProvince.name);
    setDistrictCode('');
    setDistrictName('');
    setWardCode('');
    setWardName('');

    const detail = [address.house_number, address.road].filter(Boolean).join(' ');
    if (detail && !addressDetail.trim()) {
      setAddressDetail(detail);
    }

    if (addressFormat === '2-level') {
      const activeProvince = twoLevelData.find((province) => String(province.code) === matchedProvince.code);
      const matchedWard = findUniqueAddressMatch(
        activeProvince?.wards.map((ward) => ({ code: String(ward.code), name: ward.name })) ?? [],
        [...wardCandidates, ...districtCandidates]
      );
      if (matchedWard) {
        setWardCode(matchedWard.code);
        setWardName(matchedWard.name);
        setGeoMessage('Đã gợi ý tỉnh/thành và phường/xã từ GPS. Vui lòng kiểm tra lại trước khi đăng.');
        return;
      }

      setGeoMessage('Đã gợi ý tỉnh/thành từ GPS. Chưa khớp chắc phường/xã, vui lòng chọn thủ công.');
      return;
    }

    const matchedDistrict = findUniqueAddressMatch(
      districtList.filter((district) => district.parentCode === matchedProvince.code),
      districtCandidates
    );
    if (!matchedDistrict) {
      setGeoMessage('Đã gợi ý tỉnh/thành từ GPS. Chưa khớp chắc quận/huyện, vui lòng chọn thủ công.');
      return;
    }

    setDistrictCode(matchedDistrict.code);
    setDistrictName(matchedDistrict.name);

    const matchedWard = findUniqueAddressMatch(
      wardList.filter((ward) => ward.parentCode === matchedDistrict.code),
      wardCandidates
    );
    if (!matchedWard) {
      setGeoMessage('Đã gợi ý tỉnh/thành và quận/huyện từ GPS. Chưa khớp chắc phường/xã, vui lòng chọn thủ công.');
      return;
    }

    setWardCode(matchedWard.code);
    setWardName(matchedWard.name);
    setGeoMessage('Đã gợi ý tỉnh/thành, quận/huyện và phường/xã từ GPS. Vui lòng kiểm tra lại trước khi đăng.');
  };

  const useCurrentLocation = async () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Trình duyệt không hỗ trợ định vị.');
      return;
    }
    setIsLocating(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000 });
      });
      const nextLatitude = position.coords.latitude;
      const nextLongitude = position.coords.longitude;
      setLatitude(nextLatitude);
      setLongitude(nextLongitude);
      setGeoMessage('Đã lấy GPS, đang gợi ý địa chỉ...');

      const result = await reverseGeocode(nextLatitude, nextLongitude);
      applyGeocodedAddress(result);
    } catch {
      setGeoMessage('Không lấy được vị trí. Bạn vẫn có thể chọn địa chỉ thủ công.');
    } finally {
      setIsLocating(false);
    }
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
    const now = Date.now();
    if (start <= now) {
      toast.error('Giờ bắt đầu phải ở trong tương lai');
      return;
    }
    if (end <= start) {
      toast.error('Giờ kết thúc phải sau giờ bắt đầu');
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
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-500">Đang tải...</div>;
  }

  if (!moduleData?.enabled) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Ghép kèo đang tắt</h1>
        <p className="mt-2 text-slate-500">Vui lòng quay lại sau.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-500">Đang chuyển tới trang đăng nhập...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-12">
      <Link href="/matches" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:opacity-85 transition-opacity">
        <ArrowLeft size={14} /> Quay lại
      </Link>

      <div className="mt-5">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Tạo kèo mới</h1>
        <p className="mt-1 text-xs text-slate-500">Điền thông tin ngắn gọn để tìm vãng lai đúng trình độ.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5 rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-700">Tiêu đề buổi giao lưu</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Cần tuyển 2 vãng lai giao lưu tối nay" className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all placeholder:text-slate-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Trình độ yêu cầu</label>
            <select value={levelRequired} onChange={(e) => setLevelRequired(e.target.value as MatchLevel)} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all">
              {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Tên sân cụ thể</label>
            <input value={locationName} onChange={(e) => setLocationName(e.target.value)} required placeholder="Sân cầu lông K3" className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all placeholder:text-slate-400" />
          </div>
        </div>

        <div className="space-y-3.5 rounded-md bg-slate-50/50 p-4 border border-slate-200/60">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Địa chỉ sân đấu</div>
          
          <div className={`grid gap-4 ${addressFormat === '3-level' ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Tỉnh/Thành phố</label>
              <SearchableSelect
                value={provinceCode}
                onChange={handleProvinceChange}
                options={provinceList}
                placeholder="Chọn Tỉnh/Thành"
              />
            </div>

            {addressFormat === '3-level' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">Quận/Huyện</label>
                <SearchableSelect
                  value={districtCode}
                  onChange={handleDistrictChange}
                  options={availableDistricts}
                  placeholder="Chọn Quận/Huyện"
                  disabled={!provinceCode}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600">Phường/Xã</label>
              <SearchableSelect
                value={wardCode}
                onChange={handleWardChange}
                options={availableWards}
                placeholder="Chọn Phường/Xã"
                disabled={addressFormat === '3-level' ? !districtCode : !provinceCode}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600">Địa chỉ chi tiết (Số nhà, tên đường...)</label>
            <input value={addressDetail} onChange={(e) => setAddressDetail(e.target.value)} required placeholder="Ví dụ: Số 10, Đường số 5" className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all bg-white placeholder:text-slate-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Giờ bắt đầu</label>
            <input
              type="datetime-local"
              value={startTime}
              min={getNowLocalString()}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Giờ kết thúc</label>
            <input
              type="datetime-local"
              value={endTime}
              min={startTime || getNowLocalString()}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Số người cần tuyển</label>
            <input type="number" min={1} max={20} value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} required className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Chi phí / người</label>
            <input type="number" min={0} step={1000} value={pricePerPlayer} onChange={(e) => setPricePerPlayer(Number(e.target.value))} required className="h-10 w-full rounded-md border border-slate-200 px-3.5 text-xs outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all" />
          </div>
        </div>

        <div className="pt-1">
          <button 
            type="button" 
            onClick={useCurrentLocation} 
            disabled={isLocating}
            style={{ color: brandColor }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLocating ? <Loader2 size={12} className="animate-spin" /> : <LocateFixed size={12} />}
            {isLocating ? 'Đang lấy GPS...' : 'Dùng GPS gợi ý địa chỉ'}
          </button>
          {geoMessage && <p className="mt-1 text-[10px] text-slate-500">{geoMessage}</p>}
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting} 
          style={{ backgroundColor: brandColor }}
          className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-md font-semibold text-xs text-white transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50 shadow-sm"
        >
          {isSubmitting && <Loader2 size={14} className="animate-spin" />}
          Đăng kèo
        </button>
      </form>
    </div>
  );
}
