import { SAMPLE_DATA } from '../../flags';

/** Names, labels and icons of the module tabs. Notices have no server side yet (api/hr.md). */
export const HR_TABS = [
  { name: 'HR overview', label: 'Overview', icon: 'person-outline' },
  { name: 'HR requests', label: 'Requests', icon: 'document-text-outline' },
  { name: 'HR documents', label: 'Documents', icon: 'folder-open-outline' },
  ...(SAMPLE_DATA ? [{ name: 'HR notices', label: 'Notices', icon: 'megaphone-outline' }] : []),
];
