import { AppState } from "react-native";
import * as Native from "../../modules/expo-auto-attendance";
import * as Events from "./AutoAttendanceEventRepository";
import { findBySourceEventId } from "./AttendanceQueueRepository";
import { submitAutoAttendance, notifyQueueChanged } from "./AttendanceQueueService";
import { canonicalAttendanceTime, verifyQueuedAttendance } from "./AttendanceVerification";
import { RESEND_AFTER_MS } from "./AttendanceSyncService";
import { assertAttendanceQueueScope } from "./attendanceQueueProvenance";
import { captureAttendanceQueueScope } from "./attendanceQueueProvenance";
import { readAttendanceConfig } from "./attendanceConfigCache";
import { fetchShouldAttemptRequest, isOnline } from "./NetworkListener";
import { checkInstanceAvailability } from "./InstanceAvailabilityService";
import { recordAttendanceLifecycle } from "./attendanceDiagnostics";
import { autoCheckInOut, getAttendanceStatus, resolveServerTimestampAt } from "../api/attendance.service";
import { formatOfflineTimestamp, normalizeAttendanceStatusClock } from "../../utils/serverClock";
import { normalizeCustomIn, toTimestampMs } from "../../utils/attendanceSession";
import { validOffice, nativeRadiusMatchesRequested } from "../../utils/autoAttendanceRegistration";
import { resolveLocationCoordinates } from "../../utils/attendanceLocations";
import { assertCapability, assertCapabilityCurrent } from "../capabilityPolicy";
import { assertEmployeeAutoAttendancePolicy } from "../employeeAutoAttendancePolicy";
import { ATTENDANCE_FEATURES } from "../../utils/featureSettings";
import {
  LOCATION_ACCESS_KIND, LOCATION_ACCESS_LOSS_REASONS, classifyOfficePresence,
  autoEventAttendanceType, autoEventAttendanceAction,
} from "../../utils/locationAccessState";
import {
  applySessionOwner, clearUnverifiedSessionOwner, performSessionTransition,
  readUnverifiedSessionOwner, reconcileSessionFromServer, SESSION_ORIGIN, TRANSITION_RESULT,
} from "../../utils/attendanceSessionState";

const { PENDING, PROCESSING, HANDLED, NEEDS_REVIEW } = Events.AUTO_EVENT_STATUS;
let processor = Promise.resolve();
const claimOwner = `auto-attendance:${Date.now()}:${Math.random()}`;
const TRANSIENT_AVAILABILITY = new Set(["device_offline", "instance_unreachable", "server_unavailable"]);
const NON_AUTHORIZING = new Set([
  "initial-presence-after-manual-checkout", "access-loss-non-auto-session",
  "access-loss-session-mismatch", "access-recovery-session-mismatch",
  "access-recovery-registration-changed", "access-recovery-loss-mismatch",
  "access-recovery-superseded",
]);

const availabilityRefusal = availability => ({
  allowed: false,
  reason: ["stale_result", "cancelled"].includes(availability.status) ? "scope-changed" : `instance-${availability.status.replace(/_/g, "-")}`,
  availability,
  message: availability.status === "authentication_required" ? "Your organization requires authentication before automatic attendance can continue."
    : availability.status === "endpoint_unsupported" ? "Your organization's server does not support the attendance connection check."
    : "Your organization's server connection could not be verified.",
  location: null,
});

const automaticCapabilityRefusal = async (scope) => {
  try {
    await assertCapability(ATTENDANCE_FEATURES.AUTO_ATTENDANCE,
      { baseUrl: scope.tenantKey, employeeCode: scope.employeeId, generation: scope.generation });
    await assertEmployeeAutoAttendancePolicy(scope);
    assertCapabilityCurrent(ATTENDANCE_FEATURES.AUTO_ATTENDANCE, scope);
    return null;
  } catch (error) {
    const employeeRefusal = error?.code?.startsWith("EMPLOYEE_AUTO_ATTENDANCE");
    if (error?.code !== "FEATURE_DISABLED" && !employeeRefusal) throw error;
    return { allowed: false, reason: employeeRefusal ? "employee-policy-disabled" : "capability-disabled",
      message: error.message, error };
  }
};

