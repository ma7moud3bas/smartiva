export const apiClient = {
  async request(endpoint: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(endpoint, { ...options, headers });
  },
  get: (endpoint: string, options?: RequestInit) =>
    apiClient.request(endpoint, { ...options, method: "GET" }),
  post: (endpoint: string, data?: unknown, options?: RequestInit) =>
    apiClient.request(endpoint, {
      ...options, method: "POST",
      body: data instanceof FormData ? data : data === undefined ? options?.body : JSON.stringify(data),
    }),
  put: (endpoint: string, data?: unknown, options?: RequestInit) =>
    apiClient.request(endpoint, {
      ...options, method: "PUT",
      body: data instanceof FormData ? data : data === undefined ? options?.body : JSON.stringify(data),
    }),
  delete: (endpoint: string, options?: RequestInit) =>
    apiClient.request(endpoint, { ...options, method: "DELETE" }),
};

export default apiClient;
