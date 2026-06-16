'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { Eye, Loader2, Save } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { RacketIcon } from '@/components/icons/RacketIcon';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/app/admin/components/ui';
import { useBrandColors } from '@/components/site/hooks';
import {
  ExampleLinks,
  ExperienceHintCard,
  ExperienceModuleLink,
  MatchesListPreview,
} from '@/components/experiences';
import {
  BrowserFrame,
  ColorConfigCard,
  ControlCard,
  DeviceToggle,
  LayoutTabs,
  SelectRow,
  ToggleRow,
  deviceWidths,
  type DeviceType,
  type LayoutOption,
} from '@/components/experiences/editor';
import { EXPERIENCE_NAMES, MESSAGES, useExperienceConfig, useExperienceSave } from '@/lib/experiences';

type ListLayoutStyle = 'grid' | 'sidebar' | 'list';
type PaginationType = 'pagination' | 'infiniteScroll';
type MatchListCornerRadius = 'none' | 'sm' | 'lg';

type LayoutConfig = {
  paginationType: PaginationType;
  showSearch: boolean;
  showLocationFilters: boolean;
  showLevelFilter: boolean;
  showGeoFilter: boolean;
  postsPerPage: number;
};

type MatchesExperienceConfig = {
  layoutStyle: ListLayoutStyle;
  gridColumns: number;
  layouts: Record<ListLayoutStyle, LayoutConfig>;
  cornerRadius: MatchListCornerRadius;
  showLevel: boolean;
  showPrice: boolean;
  showDistance: boolean;
  showHostRating: boolean;
  darkModePremiumBorder: boolean;
  showDetailButton: boolean;
  detailButtonText: string;
};

const EXPERIENCE_KEY = 'matches_list_ui';

const LAYOUT_STYLES: LayoutOption<ListLayoutStyle>[] = [
  { description: 'Hiển thị dạng lưới card rộng rãi', id: 'grid', label: 'Grid' },
  { description: 'Sidebar filters + danh sách kèo', id: 'sidebar', label: 'Sidebar' },
  { description: 'Hiển thị dạng danh sách hàng ngang', id: 'list', label: 'List' },
];

const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  paginationType: 'pagination',
  showSearch: true,
  showLocationFilters: true,
  showLevelFilter: true,
  showGeoFilter: true,
  postsPerPage: 12,
};

const DEFAULT_CONFIG: MatchesExperienceConfig = {
  layoutStyle: 'grid',
  gridColumns: 3,
  layouts: {
    grid: { ...DEFAULT_LAYOUT_CONFIG },
    sidebar: { ...DEFAULT_LAYOUT_CONFIG },
    list: { ...DEFAULT_LAYOUT_CONFIG },
  },
  cornerRadius: 'lg',
  showLevel: true,
  showPrice: true,
  showDistance: true,
  showHostRating: true,
  darkModePremiumBorder: false,
  showDetailButton: false,
  detailButtonText: 'Chi tiết',
};

const HINTS = [
  'Ghép kèo là experience dạng danh sách, dùng chung quy tắc Grid / Sidebar / List như Product List.',
  'Search, bộ lọc khu vực, trình độ và định vị là cấu hình theo từng layout.',
  'Phân trang và số item mỗi trang phải đọc từ experience config, không hard-code trong public page.',
  'Thông tin thẻ chỉ điều khiển phần meta của card, không thay thế filter danh sách.',
];

const normalizeLayoutStyle = (value?: string): ListLayoutStyle => {
  if (value === 'grid' || value === 'sidebar' || value === 'list') return value;
  return 'grid';
};

const normalizePaginationType = (value?: string | boolean): PaginationType => {
  if (value === 'infiniteScroll' || value === false) return 'infiniteScroll';
  return 'pagination';
};

const normalizePostsPerPage = (value?: number) => {
  const next = Number(value ?? DEFAULT_LAYOUT_CONFIG.postsPerPage);
  if (!Number.isFinite(next)) return DEFAULT_LAYOUT_CONFIG.postsPerPage;
  return Math.max(6, Math.min(48, Math.round(next)));
};

const normalizeLayoutConfig = (cfg?: Partial<LayoutConfig>, root?: Partial<LayoutConfig>): LayoutConfig => ({
  paginationType: normalizePaginationType(cfg?.paginationType ?? root?.paginationType),
  showSearch: cfg?.showSearch ?? root?.showSearch ?? true,
  showLocationFilters: cfg?.showLocationFilters ?? root?.showLocationFilters ?? true,
  showLevelFilter: cfg?.showLevelFilter ?? root?.showLevelFilter ?? true,
  showGeoFilter: cfg?.showGeoFilter ?? root?.showGeoFilter ?? true,
  postsPerPage: normalizePostsPerPage(cfg?.postsPerPage ?? root?.postsPerPage),
});

