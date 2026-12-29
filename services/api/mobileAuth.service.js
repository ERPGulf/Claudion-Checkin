import { t } from '../../localization';
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { AuthError, createAuthClient } from "@erpgulf/auth-sdk";
import { Toast } from "react-native-toast-message/lib/src/Toast";
import { saveTokens, clearTokens, plainAxios } from "./apiClient";
import { getNotifications } from "./notification.service";
import { setSignIn } from "../../redux/Slices/AuthSlice";
import {
  setBaseUrl,
  setEmployeeCode,
  setFullname,
  setUsername,
  setUserDetails,
} from "../../redux/Slices/UserSlice";
import { setUnreadCount } from "../../redux/Slices/notificationSlice";
import {
  getAuthSessionGeneration,
  invalidateAuthSession,
} from "../../utils/authSessionGuard";
import { isMobileAuthAvailable } from "../../utils/mobileAuthCrypto";
import {
  CONFIG_KEY,
  assertCompleteAttendancePolicy,
  refreshAttendanceConfig,
} from "../offline/attendanceConfigCache";
import { CAPABILITY_KEY, clearOfflineCapability } from "../offline/offlineCapability";
import {
  createAttendanceScopeChangedError,
  normalizeAttendanceTenantKey,
} from "../offline/attendanceQueueProvenance";
import { SESSION_STATE_KEY, clearSessionState } from "../../utils/attendanceSessionState";
import { CHECKIN_START_TIME_KEY, clearPersistedCheckinStartTime } from "../../utils/attendanceSession";
import { debugHeaders, logMobileAuthDebug } from "../../utils/mobileAuthDebug";

const clients = new Map();
let requestSequence = 0;
const handoffError = (code, details) => {
  logMobileAuthDebug("handoff.rejected", { code, ...details });
  return Object.assign(new Error("Mobile sign-in could not be completed."), { code });
};
const nonblank = (value) => typeof value === "string" && value.trim().length > 0;
const normalizeIdentifier = (value) => nonblank(value) ? value.trim() : null;
const HANDOFF_KEYS = [
  "baseUrl", "backendUrl", "api_key", "app_key", "company", "employee_code",
  "employee_id", "full_name", "auth_method", "photo", "restrict_location",
  "unrestricted_checkout_location", "employee_locations", "geotagging",
  CONFIG_KEY, CAPABILITY_KEY, SESSION_STATE_KEY, CHECKIN_START_TIME_KEY,
];

