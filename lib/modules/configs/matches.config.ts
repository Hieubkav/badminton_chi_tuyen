import { MapPin, ShieldCheck, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { RacketIcon } from '../../../components/icons/RacketIcon';
import { defineModuleWithRuntime } from '../define-module';

export const matchesModule = defineModuleWithRuntime({
  key: 'matches',
  name: 'Ghép kèo',
  description: 'Quản lý kèo cầu lông phong trào, người tham gia và điểm uy tín',
  icon: RacketIcon as unknown as LucideIcon,
  color: 'emerald',

  features: [
    { key: 'enableGeoFilter', label: 'Lọc gần đây', icon: MapPin, linkedField: 'latitude' },
    { key: 'enableHostApproval', label: 'Chủ thớt duyệt', icon: ShieldCheck, linkedField: 'pendingCount' },
  ],

  settings: [
    { key: 'matchesPerPage', label: 'Số kèo / trang', type: 'number', default: 20, group: 'general' },
    { key: 'defaultRadiusKm', label: 'Bán kính mặc định (km)', type: 'number', default: 5, group: 'general' },
    {
      key: 'joinApprovalMode',
      label: 'Chế độ tham gia',
      type: 'select',
      default: 'auto_approve',
      group: 'general',
      options: [
        { value: 'auto_approve', label: 'Tự động nhận người' },
        { value: 'host_approval', label: 'Chủ thớt duyệt' },
      ],
    },
    {
      key: 'addressFormat',
      label: 'Cấu hình địa phương',
      type: 'select',
      default: '3-level',
      group: 'general',
      options: [
        { value: '2-level', label: '2 cấp (Tỉnh/Phường)' },
        { value: '3-level', label: '3 cấp (Tỉnh/Quận/Phường)' },
      ],
    },
    { key: 'allowGuestView', label: 'Cho khách xem kèo', type: 'toggle', default: true, group: 'general' },
  ],

  settingGroups: [
    { key: 'general', label: 'Cài đặt chung', icon: Users },
  ],

  conventionNote: 'Người chơi dùng tài khoản Customers. Điểm uy tín lưu trong playerProfiles để không trộn dữ liệu ecommerce.',

  runtimeConfig: {
    fields: [
      { enabled: true, fieldKey: 'title', isSystem: true, name: 'Tiêu đề', order: 0, required: true, type: 'text' },
      { enabled: true, fieldKey: 'locationName', isSystem: true, name: 'Tên sân', order: 1, required: true, type: 'text' },
      { enabled: true, fieldKey: 'district', isSystem: true, name: 'Quận/Huyện', order: 2, required: true, type: 'select' },
      { enabled: true, fieldKey: 'startTime', isSystem: true, name: 'Giờ bắt đầu', order: 3, required: true, type: 'date' },
      { enabled: true, fieldKey: 'endTime', isSystem: true, name: 'Giờ kết thúc', order: 4, required: true, type: 'date' },
      { enabled: true, fieldKey: 'maxPlayers', isSystem: true, name: 'Số người cần tuyển', order: 5, required: true, type: 'number' },
      { enabled: true, fieldKey: 'pricePerPlayer', isSystem: true, name: 'Chi phí / người', order: 6, required: true, type: 'price' },
      { enabled: true, fieldKey: 'levelRequired', isSystem: true, name: 'Trình độ', order: 7, required: true, type: 'select' },
      { enabled: true, fieldKey: 'status', isSystem: true, name: 'Trạng thái', order: 8, required: true, type: 'select' },
      { enabled: true, fieldKey: 'latitude', isSystem: false, linkedFeature: 'enableGeoFilter', name: 'Vĩ độ', order: 9, required: false, type: 'number' },
      { enabled: true, fieldKey: 'longitude', isSystem: false, linkedFeature: 'enableGeoFilter', name: 'Kinh độ', order: 10, required: false, type: 'number' },
    ],
  },

  tabs: ['config'],
});
