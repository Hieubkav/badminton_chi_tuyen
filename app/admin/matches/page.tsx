'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from 'convex/react';
import { CalendarDays, Edit2, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { RacketIcon } from '@/components/icons/RacketIcon';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { MATCH_LEVEL_LABELS, MATCH_STATUS_LABELS, type MatchLevel, type MatchStatus } from '@/lib/matches/constants';
import { Badge, Button, Card, CardContent, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, cn } from '../components/ui';
import { ModuleGuard } from '../components/ModuleGuard';
import { usePersistedPageSize } from '../components/usePersistedPageSize';

const MODULE_KEY = 'matches';

const statusVariant = (status: MatchStatus) => {
  if (status === 'open') {return 'success' as const;}
  if (status === 'full') {return 'secondary' as const;}
  if (status === 'cancelled') {return 'destructive' as const;}
  return 'info' as const;
};

const formatTime = (timestamp: number) => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
}).format(new Date(timestamp));

export default function MatchesAdminPage() {
  return (
    <ModuleGuard moduleKey={MODULE_KEY} requiredModules={['customers']} requiredModulesType="all">
      <MatchesAdminContent />
    </ModuleGuard>
  );
}

function MatchesAdminContent() {
  const settingsData = useQuery(api.admin.modules.listModuleSettings, { moduleKey: MODULE_KEY });
  const matchesPerPage = useMemo(() => {
    const value = settingsData?.find((setting) => setting.settingKey === 'matchesPerPage')?.value;
    return typeof value === 'number' ? value : 20;
  }, [settingsData]);
  const [resolvedPageSize, setPageSizeOverride] = usePersistedPageSize('admin_matches_page_size', matchesPerPage);

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState<MatchStatus>('open');
  const [level, setLevel] = useState<'' | MatchLevel>('');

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

  const offset = (currentPage - 1) * resolvedPageSize;
  const matches = useQuery(api.matches.listAdminWithOffset, {
    district: resolvedDistrict || undefined,
    levelRequired: level || undefined,
    limit: resolvedPageSize,
    offset,
    status,
  });
  const count = useQuery(api.matches.countAdmin, {
    district: resolvedDistrict || undefined,
    levelRequired: level || undefined,
    status,
  });
  const updateStatus = useMutation(api.matches.updateStatus);
  const removeMatch = useMutation(api.matches.remove);

  const filteredMatches = useMemo(() => {
    const keyword = searchInput.trim().toLowerCase();
    if (!keyword) {
      return matches ?? [];
    }
    return (matches ?? []).filter((match) =>
      match.title.toLowerCase().includes(keyword)
      || match.locationName.toLowerCase().includes(keyword)
      || match.hostName.toLowerCase().includes(keyword)
    );
  }, [matches, searchInput]);

  const totalCount = count?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / resolvedPageSize));
  const isLoading = matches === undefined || count === undefined || settingsData === undefined;

  const handleStatusUpdate = async (id: Id<'matches'>, nextStatus: MatchStatus) => {
    try {
      await updateStatus({ id, status: nextStatus });
      toast.success('Đã cập nhật trạng thái kèo');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật trạng thái');
    }
  };

  const handleRemove = async (id: Id<'matches'>) => {
    if (!window.confirm('Xóa kèo này? Thao tác này sẽ xóa cả danh sách người tham gia.')) {
      return;
    }
    try {
      await removeMatch({ id });
      toast.success('Đã xóa kèo');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa kèo');
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setStatus('open');
    setProvinceCode('');
    setDistrictCode('');
    setLevel('');
    setCurrentPage(1);
    setPageSizeOverride(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <RacketIcon className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Ghép kèo cầu lông</h1>
            <p className="text-sm text-slate-500 mt-1">Moderate kèo, trạng thái và thông tin chủ thớt</p>
          </div>
        </div>
        <Link href="/admin/matches/create">
          <Button className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white">
            <Plus size={16} />
            <span>Tạo kèo mới</span>
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className={cn("p-4 grid grid-cols-1 gap-3", addressFormat === '3-level' ? "md:grid-cols-6" : "md:grid-cols-5")}>
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Tìm theo tiêu đề, sân, chủ thớt..." className="pl-9" />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value as MatchStatus); setCurrentPage(1); }} className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm">
            {Object.entries(MATCH_STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <select value={provinceCode} onChange={(e) => { setProvinceCode(e.target.value); setDistrictCode(''); setCurrentPage(1); }} className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm">
            <option value="">Tất cả Tỉnh/Thành</option>
            {provinceList.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
          {addressFormat === '3-level' && (
            <select value={districtCode} onChange={(e) => { setDistrictCode(e.target.value); setCurrentPage(1); }} disabled={!provinceCode} className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm disabled:opacity-50">
              <option value="">Tất cả quận/huyện</option>
              {availableDistricts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          )}
          <select value={level} onChange={(e) => { setLevel(e.target.value as '' | MatchLevel); setCurrentPage(1); }} className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm">
            <option value="">Tất cả trình độ</option>
            {Object.entries(MATCH_LEVEL_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="text-sm text-slate-500">Tổng: {totalCount}{count?.hasMore ? '+' : ''} kèo</div>
          <Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset bộ lọc</Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kèo</TableHead>
              <TableHead>Chủ thớt</TableHead>
              <TableHead>Thời gian</TableHead>
              <TableHead>Chỗ</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Đang tải...</TableCell></TableRow>
            )}
            {!isLoading && filteredMatches.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-slate-500">Không có kèo phù hợp</TableCell></TableRow>
            )}
            {filteredMatches.map((match) => (
              <TableRow key={match._id}>
                <TableCell>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{match.title}</div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin size={13} /> {match.locationName}, {match.district}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{match.hostName}</div>
                  <div className="text-xs text-slate-500">{match.hostPhone || match.hostEmail}</div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-sm"><CalendarDays size={14} />{formatTime(match.startTime)}</div>
                  <div className="text-xs text-slate-500">Đến {formatTime(match.endTime)}</div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{match.approvedCount}/{match.maxPlayers}</div>
                  {match.pendingCount > 0 && <div className="text-xs text-amber-600">{match.pendingCount} chờ duyệt</div>}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(match.status)}>{MATCH_STATUS_LABELS[match.status]}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Link href={`/admin/matches/${match._id}/edit`}>
                      <Button type="button" size="sm" variant="outline" title="Sửa chi tiết">
                        <Edit2 size={14} />
                      </Button>
                    </Link>
                    {match.status !== 'cancelled' && (
                      <Button type="button" size="sm" variant="outline" onClick={() => handleStatusUpdate(match._id, 'cancelled')}>Hủy</Button>
                    )}
                    {match.status !== 'completed' && (
                      <Button type="button" size="sm" variant="outline" onClick={() => handleStatusUpdate(match._id, 'completed')}>Hoàn thành</Button>
                    )}
                    <Button type="button" size="sm" variant="destructive" onClick={() => handleRemove(match._id)} title="Xóa">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <Button type="button" variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>Trang trước</Button>
          <div className="text-sm text-slate-500">Trang {currentPage}/{totalPages}</div>
          <Button type="button" variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}>Trang sau</Button>
        </div>
      </Card>
    </div>
  );
}