/** Review checks only positive history evidence; it never resends an uncertain POST. */
export const verifyAutoAttendanceEvent = async ({ eventId, employeeId }) => {
  const scope = await captureAttendanceQueueScope(employeeId);
  const row = await Events.findEvent(eventId);
  if (row?.status !== NEEDS_REVIEW || !row.onlineAttemptAt ||
    row.tenantKey !== scope.tenantKey || row.employeeId !== scope.employeeId) return { verified: false };
  const config = await readAttendanceConfig();
  if (config?.tenantKey !== scope.tenantKey || config?.employeeId !== scope.employeeId) return { verified: false };
  const result = await verifyQueuedAttendance({ tenantKey: row.tenantKey, employeeId: row.employeeId,
    employeeDocname: config.employeeDocname, timestamp: row.punchTimestamp,
    action: autoEventAttendanceAction(row.event) }, { syncScope: scope });
  await assertAttendanceQueueScope(scope);
  if (result.verified) {
    await Events.updateEvent(eventId, { status: PENDING, reason: "server-record-verified" });
    notifyQueueChanged();
  }
  return result;
};

const updateOwned = async (eventId, changes = {}) => {
  if (changes.outcome) {
    const previous = await Events.findEvent(eventId);
    changes = { ...changes, outcome: { ...previous?.outcome, ...changes.outcome } };
  }
  const row = await Events.updateClaimedEvent(eventId, claimOwner, changes);
  if (!row) {
    const error = new Error("Automatic attendance event claim changed.");
    error.code = "AUTO_ATTENDANCE_CLAIM_CHANGED";
    throw error;
  }
  if (changes.status) recordAttendanceLifecycle("event.status", {
    eventId, status: row.status, queueRowId: row.queueRowId, reason: row.reason,
  });
  return row;
};

/** Native remains authoritative until SQLite commits; an ack failure is replay-safe. */
export const ingestPendingNativeEvents = async () => {
  if (typeof Native.getPendingEvents !== "function") return 0;
  const pending = Native.getPendingEvents();
  if (!Array.isArray(pending)) return 0;
  for (const event of pending) {
    let row;
    try {
      row = await Events.ingestNativeEvent(event);
    } catch (error) {
      recordAttendanceLifecycle("sqlite.ingress_failed", { eventId: event.eventId, timestamp: event.timestamp });
      throw error;
    }
    recordAttendanceLifecycle("sqlite.ingress_committed", {
      eventId: row.eventId, timestamp: event.timestamp, status: row.status,
    });
    if (event.eventId) {
      try {
        Native.acknowledgeEvent(event.eventId);
      } catch (error) {
        // SQLite owns a committed copy; leave native's copy for idempotent replay.
        console.log("[AutoAttendance] Native acknowledgement retained", { code: error?.code });
      }
    }
  }
  if (pending.length) notifyQueueChanged();
  return pending.length;
};

