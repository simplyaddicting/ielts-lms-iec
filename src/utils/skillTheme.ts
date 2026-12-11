import { SkillType, VideoCategory } from '../types';

export interface SkillPalette {
  /** Solid ink color for text, icons, chart dots, and primary buttons */
  ink: string;
  /** Darker ink for guaranteed >= 4.5:1 text contrast on soft tinted backgrounds */
  textOnSoft: string;
  /** Soft paper-compatible tint for icon wells, tags, and thumbnails */
  softBg: string;
  /** Subtle border matching the tint */
  softBorder: string;
  /** Tailwind utility classes for consistent usage */
  badgeClass: string;
  iconBoxClass: string;
  topAccentStyle: { borderTopColor: string };
}

export const SKILL_PALETTE: Record<SkillType, SkillPalette> = {
  reading: {
    ink: '#4338CA',
    textOnSoft: '#3730A3',
    softBg: '#EEF2FF',
    softBorder: 'rgba(67, 56, 202, 0.18)',
    badgeClass: 'bg-[#EEF2FF] text-[#3730A3] border border-[#4338CA]/15',
    iconBoxClass: 'bg-[#EEF2FF] text-[#4338CA]',
    topAccentStyle: { borderTopColor: '#4338CA' }
  },
  listening: {
    ink: '#B45309',
    textOnSoft: '#92400E',
    softBg: '#FEF3C7',
    softBorder: 'rgba(180, 83, 9, 0.22)',
    badgeClass: 'bg-[#FEF3C7]/80 text-[#92400E] border border-[#B45309]/20',
    iconBoxClass: 'bg-[#FEF3C7]/80 text-[#B45309]',
    topAccentStyle: { borderTopColor: '#B45309' }
  },
  writing: {
    ink: '#0F766E',
    textOnSoft: '#115E59',
    softBg: '#F0FDFA',
    softBorder: 'rgba(15, 118, 110, 0.20)',
    badgeClass: 'bg-[#F0FDFA] text-[#115E59] border border-[#0F766E]/20',
    iconBoxClass: 'bg-[#F0FDFA] text-[#0F766E]',
    topAccentStyle: { borderTopColor: '#0F766E' }
  },
  speaking: {
    ink: '#BE123C',
    textOnSoft: '#9F1239',
    softBg: '#FFF1F2',
    softBorder: 'rgba(190, 18, 60, 0.18)',
    badgeClass: 'bg-[#FFF1F2] text-[#9F1239] border border-[#BE123C]/18',
    iconBoxClass: 'bg-[#FFF1F2] text-[#BE123C]',
    topAccentStyle: { borderTopColor: '#BE123C' }
  }
};

export const REVIEW_PALETTE = {
  ink: '#3F6212',
  textOnSoft: '#365314',
  softBg: '#F7FEE7',
  badgeClass: 'bg-[#F7FEE7] text-[#365314] border border-[#3F6212]/20',
  iconBoxClass: 'bg-[#F7FEE7] text-[#3F6212]'
};

export const VIDEO_CATEGORY_PALETTE: Record<VideoCategory, { bg: string; ink: string; badgeClass: string }> = {
  Introduction: {
    bg: '#EFE9DF',
    ink: '#1F1B16',
    badgeClass: 'bg-[#EFE9DF] text-[#1F1B16]'
  },
  Reading: {
    bg: '#EEF2FF',
    ink: '#4338CA',
    badgeClass: SKILL_PALETTE.reading.badgeClass
  },
  Listening: {
    bg: '#FEF3C7',
    ink: '#B45309',
    badgeClass: SKILL_PALETTE.listening.badgeClass
  },
  Writing: {
    bg: '#F0FDFA',
    ink: '#0F766E',
    badgeClass: SKILL_PALETTE.writing.badgeClass
  },
  Speaking: {
    bg: '#FFF1F2',
    ink: '#BE123C',
    badgeClass: SKILL_PALETTE.speaking.badgeClass
  }
};
