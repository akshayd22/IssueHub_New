const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export async function apiRequest(path, { token, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw {
      code: "network_error",
      message: "Unable to reach the API. Check the server URL and network connection.",
    };
  }

  const contentType = response.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    if (data?.error) {
      const error = { ...data.error };
      if (error?.details?.reason) {
        error.message = `${error.message} (${error.details.reason})`;
      }
      throw error;
    }
    if (data?.detail) {
      if (Array.isArray(data.detail)) {
        const message = data.detail.map((item) => item?.msg).filter(Boolean).join(" ");
        throw { code: "request_failed", message: message || "Validation failed" };
      }
      throw { code: "request_failed", message: String(data.detail) };
    }
    if (data?.message) {
      throw { code: "request_failed", message: data.message };
    }
    throw { code: "request_failed", message: `Request failed (${response.status})` };
  }

  return data;
}
