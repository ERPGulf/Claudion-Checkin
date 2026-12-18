import { useTranslation } from '../localization';
import useLocationOnboarding from "../hooks/useLocationOnboarding";
import LocationAccessExplainer from "./AutoAttendance/LocationAccessExplainer";

/**
 * Explains, once per account, the location access automatic attendance needs,
 * after the employer has enabled it for this employee — and hosts that
 * explanation for the Automatic attendance screen too.
 *
 * Only on settings and employee policy received for this account since launch
 * — a persisted answer may have been withdrawn, and this asks for background
 * location — and only in the foreground, so a background (geofence) launch
 * never prompts. The OS permission state decides every time: granted or no
 * longer askable shows nothing. Once the employee answers (Continue or Not
 * now), it does not open by itself again; the Automatic attendance screen shows
 * the status and retries on request. A fresh answer that makes the account
 * ineligible forgets that, so becoming eligible again is evaluated afresh.
 */
export default function AutoAttendanceOnboarding() {
  useTranslation();
  useLocationOnboarding();
  return <LocationAccessExplainer />;
}
