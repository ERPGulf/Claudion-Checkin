import { act, renderHook } from '@testing-library/react-native';
import useExpenseClaimForm from '../hooks/useExpenseClaimForm';

jest.mock('../services/api/expense.service', () => ({
  getExpenseTypes: jest.fn(async () => ({ message: [] })),
}));
jest.mock('../hooks/useAttachmentPicker', () => ({ useAttachmentPicker: () => ({}) }));

beforeEach(() => jest.useFakeTimers({ now: new Date(2027, 0, 2, 0, 30) }));
afterEach(() => jest.useRealTimers());

const openWheel = async () => {
  const { result } = renderHook(() => useExpenseClaimForm());
  await act(async () => {});
  act(() => result.current.showDatePicker());
  return result;
};

it("saves today's local date when Done is tapped without moving the iOS wheel", async () => {
  const result = await openWheel();
  expect(result.current.expenseDate).toBe('');
  act(() => result.current.closeDatePicker());
  expect(result.current.showPicker).toBe(false);
  expect(result.current.expenseDate).toBe('2027-01-02');
});

it('keeps the date chosen on the wheel', async () => {
  const result = await openWheel();
  act(() => result.current.handleDateChange({}, new Date(2026, 11, 28)));
  act(() => result.current.closeDatePicker());
  expect(result.current.expenseDate).toBe('2026-12-28');
});
