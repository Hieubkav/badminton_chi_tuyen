'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { 
  Calendar, 
  Eye, 
  Loader2, 
  MapPin, 
  Save, 
  Star, 
  Users 
} from 'lucide-react';
import { RacketIcon } from '@/components/icons/RacketIcon';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/app/admin/components/ui';
import { useBrandColors } from '@/components/site/hooks';
import { 
  ExperienceModuleLink, 
  ExperienceHintCard,
  ExampleLinks,
} from '@/components/experiences';
import {
  BrowserFrame,
  ColorConfigCard,
  DeviceToggle,
  deviceWidths,
  LayoutTabs,
  ControlCard,
  ToggleRow,
  SelectRow,
  type DeviceType,
  type LayoutOption,
} from '@/components/experiences/editor';
import { useExperienceConfig, useExperienceSave, EXPERIENCE_NAMES, MESSAGES } from '@/lib/experiences';

type MatchesExperienceConfig = {
  showLevel: boolean;
  showPrice: boolean;
  showDistance: boolean;
  showHostRating: boolean;
  layoutStyle: 'grid' | 'list';
  gridColumns: number;
  cornerRadius: 'none' | 'sm' | 'lg';
};

const EXPERIENCE_KEY = 'matches_list_ui';

const LAYOUT_STYLES: LayoutOption<'grid' | 'list'>[] = [
  { description: 'Hiển thị dạng lưới card rộng rãi', id: 'grid', label: 'Grid' },
  { description: 'Hiển thị dạng danh sách hàng ngang', id: 'list', label: 'List' },
];

const DEFAULT_CONFIG: MatchesExperienceConfig = {
  showLevel: true,
  showPrice: true,
  showDistance: true,
  showHostRating: true,
  layoutStyle: 'grid',
  gridColumns: 3,
  cornerRadius: 'lg',
};

const HINTS = [
  'Bật module Ghép kèo trước khi cấu hình trải nghiệm.',
  'Cấu hình này sẽ thay đổi cách hiển thị các thông tin phụ của kèo đấu trên website.',
  'Mức độ uy tín của chủ kèo được tính dựa trên đánh giá từ các kèo đã tổ chức.',
  'Hệ thống tự động đồng bộ layout số cột trên màn hình desktop khi sử dụng kiểu Grid.',
];

const MOCK_MATCH = {
  title: 'Giao lưu cầu lông sân Viettel Quận 10 - Sân 3',
  level: 'Trung bình - Khá',
  price: 55000,
  address: '285 Cách Mạng Tháng Tám, Phường 12, Quận 10, TP. Hồ Chí Minh',
  host: {
    name: 'Phạm Minh Hoàng',
    rating: 4.9,
    reviews: 24,
  },
  availableSlots: 3,
  totalSlots: 8,
  startTime: '2026-06-16T18:00:00+07:00',
};

