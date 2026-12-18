/**
 * @jest-environment jsdom
 *
 * jsdom because the expo-sqlite mock is WASM-backed — see
 * test-utils/expoSqliteMock.js. The queue itself is a real SQLite table here;
 * only the network is faked.
 */
jest.mock("expo-sqlite", () => require("../test-utils/expoSqliteMock"));

// The offline gate pulls in expo-location at module load, which this jest config
// does not transform. Nothing here exercises it — same stub the other attendance
// suites use.
jest.mock("expo-location", () => ({}));

jest.mock("../services/offline/InstanceAvailabilityService", () => ({
  checkInstanceAvailability: jest.fn(async () => ({ status: "available" })),
  invalidateInstanceAvailability: jest.fn(),
}));

jest.mock("../services/offline/AttendanceApi", () => ({
  __esModule: true,
  PUSH_RESULT: {
    INSERTED: "inserted",
    DUPLICATE: "duplicate",
    BLOCKED: "blocked",
    REJECTED: "rejected",
  },
  pushCheckin: jest.fn(),
}));

jest.mock("../services/offline/AttendanceVerification", () => ({
  verifyQueuedAttendance: jest.fn(async row => ({ verified: true, evidence: {
    name: "VERIFIED-CHECKIN", employee: row.employeeId, time: row.timestamp,
    log_type: row.action === "checkout" ? "OUT" : "IN", tenantKey: row.tenantKey,
  } })),
}));

jest.mock("../services/offline/NetworkListener", () => {
  // `fetchShouldAttemptRequest` tracks `fetchIsOnline` by default so the
  // existing "go offline" setup in this suite still means offline. The suites
  // that care about the two DISAGREEING — a network whose captive-portal probe
  // fails, so reachability says no while requests work — override it.
  const fetchIsOnline = jest.fn(() => Promise.resolve(true));
  return {
    __esModule: true,
    fetchIsOnline,
    fetchShouldAttemptRequest: jest.fn(() => fetchIsOnline()),
    isOnline: jest.fn(() => true),
  };
});

jest.mock("../services/offline/attendancePhotoUpload", () => ({
  __esModule: true,
  uploadQueuedPhoto: jest.fn(() => Promise.resolve({ uploaded: true })),
}));

import { loginQueueEmployee, TEST_TENANT } from "../test-utils/attendanceScope";

import {
  FAILURE_CLASS,
  QUEUE_ACTION,
  QUEUE_STATUS,
  resetDatabaseHandle,
  getDatabase,
} from "../services/offline/AttendanceDatabase";
import {
  MAX_RETRIES,
  countByStatus,
  enqueue,
  findById,
  listAll,
  pairWithOpenCheckin,
} from "../services/offline/AttendanceQueueRepository";
import {
  RESEND_AFTER_MS,
  resetSyncService,
  syncPendingAttendance as drainAttendance,
} from "../services/offline/AttendanceSyncService";
import { PUSH_RESULT, pushCheckin } from "../services/offline/AttendanceApi";
import { fetchIsOnline } from "../services/offline/NetworkListener";
import { uploadQueuedPhoto } from "../services/offline/attendancePhotoUpload";
import { verifyQueuedAttendance } from "../services/offline/AttendanceVerification";
import { checkInstanceAvailability, invalidateInstanceAvailability } from "../services/offline/InstanceAvailabilityService";

const { __resetAll } = require("../test-utils/expoSqliteMock");

const syncPendingAttendance = (options = {}) => drainAttendance({ employeeId: "TDI0167", ...options });

const punch = (overrides = {}) => ({
  tenantKey: TEST_TENANT,
  employeeId: "TDI0167",
  attendanceType: "manual",
  action: QUEUE_ACTION.CHECKIN,
  timestamp: "2026-07-28 09:00:00",
  ...overrides,
});

const inserted = (name = "EMP-CKIN-07-2026-000078") => ({
  result: PUSH_RESULT.INSERTED,
  serverCheckinId: name,
  message: "Attendance recorded",
  response: { status: "success", inserted: [name] },
});

const networkError = () =>
  Object.assign(new Error("Network Error"), { code: "ERR_NETWORK" });

