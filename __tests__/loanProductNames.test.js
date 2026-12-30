import MockAdapter from 'axios-mock-adapter';
import apiClient from '../services/api/apiClient';
import { getLoanApplications } from '../services/api/loanApplication.service';
import { loginQueueEmployee, TEST_TENANT } from '../test-utils/attendanceScope';

const listUrl = `${TEST_TENANT}/api/method/employee_app.employee_list.list_loan_application`;
const productUrl = `${TEST_TENANT}/api/method/employee_app.attendance_api.get_loan_product`;
let http;

beforeEach(async () => {
  await loginQueueEmployee('EMP-SYNTHETIC-LOAN');
  http = new MockAdapter(apiClient);
  http.onGet(listUrl).reply(200, { message: [
    { name: 'LOAN-1', loan_product: '001' }, { name: 'LOAN-2', loan_product: 'Retired product' },
  ] });
});
afterEach(() => http.restore());

const shown = async () => (await getLoanApplications()).message.map(loan => loan.loan_product);

it('shows the product name instead of its ID, and keeps an ID it cannot name', async () => {
  http.onPost(productUrl).reply(200, [{ id: '001', product_name: 'Synthetic car loan' }]);
  expect(await shown()).toEqual(['Synthetic car loan', 'Retired product']);
});

it('still lists the loans when the products cannot be loaded', async () => {
  http.onPost(productUrl).reply(500, {});
  expect(await shown()).toEqual(['001', 'Retired product']);
});

it('does not ask for products when there are no loans', async () => {
  http.onGet(listUrl).reply(200, { message: [] });
  expect(await shown()).toEqual([]);
  expect(http.history.post).toHaveLength(0);
});
