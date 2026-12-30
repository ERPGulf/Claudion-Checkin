const { createSlice } = require("@reduxjs/toolkit");

const initialState = {
  checkin: false,
  checkinTime: null,
  checkoutTime: null,
  // How the open session was started ("MANUAL" | "AUTO" | "UNKNOWN"), mirrored
  // from the durable record in utils/attendanceSessionState.js so the UI can
  // tell the user a manual check-in will still be closed by the geofence.
  sessionOrigin: null,
  location: null, // selected location
  locations: [], // list of location objects
  todayHours: 0,
  monthlyHours: 0,
  hoursDate: null, // YYYY-MM-DD the two totals above belong to
  breakMinutes: 0,
  breakTakenToday: false,
  onBreak: false,
  breakStartTime: null,
};

export const AttendanceSlice = createSlice({
  name: "attendance",
  initialState,
  extraReducers: (builder) => builder.addCase("REVERT_ALL", () => initialState),
  reducers: {
    setCheckin: (state, action) => {
      state.checkin = true;
      state.checkinTime = action.payload.checkinTime;
      state.location = action.payload?.location || null;
      state.sessionOrigin = action.payload?.sessionOrigin || null;
    },
    setCheckout: (state, action) => {
      state.checkin = false;
      state.checkinTime = null;
      state.checkoutTime = action.payload.checkoutTime;
      state.location = null; // clear location on checkout
      state.sessionOrigin = null;
    },
    setOnlyCheckIn: (state, action) => {
      state.checkin = action.payload;
    },
    resetCheckin: (state) => {
      state.checkin = false;
      state.checkinTime = null;
      state.checkoutTime = null;
      state.location = null;
      state.sessionOrigin = null;

      state.onBreak = false;
      state.breakStartTime = null;
      state.breakTakenToday = false;
      state.breakMinutes = 0;
    },
    // A total that could not be read arrives as null. Keep the last one while it
    // is still for this day (or month); an older one would be shown as today's.
    setWorkedHours: (state, action) => {
      const { today, monthly, date } = action.payload;
      const sameDay = state.hoursDate === date;
      const sameMonth = state.hoursDate?.slice(0, 7) === date.slice(0, 7);
      state.todayHours = today ?? (sameDay ? state.todayHours : null);
      state.monthlyHours = monthly ?? (sameMonth ? state.monthlyHours : null);
      if (!sameDay) state.breakMinutes = 0;
      state.hoursDate = date;
    },
    setLocations: (state, action) => {
      state.locations = action.payload;
    },
    setSelectedLocation: (state, action) => {
      state.location = action.payload;
    },
    setBreakMinutes: (state, action) => {
      state.breakMinutes = action.payload;
    },
    setBreakStatus: (state, action) => {
      state.onBreak = action.payload.onBreak;
      state.breakStartTime = action.payload.breakStartTime;
    },

    setBreakTakenToday: (state, action) => {
      state.breakTakenToday = action.payload;
    },
  },
});

export const {
  setCheckin,
  setCheckout,
  setOnlyCheckIn,
  resetCheckin,
  setWorkedHours,
  setLocations,
  setSelectedLocation,
  setBreakMinutes,
  setBreakStatus,
  setBreakTakenToday,
} = AttendanceSlice.actions;

// selectors
export const selectCheckin = (state) => state.attendance.checkin;
export const selectCheckinTime = (state) => state.attendance.checkinTime;
export const selectCheckoutTime = (state) => state.attendance.checkoutTime;
export const selectSessionOrigin = (state) => state.attendance.sessionOrigin;
export const selectLocation = (state) => state.attendance.location;
export const selectLocations = (state) => state.attendance.locations;
export const selectTodayHours = (state) => state.attendance.todayHours;
export const selectMonthlyHours = (state) => state.attendance.monthlyHours;
export const selectBreakMinutes = (state) => state.attendance.breakMinutes;
export const selectBreakTakenToday = (state) =>
  state.attendance.breakTakenToday;
export const selectOnBreak = (state) => state.attendance.onBreak;
export const selectBreakStartTime = (state) => state.attendance.breakStartTime;

export default AttendanceSlice.reducer;