beforeEach(async () => {
  await loginQueueEmployee("TDI0167");
  __resetAll();
  resetDatabaseHandle();
  resetSyncService();
  jest.clearAllMocks();
  fetchIsOnline.mockResolvedValue(true);
  checkInstanceAvailability.mockReset().mockResolvedValue({ status: "available" });
  uploadQueuedPhoto.mockResolvedValue({ uploaded: true });
});

describe("draining the queue", () => {
  it("uploads a pending row and marks it synced with the server's docname", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue(inserted());

    const summary = await syncPendingAttendance({ trigger: "test" });

    expect(summary.synced).toBe(1);
    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.SYNCED);
    expect(row.serverCheckinId).toBe("EMP-CKIN-07-2026-000078");
  });

  // A check-out uploaded before its check-in produces a session the backend
  // cannot reconcile, so order is correctness, not tidiness.
  it("uploads oldest-first", async () => {
    await enqueue(punch({ timestamp: "2026-07-28 09:00:00" }));
    await enqueue(
      punch({ timestamp: "2026-07-28 17:00:00", action: QUEUE_ACTION.CHECKOUT }),
    );
    pushCheckin.mockResolvedValue(inserted());

    await syncPendingAttendance();

    const order = pushCheckin.mock.calls.map(([row]) => row.timestamp);
    expect(order).toEqual(["2026-07-28 09:00:00", "2026-07-28 17:00:00"]);
  });

  it("does nothing while offline, leaving rows pending", async () => {
    await enqueue(punch());
    fetchIsOnline.mockResolvedValue(false);

    const summary = await syncPendingAttendance();

    expect(summary.ran).toBe(false);
    expect(summary.reason).toBe("offline");
    expect(pushCheckin).not.toHaveBeenCalled();
    expect((await countByStatus()).pending).toBe(1);
  });

  it("reports an empty run without touching the network", async () => {
    const summary = await syncPendingAttendance();
    expect(summary.synced).toBe(0);
    expect(pushCheckin).not.toHaveBeenCalled();
  });
});

describe("duplicate handling", () => {
  // The server saying "already logged" is the desired end state, and the retry
  // that produces it is by design — a request that committed then timed out.
  it("treats a duplicate as success and never retries it", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue({
      result: PUSH_RESULT.DUPLICATE,
      serverCheckinId: null,
      message: "This employee already has a log with the same timestamp.",
      response: { status: "error", failed: [{ error: "already has a log" }] },
    });

    const summary = await syncPendingAttendance();

    expect(summary.duplicates).toBe(1);
    expect(summary.blocked).toBe(0);
    expect(summary.rejected).toBe(0);

    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.SYNCED);
    expect(row.duplicate).toBe(true);
    expect(row.duplicateMessage).toMatch(/already has a log/);
    expect(row.retryCount).toBe(0);
  });

  it("also recognises a duplicate thrown as an HTTP error", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValue({
      response: {
        status: 417,
        data: { message: "This employee already has a log with the same timestamp." },
      },
    });

    const summary = await syncPendingAttendance();

    expect(summary.duplicates).toBe(1);
    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.SYNCED);
    expect(row.duplicate).toBe(true);
  });
});

