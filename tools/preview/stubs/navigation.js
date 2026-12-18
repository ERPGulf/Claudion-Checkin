const nav = { navigate() {}, goBack() {}, push() {}, replace() {}, popTo() {}, dispatch() {}, setOptions() {}, canGoBack: () => true, addListener: () => () => {}, getParent: () => nav, isFocused: () => true };
export const useNavigation = () => nav;
export const useRoute = () => ({ name: 'preview', params: {} });
export const useIsFocused = () => true;
export const useFocusEffect = () => {};
export const createNavigationContainerRef = () => ({ isReady: () => false });
export const StackActions = { popTo: () => ({}) };
export const CommonActions = {};
export const NavigationContainer = ({ children }) => children;
