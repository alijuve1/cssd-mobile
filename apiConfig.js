export const NGROK_BASE =
  "https://YOUR_BACKEND_HOST";

export const API_BASE =
  `${NGROK_BASE}/cssd_project`;

export async function apiRequest(
  url,
  options = {}
) {
  let response;

  try {
    response = await fetch(url, {
      ...options,

      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    console.log("Network request failed:", error);

    throw new Error(
      "Could not connect to the server."
    );
  }

  const text = await response.text();

  console.log("API URL:", url);
  console.log("HTTP status:", response.status);
  console.log("Server response:", text);

  let data;

  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error(
      `Invalid server response. HTTP status: ${response.status}`
    );
  }

  if (
    !response.ok ||
    data.status === "error" ||
    data.success === false
  ) {
    throw new Error(
      data.message ||
      `Request failed with status ${response.status}.`
    );
  }

  return data;
}