describe("retry rules", () => {
  it.each(["device_offline", "instance_unreachable", "server_unavailable"])(
    "retains an unsent row and its OUT during a %s preflight failure, then uploads the original FIFO on recovery", async status => {
      const { row: original } = await enqueue(punch());
      await enqueue(punch({ action: QUEUE_ACTION.CHECKOUT, timestamp: "2026-07-28 17:00:00" }));
      checkInstanceAvailability.mockResolvedValueOnce({ status });

      const failed = await syncPendingAttendance();
      expect(failed.reason).toBe(status);
      expect(pushCheckin).not.toHaveBeenCalled();
      expect(await findById(original.id)).toMatchObject({
        status: "pending", uploadAttemptAt: null, error: status, retryCount: 1,
        timestamp: original.timestamp, payload: original.payload,
      });
      expect((await listAll()).every(row => row.uploadAttemptAt === null)).toBe(true);

      pushCheckin.mockResolvedValue(inserted());
      const recovered = await syncPendingAttendance({ wakeAllPending: true });
      expect(recovered.synced).toBe(2);
      expect(pushCheckin.mock.calls.map(([row]) => row.timestamp))
        .toEqual(["2026-07-28 09:00:00", "2026-07-28 17:00:00"]);
    },
  );

  it.each([
    ["authentication_required", FAILURE_CLASS.AUTH],
    ["endpoint_unsupported", FAILURE_CLASS.CONFIGURATION],
    ["configuration_error", FAILURE_CLASS.CONFIGURATION],
  ])("blocks an explicit %s preflight result without marking attendance dispatched", async (status, failureClass) => {
    await enqueue(punch());
    checkInstanceAvailability.mockResolvedValueOnce({ status });
    const summary = await syncPendingAttendance();
    expect(summary).toMatchObject({ blocked: 1, reason: "blocked", instanceStatus: status });
    expect((await listAll())[0]).toMatchObject({ status: "blocked", failureClass, error: status, uploadAttemptAt: null });
    expect(pushCheckin).not.toHaveBeenCalled();
  });

  it("persists a health Retry-After and does not bypass it through Sync now", async () => {
    await enqueue(punch());
    checkInstanceAvailability.mockResolvedValueOnce({ status: "server_unavailable", retryAfterMs: 10 * 60 * 1000 });
    await syncPendingAttendance();
    const saved = (await listAll())[0];
    expect(saved).toMatchObject({ status: "pending", uploadAttemptAt: null,
      serverResponse: { instanceAvailability: { status: "server_unavailable", retryAfterAt: saved.nextAttemptAt } } });
    await syncPendingAttendance({ wakeAllBlocked: true, wakeAllPending: true });
    expect(checkInstanceAvailability).toHaveBeenCalledTimes(1);
    expect(pushCheckin).not.toHaveBeenCalled();
  });

  it.each(["stale_result", "cancelled"])("releases an unsent claim after a %s preflight result", async status => {
    await enqueue(punch());
    checkInstanceAvailability.mockResolvedValueOnce({ status });
    expect(await syncPendingAttendance()).toMatchObject({ reason: "scope-changed" });
    expect((await listAll())[0]).toMatchObject({ status: "pending", uploadAttemptAt: null, claimOwner: null });
    expect(pushCheckin).not.toHaveBeenCalled();
  });

  it("does not dispatch after another runtime takes the claim during preflight", async () => {
    const { row } = await enqueue(punch());
    checkInstanceAvailability.mockImplementationOnce(async () => {
      await (await getDatabase()).runAsync("UPDATE attendance_queue SET claimOwner = ? WHERE id = ?;", ["other-runtime", row.id]);
      return { status: "available" };
    });
    expect(await syncPendingAttendance()).toMatchObject({ reason: "claim-changed" });
    expect(pushCheckin).not.toHaveBeenCalled();
    expect(await findById(row.id)).toMatchObject({ status: "syncing", claimOwner: "other-runtime", uploadAttemptAt: null });
  });

  it("does not dispatch after employee scope changes while the preflight is in flight", async () => {
    await enqueue(punch());
    checkInstanceAvailability.mockImplementationOnce(async () => {
      await loginQueueEmployee("OTHER-EMPLOYEE");
      return { status: "available" };
    });
    expect(await syncPendingAttendance()).toMatchObject({ reason: "scope-changed" });
    expect(pushCheckin).not.toHaveBeenCalled();
    expect((await listAll())[0]).toMatchObject({ status: "pending", uploadAttemptAt: null, claimOwner: null });
  });

  it("verifies a timed-out upload before a later drain can resend it", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValueOnce(networkError());
    await syncPendingAttendance();
    const summary = await syncPendingAttendance({ wakeAllPending: true });
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(summary.synced).toBe(1);
    expect((await listAll())[0]).toMatchObject({ acceptanceConfirmed: 1, serverCheckinId: "VERIFIED-CHECKIN" });
    expect(checkInstanceAvailability).toHaveBeenCalledTimes(1);
    expect(invalidateInstanceAvailability).toHaveBeenCalledTimes(1);
  });

  it("history transport failure retries verification without another attendance POST", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValueOnce(networkError());
    await syncPendingAttendance();
    verifyQueuedAttendance.mockResolvedValueOnce({ verified: false, reason: "server-unavailable" });
    const summary = await syncPendingAttendance({ wakeAllPending: true });
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(summary.reason).toBe("connection-lost");
    expect((await listAll())[0]).toMatchObject({ status: "pending", retryCount: 2 });
  });

  it("inconclusive history does not authorize resending a recent upload or its OUT", async () => {
    await enqueue(punch());
    await enqueue(punch({ action: "checkout", timestamp: "2026-07-28 18:00:00" }));
    pushCheckin.mockRejectedValueOnce(networkError());
    await syncPendingAttendance();
    verifyQueuedAttendance.mockResolvedValueOnce({ verified: false, reason: "no-exact-match-in-visible-history" });
    await syncPendingAttendance({ wakeAllPending: true });
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect((await listAll()).map(row => row.status).sort()).toEqual(["needs_review", "pending"]);
  });

  it("periodically rechecks inconclusive review evidence and releases its OUT only after positive proof", async () => {
    const { row: checkin } = await enqueue(punch());
    await enqueue(punch({ action: "checkout", timestamp: "2026-07-28 18:00:00" }));
    pushCheckin.mockRejectedValueOnce(networkError()).mockResolvedValue(inserted());
    await syncPendingAttendance();
    verifyQueuedAttendance.mockResolvedValueOnce({ verified: false, reason: "no-exact-match-in-visible-history" });
    await syncPendingAttendance({ wakeAllPending: true });
    expect(await findById(checkin.id)).toMatchObject({ status: "needs_review",
      verificationIssue: "no-exact-match-in-visible-history" });
    const review = await findById(checkin.id);

    await syncPendingAttendance();
    expect(verifyQueuedAttendance).toHaveBeenCalledTimes(1);
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    await (await getDatabase()).runAsync("UPDATE attendance_queue SET verificationCheckedAt = ? WHERE id = ?;",
      [Date.now() - 60001, checkin.id]);
    const recovered = await syncPendingAttendance();
    expect(recovered.synced).toBe(2);
    expect(pushCheckin.mock.calls.map(([row]) => row.action)).toEqual(["checkin", "checkout"]);
    expect(await findById(checkin.id)).toMatchObject({ status: "synced", uploadAttemptAt: review.uploadAttemptAt,
      timestamp: checkin.timestamp, acceptanceConfirmed: 1 });
  });

  it("retries a transport failure and arms the backoff", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValue(networkError());

    await syncPendingAttendance();

    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.PENDING);
    expect(row.retryCount).toBe(1);
    expect(row.nextAttemptAt).toBeGreaterThan(Date.now());
  });

  it("retries a 5xx", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValue({ response: { status: 503, data: {} } });

    await syncPendingAttendance();

    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.PENDING);
    expect(row.retryCount).toBe(1);
  });

  // Unrecognised 4xx no longer kills the record — it parks it and keeps trying,
  // because nothing here can tell "not deployed yet" from "invalid".
  it.each([400, 401, 403, 404])(
    "parks an unrecognised %i as blocked rather than discarding it",
    async (status) => {
      await enqueue(punch());
      pushCheckin.mockRejectedValue({
        response: { status, data: { message: "nope" } },
      });

      const summary = await syncPendingAttendance();

      expect(summary.blocked).toBe(1);
      const [row] = await listAll();
      expect(row.status).toBe(QUEUE_STATUS.BLOCKED);
      expect(row.nextAttemptAt).toBeGreaterThan(Date.now());
    },
  );

  it("rejects only a positively-identified validation failure", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue({
      result: PUSH_RESULT.REJECTED,
      failureClass: FAILURE_CLASS.VALIDATION,
      message: "Employee is inactive",
      response: { status: "error" },
    });

    const summary = await syncPendingAttendance();

    expect(summary.rejected).toBe(1);
    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.REJECTED);
    expect(row.error).toBe("Employee is inactive");
  });

  // The cap still exists, but it moves the row to the slow schedule instead of
  // abandoning it. "Never lose attendance" outranks "stop trying".
  it("moves a row to the slow schedule once the retry window is spent", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValue(networkError());
    for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
      verifyQueuedAttendance.mockResolvedValueOnce({ verified: false, reason: "server-unavailable" });
    }

    const realNow = Date.now;
    let clock = realNow();
    Date.now = () => clock;

    try {
      for (let attempt = 0; attempt < MAX_RETRIES + 1; attempt += 1) {
        resetSyncService();
        await syncPendingAttendance();
        clock += 2 * 60 * 60 * 1000; // past any scheduled delay
      }
    } finally {
      Date.now = realNow;
    }

    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.BLOCKED);
    expect(row.error).toBe("Previous attendance upload is awaiting server verification.");
    expect(pushCheckin).toHaveBeenCalledTimes(1);
  });

  // Nothing after the current row will fare better during the same outage.
  it("stops the run when the connection drops mid-drain", async () => {
    await enqueue(punch({ timestamp: "2026-07-28 09:00:00" }));
    await enqueue(punch({ timestamp: "2026-07-28 10:00:00" }));
    await enqueue(punch({ timestamp: "2026-07-28 11:00:00" }));

    pushCheckin
      .mockResolvedValueOnce(inserted("A"))
      .mockRejectedValueOnce(networkError())
      .mockResolvedValue(inserted("C"));

    const summary = await syncPendingAttendance();

    expect(summary.synced).toBe(1);
    expect(summary.reason).toBe("connection-lost");
    expect(pushCheckin).toHaveBeenCalledTimes(2);
    expect((await countByStatus()).pending).toBe(2);
  });
});

