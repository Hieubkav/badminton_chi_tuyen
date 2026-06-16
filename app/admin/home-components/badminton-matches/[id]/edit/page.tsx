'use client';

import React, { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { useTypeColorOverrideState } from '../../../_shared/hooks/useTypeColorOverride';
import { useTypeFontOverrideState } from '../../../_shared/hooks/useTypeFontOverride';
import { HeaderConfigSection } from '../../../_shared/components/HeaderConfigSection';
import { useFormSectionsState } from '../../../_shared/hooks/useFormSectionsState';
import { DEFAULT_SECTION_SPACING, type SectionSpacing } from '../../../_shared/types/sectionSpacing';
import { Label } from '@/app/admin/components/ui';
import { Calendar, Loader2, MapPin, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import { PreviewWrapper, usePreviewDark } from '../../../_shared/components/PreviewWrapper';
import { usePreviewDevice, deviceWidths } from '../../../_shared/hooks/usePreviewDevice';
import { BrowserFrame } from '../../../_shared/components/BrowserFrame';
import { getMatchesColorTokens } from '../../../badminton-matches/_lib/colors';

// New shared components for consistency
import { TypeColorOverrideCard } from '../../../_shared/components/TypeColorOverrideCard';
import { TypeFontOverrideCard } from '../../../_shared/components/TypeFontOverrideCard';
import { HomeComponentDisplaySettingsSection } from '../../../_shared/components/HomeComponentDisplaySettingsSection';
import { FormSectionsToggleAllButton } from '../../../_shared/components/FormSectionsToggleAllButton';
import { HomeComponentStickyFooter } from '@/app/admin/home-components/_shared/components/HomeComponentStickyFooter';
import { getSuggestedSecondary } from '../../../_shared/lib/typeColorOverride';

const COMPONENT_TYPE = 'BadmintonMatches';

const MATCHES_STYLES = [
  { id: 'grid', label: 'Grid 3 cột' },
  { id: 'list', label: 'Danh sách ngang' },
  { id: 'slider', label: 'Slider / Carousel' }
];

const MOCK_MATCHES = [
  {
    id: '1',
    title: 'Giao lưu cầu lông sân Viettel Q10 - Sân 3',
    level: 'Trung bình - Khá',
    price: 55000,
    address: '285 CMT8, Quận 10, TP.HCM',
    host: 'Phạm Minh Hoàng',
    rating: 4.9,
    slots: '5/8',
  },
  {
    id: '2',
    title: 'Tìm 2 đồng đội đánh sáng CN sân Kỳ Hòa',
    level: 'Khá - Tốt',
    price: 60000,
    address: 'Sân Kỳ Hòa, Sư Vạn Hạnh, Quận 10',
    host: 'Nguyễn Văn B',
    rating: 4.7,
    slots: '6/8',
  },
  {
    id: '3',
    title: 'Kèo giao lưu tối thứ 3 sân Tao Đàn Q1',
    level: 'Mọi trình độ',
    price: 50000,
    address: 'Sân Tao Đàn, Quận 1, TP.HCM',
    host: 'Lê Văn C',
    rating: 4.5,
    slots: '4/8',
  }
];

export default function BadmintonMatchesEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const component = useQuery(api.homeComponents.getById, { id: id as Id<'homeComponents'> });
  const updateMutation = useMutation(api.homeComponents.update);

  const { customState, effectiveColors, showCustomBlock, setCustomState, systemColors: _systemColors } = useTypeColorOverrideState(COMPONENT_TYPE, { seedCustomFromSettingsWhenTypeEmpty: true });
  const { customState: customFontState, effectiveFont, showCustomBlock: showFontCustomBlock, setCustomState: setCustomFontState } = useTypeFontOverrideState(COMPONENT_TYPE, { seedCustomFromSettingsWhenTypeEmpty: true });

  const [title, setTitle] = useState('');
  const [active, setActive] = useState(true);
  const [layoutStyle, setLayoutStyle] = useState<'grid' | 'list' | 'slider'>('grid');
  const [itemCount, setItemCount] = useState(3);
  const [showLevel, setShowLevel] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showDistance, setShowDistance] = useState(true);
  const [sortBy, setSortBy] = useState<'latest' | 'nearest'>('latest');
  const [buttonText, setButtonText] = useState('Xem tất cả kèo');
  const [cornerRadius, setCornerRadius] = useState<'none' | 'sm' | 'lg'>('lg');

  // Header config state
  const [hideHeader, setHideHeader] = useState(false);
  const [showTitleHeader, setShowTitleHeader] = useState(true);
  const [showSubtitle, setShowSubtitle] = useState(true);
  const [headerSubtitle, setHeaderSubtitle] = useState('');
  const [headerAlign, setHeaderAlign] = useState<'left' | 'center' | 'right'>('center');
  const [titleColorPrimary, setTitleColorPrimary] = useState(false);
  const [subtitleAboveTitle, setSubtitleAboveTitle] = useState(false);
  const [uppercaseText, setUppercaseText] = useState(false);
  const [showBadge, setShowBadge] = useState(true);
  const [badgeText, setBadgeText] = useState('');
  const [spacing, setSpacing] = useState<SectionSpacing>(DEFAULT_SECTION_SPACING);
  const { openSections, toggleSection, hasClosedSection, handleToggleAll } = useFormSectionsState(['header', 'config', 'colors', 'fonts'], false);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { device, setDevice } = usePreviewDevice();
  const { isDark } = usePreviewDark();

  useEffect(() => {
    if (component) {
      setTitle(component.title);
      setActive(component.active);
      
      const config = component.config || {};
      setLayoutStyle(config.layoutStyle ?? 'grid');
      setItemCount(config.itemCount ?? 3);
      setShowLevel(config.showLevel ?? true);
      setShowPrice(config.showPrice ?? true);
      setShowDistance(config.showDistance ?? true);
      setSortBy(config.sortBy ?? 'latest');
      setButtonText(config.buttonText ?? 'Xem tất cả kèo');
      setCornerRadius(config.cornerRadius ?? 'lg');
      
      setHideHeader(config.hideHeader ?? false);
      setShowTitleHeader(config.showTitle ?? true);
      setShowSubtitle(config.showSubtitle ?? true);
      setHeaderSubtitle(config.subtitle ?? '');
      setHeaderAlign(config.headerAlign ?? 'center');
      setTitleColorPrimary(config.titleColorPrimary ?? false);
      setSubtitleAboveTitle(config.subtitleAboveTitle ?? false);
      setUppercaseText(config.uppercaseText ?? false);
      setShowBadge(config.showBadge ?? true);
      setBadgeText(config.badgeText ?? '');
      setSpacing(config.spacing ?? DEFAULT_SECTION_SPACING);
    }
  }, [component]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await updateMutation({
        id: id as Id<'homeComponents'>,
        active,
        title,
        config: {
          layoutStyle,
          itemCount,
          showLevel,
          showPrice,
          showDistance,
          sortBy,
          buttonText,
          cornerRadius,
          // Header fields
          hideHeader,
          showTitle: showTitleHeader,
          showSubtitle,
          subtitle: headerSubtitle,
          headerAlign,
          titleColorPrimary,
          subtitleAboveTitle,
          uppercaseText,
          showBadge,
          badgeText,
          spacing,
          noVerticalMargin: spacing === 'none',
        }
      });
      toast.success('Đã cập nhật component thành công');
    } catch (error) {
      toast.error('Lỗi khi cập nhật component');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (component === undefined) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const brandColor = effectiveColors.primary;
  const tokens = getMatchesColorTokens({ primary: brandColor, secondary: effectiveColors.secondary, mode: effectiveColors.mode, isDark });
  const fontStyle = { '--font-active': `var(${effectiveFont.fontVariable})` } as React.CSSProperties;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Chỉnh sửa Ghép kèo Cầu lông</h1>
          <Link href="/admin/home-components" className="text-sm text-blue-600 hover:underline">Quay lại danh sách</Link>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400'}`}>
            {active ? 'Đang hoạt động' : 'Tạm ẩn'}
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        <FormSectionsToggleAllButton hasClosedSection={hasClosedSection} onToggleAll={handleToggleAll} />

        <HeaderConfigSection
          hideHeader={hideHeader}
          title={title}
          showTitle={showTitleHeader}
          subtitle={headerSubtitle}
          showSubtitle={showSubtitle}
          headerAlign={headerAlign}
          titleColorPrimary={titleColorPrimary}
          subtitleAboveTitle={subtitleAboveTitle}
          uppercaseText={uppercaseText}
          showBadge={showBadge}
          badgeText={badgeText}
          onHideHeaderChange={setHideHeader}
          onTitleChange={setTitle}
          onShowTitleChange={setShowTitleHeader}
          onSubtitleChange={setHeaderSubtitle}
          onShowSubtitleChange={setShowSubtitle}
          onHeaderAlignChange={setHeaderAlign}
          onTitleColorPrimaryChange={setTitleColorPrimary}
          onSubtitleAboveTitleChange={setSubtitleAboveTitle}
          onUppercaseTextChange={setUppercaseText}
          onShowBadgeChange={setShowBadge}
          onBadgeTextChange={setBadgeText}
          expanded={openSections.header}
          onExpandedChange={(value) => toggleSection('header', value)}
          titleRequired={true}
          titleLabel="Tiêu đề section"
          titlePlaceholder="VD: Ghép kèo Cầu lông, Kèo đấu sôi động..."
        />

        <HomeComponentDisplaySettingsSection
          open={openSections.config}
          onOpenChange={(value) => toggleSection('config', value)}
          cornerRadius={cornerRadius}
          onCornerRadiusChange={setCornerRadius}
          spacing={spacing}
          onSpacingChange={setSpacing}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Số lượng kèo hiển thị</Label>
                <select
                  value={itemCount}
                  onChange={(e) => setItemCount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all"
                >
                  <option value={3}>3 kèo</option>
                  <option value={6}>6 kèo</option>
                  <option value={9}>9 kèo</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Sắp xếp theo</Label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'latest' | 'nearest')}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all"
                >
                  <option value="latest">Mới nhất</option>
                  <option value="nearest">Gần nhất (Nếu có định vị)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Chữ hiển thị trên nút Xem tất cả</Label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  placeholder="VD: Xem tất cả kèo"
                  className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="space-y-4 border-l border-slate-150 pl-0 md:pl-6 dark:border-slate-800">
              <Label className="block mb-2 font-semibold text-slate-700 dark:text-slate-300">Tùy chọn hiển thị thông tin</Label>
              
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showLevel}
                  onChange={(e) => setShowLevel(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị trình độ yêu cầu</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPrice}
                  onChange={(e) => setShowPrice(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị chi phí/buổi</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showDistance}
                  onChange={(e) => setShowDistance(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị địa điểm sân đấu</span>
              </label>
            </div>
          </div>
        </HomeComponentDisplaySettingsSection>

        {showCustomBlock && (
          <TypeColorOverrideCard
            title="Màu custom cho Ghép kèo Cầu lông"
            enabled={customState.enabled}
            mode={customState.mode}
            primary={customState.primary}
            secondary={customState.secondary}
            onEnabledChange={(next) => setCustomState((prev) => ({ ...prev, enabled: next }))}
            onModeChange={(next) => setCustomState((prev) => {
              if (next === 'single') {
                return { ...prev, mode: next, secondary: prev.primary };
              }
              if (prev.mode === 'single') {
                return { ...prev, mode: next, secondary: getSuggestedSecondary(prev.primary) };
              }
              return { ...prev, mode: next };
            })}
            onPrimaryChange={(value) => setCustomState((prev) => ({
              ...prev,
              primary: value,
              secondary: prev.mode === 'single' ? value : prev.secondary,
            }))}
            onSecondaryChange={(value) => setCustomState((prev) => ({
              ...prev,
              secondary: prev.mode === 'single' ? prev.primary : value,
            }))}
          />
        )}

        {showFontCustomBlock && (
          <TypeFontOverrideCard
            title="Font custom cho Ghép kèo Cầu lông"
            enabled={customFontState.enabled}
            fontKey={customFontState.fontKey}
            compact
            toggleLabel="Custom"
            fontLabel="Font"
            onEnabledChange={(next) => setCustomFontState((prev) => ({ ...prev, enabled: next }))}
            onFontChange={(next) => setCustomFontState((prev) => ({ ...prev, fontKey: next }))}
          />
        )}

        <PreviewWrapper
          title={`Preview Kèo đấu Cầu lông (${itemCount} kèo)`}
          device={device}
          setDevice={setDevice}
          previewStyle={layoutStyle}
          setPreviewStyle={(style) => setLayoutStyle(style as any)}
          styles={MATCHES_STYLES}
          deviceWidthClass={deviceWidths[device]}
          fontStyle={fontStyle}
          fontClassName="font-active"
        >
          <BrowserFrame url="yoursite.com/matches">
            <div 
              className="p-6 md:p-8 transition-colors duration-300"
              style={{ backgroundColor: tokens.sectionBg }}
            >
              {!hideHeader && (
                <div className={`mb-8 text-${headerAlign}`}>
                  {showBadge && badgeText && (
                    <span 
                      className="inline-block px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider mb-2"
                      style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
                    >
                      {badgeText}
                    </span>
                  )}
                  {showTitleHeader && (
                    <h2 
                      className={`text-2xl font-extrabold ${uppercaseText ? 'uppercase' : ''}`}
                      style={{ color: tokens.titleText }}
                    >
                      {title}
                    </h2>
                  )}
                  {showSubtitle && headerSubtitle && (
                    <p className="text-sm mt-2" style={{ color: tokens.bodyText }}>{headerSubtitle}</p>
                  )}
                </div>
              )}

              <div className={
                layoutStyle === 'list' && device === 'desktop' 
                  ? 'space-y-4' 
                  : layoutStyle === 'slider'
                    ? 'flex gap-6 overflow-x-auto pb-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
                    : 'grid grid-cols-1 md:grid-cols-3 gap-6'
              }>
                {MOCK_MATCHES.slice(0, itemCount).map((match) => {
                  const isHorizontal = layoutStyle === 'list' && device === 'desktop';
                  const roundedClass = cornerRadius === 'none' 
                    ? 'rounded-none' 
                    : cornerRadius === 'sm' 
                      ? 'rounded-sm' 
                      : 'rounded-xl';

                  return (
                    <div 
                      key={match.id}
                      className={`border transition-all duration-300 flex ${roundedClass} ${
                        isHorizontal ? 'flex-row items-center justify-between p-6 gap-6' : 'flex-col p-5'
                      } ${layoutStyle === 'slider' ? 'w-80 shrink-0' : 'w-full'}`}
                      style={{ 
                        backgroundColor: tokens.cardBg, 
                        borderColor: tokens.cardBorder 
                      }}
                    >
                      <div className={isHorizontal ? 'flex-1 min-w-0' : 'w-full'}>
                        <div className="flex items-center gap-2 mb-3">
                          <span 
                            className="px-2.5 py-1 text-xs font-semibold rounded-full"
                            style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
                          >
                            Cầu lông
                          </span>
                          {showLevel && (
                            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400">
                              {match.level}
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-base mb-2 line-clamp-2" style={{ color: tokens.titleText }}>
                          {match.title}
                        </h3>

                        <div className="space-y-2 text-xs mb-4" style={{ color: tokens.bodyText }}>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>18:00 - 20:00 · Hôm nay</span>
                          </div>
                          {showDistance && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              <span className="line-clamp-1">{match.address}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={`flex justify-between items-center ${isHorizontal ? 'gap-6 shrink-0' : 'border-t pt-3 mt-auto'}`} style={{ borderTopColor: isHorizontal ? 'transparent' : tokens.cardBorder }}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px]"
                            style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
                          >
                            {match.host.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold" style={{ color: tokens.titleText }}>{match.host}</p>
                            <div className="flex items-center gap-0.5 text-[9px] text-amber-500">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>{match.rating}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          {showPrice && (
                            <p className="text-sm font-bold" style={{ color: tokens.priceText }}>
                              {match.price.toLocaleString('vi-VN')}đ
                            </p>
                          )}
                          <p className="text-[9px] flex items-center gap-0.5 justify-end" style={{ color: tokens.bodyText }}>
                            <Users className="w-3.5 h-3.5" />
                            Slot: {match.slots}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {buttonText && (
                <div className="mt-8 text-center">
                  <button 
                    type="button"
                    className="px-6 py-2.5 rounded-full text-white font-semibold text-sm shadow-sm hover:shadow transition-all"
                    style={{ backgroundColor: tokens.ctaBg, color: tokens.ctaText }}
                  >
                    {buttonText}
                  </button>
                </div>
              )}
            </div>
          </BrowserFrame>
        </PreviewWrapper>

        <HomeComponentStickyFooter
          active={active}
          onActiveChange={setActive}
          isSubmitting={isSubmitting}
          submitLabel="Lưu thay đổi"
          onCancel={() => router.push('/admin/home-components')}
        />
      </form>
    </div>
  );
}
