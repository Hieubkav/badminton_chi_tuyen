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
import { Calendar, Loader2, MapPin, Star, Users, ChevronLeft, ChevronRight, Search, Plus, LocateFixed } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import { toast } from 'sonner';
import { PreviewWrapper, usePreviewDark } from '../../../_shared/components/PreviewWrapper';
import { usePreviewDevice, deviceWidths } from '../../../_shared/hooks/usePreviewDevice';
import { BrowserFrame } from '../../../_shared/components/BrowserFrame';
import { getMatchesColorTokens } from '../../../badminton-matches/_lib/colors';
import { MATCH_LEVEL_LABELS } from '@/lib/matches/constants';
import { MatchCountdown } from '@/components/matches/MatchCountdown';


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
    level: MATCH_LEVEL_LABELS.medium,
    price: 55000,
    address: '285 CMT8, Quận 10, TP.HCM',
    host: 'Phạm Minh Hoàng',
    trustCount: 18,
    slots: '5/8',
  },
  {
    id: '2',
    title: 'Tìm 2 đồng đội đánh sáng CN sân Kỳ Hòa',
    level: MATCH_LEVEL_LABELS.advanced,
    price: 60000,
    address: 'Sân Kỳ Hòa, Sư Vạn Hạnh, Quận 10',
    host: 'Nguyễn Văn B',
    trustCount: 12,
    slots: '6/8',
  },
  {
    id: '3',
    title: 'Kèo giao lưu tối thứ 3 sân Tao Đàn Q1',
    level: MATCH_LEVEL_LABELS.all,
    price: 50000,
    address: 'Sân Tao Đàn, Quận 1, TP.HCM',
    host: 'Lê Văn C',
    trustCount: 9,
    slots: '4/8',
  },
  {
    id: '4',
    title: 'Kèo giao lưu tối thứ 5 sân Kỳ Hòa',
    level: MATCH_LEVEL_LABELS.medium,
    price: 45000,
    address: 'Sân Kỳ Hòa, Quận 10, TP.HCM',
    host: 'Trần Văn D',
    trustCount: 7,
    slots: '3/8',
  },
  {
    id: '5',
    title: 'Giao lưu cuối tuần sân Viettel Q10 - Sân 1',
    level: MATCH_LEVEL_LABELS.advanced,
    price: 65000,
    address: '285 CMT8, Quận 10, TP.HCM',
    host: 'Phạm Minh Hoàng',
    trustCount: 18,
    slots: '7/8',
  },
  {
    id: '6',
    title: 'Kèo đấu giao lưu tối thứ 7 sân Tao Đàn',
    level: MATCH_LEVEL_LABELS.beginner,
    price: 40000,
    address: 'Sân Tao Đàn, Quận 1, TP.HCM',
    host: 'Nguyễn Thị E',
    trustCount: 14,
    slots: '2/8',
  }
];