// A request lost before it reached the server parked the punch in review, and
// FIFO then held every later punch "pending · no attempts yet" for days.
describe("a punch lost on its way to the server", () => {
  const noMatch = { verified: false, reason: "no-exact-match-in-visible-history" };
  const realNow = Date.now;
  let clock;
  beforeEach(() => {
    clock = realNow();
    Date.now = () => clock;
  });
  afterEach(() => {
    Date.now = realNow;
  });

  it("is sent again, unchanged, once its request is long over, and the queue behind it drains in order", async () => {
    await enqueue(punch({ action: QUEUE_ACTION.CHECKOUT, timestamp: "2026-11-21 14:03:27" }));
    await enqueue(punch({ timestamp: "2026-11-22 08:01:10" }));
    pushCheckin.mockRejectedValueOnce(networkError()).mockResolvedValue(inserted());
    verifyQueuedAttendance.mockResolvedValueOnce(noMatch).mockResolvedValueOnce(noMatch).mockResolvedValueOnce(noMatch);

    await syncPendingAttendance();
    await syncPendingAttendance({ wakeAllPending: true });
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect((await listAll()).map(row => row.status).sort()).toEqual(["needs_review", "pending"]);

    clock += RESEND_AFTER_MS;
    expect((await syncPendingAttendance()).synced).toBe(2);
    expect(pushCheckin.mock.calls.map(([row]) => row.timestamp))
      .toEqual(["2026-11-21 14:03:27", "2026-11-21 14:03:27", "2026-11-22 08:01:10"]);
    expect((await listAll()).every(row => row.status === QUEUE_STATUS.SYNCED)).toBe(true);
  });

  // Each resend restarts the window in which its own request may be in flight.
  it("is not sent again straight after a resend that was lost too", async () => {
    await enqueue(punch());
    pushCheckin.mockRejectedValue(networkError());
    verifyQueuedAttendance.mockResolvedValueOnce(noMatch).mockResolvedValueOnce(noMatch);

    await syncPendingAttendance();
    clock += RESEND_AFTER_MS;
    await syncPendingAttendance({ wakeAllPending: true });
    await syncPendingAttendance({ wakeAllPending: true });

    expect(pushCheckin).toHaveBeenCalledTimes(2);
    expect((await listAll())[0]).toMatchObject({ status: QUEUE_STATUS.NEEDS_REVIEW, uploadAttemptAt: clock });
  });

  it("is never sent again after the server called it a duplicate", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValueOnce({ result: PUSH_RESULT.DUPLICATE, response: {},
      message: "This employee already has a log with the same timestamp." });
    verifyQueuedAttendance.mockResolvedValueOnce(noMatch).mockResolvedValueOnce(noMatch);

    await syncPendingAttendance();
    clock += RESEND_AFTER_MS;
    await syncPendingAttendance();

    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect((await listAll())[0]).toMatchObject({ status: QUEUE_STATUS.NEEDS_REVIEW, duplicate: true });
  });

  it("is never sent again when it is a checkout whose check-in was rejected", async () => {
    const { row: checkin } = await enqueue(punch());
    const { row: checkout } = await enqueue(punch({ action: QUEUE_ACTION.CHECKOUT, timestamp: "2026-07-28 17:00:00" }));
    await pairWithOpenCheckin({ checkoutId: checkout.id, tenantKey: TEST_TENANT, employeeId: "TDI0167",
      timestamp: "2026-07-28 17:00:00" });
    // What markRejected's cascade leaves for a checkout that was already sent.
    const database = await getDatabase();
    await database.runAsync("UPDATE attendance_queue SET status = 'rejected', failureClass = 'validation' WHERE id = ?;",
      [checkin.id]);
    await database.runAsync(`UPDATE attendance_queue SET status = 'needs_review', failureClass = 'verification-required',
      verificationIssue = 'upload-outcome-unverified', uploadAttemptAt = ? WHERE id = ?;`,
    [clock - 2 * RESEND_AFTER_MS, checkout.id]);
    verifyQueuedAttendance.mockResolvedValueOnce(noMatch);

    await syncPendingAttendance();

    expect(pushCheckin).not.toHaveBeenCalled();
    expect(await findById(checkout.id)).toMatchObject({ status: QUEUE_STATUS.NEEDS_REVIEW });
  });
});