const validateEvent = (event, scope) => {
  if (event?.tenantKey !== scope.tenantKey || event?.employeeId !== scope.employeeId) return "native-provenance-mismatch";
  if (event.captureIssue || event.identifier !== Native.OFFICE_GEOFENCE_IDENTIFIER ||
    !validOffice(event) ||
    !Number.isFinite(event.timestamp) || event.timestamp <= 0 ||
    event.timestamp > Date.now() + 60000 || typeof event.registrationId !== "string" || !event.registrationId) return "invalid-native-event";
  if (event.kind == null) {
    if (!["ENTER", "EXIT"].includes(event.transition)) return "invalid-native-event";
  } else {
    if (event.transition != null || typeof event.registrationGeneration !== "string" ||
      !event.registrationGeneration) return "invalid-native-event";
    if (event.kind === LOCATION_ACCESS_KIND.LOST) {
      if (!LOCATION_ACCESS_LOSS_REASONS.has(event.reason)) return "invalid-native-event";
    } else if (event.kind === LOCATION_ACCESS_KIND.RECOVERED) {
      if (typeof event.lossEventId !== "string" || !event.lossEventId ||
        !Number.isFinite(event.fixRequestedAt) || event.fixRequestedAt <= 0 ||
        event.position?.timestamp !== event.timestamp || !["inside", "outside"].includes(event.presence) ||
        classifyOfficePresence(event, event.position, { requestedAt: event.fixRequestedAt }) !== event.presence) {
        return "invalid-native-event";
      }
    } else return "invalid-native-event";
  }
  if ((event.initialPresence !== undefined && typeof event.initialPresence !== "boolean") ||
    (event.initialPresence === true && (!Number.isFinite(event.registrationStartedAt) ||
      event.registrationStartedAt <= 0 || event.registrationStartedAt > event.timestamp))) return "invalid-native-event";
  try {
    const [tenant, employee, identifier, latitude, longitude, requestedRadius, policy] = JSON.parse(event.registrationId);
    if (tenant !== scope.tenantKey || employee !== scope.employeeId || identifier !== event.identifier ||
      latitude !== event.latitude || longitude !== event.longitude || policy !== Number(event.geotagging) ||
      !nativeRadiusMatchesRequested(event, requestedRadius)) return "native-configuration-mismatch";
  } catch {
    return "native-configuration-mismatch";
  }
  return null;
};

const restoreVerifiedOwner = async (scope) => {
  const evidence = await readUnverifiedSessionOwner();
  if (!evidence) return true;
  if (evidence.unreadable) return false;
  if (evidence.intendedOwner?.tenantKey !== scope.tenantKey ||
    evidence.intendedOwner?.employeeId !== scope.employeeId) return true;
  const fetchedAt = Date.now();
  const status = await normalizeAttendanceStatusClock(await getAttendanceStatus({ syncScope: scope }), scope);
  await assertAttendanceQueueScope(scope);
  if (status?.unavailable) return false;
  const active = normalizeCustomIn(status?.custom_in) === 1;
  const start = toTimestampMs(status?.checkin_time);
  if (active && !start) return false;
  const restored = await reconcileSessionFromServer({ activeStartedAt: active ? start : null, fetchedAt,
    assertCurrent: () => assertAttendanceQueueScope(scope) });
  if (active ? restored.status !== "CHECKED_IN" || restored.startedAt !== start : restored.status !== "CHECKED_OUT") return false;
  await assertAttendanceQueueScope(scope);
  await clearUnverifiedSessionOwner();
  return true;
};

const saveOutcome = async (row, result) => {
  const previous = await Events.findEvent(row.eventId);
  const target = previous?.outcome?.targetSession;
  const cutoffAccepted = row.event.kind === LOCATION_ACCESS_KIND.LOST && !!target &&
    result.session?.origin === SESSION_ORIGIN.AUTO && result.session?.closedByEventId === row.eventId &&
    result.session?.sourceEventId === target.sourceEventId && result.session?.startedAt === target.startedAt &&
    result.session?.registrationGeneration === target.registrationGeneration && result.session?.endedAt === row.occurredAt;
  const queueRowId = result.response?.queueRowId ?? result.response?.row?.id ?? null;
  await updateOwned(row.eventId, {
    status: HANDLED, reason: result.reason ?? null,
    sessionAt: result.session?.startedAt ?? result.session?.endedAt ?? null,
    queueRowId,
    outcome: { status: result.status, queued: result.queued, serverConfirmed: result.serverConfirmed,
      ...(row.event.kind === LOCATION_ACCESS_KIND.LOST ? { cutoffAccepted: !!previous?.outcome?.cutoffAccepted || cutoffAccepted } : {}),
      name: result.response?.name ?? null },
  });
  // Development only: one line per processed crossing, for device testing.
  if (__DEV__) {
    console.log("[AutoAttendance] Event processed", {
      eventId: row.eventId, transition: row.transition, geofence: row.event?.identifier,
      detectedAt: new Date(row.occurredAt).toISOString(), receivedAt: new Date(row.receivedAt).toISOString(),
      appState: AppState.currentState, transport: isOnline?.() ?? null, status: result.status ?? null,
      reason: result.reason ?? null, queued: !!result.queued, serverConfirmed: !!result.serverConfirmed,
      queueRowId, serverRecord: result.response?.name ?? null, session: result.session?.status ?? null,
    });
  }
  notifyQueueChanged();
};