export default function MatchesExperiencePage() {
  const experienceSetting = useQuery(api.settings.getByKey, { key: EXPERIENCE_KEY });
  const matchesModule = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const brandColors = useBrandColors();
  const [brandColor, setBrandColor] = useState(brandColors.primary);
  const [secondaryColor, setSecondaryColor] = useState(brandColors.secondary || '');
  const [colorMode, setColorMode] = useState<'single' | 'dual'>(brandColors.mode || 'single');
  const [previewDevice, setPreviewDevice] = useState<DeviceType>('desktop');

  const serverConfig = useMemo<MatchesExperienceConfig>(() => {
    const raw = experienceSetting?.value as (Partial<MatchesExperienceConfig> & Partial<LayoutConfig>) | undefined;
    const layoutStyle = normalizeLayoutStyle(raw?.layoutStyle);

    return {
      layoutStyle,
      gridColumns: raw?.gridColumns ?? 3,
      layouts: {
        grid: normalizeLayoutConfig(raw?.layouts?.grid, raw),
        sidebar: normalizeLayoutConfig(raw?.layouts?.sidebar, raw),
        list: normalizeLayoutConfig(raw?.layouts?.list, raw),
      },
      cornerRadius: raw?.cornerRadius ?? 'lg',
      showLevel: raw?.showLevel ?? true,
      showPrice: raw?.showPrice ?? true,
      showDistance: raw?.showDistance ?? true,
      showHostRating: raw?.showHostRating ?? true,
      darkModePremiumBorder: raw?.darkModePremiumBorder ?? false,
      showDetailButton: raw?.showDetailButton ?? false,
      detailButtonText: raw?.detailButtonText ?? 'Chi tiết',
    };
  }, [experienceSetting?.value]);

  const isLoading = experienceSetting === undefined || matchesModule === undefined;
  const { config, setConfig, hasChanges } = useExperienceConfig(serverConfig, DEFAULT_CONFIG, isLoading);
  const currentLayoutConfig = config.layouts[config.layoutStyle] ?? DEFAULT_LAYOUT_CONFIG;

  const beforeSaveTransform = (rawConfig: unknown) => {
    const value = rawConfig as MatchesExperienceConfig;
    return {
      ...value,
      layoutStyle: normalizeLayoutStyle(value.layoutStyle),
      gridColumns: value.gridColumns === 4 ? 4 : 3,
      detailButtonText: value.detailButtonText.trim() || 'Chi tiết',
      layouts: {
        grid: normalizeLayoutConfig(value.layouts.grid),
        sidebar: normalizeLayoutConfig(value.layouts.sidebar),
        list: normalizeLayoutConfig(value.layouts.list),
      },
    };
  };

  const { handleSave, isSaving } = useExperienceSave(
    EXPERIENCE_KEY,
    config,
    MESSAGES.saveSuccess(EXPERIENCE_NAMES[EXPERIENCE_KEY] || 'Danh sách Ghép kèo'),
    undefined,
    beforeSaveTransform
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

  const updateLayoutConfig = <K extends keyof LayoutConfig>(
    key: K,
    value: LayoutConfig[K]
  ) => {
    setConfig(prev => ({
      ...prev,
      layouts: {
        ...prev.layouts,
        [prev.layoutStyle]: {
          ...DEFAULT_LAYOUT_CONFIG,
          ...prev.layouts[prev.layoutStyle],
          [key]: value,
        },
      },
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
            <h1 className="text-2xl font-bold">Danh sách Ghép kèo</h1>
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
          <span>{hasChanges ? 'Lưu' : 'Đã lưu'}</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thiết lập hiển thị</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

          <ControlCard title="Khối danh sách">
            <ToggleRow
              label="Tìm kiếm"
              checked={currentLayoutConfig.showSearch}
              onChange={(v) => updateLayoutConfig('showSearch', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Bộ lọc khu vực"
              description="Tỉnh, Quận/Huyện, Phường/Xã"
              checked={currentLayoutConfig.showLocationFilters}
              onChange={(v) => updateLayoutConfig('showLocationFilters', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Bộ lọc trình độ"
              checked={currentLayoutConfig.showLevelFilter}
              onChange={(v) => updateLayoutConfig('showLevelFilter', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Định vị gần tôi"
              checked={currentLayoutConfig.showGeoFilter}
              onChange={(v) => updateLayoutConfig('showGeoFilter', v)}
              accentColor={brandColor}
            />
            <SelectRow
              label="Bo góc"
              value={config.cornerRadius}
              onChange={(v) => updateConfig('cornerRadius', v as MatchListCornerRadius)}
              options={[
                { value: 'none', label: 'Không bo' },
                { value: 'sm', label: 'Bo ít' },
                { value: 'lg', label: 'Bo nhiều' },
              ]}
            />
            <SelectRow
              label="Số cột (Desktop)"
              value={String(config.gridColumns)}
              onChange={(v) => updateConfig('gridColumns', Number(v))}
              options={[
                { value: '3', label: '3 cột' },
                { value: '4', label: '4 cột' },
              ]}
            />
          </ControlCard>

          <ControlCard title="Phân trang">
            <SelectRow
              label="Kiểu"
              value={currentLayoutConfig.paginationType}
              onChange={(v) => updateLayoutConfig('paginationType', v as PaginationType)}
              options={[
                { value: 'pagination', label: 'Phân trang' },
                { value: 'infiniteScroll', label: 'Cuộn vô hạn' },
              ]}
            />
            <SelectRow
              label="Kèo mỗi trang"
              value={String(currentLayoutConfig.postsPerPage)}
              onChange={(v) => updateLayoutConfig('postsPerPage', Number(v))}
              options={[
                { value: '12', label: '12' },
                { value: '20', label: '20' },
                { value: '24', label: '24' },
                { value: '48', label: '48' },
              ]}
            />
          </ControlCard>

          <ControlCard title="Thông tin thẻ">
            <ToggleRow
              label="Hiển thị trình độ"
              checked={config.showLevel}
              onChange={(v) => updateConfig('showLevel', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Hiển thị chi phí"
              checked={config.showPrice}
              onChange={(v) => updateConfig('showPrice', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Hiển thị địa chỉ"
              checked={config.showDistance}
              onChange={(v) => updateConfig('showDistance', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Uy tín chủ kèo"
              checked={config.showHostRating}
              onChange={(v) => updateConfig('showHostRating', v)}
              accentColor={brandColor}
            />
            <ToggleRow
              label="Nút xem chi tiết"
              checked={config.showDetailButton}
              onChange={(v) => updateConfig('showDetailButton', v)}
              accentColor={brandColor}
            />
            {config.showDetailButton && (
              <label className="block pt-1">
                <span className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">Nhãn nút</span>
                <Input
                  value={config.detailButtonText}
                  onChange={(event) => updateConfig('detailButtonText', event.target.value)}
                  className="h-8 text-xs"
                />
              </label>
            )}
          </ControlCard>

          <ControlCard title="Chế độ tối">
            <ToggleRow
              label="Premium dark border"
              description="Viền card nổi hơn trong dark mode"
              checked={config.darkModePremiumBorder}
              onChange={(v) => updateConfig('darkModePremiumBorder', v)}
              accentColor={brandColor}
            />
          </ControlCard>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Module & liên kết</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ControlCard title="Module liên quan">
            <ExperienceModuleLink
              enabled={matchesModule?.enabled ?? false}
              href="/system/modules/matches"
              icon={RacketIcon}
              title="Module Ghép kèo"
              colorScheme="green"
            />
            <div className="mt-4 p-3 rounded-lg border border-slate-100 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-500">
              Public page sẽ tự tắt nếu module Ghép kèo bị vô hiệu hóa.
            </div>
          </ControlCard>

          <Card className="p-2">
            <div className="mb-2">
              <ExampleLinks
                links={[{ label: 'Trang danh sách', url: '/matches' }]}
                color={brandColor}
                compact
              />
            </div>
            <ExperienceHintCard hints={HINTS} />
          </Card>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Eye size={18} /> Preview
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
              <MatchesListPreview
                layoutStyle={config.layoutStyle}
                gridColumns={config.gridColumns}
                paginationType={currentLayoutConfig.paginationType}
                showSearch={currentLayoutConfig.showSearch}
                showLocationFilters={currentLayoutConfig.showLocationFilters}
                showLevelFilter={currentLayoutConfig.showLevelFilter}
                showGeoFilter={currentLayoutConfig.showGeoFilter}
                showLevel={config.showLevel}
                showPrice={config.showPrice}
                showDistance={config.showDistance}
                showHostRating={config.showHostRating}
                showDetailButton={config.showDetailButton}
                detailButtonText={config.detailButtonText}
                cornerRadius={config.cornerRadius}
                brandColor={brandColor}
                secondaryColor={secondaryColor}
                colorMode={colorMode}
                device={previewDevice}
              />
            </BrowserFrame>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Style: <strong className="text-slate-700 dark:text-slate-300">{LAYOUT_STYLES.find(s => s.id === config.layoutStyle)?.label}</strong>
            {' • '}{previewDevice === 'desktop' && 'Desktop (1920px)'}{previewDevice === 'tablet' && 'Tablet (768px)'}{previewDevice === 'mobile' && 'Mobile (375px)'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
