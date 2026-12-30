import apiClient from "./apiClient";
import {
  getAuthContext,
  buildHeaders,
  MISSING_EMPLOYEE_MESSAGE,
} from "./authHelper";
import { getServerTime } from "./attendance.service";
import { assertCapability } from "../capabilityPolicy";
import { describeHttpFailure } from "../../utils/httpDiagnostics";
import { fetchUploadJson } from "./uploadTransport";

/**
 * CREATE COMPLAINT
 */
export const createComplaint = async ({ message }, { capabilityScope: expected } = {}) => {
  try {
    const owner = expected ? await assertCapability("complaints", expected) : null;
    const { baseUrl, token, employeeCode } = await getAuthContext();

    if (!employeeCode) {
      return { error: MISSING_EMPLOYEE_MESSAGE };
    }

    const capabilityScope = await assertCapability("complaints", { ...owner, baseUrl, employeeCode });

    // 🔥 Get accurate server time
    const serverTime = await getServerTime();

    if (!serverTime) {
      return { error: "Unable to fetch server time." };
    }

    const url = `${baseUrl}/api/method/employee_app.attendance_api.create_complaint`;

    const body = {
      employee: employeeCode,
      date: serverTime, 
      message,
    };

    const response = await apiClient.post(url, body, {
      capabilityScope,
      headers: buildHeaders(token),
      timeout: 15000,
    });

    return { message: response.data };
  } catch (error) {
    return {
      error:
        error?.response?.data?.message ||
        "Unable to submit complaint. Please try again.",
    };
  }
};

/**
 * UPLOAD COMPLAINT ATTACHMENT
 */
export const uploadComplaintAttachment = async (file, docname, { capabilityScope: expected } = {}) => {
  try {

    const owner = expected ? await assertCapability("complaints", expected) : null;

    if (!file?.uri) throw new Error("Invalid file");
    if (!docname) throw new Error("Missing docname");

    const { baseUrl, token } = await getAuthContext();
    const capabilityScope = await assertCapability("complaints", { ...owner, baseUrl });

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
    formData.append("doctype", "Employee Complaint");
    // Without this the server saves the file as public: anyone with the link can open it.
    formData.append("is_private", "1");
    formData.append("docname", String(docname));

    await assertCapability("complaints", capabilityScope);
    const { response, result } = await fetchUploadJson(
      `${baseUrl}/api/method/employee_app.attendance_api.upload_file`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      },
      { invalidJsonMessage: "Invalid server response" },
    );

    if (!response.ok) {
      console.log("Complaint upload failed:", { httpStatus: response.status });
      throw new Error(result?.message || "Upload failed");
    }

    console.log("Complaint upload response:", { httpStatus: response.status });

    return result;
  } catch (error) {
    console.log("Complaint upload failed:", describeHttpFailure(error));
    throw error;
  }
};
export default {
  createComplaint,
  uploadComplaintAttachment,
};
