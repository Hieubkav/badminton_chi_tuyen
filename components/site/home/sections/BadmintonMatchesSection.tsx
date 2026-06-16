'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { SectionHeader } from '@/app/admin/home-components/_shared/components/SectionHeader';
import { extractSectionHeaderConfig } from '@/app/admin/home-components/_shared/hooks/useSectionHeaderState';
import { getSectionSpacingClassName } from '@/app/admin/home-components/_shared/types/sectionSpacing';
import type { HomeComponentSectionProps } from '../types';
import { useMatchesConfig } from '@/lib/experiences';
import { Calendar, MapPin, Star, Users, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { RacketIcon } from '@/components/icons/RacketIcon';
import useEmblaCarousel from 'embla-carousel-react';
import { useState, useEffect } from 'react';
import { getMatchesColorTokens } from '@/app/admin/home-components/badminton-matches/_lib/colors';

export function BadmintonMatchesSection({ config, brandColor, secondary, mode, title, isDark = false }: HomeComponentSectionProps & { isDark?: boolean }) {
  const sectionConfig = config as any;
  const matchesModule = useQuery(api.admin.modules.getModuleByKey, { key: 'matches' });
  const matchesConfig = useMatchesConfig();
  
  const matchesLimit = sectionConfig.itemCount ?? 3;
  const layoutStyle = sectionConfig.layoutStyle ?? 'grid';
  const desktopColumns = (sectionConfig.desktopColumns === 3 || sectionConfig.desktopColumns === 4) ? sectionConfig.desktopColumns : 3;
  const matchesData = useQuery(api.matches.listPublic, { limit: matchesLimit });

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
  }, [emblaApi, matchesData]);

  const tokens = useMemo(
    () => getMatchesColorTokens({ primary: brandColor, secondary: secondary || '', mode: mode as any, isDark }),
    [brandColor, secondary, mode, isDark]
  );

  if (matchesModule === undefined) return null;
  if (!matchesModule || !matchesModule.enabled) return null;

  const headerConfig = extractSectionHeaderConfig(sectionConfig);
  const spacingValue = sectionConfig.noVerticalMargin ? 'none' : (sectionConfig.spacing || 'md');
  const sectionSpacingClassName = getSectionSpacingClassName(spacingValue);

  const getLevelLabel = (level?: string) => {
    switch (level) {
      case 'beginner': return 'Mới chơi';
      case 'medium': return 'Trung bình';
      case 'advanced': return 'Nâng cao';
      default: return 'Mọi trình độ';
    }
  };

  const formatTime = (timeMs: number) => {
    const date = new Date(timeMs);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${hours}:${minutes} · ${day}/${month}`;
  };

  const renderMatchCard = (match: any, isHorizontal: boolean, isSlider = false) => {
    const totalSlots = match.maxPlayers;
    const leftSlots = match.availableSlots;
    
    const hash = match.hostId.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
    const mockRating = (4.5 + (hash % 6) * 0.1).toFixed(1);
    const mockReviews = 5 + (hash % 30);

    return (
      <div 
        key={match._id}
        className={`rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all duration-300 flex ${
          isHorizontal ? 'flex-row items-center justify-between gap-6' : 'flex-col justify-between'
        } ${isSlider ? 'w-full h-full' : 'w-full'}`}
        style={{ 
          backgroundColor: tokens.cardBg, 
          borderColor: tokens.cardBorder 
        }}
      >
        <div className={isHorizontal ? 'flex-1 min-w-0' : 'w-full'}>
          <div className="flex items-center gap-2 mb-3.5">
            <span 
              className="px-2.5 py-1 text-xs font-semibold rounded-full"
              style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
            >
              Cầu lông
            </span>
            {matchesConfig.showLevel && (
              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400">
                {getLevelLabel(match.levelRequired)}
              </span>
            )}
          </div>

          <h3 className="font-bold text-base md:text-lg mb-2.5 line-clamp-2 hover:text-emerald-600 transition-colors" style={{ color: tokens.titleText }}>
            <Link href={`/matches`}>
              {match.title}
            </Link>
          </h3>

          <div className="space-y-2.5 text-xs md:text-sm mb-5" style={{ color: tokens.bodyText }}>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              <span>{formatTime(match.startTime)}</span>
            </div>
            {matchesConfig.showDistance && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                <span className="line-clamp-1">{match.address || match.locationName}</span>
              </div>
            )}
          </div>
        </div>

        <div className={`flex justify-between items-center ${isHorizontal ? 'gap-6 shrink-0' : 'border-t pt-4 mt-auto'}`} style={{ borderTopColor: isHorizontal ? 'transparent' : tokens.cardBorder }}>
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs"
              style={{ backgroundColor: tokens.badgeBg, color: tokens.badgeText }}
            >
              {match.hostName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: tokens.titleText }}>{match.hostName}</p>
              {matchesConfig.showHostRating && (
                <div className="flex items-center gap-0.5 text-[10px] text-amber-500 font-medium">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{mockRating} ({mockReviews})</span>
                </div>
              )}
            </div>
          </div>

          <div className="text-right">
            {matchesConfig.showPrice && (
              <p className="text-sm font-bold" style={{ color: tokens.priceText }}>
                {match.pricePerPlayer === 0 ? 'Miễn phí' : `${match.pricePerPlayer.toLocaleString('vi-VN')}đ`}
              </p>
            )}
            <p className="text-xs flex items-center gap-1 justify-end mt-0.5" style={{ color: tokens.bodyText }}>
              <Users className="w-3.5 h-3.5" />
              Còn {leftSlots}/{totalSlots} chỗ
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section 
      className={`${sectionSpacingClassName} px-4 md:px-8 transition-colors duration-300`}
      style={{ backgroundColor: tokens.sectionBg }}
    >
      <div className="max-w-7xl tv:max-w-[1600px] mx-auto">
        <SectionHeader
          title={title || 'Ghép kèo Cầu lông'}
          subtitle={headerConfig.subtitle}
          badgeText={headerConfig.badgeText || 'Ghép Kèo'}
          hideHeader={headerConfig.hideHeader}
          showTitle={headerConfig.showTitle}
          showSubtitle={headerConfig.showSubtitle}
          showBadge={headerConfig.showBadge}
          headerAlign={headerConfig.headerAlign}
          titleColorPrimary={headerConfig.titleColorPrimary}
          subtitleAboveTitle={headerConfig.subtitleAboveTitle}
          uppercaseText={headerConfig.uppercaseText}
          brandColor={brandColor}
        />

        {matchesData === undefined ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {[1, 2, 3].slice(0, matchesLimit).map((i) => (
              <div key={i} className="rounded-2xl p-6 border shadow-sm animate-pulse h-48" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }} />
            ))}
          </div>
        ) : matchesData.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-dashed mt-8" style={{ backgroundColor: tokens.cardBg, borderColor: tokens.cardBorder }}>
            <RacketIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm" style={{ color: tokens.bodyText }}>Hiện chưa có kèo ghép nào đang mở.</p>
            <Link 
              href="/matches/create" 
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90"
              style={{ backgroundColor: tokens.ctaBg, color: tokens.ctaText }}
            >
              Tạo kèo ngay
            </Link>
          </div>
        ) : layoutStyle === 'slider' ? (
          <div className="relative mt-8">
            <div className="overflow-hidden w-full" ref={emblaRef}>
              <div className="flex -ml-6">
                {matchesData.map((match) => (
                  <div key={match._id} className={`flex-none pl-6 min-w-0 ${desktopColumns === 4 ? 'w-[85%] sm:w-[45%] md:w-1/2 lg:w-1/4' : 'w-[85%] sm:w-[45%] md:w-1/3 lg:w-1/3'}`}>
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
            layoutStyle === 'list' 
              ? 'space-y-4 mt-8' 
              : desktopColumns === 4
                ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mt-8'
                : 'grid grid-cols-1 md:grid-cols-3 gap-6 mt-8'
          }>
            {matchesData.map((match) => 
              renderMatchCard(match, layoutStyle === 'list', false)
            )}
          </div>
        )}

        {sectionConfig.buttonText && (
          <div className="mt-10 text-center">
            <Link 
              href="/matches" 
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-semibold text-sm shadow-sm hover:shadow hover:opacity-95 transition-all"
              style={{ backgroundColor: tokens.ctaBg, color: tokens.ctaText }}
            >
              <span>{sectionConfig.buttonText}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