const recoveryRegistrationRefusal = (event, fresh = false) => {
  if (event.kind !== LOCATION_ACCESS_KIND.RECOVERED) return null;
  const current = Native.getLocationAccessState?.();
  if (current?.registrationGeneration !== event.registrationGeneration) {
    return { allowed: false, reason: "access-recovery-registration-changed" };
  }
  if (fresh && current.lossEventId && current.lossEventId !== event.lossEventId) {
    return { allowed: false, reason: "access-recovery-superseded" };
  }
  if (fresh && current.state !== "confirmed_available") {
    return { allowed: false, reason: "access-recovery-access-unverified" };
  }
  return null;
};

/** Called inside the session lock; never readSession() here. */
const controlSessionRefusal = async (row, session) => {
  const event = row.event;
  if (event.kind === LOCATION_ACCESS_KIND.LOST) {
    if (session.origin !== SESSION_ORIGIN.AUTO) return { allowed: false, reason: "access-loss-non-auto-session" };
    if (!session.sourceEventId || session.registrationGeneration !== event.registrationGeneration) {
      return { allowed: false, reason: "access-loss-session-mismatch" };
    }
    const target = { sourceEventId: session.sourceEventId, startedAt: session.startedAt,
      registrationGeneration: session.registrationGeneration };
    const previous = (await Events.findEvent(row.eventId))?.outcome?.targetSession;
    if (previous && (previous.sourceEventId !== target.sourceEventId || previous.startedAt !== target.startedAt ||
      previous.registrationGeneration !== target.registrationGeneration)) {
      return { allowed: false, reason: "access-loss-session-mismatch" };
    }
    await updateOwned(row.eventId, { outcome: { targetSession: target } });
  } else if (event.kind === LOCATION_ACCESS_KIND.RECOVERED) {
    const loss = await Events.findEvent(event.lossEventId);
    const target = loss?.outcome?.targetSession;
    if (loss?.event?.kind !== LOCATION_ACCESS_KIND.LOST || loss.status !== HANDLED ||
      !loss.outcome?.cutoffAccepted || loss.tenantKey !== row.tenantKey || loss.employeeId !== row.employeeId ||
      loss.event.registrationGeneration !== event.registrationGeneration || loss.event.registrationId !== event.registrationId ||
      loss.occurredAt > event.fixRequestedAt || !target) {
      return { allowed: false, reason: "access-recovery-loss-mismatch" };
    }
    const changed = recoveryRegistrationRefusal(event);
    if (changed) return changed;
    if (session.status !== "CHECKED_OUT" || session.origin !== SESSION_ORIGIN.AUTO ||
      session.closedBy !== SESSION_ORIGIN.AUTO || session.closedByEventId !== loss.eventId ||
      session.sourceEventId !== target.sourceEventId || session.startedAt !== target.startedAt ||
      session.endedAt !== loss.occurredAt || session.registrationGeneration !== target.registrationGeneration) {
      return { allowed: false, reason: "access-recovery-session-mismatch" };
    }
  }
  return null;
};

const runTransition = (row, scope, execute) => performSessionTransition({
  type: autoEventAttendanceType(row.event), origin: SESSION_ORIGIN.AUTO,
  at: row.occurredAt, rejectStale: true, strictRead: true,
  sourceEventId: row.eventId, registrationGeneration: row.event.registrationGeneration, withSessionContext: true,
  resolveSourceTimestamp: async () => (await Events.findEvent(row.eventId))?.punchTimestamp,
  assertCurrent: async () => {
    await assertAttendanceQueueScope(scope);
    await updateOwned(row.eventId);
  }, execute: async session => await controlSessionRefusal(row, session) ?? execute(session),
});

