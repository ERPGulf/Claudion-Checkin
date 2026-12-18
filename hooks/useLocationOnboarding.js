import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { selectIsLoggedIn } from "../redux/Slices/AuthSlice";
import {
  selectFeatureSettingsFetchedAt,
  selectFeatureSettingsScope,
} from "../redux/Slices/FeatureSettingsSlice";
import {
  locationOnboardingAnswered,
  locationOnboardingReset,
  requestAutoAttendanceSync,
  selectAutoAttendanceConfigured,
  selectAutoAttendanceScope,
  selectLocationOnboardingAnswered,
} from "../redux/Slices/AutoAttendanceSlice";
import { isAvailable } from "../modules/expo-auto-attendance";
import { askForLocationAccess } from "../utils/autoAttendance";
import { describeHttpFailure } from "../utils/httpDiagnostics";

/**
 * When the location explanation opens by itself. The rules are described in
 * components/AutoAttendanceOnboarding.jsx, where this was moved from unchanged.
 */
export default function useLocationOnboarding() {
  const dispatch = useDispatch();
  const [startedAt] = useState(Date.now);
  const [appState, setAppState] = useState(AppState.currentState);
  const scope = useSelector(selectAutoAttendanceScope);
  const answered = useSelector(selectLocationOnboardingAnswered);
  const configured = useSelector((state) =>
    selectIsLoggedIn(state) && selectAutoAttendanceConfigured(state));
  const verified = useSelector((state) => {
    const policy = state.autoAttendance?.employeePolicy;
    return !!scope && selectFeatureSettingsScope(state) === scope &&
      (selectFeatureSettingsFetchedAt(state) ?? 0) >= startedAt &&
      policy?.source === "response" && policy.scope === scope &&
      (policy.receivedAt ?? 0) >= startedAt;
  });

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (verified && !configured && answered) dispatch(locationOnboardingReset({ scope }));
  }, [verified, configured, answered, scope, dispatch]);

  useEffect(() => {
    if (!verified || !configured || answered || appState !== "active" || !isAvailable()) return;
    askForLocationAccess()
      .then((access) => {
        if (!access.asked) return;
        dispatch(locationOnboardingAnswered({ scope }));
        // The bootstraps checked before permission existed; have them register now.
        if (access.granted) dispatch(requestAutoAttendanceSync());
      })
      .catch((error) => console.log("[AutoAttendance] Onboarding failed:", describeHttpFailure(error)));
  }, [verified, configured, answered, scope, appState, dispatch]);
}