function MatchesPreview({
  config,
  brandColor,
  device,
}: {
  config: MatchesExperienceConfig;
  brandColor: string;
  device: DeviceType;
}) {
  const isList = config.layoutStyle === 'list' && device === 'desktop';
  const radiusClass = config.cornerRadius === 'none' ? 'rounded-none' : config.cornerRadius === 'sm' ? 'rounded-md' : 'rounded-2xl';

  return (
    <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg min-h-[300px] flex flex-col justify-center items-center">
      <div className="w-full max-w-3xl text-left mb-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
          Demo hiển thị kèo đấu ({config.layoutStyle})
        </h3>
      </div>

      <div className={isList ? 'w-full space-y-4 max-w-3xl' : `grid gap-4 w-full max-w-3xl ${config.gridColumns === 4 && device === 'desktop' ? 'grid-cols-2 lg:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <div 
          className={`bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex ${radiusClass} ${
            isList ? 'flex-row items-center justify-between p-6 gap-6' : 'flex-col p-5'
          }`}
        >
          <div className={isList ? 'flex-1 min-w-0' : 'w-full'}>
            <div className="flex items-center gap-2 mb-3">
              <span 
                className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                style={{ backgroundColor: `${brandColor}15`, color: brandColor }}
              >
                Cầu lông
              </span>
              {config.showLevel && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400">
                  {MOCK_MATCH.level}
                </span>
              )}
            </div>

            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-lg hover:text-emerald-600 transition-colors mb-2 line-clamp-1">
              {MOCK_MATCH.title}
            </h4>

            <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span>18:00 - 20:00 · Hôm nay</span>
              </div>
              {config.showDistance && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span className="line-clamp-1">{MOCK_MATCH.address}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-slate-600">
                  H
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{MOCK_MATCH.host.name}</p>
                  {config.showHostRating && (
                    <div className="flex items-center gap-1 text-[10px] text-amber-500 font-medium">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{MOCK_MATCH.host.rating} ({MOCK_MATCH.host.reviews} đánh giá)</span>
                    </div>
                  )}
                </div>
              </div>

              {!isList && (
                <div className="text-right">
                  {config.showPrice && (
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400" style={{ color: brandColor }}>
                      {MOCK_MATCH.price.toLocaleString('vi-VN')}đ/buổi
                    </p>
                  )}
                  <p className="text-xs text-slate-400 flex items-center gap-1 justify-end mt-0.5">
                    <Users className="w-3.5 h-3.5" />
                    Còn 3/8 slot
                  </p>
                </div>
              )}
            </div>
          </div>

          {isList && (
            <div className="flex items-center gap-6 flex-shrink-0">
              <div className="text-right">
                {config.showPrice && (
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400" style={{ color: brandColor }}>
                    {MOCK_MATCH.price.toLocaleString('vi-VN')}đ/buổi
                  </p>
                )}
                <p className="text-sm text-slate-400 flex items-center gap-1 justify-end mt-0.5">
                  <Users className="w-4 h-4" />
                  Còn 3/8 slot
                </p>
              </div>
              <button 
                className="px-5 py-2.5 rounded-xl font-semibold text-white transition-all shadow-sm hover:shadow"
                style={{ backgroundColor: brandColor }}
              >
                Tham gia
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MatchesExperiencePage() {
  const experienceSetting = useQuery(api.settings.getByKey, { key: EXPERIENCE_KEY });
  const matchesModule = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const brandColors = useBrandColors();
  const [brandColor, setBrandColor] = useState(brandColors.primary);
  const [secondaryColor, setSecondaryColor] = useState(brandColors.secondary || '');
  const [colorMode, setColorMode] = useState<'single' | 'dual'>(brandColors.mode || 'single');
  const [previewDevice, setPreviewDevice] = useState<DeviceType>('desktop');

  const serverConfig = useMemo<MatchesExperienceConfig>(() => {
    const raw = experienceSetting?.value as Partial<MatchesExperienceConfig> | undefined;
    return {
      showLevel: raw?.showLevel ?? true,
      showPrice: raw?.showPrice ?? true,
      showDistance: raw?.showDistance ?? true,
      showHostRating: raw?.showHostRating ?? true,
      layoutStyle: raw?.layoutStyle ?? 'grid',
      gridColumns: raw?.gridColumns ?? 3,
      cornerRadius: raw?.cornerRadius ?? 'lg',
    };
  }, [experienceSetting?.value]);

  const isLoading = experienceSetting === undefined || matchesModule === undefined;

  const { config, setConfig, hasChanges } = useExperienceConfig(serverConfig, DEFAULT_CONFIG, isLoading);

  const { handleSave, isSaving } = useExperienceSave(
    EXPERIENCE_KEY,
    config,
    MESSAGES.saveSuccess(EXPERIENCE_NAMES[EXPERIENCE_KEY] || 'Ghép kèo Cầu lông')
  );

  useEffect(() => {
    setBrandColor(brandColors.primary);
    setSecondaryColor(brandColors.secondary || '');
    setColorMode(brandColors.mode || 'single');
  }, [brandColors.primary, brandColors.secondary, brandColors.mode]);

  const updateConfig = <K extends keyof MatchesExperienceConfig>(
    key: K,
    value: MatchesExperienceConfig[K]
  ) => {
    setConfig(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-500">{MESSAGES.loading}</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <RacketIcon className="w-5 h-5" style={{ color: brandColor }} />
            <h1 className="text-2xl font-bold">Trải nghiệm Ghép kèo</h1>
          </div>
          <Link href="/system/experiences" className="text-sm text-blue-600 hover:underline">
            Quay lại danh sách
          </Link>
        </div>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
          className="gap-1.5"
          style={{ backgroundColor: brandColor, color: '#ffffff' }}
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          <span>{hasChanges ? 'Lưu cấu hình' : 'Đã lưu'}</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thiết lập hiển thị</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ControlCard title="Thiết kế & Layout">
            <SelectRow
              label="Số cột (Desktop)"
              value={String(config.gridColumns)}
              onChange={(v) => updateConfig('gridColumns', Number(v))}
              options={[
                { value: '3', label: '3 Cột' },
                { value: '4', label: '4 Cột' },
              ]}
            />
            <SelectRow
              label="Bo góc card"
              value={config.cornerRadius}
              onChange={(v) => updateConfig('cornerRadius', v as 'none' | 'sm' | 'lg')}
              options={[
                { value: 'none', label: 'Không bo' },
                { value: 'sm', label: 'Bo ít' },
                { value: 'lg', label: 'Bo nhiều' },
              ]}
            />
          </ControlCard>

          <ControlCard title="Thông tin hiển thị">
            <ToggleRow
              label="Hiển thị trình độ"
              description="Hiện trình độ yêu cầu (ví dụ: Trung bình, Khá)"
              checked={config.showLevel}
              onChange={(v) => updateConfig('showLevel', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Hiển thị chi phí"
              description="Hiện chi phí ước lượng mỗi buổi chơi"
              checked={config.showPrice}
              onChange={(v) => updateConfig('showPrice', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Hiển thị địa chỉ"
              description="Hiện địa chỉ chi tiết của sân đấu"
              checked={config.showDistance}
              onChange={(v) => updateConfig('showDistance', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Uy tín chủ kèo"
              description="Hiện đánh giá sao của người tạo kèo"
              checked={config.showHostRating}
              onChange={(v) => updateConfig('showHostRating', v)}
              accentColor={brandColor}
            />
          </ControlCard>

          <ControlCard title="Module liên quan">
            <ExperienceModuleLink
              enabled={matchesModule?.enabled ?? false}
              href="/system/modules/matches"
              icon={RacketIcon}
              title="Module Ghép kèo"
              colorScheme="green"
            />
            <div className="mt-4 p-3 rounded-lg border border-slate-100 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-500">
              Cấu hình trải nghiệm này sẽ tự động vô hiệu hóa nếu Module Ghép kèo bị tắt trong trang quản lý module.
            </div>
          </ControlCard>

          <ControlCard title="Màu thương hiệu">
            <ColorConfigCard
              primary={brandColor}
              secondary={secondaryColor}
              mode={colorMode}
              onPrimaryChange={setBrandColor}
              onSecondaryChange={setSecondaryColor}
              onModeChange={setColorMode}
            />
          </ControlCard>

          <Card className="p-2 lg:col-span-4">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <ExampleLinks
                links={[{ label: 'Trang ghép kèo công khai', url: '/matches' }]}
                color={brandColor}
                compact
              />
              <ExperienceHintCard hints={HINTS} />
            </div>
          </Card>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Eye size={18} /> Live Preview
            </CardTitle>
            <div className="flex items-center gap-3">
              <LayoutTabs
                layouts={LAYOUT_STYLES}
                activeLayout={config.layoutStyle}
                onChange={(layout) => updateConfig('layoutStyle', layout)}
                accentColor={brandColor}
              />
              <DeviceToggle value={previewDevice} onChange={setPreviewDevice} size="sm" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className={`mx-auto transition-all duration-300 ${deviceWidths[previewDevice]}`}>
            <BrowserFrame url="yoursite.com/matches">
              <MatchesPreview
                config={config}
                brandColor={brandColor}
                device={previewDevice}
              />
            </BrowserFrame>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Style hiện tại: <strong className="text-slate-700 dark:text-slate-300">{LAYOUT_STYLES.find(s => s.id === config.layoutStyle)?.label}</strong>
            {' • '}{previewDevice === 'desktop' && 'Desktop (1920px)'}{previewDevice === 'tablet' && 'Tablet (768px)'}{previewDevice === 'mobile' && 'Mobile (375px)'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