const parseBody = (text) => {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/**
 * React Native's global fetch (XHR) ignores the SDK's `redirect: "error"`, so a
 * redirect could replay the form body and master bearer. expo/fetch enforces it.
 * Every HTTP status is a response; failures are fresh errors with no cause,
 * because a native error can carry request credentials. No retries. The current
 * diagnostics omit credentials and raw payloads, and run only in development.
 */
const authTransport = {
  async request({ method, url, headers, body, timeoutMs = 15000 }) {
    const requestId = ++requestSequence;
    const started = Date.now();
    const requestHeaders = { "Cache-Control": "no-store", ...headers };
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    logMobileAuthDebug("request", {
      requestId, method, url, headers: requestHeaders, body, timeoutMs,
      form: body ? Object.fromEntries(new URLSearchParams(body)) : undefined,
      redirect: "error", credentials: "omit",
    }, "auth-sdk");
    try {
      // Required lazily: QR users load this module at startup too.
      const { fetch } = require("expo/fetch");
      const response = await fetch(url, {
        method,
        body,
        headers: requestHeaders,
        redirect: "error",
        credentials: "omit",
        signal: controller.signal,
      });
      const rawBody = await response.text();
      const parsed = parseBody(rawBody);
      logMobileAuthDebug("response", {
        requestId, method, url, status: response.status,
        elapsedMs: Date.now() - started, headers: debugHeaders(response.headers),
        rawBody, body: parsed,
      }, "auth-sdk");
      return { status: response.status, body: parsed };
    } catch (error) {
      logMobileAuthDebug("request.failed", {
        requestId, method, url, elapsedMs: Date.now() - started,
        code: timedOut ? "TIMEOUT" : "NETWORK_ERROR", error,
      }, "auth-sdk");
      throw new AuthError(timedOut ? "TIMEOUT" : "NETWORK_ERROR", "Authentication request failed.");
    } finally {
      clearTimeout(timer);
    }
  },
};

/** A client retains only its own tenant's in-memory master token. */
export const getMobileAuthClient = (baseUrl) => {
  logMobileAuthDebug("client", { baseUrl, reused: clients.has(baseUrl) }, "auth-sdk");
  if (!clients.has(baseUrl)) {
    clients.set(baseUrl, createAuthClient({
      baseUrl,
      timeoutMs: 15000,
      transport: authTransport,
      metadata: {
        appId: "com.bazim.claudioncheckin",
        appVersion: Constants.nativeAppVersion ?? Constants.expoConfig?.version,
      },
    }));
  }
  return clients.get(baseUrl);
};

/**
 * Checks a company's server before the mobile number is asked, and gives the
 * company's name where the server sends one (older servers do not). The SDK has
 * no such call, so this uses the same service token and transport; the token
 * lives only inside this function.
 */
export const checkMobileCompany = async (baseUrl) => {
  getMobileAuthClient(baseUrl); // Throws for anything but an HTTPS origin, before a request.
  const get = (method, options) => authTransport.request({
    method: "GET", url: `${baseUrl}/api/method/employee_app.${method}`, ...options,
  });
  const { status, body } = await get("authentication.master_token");
  const token = body?.data?.access_token;
  if (status !== 200 || !nonblank(token)) {
    throw new AuthError("MASTER_TOKEN_FAILED", "Company check failed.", { httpStatus: status });
  }
  try {
    // The name is a nicety: a server without it, or a slow one, never blocks sign-in.
    const answer = await get("modules.api.get_app_requirements", {
      headers: { Authorization: `Bearer ${token}` }, timeoutMs: 5000,
    });
    return normalizeIdentifier(answer.body?.message?.company_name) || "";
  } catch {
    return "";
  }
};

/**
 * SDK `id` is the canonical identity; SDK `name` is only a display name.
 * Keep explicit attendance codes when supplied. A verified canonical docname
 * supplies the app's employee identifier when the profile omits those codes.
 * Policy employeeId is SDK-validated and used only if SDK id is unavailable.
 */
export const resolveMobileEmployeeIdentity = (result, employee, policy) => {
  const sdkEmployee = result?.employee;
  const sdkId = normalizeIdentifier(sdkEmployee?.id);
  const fetchedDocname = normalizeIdentifier(employee?.name);
  const docnames = [fetchedDocname, normalizeIdentifier(employee?.employee)].filter(Boolean);
  const codes = [employee?.employee_code, employee?.employee_field_value].map(normalizeIdentifier).filter(Boolean);
  const identifiers = { sdkEmployeeId: sdkId, employeeDocname: fetchedDocname, docnames, codes };
  const reject = (reason) => {
    logMobileAuthDebug("employee.identity.rejected", { reason, ...identifiers });
    throw handoffError("MOBILE_IDENTITY_UNVERIFIED", { reason, ...identifiers });
  };

  // A secondary identifier must never mask a canonical conflict.
  const hasCanonicalIds = Boolean(sdkId && fetchedDocname);
  if (hasCanonicalIds && sdkId !== fetchedDocname) reject("canonical-id-mismatch");
  if (new Set(docnames).size > 1) reject("conflicting-document-identifiers");
  if (new Set(codes).size > 1) reject("conflicting-attendance-identifiers");

  const docname = docnames[0];
  let matchedBy = "canonical-document-id";
  if (!hasCanonicalIds) {
    // Preserve the strong legacy docname + explicit-code checks. SDK policy
    // employeeId replaces the old, unsafe comparison with SDK's display name.
    const trustedId = sdkId || normalizeIdentifier(policy?.employeeId);
    if (!docname || !codes.length || !trustedId) reject("missing-trusted-identifiers");
    if (trustedId !== docname) reject("fallback-id-mismatch");
    matchedBy = sdkId ? "document-alias" : "sdk-policy-document-id";
  }

  logMobileAuthDebug("employee.identity.verified", {
    matchedBy, sdkEmployeeId: sdkId, employeeDocname: docname,
  });
  // These fields are presentation only and are never compared as identifiers.
  const fullName = [employee?.employee_name, employee?.first_name, sdkEmployee?.name]
    .map(normalizeIdentifier).find(Boolean) || docname;
  return { employeeCode: codes[0] || docname, fullName, employeeDocname: docname };
};

/** SDK fetch stays inside the SDK; this is the separate attendance policy API. */
const downloadEmployeeContext = async (baseUrl, result, employeeLookupId) => {
  const url = `${baseUrl}/api/method/employee_app.attendance_api.get_employee_data`;
  const params = { employee_id: employeeLookupId };
  const headers = { Authorization: `Bearer ${result.token.accessToken}` };
  const started = Date.now();
  logMobileAuthDebug("employee.request", { method: "GET", url, params, headers, timeoutMs: 10000 });
  try {
    const response = await plainAxios.get(
      url,
      {
        params,
        headers,
        timeout: 10000,
      },
    );
    logMobileAuthDebug("employee.response", {
      url, status: response.status, headers: debugHeaders(response.headers),
      elapsedMs: Date.now() - started, body: response.data, employee: response.data?.message,
    });
    return response.data?.message;
  } catch (error) {
    logMobileAuthDebug("employee.failed", {
      url, params, elapsedMs: Date.now() - started, error,
      status: error?.response?.status, headers: debugHeaders(error?.response?.headers),
      body: error?.response?.data,
    });
    // Keep the app-owned error contract; raw data belongs only to dev logs.
    throw handoffError("MOBILE_POLICY_UNAVAILABLE");
  }
};

export const completeMobileSignIn = async ({
  auth,
  flow,
  credentials,
  baseUrl,
  dispatch,
  isCancelled = () => false,
}) => {
  const generation = invalidateAuthSession();
  let stage = "availability";
  const traceStage = (next, details) => {
    stage = next;
    logMobileAuthDebug("handoff.stage", { stage, generation, ...details });
  };
  const assertCurrent = () => {
    if (generation !== getAuthSessionGeneration() || isCancelled()) {
      logMobileAuthDebug("handoff.cancelled", { stage, generation, currentGeneration: getAuthSessionGeneration() });
      throw createAttendanceScopeChangedError();
    }
  };

  logMobileAuthDebug("handoff.start", { baseUrl, generation, flow, credentials });
  try {
    if (!isMobileAuthAvailable()) throw handoffError("MOBILE_AUTH_UNAVAILABLE");
    assertCurrent();
    traceStage("sdk.complete", { baseUrl, flow, credentials });
    const completion = await auth.complete(flow, credentials);
    logMobileAuthDebug("handoff.sdk.result", { completion });
    assertCurrent();
    traceStage("session.validate");
    const result = completion?.status === "authenticated" ? completion.result : null;
    if (!nonblank(result?.token?.accessToken) || !nonblank(result?.token?.refreshToken)) {
      throw handoffError("MOBILE_SESSION_INCOMPLETE", { result });
    }
    const employeeLookupId = normalizeIdentifier(result?.employee?.id) || normalizeIdentifier(flow?.policy?.employeeId);
    if (!employeeLookupId) throw handoffError("MOBILE_IDENTITY_UNVERIFIED", { reason: "missing-sdk-identifier" });

    // No provisioning, tokens or Redux writes until the backend supplies a
    // verifiable identity and complete attendance policy for this new employee.
    traceStage("employee.fetch");
    const employee = await downloadEmployeeContext(baseUrl, result, employeeLookupId);
    assertCurrent();
    traceStage("employee.identity", { sdkEmployee: result.employee, employee });
    const identity = resolveMobileEmployeeIdentity(result, employee, flow?.policy);
    traceStage("employee.policy", { employee });
    try {
      assertCompleteAttendancePolicy(employee);
    } catch (error) {
      logMobileAuthDebug("employee.policy.invalid", { error, employee });
      throw handoffError("MOBILE_POLICY_UNAVAILABLE");
    }
    traceStage("provisioning.snapshot");
    const previousState = await AsyncStorage.multiGet(HANDOFF_KEYS);
    logMobileAuthDebug("handoff.provisioning.previous", { values: Object.fromEntries(previousState) });
    const previousBaseUrl = Object.fromEntries(previousState).baseUrl;
    assertCurrent();

    try {
      traceStage("provisioning.clear");
      await AsyncStorage.multiRemove([
        "api_key", "app_key", "company", CONFIG_KEY,
        "photo", "restrict_location", "unrestricted_checkout_location",
        "employee_locations", "geotagging",
      ]);
      assertCurrent();
      traceStage("capability.clear");
      await clearOfflineCapability();
      assertCurrent();
      traceStage("provisioning.write", { baseUrl, identity });
      await AsyncStorage.multiSet([
        ["baseUrl", baseUrl],
        ["backendUrl", baseUrl],
        ["employee_code", identity.employeeCode],
        ["employee_id", identity.employeeCode],
        ["full_name", identity.fullName],
        ["auth_method", "mobile"],
        // Conservative values until the prevalidated download is mirrored.
        ["restrict_location", "1"],
        ["unrestricted_checkout_location", "0"],
        ["photo", "1"],
      ]);
      assertCurrent();

      // Match generateToken's generation check and sole token persistence path.
      traceStage("tokens.save", { token: result.token });
      await saveTokens(result.token.accessToken, result.token.refreshToken, generation);
      assertCurrent();
      traceStage("policy.cache");
      const policy = await refreshAttendanceConfig(identity.employeeCode, {
        requireCompletePolicy: true,
        employeeData: employee,
        expectedGeneration: generation,
      });
      logMobileAuthDebug("handoff.policy.cache.result", { policy });
      assertCurrent();
      if (!policy.refreshed) throw handoffError("MOBILE_POLICY_UNAVAILABLE", { policy });

      if (
        previousBaseUrl &&
        normalizeAttendanceTenantKey(previousBaseUrl) !== normalizeAttendanceTenantKey(baseUrl)
      ) {
        // The existing owner key compares employee codes, which can collide
        // between tenants. Preserve same-tenant sessions and all queue records.
        traceStage("attendance.session.clear", { previousBaseUrl, baseUrl });
        await clearSessionState();
        assertCurrent();
        await clearPersistedCheckinStartTime();
        assertCurrent();
      }

      traceStage("session.publish", { identity });
      dispatch(setUsername(null));
      dispatch(setUserDetails(null));
      dispatch(setBaseUrl(baseUrl));
      dispatch(setEmployeeCode(identity.employeeCode));
      dispatch(setFullname(identity.fullName));
      dispatch(setSignIn({ isLoggedIn: true, token: result.token.accessToken }));
    } catch (error) {
      logMobileAuthDebug("handoff.persistence.failed", { stage, error });
      // A failed old operation must never tear down a newer employee's session.
      if (generation === getAuthSessionGeneration()) {
        logMobileAuthDebug("handoff.rollback.start", { generation });
        const cleanup = clearTokens();
        const cleanupGeneration = getAuthSessionGeneration();
        await cleanup;
        if (cleanupGeneration === getAuthSessionGeneration()) {
          const absentKeys = previousState.filter(([, value]) => value == null).map(([key]) => key);
          if (absentKeys.length) await AsyncStorage.multiRemove(absentKeys);
          if (cleanupGeneration === getAuthSessionGeneration()) {
            await AsyncStorage.multiSet(previousState.filter(([, value]) => value != null));
          }
        }
        logMobileAuthDebug("handoff.rollback.end", { cleanupGeneration, currentGeneration: getAuthSessionGeneration() });
      }
      throw error;
    }

    // Same best-effort unread count and success toast as useLogin. A successful
    // setSignIn normally unmounts this screen; do not treat that as cancellation.
    traceStage("notifications.fetch", { employeeCode: identity.employeeCode });
    try {
      const notifications = await getNotifications(identity.employeeCode);
      logMobileAuthDebug("handoff.notifications.result", { notifications });
      if (generation === getAuthSessionGeneration()) {
        dispatch(setUnreadCount(notifications.filter((item) => Number(item.read) === 0).length));
      }
    } catch (error) {
      logMobileAuthDebug("handoff.notifications.failed", { error, nonfatal: true });
    }
    if (generation === getAuthSessionGeneration()) {
      Toast.show({ type: "success", text1: t("Login successful"), autoHide: true, visibilityTime: 3000 });
    }
    logMobileAuthDebug("handoff.complete", { generation, currentGeneration: getAuthSessionGeneration() });
    return { status: "authenticated" };
  } catch (error) {
    logMobileAuthDebug("handoff.failed", { stage, generation, currentGeneration: getAuthSessionGeneration(), error });
    throw error;
  }
};
