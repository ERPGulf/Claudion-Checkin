// src/services/api/leave.service.js
import apiClient from "./apiClient";
import {
  getAuthContext,
  buildHeaders,
  MISSING_EMPLOYEE_MESSAGE,
} from "./authHelper";
import { parseError } from "./errorHelper";
import { describeHttpFailure } from "../../utils/httpDiagnostics";
import { assertCapability } from "../capabilityPolicy";
import { fetchUploadJson } from "./uploadTransport";

export const createLeaveApplication = async (leaveData, { capabilityScope: expected } = {}) => {
  try {
    const owner = expected ? await assertCapability("leave_request", expected) : null;
    const { baseUrl, token, employeeCode } = await getAuthContext();

    if (!employeeCode) {
      return { error: MISSING_EMPLOYEE_MESSAGE };
    }

    const capabilityScope = await assertCapability("leave_request", { ...owner, baseUrl, employeeCode });

    const url = `${baseUrl}/api/method/employee_app.attendance_api.create_leave_application`;

    const params = new URLSearchParams({
      employee: employeeCode,
      posting_date: leaveData.posting_date,
      leave_type: leaveData.leave_type,
      from_date: leaveData.from_date,
      to_date: leaveData.to_date,
      reason: leaveData.reason,
    });

    if (leaveData.leave_type === "Remote") {
      params.append("acknowledgement_policy", "1");
    }

    const response = await apiClient.post(url, params.toString(), {
      capabilityScope,
      headers: buildHeaders(token, "application/x-www-form-urlencoded"),
    });

    return { message: response.data };
  } catch (error) {
    const status = error?.response?.status;

    if (status === 500) {
      const backendError = error?.response?.data?.error;

      return {
        error: backendError || "Unable to create leave application.",
      };
    }

    return {
      error: parseError(error, "Server error. Please try again later."),
    };
  }
};

export const getLeaveTypes = async () => {
  try {
    const { baseUrl, token, employeeCode } = await getAuthContext();

    if (!employeeCode) {
      return { error: "Missing credentials." };
    }

    const capabilityScope = await assertCapability("leave_request", { baseUrl, employeeCode });

    const url = `${baseUrl}/api/method/employee_app.attendance_api.get_leave_type`;

    const body = new URLSearchParams({ employee: employeeCode });

    const response = await apiClient.post(url, body.toString(), {
      capabilityScope,
      headers: buildHeaders(token, "application/x-www-form-urlencoded"),
    });

    if (!Array.isArray(response.data?.message)) {
      return { error: "Invalid leave type response" };
    }

    return { message: response.data.message };
  } catch (error) {
    return { error: parseError(error, "Unable to load leave types.") };
  }
};

export const uploadLeaveAttachment = async (file, docname, { capabilityScope: expected } = {}) => {
  try {

    const owner = expected ? await assertCapability("leave_request", expected) : null;

    if (!file?.uri) throw new Error("Invalid file data");
    if (!docname) throw new Error("Missing docname");

    const { baseUrl, token } = await getAuthContext();
    const capabilityScope = await assertCapability("leave_request", { ...owner, baseUrl });

    const formData = new FormData();

    const getSafeFileName = (name) => {
      if (!name) return "file.pdf";

      const ext = name.split(".").pop();

      const base = name
        .replace(/\.[^/.]+$/, "")
        .slice(0, 20)
        .replace(/[^a-zA-Z0-9]/g, "");

      return `${base}_${Date.now()}.${ext}`;
    };

    const safeName = getSafeFileName(file.name);

    formData.append("file", {
      uri: file.uri,
      name: safeName,
      type: file.type || "application/octet-stream",
    });

    formData.append("file_name", safeName);
    formData.append("doctype", "Leave Application");
    // Without this the server saves the file as public: anyone with the link can open it.
    formData.append("is_private", "1");
    formData.append("docname", String(docname));

    await assertCapability("leave_request", capabilityScope);
    const { response, result } = await fetchUploadJson(
      `${baseUrl}/api/method/employee_app.attendance_api.upload_file`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      },
    );

    console.log("Leave upload response:", { httpStatus: response.status });

    if (!response.ok || result?.exc || result?._server_messages) {
      return {
        error: result?.message || "Upload failed (server validation error)",
      };
    }

    return { message: result };
  } catch (error) {
    console.log("Leave upload failed:", describeHttpFailure(error));

    return {
      error: error.message || "Upload failed",
    };
  }
};
/* ===========================
   Get Leave Applications
=========================== */
export const getLeaveApplications = async () => {
  try {
    const { baseUrl, token, employeeCode } = await getAuthContext();

    if (!employeeCode) {
      return { error: MISSING_EMPLOYEE_MESSAGE };
    }

    const capabilityScope = await assertCapability("leave_request", { baseUrl, employeeCode });

    const url = `${baseUrl}/api/method/employee_app.employee_list.list_leave_application`;

    const response = await apiClient.get(url, {
      capabilityScope,
      headers: buildHeaders(token),
    });

    if (!Array.isArray(response.data?.message)) {
      return { error: "Invalid leave application response." };
    }

    return { message: response.data.message };
  } catch (error) {
    return {
      error: parseError(error, "Unable to load leave applications."),
    };
  }
};

export default {
  createLeaveApplication,
  getLeaveTypes,
  uploadLeaveAttachment,
  getLeaveApplications,
};
