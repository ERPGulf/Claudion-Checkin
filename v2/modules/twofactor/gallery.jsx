/* eslint-disable react/prop-types */
import React from 'react';
import Frame from '../../gallery/Frame';
import HomeView from './HomeView';
import AccountView from './AccountView';
import { AddedView, ScanView, VerifyView } from './AddView';
import { DevicesView, HistoryView, NewPhoneView } from './ListViews';
import RequestView from './RequestView';
import { ACCOUNTS, DEVICES, HISTORY, NEW_ACCOUNT, REQUEST } from './sample';

const noop = () => {};
const CODES = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a.code]));
const handlers = { onApprove: noop, onDeny: noop, onUnlock: noop, onLock: noop, onAdd: noop, onAccount: noop, onManage: noop };

const Home = (props) => <Frame><HomeView accounts={ACCOUNTS} devices={DEVICES} left={18} lockIn={60} {...handlers} {...props} /></Frame>;

const Answer = ({ status }) => <Frame><RequestView request={REQUEST} status={status} left={42} onApprove={noop} onDeny={noop} onBack={noop} onDone={noop} /></Frame>;

export default {
  F1: <Home request={REQUEST} codes={null} />,
  F2: <Home codes={CODES} />,
  F4: <Answer status="approved" />,
  F5: <Answer status="denied" />,
  F6: <Answer status="expired" />,
  F7: <Frame><ScanView onBack={noop} onSample={noop} /></Frame>,
  F3: <Frame><VerifyView account={NEW_ACCOUNT} left={24} onBack={noop} onTyped={noop} /></Frame>,
  F8: <Frame><AddedView onBack={noop} onDone={noop} /></Frame>,
  F9: <Frame><AccountView account={ACCOUNTS[0]} onBack={noop} /></Frame>,
  F10: <Frame><DevicesView devices={DEVICES} open={DEVICES[2]} onOpen={noop} onClose={noop} onRemove={noop} onBack={noop} /></Frame>,
  F11: <Frame><HistoryView items={HISTORY} onBack={noop} /></Frame>,
  F12: <Frame><NewPhoneView onBack={noop} /></Frame>,
  F13: <Home accounts={[]} />,
  F14: <Home offline codes={CODES} />,
};
