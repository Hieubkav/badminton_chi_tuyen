'use client';

import React, { useState, useEffect } from 'react';
import { Clock, Flame, CheckCircle2, XCircle } from 'lucide-react';

interface MatchCountdownProps {
  startTime: number;
  endTime?: number;
  status?: string;
}

export function MatchCountdown({
  startTime,
  endTime,
  status,
}: MatchCountdownProps) {

  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    setNow(Date.now());

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Tránh Hydration Mismatch bằng cách không render gì khi chưa mount trên client
  if (!mounted || now === null) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full bg-slate-50 dark:bg-slate-900/50 text-slate-400">
        <Clock className="w-3.5 h-3.5 animate-pulse" />
        <span>Đang tính...</span>
      </span>
    );
  }

  // 1. Kiểm tra trạng thái hủy hoặc hoàn thành
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-950/30">
        <XCircle className="w-3.5 h-3.5" />
        <span>Đã hủy</span>
      </span>
    );
  }

  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Đã kết thúc</span>
      </span>
    );
  }

  // Xác định thời gian kết thúc (mặc định là 2 tiếng sau khi bắt đầu nếu không có endTime)
  const resolvedEndTime = endTime || (startTime + 2 * 60 * 60 * 1000);

  // 2. Kiểm tra nếu trận đấu đã kết thúc theo thời gian
  if (now > resolvedEndTime) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Đã diễn ra</span>
      </span>
    );
  }

  // 3. Kiểm tra nếu trận đấu đang diễn ra
  if (now >= startTime && now <= resolvedEndTime) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-950/30">
        <span className="relative flex h-2 w-2 mr-1">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span>Đang diễn ra</span>
      </span>
    );
  }

  // 4. Trận đấu chưa bắt đầu -> Tính thời gian đếm ngược
  const diff = startTime - now;

  // Nếu còn nhiều hơn 24 giờ
  if (diff > 24 * 60 * 60 * 1000) {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
        <Clock className="w-3.5 h-3.5 text-slate-400" />
        <span>Còn {days} ngày {hours} giờ</span>
      </span>
    );
  }

  // Nếu còn dưới 24 giờ -> Đếm ngược chi tiết chạy giây
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((diff % (60 * 1000)) / 1000);

  const formattedTime = [
    hours.toString().padStart(2, '0'),
    minutes.toString().padStart(2, '0'),
    seconds.toString().padStart(2, '0')
  ].join(':');

  // Nếu còn dưới 1 giờ -> Đổi màu đỏ, nhấp nháy khẩn cấp
  const isUrgent = diff <= 60 * 60 * 1000;

  return (
    <span 
      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full border transition-all duration-300 ${
        isUrgent 
          ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-950/30 animate-pulse'
          : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-950/30'
      }`}
    >
      {isUrgent ? (
        <Flame className="w-3.5 h-3.5 text-red-500 animate-bounce mr-0.5" />
      ) : (
        <Clock className="w-3.5 h-3.5 text-amber-500 mr-0.5" />
      )}
      <span>Còn {formattedTime}</span>
    </span>
  );
}