describe("a blocked row halts the run", () => {
  const endpointMissing = {
    result: PUSH_RESULT.BLOCKED,
    failureClass: FAILURE_CLASS.ENDPOINT_MISSING,
    message: "module 'employee_app.attendance_api' has no attribute …",
    response: { status: "error" },
  };

  // The same server will refuse the next row identically, so continuing would
  // spend one pointless request per queued punch.
  it("stops after the first blocked row instead of burning the queue", async () => {
    await enqueue(punch({ timestamp: "2026-07-28 09:00:00" }));
    await enqueue(punch({ timestamp: "2026-07-28 10:00:00" }));
    await enqueue(punch({ timestamp: "2026-07-28 11:00:00" }));
    pushCheckin.mockResolvedValue(endpointMissing);

    const summary = await syncPendingAttendance();

    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(summary.blocked).toBe(1);
    expect(summary.reason).toBe("blocked");
  });

  // Halting preserves FIFO: the rows behind it stay pending in order rather
  // than the drain skipping ahead to a later punch.
  it("leaves the rest of the queue pending and in order", async () => {
    await enqueue(punch({ timestamp: "2026-07-28 09:00:00" }));
    await enqueue(punch({ timestamp: "2026-07-28 10:00:00" }));
    pushCheckin.mockResolvedValue(endpointMissing);

    await syncPendingAttendance();

    const counts = await countByStatus();
    expect(counts.blockedCount).toBe(1);
    expect(counts.pendingCount).toBe(1);
  });

  it("does not re-attempt it on the next run until its backoff elapses", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue(endpointMissing);
    await syncPendingAttendance();

    resetSyncService();
    pushCheckin.mockClear();
    await syncPendingAttendance();

    expect(pushCheckin).not.toHaveBeenCalled();
  });

  // Launch, reconnect and token refresh. This is what makes recovery automatic:
  // nobody has to remember that a record is waiting.
  it("re-attempts every blocked row when the run forces a wake", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue(endpointMissing);
    await syncPendingAttendance();

    resetSyncService();
    pushCheckin.mockClear();
    pushCheckin.mockResolvedValue(inserted());

    const summary = await syncPendingAttendance({ wakeAllBlocked: true });

    expect(summary.woken).toBe(1);
    expect(summary.synced).toBe(1);
    expect((await listAll())[0].status).toBe(QUEUE_STATUS.SYNCED);
  });

  it("wakes only the named failure class", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue(endpointMissing);
    await syncPendingAttendance();

    resetSyncService();
    pushCheckin.mockClear();

    // A fresh token says nothing about a missing endpoint.
    const summary = await syncPendingAttendance({
      wakeAllBlocked: true,
      wakeFailureClass: FAILURE_CLASS.AUTH,
    });

    expect(summary.woken).toBe(0);
    expect(pushCheckin).not.toHaveBeenCalled();
  });
});

