'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { Calendar, CheckCircle2, Clock, MapPin, Plus, Star, UserPlus, Users } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { useCustomerAuth } from '@/app/(site)/auth/context';
import { MATCH_LEVEL_LABELS } from '@/lib/matches/constants';

const STATUS_LABELS = {
  open: 'Đang mở',
  full: 'Đã đủ',
  cancelled: 'Đã hủy',
  completed: 'Đã xong',
} as const;

const formatTime = (startTime: number) => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(startTime));

export default function AccountMatchesPage() {
  const { isAuthenticated, token, openLoginModal } = useCustomerAuth();
  const matches = useQuery(api.matches.listMyHosted, token ? { token, limit: 50 } : 'skip');

  if (!isAuthenticated || !token) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Đăng nhập để quản lý kèo</h1>
        <p className="mt-2 text-slate-500">Bạn cần đăng nhập để xem các kèo mình làm chủ thớt.</p>
        <button
          type="button"
          onClick={openLoginModal}
          className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Đăng nhập ngay
        </button>
      </div>
    );
  }

  if (matches === undefined) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-slate-500">Đang tải kèo của bạn...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Tài khoản</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-950">Kèo của tôi</h1>
          <p className="mt-2 text-sm text-slate-500">Theo dõi kèo đã tạo, lịch sử và yêu cầu chờ duyệt.</p>
        </div>
        <Link
          href="/matches/create"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white"
        >
          <Plus size={18} />
          Tạo kèo mới
        </Link>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Users size={26} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Bạn chưa tạo kèo nào</h2>
          <p className="mt-2 text-sm text-slate-500">Tạo kèo đầu tiên để tìm thêm người chơi cùng sân.</p>
          <Link href="/matches/create" className="mt-6 inline-flex rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
            Tạo kèo
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {matches.map((match) => (
            <article key={match._id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {STATUS_LABELS[match.status]}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {MATCH_LEVEL_LABELS[match.levelRequired]}
                    </span>
                    {match.pendingCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        <UserPlus size={13} />
                        {match.pendingCount} chờ duyệt
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-2 text-xl font-bold text-slate-950">
                    <Link href={`/matches/${match._id}`}>{match.title}</Link>
                  </h2>

                  <div className="mt-4 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Calendar size={16} className="text-slate-400" />
                      <span>{formatTime(match.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={16} className="text-slate-400" />
                      <span className="truncate">{match.address || match.locationName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={16} className="text-slate-400" />
                      <span>Đã duyệt {match.approvedCount}/{match.maxPlayers}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Star size={16} className="fill-amber-500 text-amber-500" />
                      <span>Uy tín {match.hostLikeCount}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 lg:w-48">
                  <Link href={`/matches/${match._id}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white">
                    <CheckCircle2 size={16} />
                    Xem & duyệt
                  </Link>
                  <div className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 text-xs font-semibold text-slate-500">
                    <Clock size={15} />
                    Lịch sử kèo
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
