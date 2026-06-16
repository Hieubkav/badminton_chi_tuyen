'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { toast } from 'sonner';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { MATCH_LEVEL_LABELS, MATCH_STATUS_LABELS, type MatchLevel, type MatchStatus } from '@/lib/matches/constants';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '../../../components/ui';
import { ModuleGuard } from '../../../components/ModuleGuard';
import type { Id } from '@/convex/_generated/dataModel';

const MODULE_KEY = 'matches';

export default function MatchEditPage() {
  const params = useParams();
  const id = params.id as string;

  return (
    <ModuleGuard moduleKey={MODULE_KEY} requiredModules={['customers']} requiredModulesType="all">
      <MatchEditContent matchId={id} />
    </ModuleGuard>
  );
}

function MatchEditContent({ matchId }: { matchId: string }) {
  const router = useRouter();
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: MODULE_KEY });
  const customers = useQuery(api.customers.listAdminWithOffset, { limit: 100 });
  const match = useQuery(api.matches.getById, { id: matchId as Id<'matches'> });
  const updateMatchAdmin = useMutation(api.matches.updateAdmin);

  // Dynamic address configurations
  const addressFormat = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'addressFormat')?.value;
    return value === '2-level' ? '2-level' : '3-level';
  }, [settingsData]);

  const [provinceList, setProvinceList] = useState<{ code: string; name: string }[]>([]);
  const [districtList, setDistrictList] = useState<{ code: string; name: string; parentCode: string }[]>([]);

  // Form states
  const [hostId, setHostId] = useState('');
  const [title, setTitle] = useState('');
  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [levelRequired, setLevelRequired] = useState<MatchLevel>('all');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [pricePerPlayer, setPricePerPlayer] = useState(50000);
  const [status, setStatus] = useState<MatchStatus>('open');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Load match data into form states
  useEffect(() => {
    if (match) {
      setHostId(match.hostId);
      setTitle(match.title);
      setLocationName(match.locationName);
      setAddress(match.address || '');
      setProvinceCode(match.provinceCode || '');
      setDistrictCode(match.districtCode || '');
      setLevelRequired(match.levelRequired);
      setMaxPlayers(match.maxPlayers);
      setPricePerPlayer(match.pricePerPlayer);
      setStatus(match.status);

      const toLocalDatetimeString = (timestamp: number) => {
        const date = new Date(timestamp);
        const pad = (num: number) => String(num).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
      };

      setStartTime(toLocalDatetimeString(match.startTime));
      setEndTime(toLocalDatetimeString(match.endTime));
    }
  }, [match]);

  const availableDistricts = useMemo(() => {
    if (addressFormat !== '3-level') return [];
    return districtList.filter((d) => d.parentCode === provinceCode);
  }, [provinceCode, districtList, addressFormat]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostId) {
      toast.error('Vui lòng chọn chủ thớt');
      return;
    }
    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề');
      return;
    }
    if (!locationName.trim()) {
      toast.error('Vui lòng nhập tên sân');
      return;
    }

    const startTimestamp = Date.parse(startTime);
    const endTimestamp = Date.parse(endTime);

    if (isNaN(startTimestamp) || isNaN(endTimestamp)) {
      toast.error('Thời gian bắt đầu hoặc kết thúc không hợp lệ');
      return;
    }
    if (endTimestamp <= startTimestamp) {
      toast.error('Thời gian kết thúc phải sau thời gian bắt đầu');
      return;
    }

    const selectedProvince = provinceList.find(p => p.code === provinceCode);
    const selectedDistrict = districtList.find(d => d.code === districtCode);

    const provinceName = selectedProvince?.name || '';
    const districtName = selectedDistrict?.name || '';
    const district = addressFormat === '2-level' ? provinceName : districtName;

    if (!district) {
      toast.error('Vui lòng chọn khu vực (Quận/Huyện hoặc Tỉnh/Thành)');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateMatchAdmin({
        id: matchId as Id<'matches'>,
        hostId: hostId as any,
        title,
        locationName,
        address: address || undefined,
        district,
        provinceCode: provinceCode || undefined,
        provinceName: provinceName || undefined,
        districtCode: districtCode || undefined,
        districtName: districtName || undefined,
        startTime: startTimestamp,
        endTime: endTimestamp,
        maxPlayers,
        pricePerPlayer,
        levelRequired,
        status,
      });
      toast.success('Đã cập nhật kèo đấu thành công');
      router.push('/admin/matches');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đã có lỗi xảy ra');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = customers === undefined || settingsData === undefined || match === undefined;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 text-emerald-500 animate-spin" />
        <span className="ml-2 text-sm text-slate-500">Đang tải...</span>
      </div>
    );
  }

  if (match === null) {
    return (
      <div className="text-center py-20">
        <p className="text-red-500 font-medium">Không tìm thấy thông tin kèo đấu</p>
        <Button onClick={() => router.push('/admin/matches')} className="mt-4">Quay lại danh sách</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => router.push('/admin/matches')}
          className="h-9 w-9 p-0"
        >
          <ArrowLeft size={16} />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Chỉnh sửa kèo đấu</h1>
          <p className="text-sm text-slate-500">Sửa thông tin chi tiết kèo đấu ghép cầu lông</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="hostId">Chủ thớt (Khách hàng) <span className="text-red-500">*</span></Label>
                <select
                  id="hostId"
                  value={hostId}
                  onChange={(e) => setHostId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">-- Chọn khách hàng làm chủ thớt --</option>
                  {customers?.map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.name} ({customer.phone || customer.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">Tiêu đề <span className="text-red-500">*</span></Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Giao lưu cầu lông tối thứ 3..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="locationName">Tên sân <span className="text-red-500">*</span></Label>
                <Input
                  id="locationName"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Ví dụ: Sân Viettel Quận 10"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Địa chỉ chi tiết</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ví dụ: 285 Cách Mạng Tháng Tám"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="provinceCode">Tỉnh/Thành <span className="text-red-500">*</span></Label>
                <select
                  id="provinceCode"
                  value={provinceCode}
                  onChange={(e) => { setProvinceCode(e.target.value); setFormDistrictCode(''); }}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                >
                  <option value="">-- Chọn Tỉnh/Thành --</option>
                  {provinceList.map((item) => (
                    <option key={item.code} value={item.code}>{item.name}</option>
                  ))}
                </select>
              </div>

              {addressFormat === '3-level' && (
                <div className="space-y-2">
                  <Label htmlFor="districtCode">Quận/Huyện <span className="text-red-500">*</span></Label>
                  <select
                    id="districtCode"
                    value={districtCode}
                    onChange={(e) => setDistrictCode(e.target.value)}
                    disabled={!provinceCode}
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    required
                  >
                    <option value="">-- Chọn Quận/Huyện --</option>
                    {availableDistricts.map((item) => (
                      <option key={item.code} value={item.code}>{item.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="levelRequired">Trình độ yêu cầu</Label>
                <select
                  id="levelRequired"
                  value={levelRequired}
                  onChange={(e) => setLevelRequired(e.target.value as MatchLevel)}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Trạng thái kèo đấu</Label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MatchStatus)}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {Object.entries(MATCH_STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxPlayers">Số người cần tuyển <span className="text-red-500">*</span></Label>
                <Input
                  id="maxPlayers"
                  type="number"
                  min={1}
                  max={20}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pricePerPlayer">Chi phí mỗi người (VNĐ)</Label>
                <Input
                  id="pricePerPlayer"
                  type="number"
                  min={0}
                  value={pricePerPlayer}
                  onChange={(e) => setPricePerPlayer(parseInt(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="startTime">Thời gian bắt đầu <span className="text-red-500">*</span></Label>
                <Input
                  id="startTime"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endTime">Thời gian kết thúc <span className="text-red-500">*</span></Label>
                <Input
                  id="endTime"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/admin/matches')}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="default"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  'Lưu thay đổi'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