const processRow = async (input, scope, config, verifiedDispatch = null) => {
  let row = await Events.claimEvent(input.eventId, { ownerId: claimOwner });
  if (!row) return { stop: true };
  const invalid = validateEvent(row.event, scope);
  if (invalid) {
    await updateOwned(row.eventId, { status: NEEDS_REVIEW, reason: invalid });
    notifyQueueChanged();
    return {};
  }
  // A recovery-era callback is evidence only, even after the episode resolves.
  if (row.event.kind == null && row.event.transition === "ENTER" && row.event.lossEventId) {
    await updateOwned(row.eventId, { status: HANDLED, reason: "access-recovery-enter-evidence" });
    return {};
  }
  if (row.event.kind === LOCATION_ACCESS_KIND.RECOVERED && row.event.presence === "outside") {
    await updateOwned(row.eventId, { status: HANDLED, reason: "access-recovery-outside" });
    return {};
  }
  const requestedRadius = JSON.parse(row.event.registrationId)[5];
  const matchesCurrentOffice = config.locations.some(location => {
    const coordinates = resolveLocationCoordinates(location);
    const radius = Number(location.reporting_radius) > 0 ? Number(location.reporting_radius) : 100;
    return coordinates?.latitude === row.event.latitude && coordinates?.longitude === row.event.longitude && radius === requestedRadius;
  });
  if (Number.isFinite(config.lastUpdated) && row.occurredAt >= config.lastUpdated && !matchesCurrentOffice) {
    await updateOwned(row.eventId, { status: NEEDS_REVIEW, reason: "stale-native-configuration" });
    notifyQueueChanged();
    return {};
  }
  // Warnings-only callbacks remain receipts but never become attendance punches.
  if (Number(row.event.geotagging) === 1) {
    await updateOwned(row.eventId, { status: HANDLED, reason: "warnings-only" });
    return {};
  }
  if (Number(row.event.geotagging) !== 2) {
    await updateOwned(row.eventId, { status: PENDING, reason: "policy-not-all-actions" });
    return { stop: true };
  }
  const existing = await findBySourceEventId({ sourceEventId: row.eventId, tenantKey: scope.tenantKey, employeeId: scope.employeeId });
  await assertAttendanceQueueScope(scope);
  if (existing) {
    const queued = ["pending", "syncing", "blocked"].includes(existing.status);
    const confirmed = existing.status === "synced" && existing.acceptanceConfirmed;
    if (!queued && !confirmed) {
      await updateOwned(row.eventId, { status: NEEDS_REVIEW, reason: "source-event-needs-review", queueRowId: existing.id });
      notifyQueueChanged();
      return { stop: true };
    }
    const result = await runTransition(row, scope, async () => ({ allowed: true, queued, queueRowId: existing.id }));
    await saveOutcome(row, result);
    return { result };
  }
  if (row.onlineAttemptAt) {
    // Evidence can be reused only inside this same scoped drain, after claiming
    // the unchanged dispatch and timestamp that the history GET just verified.
    const verification = verifiedDispatch?.onlineAttemptAt === row.onlineAttemptAt &&
      verifiedDispatch?.punchTimestamp === row.punchTimestamp ? verifiedDispatch.verification
      : await verifyQueuedAttendance({ tenantKey: row.tenantKey, employeeId: row.employeeId,
      employeeDocname: config.employeeDocname, timestamp: row.punchTimestamp,
      action: autoEventAttendanceAction(row.event) }, { syncScope: scope });
    await assertAttendanceQueueScope(scope);
    if (!verification.verified) {
      await updateOwned(row.eventId, { status: verification.reason === "server-unavailable" ? PROCESSING : NEEDS_REVIEW,
        reason: verification.reason });
      notifyQueueChanged();
      return { stop: true };
    }
    const result = await runTransition(row, scope, async () => ({ allowed: true, name: verification.evidence.name }));
    await saveOutcome(row, result);
    return { result };
  }
  // Existing queue rows and verified earlier dispatches remain recoverable
  // after policy revocation. A fresh action below must use the current mode.
  const refusal = await automaticCapabilityRefusal(scope);
  if (refusal) {
    await updateOwned(row.eventId, { status: PENDING, reason: refusal.reason });
    return { stop: true };
  }
  const type = autoEventAttendanceType(row.event);
  const result = await runTransition(row, scope, async (session) => {
    const refusal = await automaticCapabilityRefusal(scope);
    if (refusal) return refusal;
    if (type === "IN" && row.event.initialPresence === true && session.closedBy === SESSION_ORIGIN.MANUAL &&
      Number.isFinite(row.event.registrationStartedAt) && Number.isFinite(session.endedAt) &&
      session.endedAt >= row.event.registrationStartedAt) {
      return { allowed: false, reason: "initial-presence-after-manual-checkout" };
    }
    let forceQueue = false;
    let sourceParentEventId = null;
    if (type === "OUT" && session.sourceEventId && session.serverConfirmed !== true) {
      const parent = await findBySourceEventId({ sourceEventId: session.sourceEventId,
        tenantKey: scope.tenantKey, employeeId: scope.employeeId });
      await assertAttendanceQueueScope(scope);
      if (parent && !(parent.status === "synced" && parent.acceptanceConfirmed)) {
        if (!["pending", "syncing", "blocked"].includes(parent.status)) {
          return { allowed: false, reason: "source-parent-needs-review" };
        }
        forceQueue = true;
        sourceParentEventId = session.sourceEventId;
      }
    }
    // Health is checked before dispatch intent, including when a previous safe
    // attempt already froze this receipt's timestamp. Failed health GETs cannot
    // have inserted attendance and may safely enter the existing outbox.
    let availability = null;
    if (!forceQueue) {
      availability = await checkInstanceAvailability({ syncScope: scope });
      recordAttendanceLifecycle("server.reachability", {
        eventId: row.eventId, status: availability.status,
        serverReachable: availability.status === "available", httpStatus: availability.httpStatus,
      });
      await assertAttendanceQueueScope(scope);
      if (availability.status !== "available") {
        if (TRANSIENT_AVAILABILITY.has(availability.status)) forceQueue = true;
        else return availabilityRefusal(availability);
      }
    }
    let timestamp = row.punchTimestamp;
    if (!timestamp) {
      if (availability?.status === "available") {
        try {
          timestamp = await resolveServerTimestampAt(row.occurredAt, Date.now(), { syncScope: scope,
            serverClock: { serverTime: availability.serverTime, observedAt: availability.observedAt } });
        } catch {
          await assertAttendanceQueueScope(scope);
          forceQueue = true;
        }
      } else forceQueue = true;
      if (!canonicalAttendanceTime(timestamp)) {
        timestamp = await formatOfflineTimestamp(row.occurredAt, { tenantKey: scope.tenantKey });
        forceQueue = true;
      }
      row = await updateOwned(row.eventId, { punchTimestamp: timestamp });
    }
    await assertAttendanceQueueScope(scope);
    if (await Events.findPunchTimestampCollision(row, timestamp)) {
      return { allowed: false, reason: "source-event-collision" };
    }
    const currentRefusal = await automaticCapabilityRefusal(scope);
    if (currentRefusal) return currentRefusal;
    const changed = recoveryRegistrationRefusal(row.event, true);
    if (changed) return changed;
    const submissionScope = row.event.kind === LOCATION_ACCESS_KIND.RECOVERED ? {
      ...scope, isCancelled: () => scope.isCancelled?.() || !!recoveryRegistrationRefusal(row.event, true),
    } : scope;
    return submitAutoAttendance({ type, employeeCode: scope.employeeId, occurredAt: row.occurredAt,
      sourceScope: submissionScope, sourceEventId: row.eventId, timestamp, forceQueue, strictOrdering: true, skipPosition: true,
      sourceParentEventId, parentSession: session,
      onKnownNoInsert: async ({ httpStatus, failureClass }) => {
        row = await updateOwned(row.eventId, { onlineAttemptAt: null,
          outcome: { requestOutcome: "not-inserted", attemptedAt: row.onlineAttemptAt, httpStatus, failureClass } });
      },
      online: async () => {
        await assertAttendanceQueueScope(scope);
        const refusal = await automaticCapabilityRefusal(scope);
        if (refusal) return refusal;
        row = await updateOwned(row.eventId, { onlineAttemptAt: Date.now() });
        await assertAttendanceQueueScope(scope);
        const currentRefusal = await automaticCapabilityRefusal(scope);
        if (currentRefusal) {
          row = await updateOwned(row.eventId, { onlineAttemptAt: null });
          return currentRefusal;
        }
        const changed = recoveryRegistrationRefusal(row.event, true);
        if (changed) {
          row = await updateOwned(row.eventId, { onlineAttemptAt: null });
          return changed;
        }
        const reportingLocation = config.locations.find(location => {
          const coordinates = resolveLocationCoordinates(location);
          return coordinates?.latitude === row.event.latitude && coordinates?.longitude === row.event.longitude;
        });
        return autoCheckInOut({ employeeCode: scope.employeeId, type,
          office: { ...row.event, locationName: reportingLocation?.location || "Automatic (geofence)" },
          occurredAt: row.occurredAt, timestamp, syncScope: scope });
      },
    });
  });
  if (result.status !== TRANSITION_RESULT.FAILED) {
    await saveOutcome(row, result);
    return { result };
  }
  // If a POST may have reached the server, the durable attempt must be verified.
  if (NON_AUTHORIZING.has(result.response?.reason)) {
    await updateOwned(row.eventId, { status: HANDLED, reason: result.response.reason,
      outcome: { status: TRANSITION_RESULT.SKIPPED, queued: false, serverConfirmed: false } });
    notifyQueueChanged();
    return { result };
  }
  const review = ["source-event-collision", "source-event-needs-review", "source-parent-needs-review"].includes(result.response?.reason);
  await updateOwned(row.eventId, { status: review ? NEEDS_REVIEW : row.onlineAttemptAt ? PROCESSING : PENDING,
    reason: result.response?.reason ?? "attendance-not-accepted" });
  notifyQueueChanged();
  return { result, stop: true };
};

