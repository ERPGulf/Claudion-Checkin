import AsyncStorage from '@react-native-async-storage/async-storage';
import { readAttendanceConfig } from '../../../services/offline/attendanceConfigCache';

/**
 * What the phone remembers about this employee: the photo rule, their work places
 * and the assigned shift (`hours`: { start: '8:00:00', end: '17:00:00' }, or null).
 */
export default async function readPolicy() {
  const [photo, raw, config] = await Promise.all([AsyncStorage.getItem('photo'), AsyncStorage.getItem('employee_locations'), readAttendanceConfig()]);
  let places = [];
  try { places = JSON.parse(raw) || []; } catch { /* an unreadable list is an empty one */ }
  const { start_time: start, end_time: end } = config?.shift || {};
  return { photo: photo === '1', places: Array.isArray(places) ? places : [], hours: start && end ? { start, end } : null };
}
