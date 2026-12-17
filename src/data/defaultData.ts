import rawMenu from './defaultMenuData.json';
import type {
  FloorRecord,
  MenuCategory,
  MenuItem,
  RestaurantSettings,
  TableRecord,
} from '../types/pos';

export const DEFAULT_SETTINGS: RestaurantSettings = {
  name: 'Dera Shanwari Restaurant',
  urduName: 'ڈیرہ شنواری ریسٹورنٹ',
  phone: '0341-4676692',
  address: 'Main Bazaar Seeray',
  receiptFooter: 'Thank you for dining at Dera Shanwari!',
  taxPercent: 0,
  defaultDeliveryFeePkr: 150,
};

export const DEFAULT_CATEGORIES: MenuCategory[] = (rawMenu.categories || []) as MenuCategory[];
export const DEFAULT_MENU_ITEMS: MenuItem[] = (rawMenu.items || []) as MenuItem[];

export const DEFAULT_FLOORS: FloorRecord[] = [
  { id: 'floor_main', name: 'Main Hall', sortOrder: 1, active: true },
  { id: 'floor_family', name: 'Family Hall', sortOrder: 2, active: true },
  { id: 'floor_outdoor', name: 'Outdoor Lawn', sortOrder: 3, active: true },
];

export const DEFAULT_TABLES: TableRecord[] = [
  { id: 'table_t1', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-1', seats: 4, status: 'free' },
  { id: 'table_t2', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-2', seats: 4, status: 'free' },
  { id: 'table_t3', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-3', seats: 6, status: 'free' },
  { id: 'table_t4', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-4', seats: 4, status: 'free' },
  { id: 'table_t5', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-5', seats: 2, status: 'free' },
  { id: 'table_t6', floorId: 'floor_main', floorName: 'Main Hall', number: 'T-6', seats: 6, status: 'free' },
  { id: 'table_f1', floorId: 'floor_family', floorName: 'Family Hall', number: 'F-1', seats: 8, status: 'free' },
  { id: 'table_f2', floorId: 'floor_family', floorName: 'Family Hall', number: 'F-2', seats: 8, status: 'free' },
  { id: 'table_f3', floorId: 'floor_family', floorName: 'Family Hall', number: 'F-3', seats: 6, status: 'free' },
  { id: 'table_f4', floorId: 'floor_family', floorName: 'Family Hall', number: 'F-4', seats: 10, status: 'free' },
  { id: 'table_o1', floorId: 'floor_outdoor', floorName: 'Outdoor Lawn', number: 'L-1', seats: 4, status: 'free' },
  { id: 'table_o2', floorId: 'floor_outdoor', floorName: 'Outdoor Lawn', number: 'L-2', seats: 6, status: 'free' },
];
