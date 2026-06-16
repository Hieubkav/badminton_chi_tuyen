'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { AlertTriangle } from 'lucide-react';
import { api } from '@/convex/_generated/api';

export default function AccountMatchesLayout({ children }: { children: React.ReactNode }) {
  const matchesModule = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });

  if (matchesModule === undefined) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-500">
        Đang kiểm tra module ghép kèo...
      </div>
    );
  }

  if (!matchesModule?.enabled) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle size={26} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Ghép kèo đang tắt</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Khi module Ghép kèo được bật, bạn có thể quản lý các kèo mình làm chủ thớt tại đây.
        </p>
        <Link href="/account/profile" className="mt-6 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
          Quay lại tài khoản
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