describe("the session cascade, end to end", () => {
  it("rejects the check-out with its check-in and never uploads it alone", async () => {
    const { row: checkin } = await enqueue(
      punch({ timestamp: "2026-07-28 09:00:00" }),
    );
    const { row: checkout } = await enqueue(
      punch({ timestamp: "2026-07-28 17:00:00", action: QUEUE_ACTION.CHECKOUT }),
    );
    await pairWithOpenCheckin({
      checkoutId: checkout.id,
      tenantKey: TEST_TENANT,
      employeeId: "TDI0167",
      timestamp: "2026-07-28 17:00:00",
    });

    pushCheckin.mockResolvedValue({
      result: PUSH_RESULT.REJECTED,
      failureClass: FAILURE_CLASS.VALIDATION,
      message: "Employee is inactive",
      response: { status: "error" },
    });

    const summary = await syncPendingAttendance();

    // One request: the check-in. The check-out was cascaded, never sent.
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(summary.rejected).toBe(1);

    expect((await findById(checkin.id)).status).toBe(QUEUE_STATUS.REJECTED);
    const storedOut = await findById(checkout.id);
    expect(storedOut.status).toBe(QUEUE_STATUS.REJECTED);
    expect(storedOut.failureClass).toBe(FAILURE_CLASS.DEPENDENT);
  });
});

