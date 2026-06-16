'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { ArrowLeft, Check, Clock, MapPin, Star, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { useCustomerAuth } from '@/app/(site)/auth/context';
import { MATCH_LEVEL_LABELS } from '@/lib/matches/constants';

const VISITOR_KEY_STORAGE = 'badminton_match_visitor_key';

const formatTimeRange = (start: number, end: number) => {
  const day = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date(start));
  const startTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(start));
  const endTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(end));
  return `${day}, ${startTime} - ${endTime}`;
};

const getOrCreateVisitorKey = () => {
  if (typeof window === 'undefined') return undefined;
  const existing = window.localStorage.getItem(VISITOR_KEY_STORAGE);
  if (existing) return existing;
  const next = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(VISITOR_KEY_STORAGE, next);
  return next;
};

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated, token, openLoginModal } = useCustomerAuth();
  const id = params.id as Id<'matches'>;
  const [visitorKey, setVisitorKey] = useState<string | undefined>();
  const detail = useQuery(api.matches.getPublic, { id, token: token || undefined, visitorKey });
  const joinMatch = useMutation(api.matches.join);
  const leaveMatch = useMutation(api.matches.leave);
  const decideParticipant = useMutation(api.matches.decideParticipant);
  const toggleHostLike = useMutation(api.matches.toggleHostLike);

  useEffect(() => {
    setVisitorKey(getOrCreateVisitorKey());
  }, []);

  const handleJoin = async () => {
    if (!isAuthenticated || !token) {
      openLoginModal();
      return;
    }
    try {
      const result = await joinMatch({ matchId: id, token });
      toast.success(result.status === 'pending' ? 'Đã gửi yêu cầu tham gia' : 'Đã tham gia kèo');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể tham gia kèo');
    }
  };

  const handleLeave = async () => {
    if (!token) {
      return;
    }
    try {
      await leaveMatch({ matchId: id, token });
      toast.success('Đã rời kèo');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể rời kèo');
    }
  };

  const handleDecision = async (participantId: Id<'matchParticipants'>, status: 'approved' | 'rejected') => {
    if (!token) {
      return;
    }
    try {
      await decideParticipant({ matchId: id, participantId, status, token });
      toast.success(status === 'approved' ? 'Đã duyệt người chơi' : 'Đã từ chối yêu cầu');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật yêu cầu');
    }
  };

  const handleHostLike = async () => {
    try {
      const nextVisitorKey = visitorKey || getOrCreateVisitorKey();
      setVisitorKey(nextVisitorKey);
      const result = await toggleHostLike({
        matchId: id,
        token: token || undefined,
        visitorKey: nextVisitorKey,
      });
      toast.success(result.liked ? 'Đã gửi uy tín cho chủ thớt' : 'Đã bỏ gửi uy tín');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật uy tín');
    }
  };

  if (detail === undefined) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">Đang tải kèo...</div>;
  }

  if (!detail) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Không tìm thấy kèo</h1>
        <button type="button" onClick={() => router.push('/matches')} className="mt-4 text-emerald-700 font-medium">Quay lại danh sách</button>
      </div>
    );
  }

  const { match } = detail;
  const currentStatus = detail.currentParticipant?.status;
  const isFull = match.availableSlots <= 0 || match.status === 'full';
  const mapsUrl = match.latitude && match.longitude
    ? `https://www.google.com/maps?q=${match.latitude},${match.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${match.locationName} ${match.district}`)}`;
  const canJoin = !detail.isHost && !currentStatus && !isFull && match.status === 'open';
  const actionLabel = detail.isHost
    ? 'Bạn là chủ kèo'
    : currentStatus === 'pending'
      ? 'Đang chờ duyệt'
      : currentStatus === 'approved'
        ? 'Đã tham gia'
        : isFull
          ? 'Kèo đã đủ người'
          : 'Bấm để tham gia';

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-28">
      <Link href="/matches" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-emerald-700">
        <ArrowLeft size={16} /> Quay lại
      </Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Kèo cầu lông</div>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">{match.title}</h1>
          </div>
          <div className={`rounded-full px-3 py-1 text-xs font-semibold ${isFull ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700'}`}>
            {isFull ? 'Đã full' : `Còn ${match.availableSlots}/${match.maxPlayers}`}
          </div>
        </div>

        <div className="mt-5 space-y-3 text-sm text-slate-600">
          <div className="flex gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-slate-400" />
            <div>
              <div className="font-medium text-slate-900">{match.locationName}</div>
              <div>{match.address || match.district}</div>
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block font-medium text-emerald-700">Mở Google Maps</a>
            </div>
          </div>
          <div className="flex gap-3">
            <Clock className="mt-0.5 h-5 w-5 text-slate-400" />
            <div>{formatTimeRange(match.startTime, match.endTime)}</div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="text-slate-500">Trình độ</div>
            <div className="mt-1 font-semibold text-slate-900">{MATCH_LEVEL_LABELS[match.levelRequired]}</div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="text-slate-500">Chi phí</div>
            <div className="mt-1 font-semibold text-slate-900">{match.pricePerPlayer.toLocaleString('vi-VN')}đ/người</div>
          </div>
        </div>
      </div>

      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-950">Chủ thớt</h2>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <User size={22} />
          </div>
          <div>
            <div className="font-semibold text-slate-900">{detail.host?.name ?? match.hostName}</div>
            <div className="mt-1 flex items-center gap-1 text-sm font-medium text-amber-600">
              <Star size={15} fill="currentColor" /> Uy tín {detail.host?.hostLikeCount ?? match.hostLikeCount} lượt
            </div>
          </div>
          </div>
          <button
            type="button"
            onClick={handleHostLike}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
              detail.viewerLikedHost
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Star size={16} fill={detail.viewerLikedHost ? 'currentColor' : 'none'} />
            {detail.viewerLikedHost ? 'Đã gửi uy tín' : 'Gửi uy tín'}
          </button>
        </div>
      </section>

      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-950">Thành viên đã duyệt</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {detail.participants.length === 0 && <div className="text-sm text-slate-500">Chưa có người chơi nào.</div>}
          {detail.participants.map((participant) => (
            <div key={participant._id} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-sm">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <User size={15} />
              </div>
              <span className="font-medium text-slate-800">{participant.customerName}</span>
              <span className="text-xs text-emerald-600">Đã tham gia</span>
            </div>
          ))}
        </div>
      </section>

      {detail.isHost && detail.pendingParticipants.length > 0 && (
        <section className="mt-5 rounded-3xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Yêu cầu chờ duyệt</h2>
          <div className="mt-4 space-y-2">
            {detail.pendingParticipants.map((participant) => (
              <div key={participant._id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                <div>
                  <div className="font-medium text-slate-900">{participant.customerName}</div>
                  <div className="text-xs text-amber-600">Đang chờ chủ thớt duyệt</div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleDecision(participant._id, 'approved')} className="rounded-full bg-emerald-600 p-2 text-white"><Check size={16} /></button>
                  <button type="button" onClick={() => handleDecision(participant._id, 'rejected')} className="rounded-full bg-slate-200 p-2 text-slate-700"><X size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2">
          {(currentStatus === 'approved' || currentStatus === 'pending') && (
            <button type="button" onClick={handleLeave} className="h-12 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700">
              Rời kèo
            </button>
          )}
          <button
            type="button"
            disabled={!canJoin}
            onClick={handleJoin}
            className="h-12 flex-1 rounded-2xl bg-emerald-600 text-sm font-semibold text-white disabled:bg-slate-300"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
