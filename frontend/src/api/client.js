// Iisang paraan ng pagtawag sa backend. Ginagamit ng lahat ng page.
// Ang cookie ng login ay awtomatikong ipinapadala (credentials: "include").

// path: halimbawa "/api/documents"
// options.method: "GET" (default), "POST", o "DELETE"
// options.body: object na gagawing JSON
// options.form: FormData (para sa upload); hindi ito ginagawang JSON
export async function api(path, options = {}) {
  const { method = "GET", body, form } = options;
  const init = { method, credentials: "include", headers: {} };

  if (form) {
    init.body = form;
  } else if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error("Cannot reach the server. Make sure the backend is running.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Dinadala ang status at ang data para may magawa ang page kung kailangan.
    const err = new Error(data.error ?? "Something went wrong. Please try again.");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