describe("concurrency", () => {
  it("retains claim heartbeat while slow duplicate verification is still pending", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue({ result: PUSH_RESULT.DUPLICATE, message: "Duplicate timestamp", response: {} });
    let finishVerification, started;
    const awaitingVerification = new Promise(resolve => { started = resolve; });
    verifyQueuedAttendance.mockImplementationOnce(row => {
      started();
      return new Promise(resolve => { finishVerification = () => resolve({ verified: true, evidence: {
        name: "VERIFIED-CHECKIN", employee: row.employeeId, time: row.timestamp, log_type: "IN", tenantKey: row.tenantKey,
      } }); });
    });
    jest.useFakeTimers();
    try {
      const task = syncPendingAttendance();
      await awaitingVerification;
      await jest.advanceTimersByTimeAsync(121000);
      expect((await listAll())[0].claimExpiresAt).toBeGreaterThan(Date.now());
      finishVerification();
      expect((await task).duplicates).toBe(1);
    } finally {
      finishVerification?.();
      jest.useRealTimers();
    }
  });

  // Launch, foreground and reconnect all fire within a second of each other
  // when a phone is picked up outside the office.
  it("collapses overlapping runs into one", async () => {
    await enqueue(punch());
    let resolvePush;
    pushCheckin.mockReturnValue(
      new Promise((resolve) => {
        resolvePush = resolve;
      }),
    );

    const first = syncPendingAttendance({ trigger: "launch" });
    const second = syncPendingAttendance({ trigger: "reconnect" });

    resolvePush(inserted());
    const [firstSummary, secondSummary] = await Promise.all([first, second]);

    // One upload, and both callers see the same run's result — the second did
    // not start a drain of its own and did not get an empty summary either.
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(secondSummary).toEqual(firstSummary);
    expect(firstSummary.synced).toBe(1);
  });

  it("releases rows stranded in syncing by a killed process", async () => {
    await enqueue(punch());
    // Simulate the kill: claim the row, then start a fresh session.
    const { claimNextPending } = require("../services/offline/AttendanceQueueRepository");
    await claimNextPending();
    await (await getDatabase()).runAsync("UPDATE attendance_queue SET claimExpiresAt = ? WHERE status = 'syncing';", [Date.now() - 1]);
    resetSyncService();

    pushCheckin.mockResolvedValue(inserted());
    const summary = await syncPendingAttendance();

    expect(summary.synced).toBe(1);
  });

  it("retains another runtime's live upload without reclaiming or submitting it", async () => {
    const { row } = await enqueue(punch());
    const { claimNextPending, beginAttendanceUpload } = require("../services/offline/AttendanceQueueRepository");
    await claimNextPending(Date.now(), { employeeId: "TDI0167", tenantKey: TEST_TENANT, ownerId: "other-runtime" });
    await beginAttendanceUpload({ id: row.id, claimOwner: "other-runtime" });
    resetSyncService();
    await syncPendingAttendance();
    expect(pushCheckin).not.toHaveBeenCalled();
    expect(await findById(row.id)).toMatchObject({ status: "syncing", claimOwner: "other-runtime" });
  });

  it("verifies an expired dispatched upload and does not POST it again", async () => {
    const { row } = await enqueue(punch());
    const { claimNextPending, beginAttendanceUpload } = require("../services/offline/AttendanceQueueRepository");
    await claimNextPending(Date.now(), { employeeId: "TDI0167", tenantKey: TEST_TENANT, ownerId: "old-runtime" });
    await beginAttendanceUpload({ id: row.id, claimOwner: "old-runtime" });
    await (await getDatabase()).runAsync("UPDATE attendance_queue SET claimExpiresAt = ? WHERE id = ?;", [Date.now() - 1, row.id]);
    resetSyncService();
    const summary = await syncPendingAttendance();
    expect(pushCheckin).not.toHaveBeenCalled();
    expect(summary.synced).toBe(1);
    expect(await findById(row.id)).toMatchObject({ status: "synced", acceptanceConfirmed: 1, serverCheckinId: "VERIFIED-CHECKIN" });
  });

  it("an inconclusive migrated upload remains review evidence and blocks a later OUT", async () => {
    const { row } = await enqueue(punch());
    await enqueue(punch({ action: "checkout", timestamp: "2026-07-28 18:00:00" }));
    await (await getDatabase()).runAsync("UPDATE attendance_queue SET status = 'syncing' WHERE id = ?;", [row.id]);
    verifyQueuedAttendance.mockResolvedValueOnce({ verified: false, reason: "no-exact-match-in-visible-history" });
    const summary = await syncPendingAttendance();
    expect(pushCheckin).not.toHaveBeenCalled();
    expect(summary.synced).toBe(0);
    expect(await findById(row.id)).toMatchObject({ status: "needs_review", verificationIssue: "no-exact-match-in-visible-history" });
  });
});

