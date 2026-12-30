import axios from "axios";

// A timeout ends local waiting; it does not establish whether the server saved
// the file. Multipart writes get one attempt and are never retried here.
export const UPLOAD_TIMEOUT_MS = 120000;
export const UPLOAD_UNCONFIRMED_MESSAGE =
  "We couldn't confirm the upload. Check the saved request before uploading the file again.";

export const fetchUploadJson = (url, options, { invalidJsonMessage, timeoutMs = UPLOAD_TIMEOUT_MS } = {}) => {
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(Object.assign(new Error(UPLOAD_UNCONFIRMED_MESSAGE), {
        code: "UPLOAD_CONFIRMATION_TIMEOUT", outcomeUnconfirmed: true,
      }));
      controller.abort();
    }, timeoutMs);
  });
  const request = (async () => {
    // Not fetch(): from SDK 57 the global one is expo/fetch, which throws on React
    // Native { uri, name, type } file parts, so nothing was ever sent.
    const { status, data } = await axios.request({
      url, method: options.method, headers: options.headers, data: options.body, signal: controller.signal,
      responseType: "text", transformResponse: text => text, validateStatus: () => true,
    });
    const response = { ok: status >= 200 && status < 300, status };
    let result;
    try {
      result = JSON.parse(data);
    } catch (error) {
      if (invalidJsonMessage) throw new Error(invalidJsonMessage);
      throw error;
    }
    return { response, result };
  })();
  // The deadline covers headers AND the response body, including a transport
  // that ignores AbortSignal. Late completion stays detached.
  return Promise.race([request, deadline]).finally(() => clearTimeout(timer));
};