/** Retry only the read that can settle an uncertain dispatch; never POST it. */
const recheckReviewEvents = async (scope, config) => {
  const verifiedDispatches = new Map();
  if (!await fetchShouldAttemptRequest()) return verifiedDispatches;
  for (const input of await Events.listReviewEventsForVerification(scope)) {
    await assertAttendanceQueueScope(scope);
    if (validateEvent(input.event, scope)) continue;
    const row = await Events.claimEvent(input.eventId, { ownerId: claimOwner, allowReview: true });
    if (!row) continue;
    const verification = await verifyQueuedAttendance({ tenantKey: row.tenantKey, employeeId: row.employeeId,
      employeeDocname: config.employeeDocname, timestamp: row.punchTimestamp,
      action: autoEventAttendanceAction(row.event) }, { syncScope: scope });
    await assertAttendanceQueueScope(scope);
    // Same rule as the queue (AttendanceSyncService mayResend): a dispatch that
    // history does not show is sent again with its frozen punchTimestamp, or
    // this one lost request holds every later crossing forever.
    const resend = !verification.verified && verification.reason === "no-exact-match-in-visible-history" &&
      Date.now() - row.onlineAttemptAt >= RESEND_AFTER_MS;
    await updateOwned(row.eventId, { status: verification.verified || resend ? PENDING : NEEDS_REVIEW,
      reason: verification.verified ? "server-record-verified" : resend ? "resend-unconfirmed-dispatch" : verification.reason,
      ...(resend ? { onlineAttemptAt: null } : {}),
      outcome: { ...row.outcome, lastVerifiedAt: Date.now() } });
    if (verification.verified) verifiedDispatches.set(row.eventId, {
      onlineAttemptAt: row.onlineAttemptAt, punchTimestamp: row.punchTimestamp, verification,
    });
    notifyQueueChanged();
    if (verification.reason === "server-unavailable") break;
  }
  return verifiedDispatches;
};

