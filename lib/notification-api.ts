import apiClient from "@/lib/api";
import type { NotificationFilters, NotificationResponse, BulkActionPayload, NotificationCreateInput } from "@/types/notification";

const base = "/api/storefront/v1/me";

async function check(response: Response) {
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "The notification request failed.");
  }
  return response.status === 204 ? {} : response.json();
}

export const notificationApi = {
  async getUserNotifications(_userId: string, filters: NotificationFilters = {}): Promise<NotificationResponse> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== null) params.set(key, String(value));
    return check(await apiClient.get(`${base}/notifications?${params}`));
  },
  async getUnreadCount(_userId: string): Promise<{ unreadCount: number }> {
    return check(await apiClient.get(`${base}/notifications?limit=1`));
  },
  async createNotification(data: NotificationCreateInput) {
    return check(await apiClient.post("/api/notifications", data));
  },
  async updateNotification(id: string, isRead: boolean) {
    return check(await apiClient.request(`${base}/notifications/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isRead }),
    }));
  },
  async bulkMarkAsRead(payload: BulkActionPayload & { userId: string }) {
    return check(await apiClient.post(`${base}/notification-actions/read`, payload));
  },
  async deleteNotification(id: string, _userId: string) {
    return check(await apiClient.delete(`${base}/notifications/${encodeURIComponent(id)}`));
  },
  async bulkDeleteNotifications(payload: BulkActionPayload & { userId: string }) {
    return check(await apiClient.post(`${base}/notification-actions/delete`, payload));
  },
};