describe("photo attachments", () => {
  it("attaches a retained legacy photo after uncertain upload is positively verified without resubmission", async () => {
    await enqueue(punch({ payload: { photoUri: "file:///cache/retained.jpg" } }));
    pushCheckin.mockRejectedValueOnce(networkError());
    await syncPendingAttendance();
    expect(uploadQueuedPhoto).not.toHaveBeenCalled();
    await syncPendingAttendance({ wakeAllPending: true });
    expect(pushCheckin).toHaveBeenCalledTimes(1);
    expect(uploadQueuedPhoto).toHaveBeenCalledWith(expect.objectContaining({
      photoUri: "file:///cache/retained.jpg", docname: "VERIFIED-CHECKIN",
    }));
    expect((await listAll())[0]).toMatchObject({ status: "synced", payload: { photoUri: "file:///cache/retained.jpg" } });
  });

  it("uploads the queued photo once the server names the record", async () => {
    await enqueue(punch({ payload: { photoUri: "file:///cache/shot.jpg" } }));
    pushCheckin.mockResolvedValue(inserted("EMP-CKIN-1"));

    await syncPendingAttendance();

    expect(uploadQueuedPhoto).toHaveBeenCalledWith(expect.objectContaining({
      photoUri: "file:///cache/shot.jpg",
      docname: "EMP-CKIN-1",
    }));
  });

  it("keeps the row synced even when the photo cannot be attached", async () => {
    await enqueue(punch({ payload: { photoUri: "file:///gone.jpg" } }));
    pushCheckin.mockResolvedValue(inserted());
    uploadQueuedPhoto.mockResolvedValue({ uploaded: false, reason: "missing" });

    const summary = await syncPendingAttendance();

    expect(summary.synced).toBe(1);
    const [row] = await listAll();
    expect(row.status).toBe(QUEUE_STATUS.SYNCED);
  });

  it("does not reach for an upload when there is no photo", async () => {
    await enqueue(punch());
    pushCheckin.mockResolvedValue(inserted());

    await syncPendingAttendance();

    expect(uploadQueuedPhoto).not.toHaveBeenCalled();
  });
});
