'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { ArrowLeft, LocateFixed, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import { useCustomerAuth } from '@/app/(site)/auth/context';
import { MATCH_DISTRICTS, MATCH_LEVEL_LABELS, type MatchLevel } from '@/lib/matches/constants';

const toTimestamp = (value: string) => new Date(value).getTime();

export default function CreateMatchPage() {
  const router = useRouter();
  const moduleData = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const { isAuthenticated, isLoading, token } = useCustomerAuth();
  const createMatch = useMutation(api.matches.create);

  const [title, setTitle] = useState('');
  const [district, setDistrict] = useState('');
  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [pricePerPlayer, setPricePerPlayer] = useState(50000);
  const [levelRequired, setLevelRequired] = useState<MatchLevel>('medium');
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/account/login?redirectTo=${encodeURIComponent('/matches/create')}`);
    }
  }, [isAuthenticated, isLoading, router]);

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
      () => setGeoMessage('Không lấy được vị trí. Kèo vẫn có thể đăng bằng Quận/Huyện.'),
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

    setIsSubmitting(true);
    try {
      const id = await createMatch({
        address: address.trim() || undefined,
        district,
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

  if (moduleData === undefined || isLoading) {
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
            <label className="text-sm font-medium text-slate-700">Quận/Huyện</label>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <option value="">Chọn Quận/Huyện</option>
              {MATCH_DISTRICTS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Trình độ yêu cầu</label>
            <select value={levelRequired} onChange={(e) => setLevelRequired(e.target.value as MatchLevel)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
              {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Tên sân cụ thể</label>
          <input value={locationName} onChange={(e) => setLocationName(e.target.value)} required placeholder="Sân cầu lông K3" className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Địa chỉ chi tiết (tuỳ chọn)</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, phường..." className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Giờ bắt đầu</label>
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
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

        <div className="rounded-2xl bg-slate-50 p-3">
          <button type="button" onClick={useCurrentLocation} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
            <LocateFixed size={16} /> Dùng vị trí hiện tại cho lọc gần đây
          </button>
          {geoMessage && <div className="mt-2 text-xs text-slate-500">{geoMessage}</div>}
        </div>

        <button type="submit" disabled={isSubmitting} className="flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 text-sm font-semibold text-white disabled:bg-slate-300">
          {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Đăng kèo ngay'}
        </button>
      </form>
    </div>
  );
}