const toSnapshot = (payload: {
  title: string;
  active: boolean;
  layoutStyle: 'grid' | 'list' | 'slider';
  itemCount: number;
  showLevel: boolean;
  showPrice: boolean;
  showDistance: boolean;
  showSearch: boolean;
  showLocationFilters: boolean;
  showLevelFilter: boolean;
  sortBy: 'latest' | 'nearest';
  buttonText: string;
  cornerRadius: 'none' | 'sm' | 'lg';
  desktopColumns: number;
  hideHeader: boolean;
  showTitleHeader: boolean;
  showSubtitle: boolean;
  headerSubtitle: string;
  headerAlign: 'left' | 'center' | 'right';
  titleColorPrimary: boolean;
  subtitleAboveTitle: boolean;
  uppercaseText: boolean;
  showBadge: boolean;
  badgeText: string;
  spacing: SectionSpacing;
}) => JSON.stringify(payload);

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
  const [showSearch, setShowSearch] = useState(true);
  const [showLocationFilters, setShowLocationFilters] = useState(true);
  const [showLevelFilter, setShowLevelFilter] = useState(true);
  const [sortBy, setSortBy] = useState<'latest' | 'nearest'>('latest');
  const [buttonText, setButtonText] = useState('Xem tất cả kèo');
  const [cornerRadius, setCornerRadius] = useState<'none' | 'sm' | 'lg'>('lg');
  const [desktopColumns, setDesktopColumns] = useState<3 | 4>(3);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);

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

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true,
  });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;
    const updateScrollState = () => {
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
    };
    updateScrollState();
    emblaApi.on('select', updateScrollState);
    emblaApi.on('reInit', updateScrollState);
    return () => {
      emblaApi.off('select', updateScrollState);
      emblaApi.off('reInit', updateScrollState);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (component) {
      const config = component.config || {};
      const valLayoutStyle = config.layoutStyle ?? 'grid';
      const valItemCount = config.itemCount ?? 3;
      const valShowLevel = config.showLevel ?? true;
      const valShowPrice = config.showPrice ?? true;
      const valShowDistance = config.showDistance ?? true;
      const valShowSearch = config.showSearch ?? true;
      const valShowLocationFilters = config.showLocationFilters ?? true;
      const valShowLevelFilter = config.showLevelFilter ?? true;
      const valSortBy = config.sortBy ?? 'latest';
      const valButtonText = config.buttonText ?? 'Xem tất cả kèo';
      const valCornerRadius = config.cornerRadius ?? 'lg';
      const valDesktopColumns = (config.desktopColumns === 3 || config.desktopColumns === 4) ? config.desktopColumns : 3;
      
      const valHideHeader = config.hideHeader ?? false;
      const valShowTitleHeader = config.showTitle ?? true;
      const valShowSubtitle = config.showSubtitle ?? true;
      const valHeaderSubtitle = config.subtitle ?? '';
      const valHeaderAlign = config.headerAlign ?? 'center';
      const valTitleColorPrimary = config.titleColorPrimary ?? false;
      const valSubtitleAboveTitle = config.subtitleAboveTitle ?? false;
      const valUppercaseText = config.uppercaseText ?? false;
      const valShowBadge = config.showBadge ?? true;
      const valBadgeText = config.badgeText ?? '';
      const valSpacing = config.spacing ?? DEFAULT_SECTION_SPACING;
 
      setTitle(component.title);
      setActive(component.active);
      setLayoutStyle(valLayoutStyle);
      setItemCount(valItemCount);
      setShowLevel(valShowLevel);
      setShowPrice(valShowPrice);
      setShowDistance(valShowDistance);
      setShowSearch(valShowSearch);
      setShowLocationFilters(valShowLocationFilters);
      setShowLevelFilter(valShowLevelFilter);
      setSortBy(valSortBy);
      setButtonText(valButtonText);
      setCornerRadius(valCornerRadius);
      setDesktopColumns(valDesktopColumns);
      
      setHideHeader(valHideHeader);
      setShowTitleHeader(valShowTitleHeader);
      setShowSubtitle(valShowSubtitle);
      setHeaderSubtitle(valHeaderSubtitle);
      setHeaderAlign(valHeaderAlign);
      setTitleColorPrimary(valTitleColorPrimary);
      setSubtitleAboveTitle(valSubtitleAboveTitle);
      setUppercaseText(valUppercaseText);
      setShowBadge(valShowBadge);
      setBadgeText(valBadgeText);
      setSpacing(valSpacing);
 
      if (initialSnapshot === null) {
        const snapshot = toSnapshot({
          title: component.title,
          active: component.active,
          layoutStyle: valLayoutStyle,
          itemCount: valItemCount,
          showLevel: valShowLevel,
          showPrice: valShowPrice,
          showDistance: valShowDistance,
          showSearch: valShowSearch,
          showLocationFilters: valShowLocationFilters,
          showLevelFilter: valShowLevelFilter,
          sortBy: valSortBy,
          buttonText: valButtonText,
          cornerRadius: valCornerRadius,
          desktopColumns: valDesktopColumns,
          hideHeader: valHideHeader,
          showTitleHeader: valShowTitleHeader,
          showSubtitle: valShowSubtitle,
          headerSubtitle: valHeaderSubtitle,
          headerAlign: valHeaderAlign as any,
          titleColorPrimary: valTitleColorPrimary,
          subtitleAboveTitle: valSubtitleAboveTitle,
          uppercaseText: valUppercaseText,
          showBadge: valShowBadge,
          badgeText: valBadgeText,
          spacing: valSpacing,
        });
        setInitialSnapshot(snapshot);
      }
    }
  }, [component, initialSnapshot]);
 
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
          showSearch,
          showLocationFilters,
          showLevelFilter,
          sortBy,
          buttonText,
          cornerRadius,
          desktopColumns,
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
      setInitialSnapshot(currentSnapshot);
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

  const currentSnapshot = toSnapshot({
    title,
    active,
    layoutStyle,
    itemCount,
    showLevel,
    showPrice,
    showDistance,
    showSearch,
    showLocationFilters,
    showLevelFilter,
    sortBy,
    buttonText,
    cornerRadius,
    desktopColumns,
    hideHeader,
    showTitleHeader,
    showSubtitle,
    headerSubtitle,
    headerAlign,
    titleColorPrimary,
    subtitleAboveTitle,
    uppercaseText,
    showBadge,
    badgeText,
    spacing,
  });

  const hasChanges = initialSnapshot !== null && initialSnapshot !== currentSnapshot;

  const brandColor = effectiveColors.primary;
  const tokens = getMatchesColorTokens({ primary: brandColor, secondary: effectiveColors.secondary, mode: effectiveColors.mode, isDark });
  const fontStyle = { '--font-active': `var(${effectiveFont.fontVariable})` } as React.CSSProperties;

  const getSlideWidthClass = (dev: string, cols: 3 | 4) => {
    if (dev === 'mobile') return 'w-[85%]';
    if (dev === 'tablet') return cols === 3 ? 'w-1/3' : 'w-1/2';
    return cols === 3 ? 'w-1/3' : 'w-1/4';
  };

  const renderMatchCard = (match: typeof MOCK_MATCHES[0], isHorizontal: boolean, isSlider = false) => {
    const roundedClass = cornerRadius === 'none' 
      ? 'rounded-none' 
      : cornerRadius === 'sm' 
        ? 'rounded-sm' 
        : 'rounded-xl';

    // Giả lập startTime, endTime và distanceKm trong Preview
    let mockStartTime = Date.now() + 2 * 60 * 60 * 1000;
    let mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    let mockStatus = 'open';
    let mockDistanceKm: number | null = null;

    if (match.id === '1') {
      mockStartTime = Date.now() + 2 * 60 * 60 * 1000; // Còn 2 giờ
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    } else if (match.id === '2') {
      mockStartTime = Date.now() + 28 * 60 * 60 * 1000; // Còn 1 ngày 4 giờ
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    } else if (match.id === '3') {
      mockStartTime = Date.now() - 30 * 60 * 1000; // Đang diễn ra
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    } else if (match.id === '4') {
      mockStartTime = Date.now() + 45 * 60 * 1000; // Còn 45 phút
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
      mockDistanceKm = 1.2;
    } else if (match.id === '5') {
      mockStartTime = Date.now() - 5 * 60 * 60 * 1000; // Đã diễn ra
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    } else if (match.id === '6') {
      mockStartTime = Date.now() + 12 * 60 * 60 * 1000; // Còn 12 giờ
      mockEndTime = mockStartTime + 2 * 60 * 60 * 1000;
    }

    return (
      <div 
        key={match.id}
        className={`border transition-all duration-300 flex ${
          isHorizontal ? 'flex-row items-center justify-between p-6 gap-6' : 'flex-col p-5'
        } ${isSlider ? 'w-full h-full' : 'w-full'} ${roundedClass}`}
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
            <MatchCountdown startTime={mockStartTime} endTime={mockEndTime} status={mockStatus} />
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
            {mockDistanceKm !== null && (
              <div className="flex items-center gap-2 text-[10px] font-semibold" style={{ color: brandColor }}>
                <LocateFixed className="w-3.5 h-3.5 flex-shrink-0" style={{ color: brandColor }} />
                <span>Cách bạn {mockDistanceKm.toFixed(1)}km</span>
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
              <div className="flex items-center gap-1 text-[9px] text-amber-500 font-semibold">
                <Star className="w-2.5 h-2.5 fill-current" />
                <span>Uy tín {match.trustCount}</span>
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
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Chỉnh sửa Ghép kèo Cầu lông</h1>
          <Link href="/admin/home-components" className="text-sm text-blue-600 hover:underline">Quay lại danh sách</Link>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/matches/create"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 transition-colors"
          >
            Tạo kèo mới
          </Link>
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
                  <option value={100}>Hiển thị toàn bộ</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Số cột desktop</Label>
                <div className="grid grid-cols-2 gap-2">
                  {([3, 4] as const).map((option) => {
                    const selected = desktopColumns === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setDesktopColumns(option)}
                        className={`h-10 rounded-md border text-xs transition-colors ${
                          selected
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300 font-semibold'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {option} cột
                      </button>
                    );
                  })}
                </div>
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

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <Label className="block mb-2 font-semibold text-slate-700 dark:text-slate-300">Search & bộ lọc</Label>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showSearch}
                      onChange={(e) => setShowSearch(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị ô tìm kiếm</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showLocationFilters}
                      onChange={(e) => setShowLocationFilters(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị lọc tỉnh/huyện/xã</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showLevelFilter}
                      onChange={(e) => setShowLevelFilter(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">Hiển thị lọc trình độ</span>
                  </label>
                </div>
              </div>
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

              {(showSearch || showLocationFilters || showLevelFilter) && (
                <div className="mb-6 rounded-2xl border p-2" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-grow sm:flex-grow-0">
                      {showSearch && (
                        <div className="relative w-full flex-none sm:w-[220px]">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <div className="h-9 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs leading-9 text-slate-400 dark:border-zinc-700 dark:bg-[#1c1c1e]">
                            Tìm sân, kèo...
                          </div>
                        </div>
                      )}
                      <div
                        className="h-9 inline-flex items-center justify-center gap-1 px-3.5 rounded-lg text-xs font-bold text-white shadow-sm transition-all shrink-0 cursor-pointer"
                        style={{ backgroundColor: brandColor }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tạo kèo</span>
                      </div>
                      <div
                        className="h-9 inline-flex items-center justify-center gap-1 px-3 rounded-lg border text-xs font-bold transition-all shrink-0 cursor-pointer"
                        style={{ color: brandColor, borderColor: `${brandColor}25`, backgroundColor: `${brandColor}08` }}
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>Định vị gần tôi</span>
                      </div>
                      <div
                        className="h-9 inline-flex items-center justify-center gap-1 px-3.5 rounded-lg border text-xs font-semibold text-slate-500 transition-colors shrink-0 cursor-pointer"
                        style={{ borderColor: tokens.cardBorder }}
                      >
                        <span>Xóa bộ lọc</span>
                      </div>
                    </div>
                    <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
                      {showLocationFilters && (
                        <>
                          <div className="h-9 w-[150px] rounded-lg border border-slate-200 bg-white px-3 text-xs leading-9 text-slate-500 dark:border-zinc-700 dark:bg-[#1c1c1e]">
                            Tỉnh/Thành
                          </div>
                          <div className="h-9 w-[150px] rounded-lg border border-slate-200 bg-white px-3 text-xs leading-9 text-slate-500 dark:border-zinc-700 dark:bg-[#1c1c1e]">
                            Quận/Huyện
                          </div>
                          <div className="h-9 w-[150px] rounded-lg border border-slate-200 bg-white px-3 text-xs leading-9 text-slate-500 dark:border-zinc-700 dark:bg-[#1c1c1e]">
                            Phường/Xã
                          </div>
                        </>
                      )}
                      {showLevelFilter && (
                        <div className="h-9 w-[140px] rounded-lg border border-slate-200 bg-white px-3 text-xs leading-9 text-slate-500 dark:border-zinc-700 dark:bg-[#1c1c1e]">
                          Trình độ
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {layoutStyle === 'slider' ? (
                <div className="relative">
                  <div className="overflow-hidden w-full" ref={emblaRef}>
                    <div className="flex -ml-6">
                      {MOCK_MATCHES.slice(0, itemCount).map((match) => (
                        <div key={match.id} className={`flex-none pl-6 min-w-0 ${getSlideWidthClass(device, desktopColumns)}`}>
                          {renderMatchCard(match, false, true)}
                        </div>
                      ))}
                    </div>
                  </div>
                  {(canScrollPrev || canScrollNext) && (
                    <div className="flex justify-end gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => emblaApi?.scrollPrev()}
                        disabled={!canScrollPrev}
                        className="h-8 w-8 rounded-full border flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-900"
                        style={{ 
                          borderColor: tokens.cardBorder, 
                          color: tokens.titleText,
                          backgroundColor: tokens.cardBg 
                        }}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => emblaApi?.scrollNext()}
                        disabled={!canScrollNext}
                        className="h-8 w-8 rounded-full border flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-900"
                        style={{ 
                          borderColor: tokens.cardBorder, 
                          color: tokens.titleText,
                          backgroundColor: tokens.cardBg 
                        }}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className={
                  layoutStyle === 'list' && device === 'desktop' 
                    ? 'space-y-4' 
                    : desktopColumns === 4
                      ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6'
                      : 'grid grid-cols-1 md:grid-cols-3 gap-6'
                }>
                  {MOCK_MATCHES.slice(0, itemCount).map((match) => 
                    renderMatchCard(match, layoutStyle === 'list' && device === 'desktop', false)
                  )}
                </div>
              )}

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
          hasChanges={hasChanges}
          submitLabel="Lưu thay đổi"
          onCancel={() => router.push('/admin/home-components')}
        />
      </form>
    </div>
  );
}
