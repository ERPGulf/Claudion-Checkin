import { useTranslation } from "../localization";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { useSelector } from "react-redux";
import { selectIsLoggedIn } from "../redux/Slices/AuthSlice";
import AppNavigator from "./app-navigator";
import AuthNavigator from "./auth-navigator";
import { navigationRef, flushPendingNavigation } from "./rootNavigation";
import { setCrashScreen } from "../services/crashlytics.service";
import { V2_UI } from "../v2/flags";
import AppNavigatorV2 from "../v2/navigation/AppNavigator";
import AuthNavigatorV2 from "../v2/navigation/AuthNavigator";

const App = V2_UI ? AppNavigatorV2 : AppNavigator;
const Auth = V2_UI ? AuthNavigatorV2 : AuthNavigator;

const handleNavigationChange = () => {
  flushPendingNavigation();
  setCrashScreen(navigationRef.getCurrentRoute()?.name);
};

function Navigator() {
  const { direction } = useTranslation();
  const isLoggedIn = useSelector(selectIsLoggedIn);
  return (
    <NavigationContainer
      direction={direction}
      ref={navigationRef}
      onReady={handleNavigationChange}
      onStateChange={handleNavigationChange}
    >
      {isLoggedIn ? <App /> : <Auth />}
    </NavigationContainer>
  );
}

export default Navigator;