/** Runs outside the session lock; never dispatches new attendance or steals a live claim. */
export const reconcileUncertainAutoAttendance = ({ scope }) => {
  const task = processor.then(async () => {
    await ingestPendingNativeEvents();
    await assertAttendanceQueueScope(scope);
    if (!await restoreVerifiedOwner(scope)) return { ready: false, reason: "session-owner-unverified" };
    const inputs = await Events.listUncertainEvents(scope);
    if (!inputs.length) return { ready: true };
    const config = await readAttendanceConfig();
    if (config?.tenantKey !== scope.tenantKey || config?.employeeId !== scope.employeeId) {
      return { ready: false, reason: "configuration-unavailable" };
    }
    for (const input of inputs) {
      if (validateEvent(input.event, scope)) return { ready: false, reason: "original-data-needs-review" };
      const now = Date.now();
      const row = input.status === PROCESSING && input.claimOwner === claimOwner &&
        input.claimExpiresAt > now && input.claimExpiresAt <= now + Events.MAX_CLAIM_LEASE_MS
        ? await updateOwned(input.eventId)
        : await Events.claimEvent(input.eventId, { ownerId: claimOwner, allowReview: true });
      if (!row) return { ready: false, reason: "automatic-request-in-progress" };
      const existing = await findBySourceEventId({ sourceEventId: row.eventId, tenantKey: scope.tenantKey, employeeId: scope.employeeId });
      await assertAttendanceQueueScope(scope);
      if (existing && !(existing.status === "synced" && existing.acceptanceConfirmed)) {
        await updateOwned(row.eventId, { status: NEEDS_REVIEW, reason: "source-event-needs-review", queueRowId: existing.id });
        notifyQueueChanged();
        return { ready: false, reason: "automatic-attendance-unconfirmed" };
      }
      const verification = existing ? { verified: true, evidence: { name: existing.serverCheckinId } }
        : await verifyQueuedAttendance({ tenantKey: row.tenantKey, employeeId: row.employeeId,
          employeeDocname: config.employeeDocname, timestamp: row.punchTimestamp,
          action: autoEventAttendanceAction(row.event) }, { syncScope: scope });
      await assertAttendanceQueueScope(scope);
      if (!verification.verified) {
        await updateOwned(row.eventId, { status: NEEDS_REVIEW, reason: verification.reason });
        notifyQueueChanged();
        return { ready: false, reason: verification.reason };
      }
      const result = await runTransition(row, scope, async () => ({ allowed: true, name: verification.evidence.name }));
      await saveOutcome(row, result);
    }
    return { ready: true };
  });
  processor = task.catch(() => {});
  return task;
};

