export const MATCH_DISTRICTS = [
  'Quận 1',
  'Quận 3',
  'Quận 5',
  'Quận 7',
  'Quận 10',
  'Quận 11',
  'Quận 12',
  'Bình Thạnh',
  'Gò Vấp',
  'Phú Nhuận',
  'Tân Bình',
  'Tân Phú',
  'Bình Tân',
  'Thủ Đức',
  'Hóc Môn',
  'Bình Chánh',
] as const;

export const MATCH_LEVEL_LABELS = {
  all: 'Mọi trình độ',
  beginner: 'Mới chơi',
  medium: 'Trung bình',
  advanced: 'Khá',
} as const;

export const MATCH_STATUS_LABELS = {
  open: 'Đang mở',
  full: 'Đã đủ',
  cancelled: 'Đã hủy',
  completed: 'Hoàn thành',
} as const;

export type MatchLevel = keyof typeof MATCH_LEVEL_LABELS;
export type MatchStatus = keyof typeof MATCH_STATUS_LABELS;