/** One ordered ingress processor; SQLite claims additionally protect receipt ownership. */
export const drainAutoAttendanceEvents = ({ scope, onTransition } = {}) => {
  const task = processor.then(async () => {
    await ingestPendingNativeEvents();
    if (!scope) return { processed: 0 };
    await assertAttendanceQueueScope(scope);
    await applySessionOwner(scope.employeeId, { tenantKey: scope.tenantKey,
      assertCurrent: () => assertAttendanceQueueScope(scope) });
    if (!await restoreVerifiedOwner(scope)) return { processed: 0, reason: "session-owner-unverified" };
    const config = await readAttendanceConfig();
    if (config?.tenantKey !== scope.tenantKey || config?.employeeId !== scope.employeeId) return { processed: 0, reason: "configuration-unavailable" };
    const verifiedDispatches = await recheckReviewEvents(scope, config);
    let processed = 0;
    for (const row of await Events.listPendingEvents(scope)) {
      await assertAttendanceQueueScope(scope);
      if (await Events.hasEarlierUnresolvedEvent(row)) break;
      const { result, stop } = await processRow(row, scope, config, verifiedDispatches.get(row.eventId));
      await assertAttendanceQueueScope(scope);
      if (result && onTransition) await onTransition(result, row.event);
      if (stop) break;
      processed += 1;
    }
    return { processed };
  });
  processor = task.catch(() => {});
  return task;
};
