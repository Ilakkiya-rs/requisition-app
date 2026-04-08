const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getRequestOptions = (method = 'GET', body = null) => {
  const options = {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  return options;
};

const handleApiError = async (res) => {
  let errorMessage = `API Error: ${res.status} ${res.statusText}`;
  let errorData = null;
  try {
    errorData = await res.json();
    if (errorData.error) errorMessage = errorData.error;
    else if (errorData.message) errorMessage = errorData.message;
  } catch {}
  const error = new Error(errorMessage);
  error.status = res.status;
  error.data = errorData;
  if (errorData?.code) error.code = errorData.code;
  throw error;
};

export const FastApi = {
  async login(email, password) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async register(teamName, email, password) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamName, name: teamName, email, password }),
    });
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async logout() {
    const res = await fetch(`${API_BASE_URL}/auth/logout`, getRequestOptions('POST'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE_URL}/auth/me`, getRequestOptions('GET'));
    if (res.status === 401) return null;
    if (!res.ok) await handleApiError(res);
    const data = await res.json();
    return data.user ?? null;
  },

  async createEvent(eventData) {
    const res = await fetch(`${API_BASE_URL}/events`, getRequestOptions('POST', eventData));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getEvents() {
    const res = await fetch(`${API_BASE_URL}/events`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async submitRequisition(requisitionData) {
    const res = await fetch(`${API_BASE_URL}/requisitions`, getRequestOptions('POST', requisitionData));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async saveDraft(eventId, stepData) {
    const res = await fetch(`${API_BASE_URL}/requisitions/draft/${eventId}`, getRequestOptions('PUT', { stepData }));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getDraft(eventId) {
    const res = await fetch(`${API_BASE_URL}/requisitions/draft/${eventId}`, getRequestOptions('GET'));
    if (!res.ok) {
      if (res.status === 404) throw new Error('No draft found');
      await handleApiError(res);
    }
    return res.json();
  },

  async getTickets() {
    const res = await fetch(`${API_BASE_URL}/tickets`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async createTicket(ticketData) {
    const res = await fetch(`${API_BASE_URL}/tickets`, getRequestOptions('POST', ticketData));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async updateTicketStatus(ticketId, status) {
    const res = await fetch(`${API_BASE_URL}/tickets/${ticketId}`, getRequestOptions('PATCH', { status }));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async updateEventStatus(eventId, status, rejection_reason) {
    const res = await fetch(`${API_BASE_URL}/events/${eventId}`, getRequestOptions('PATCH', { status, rejection_reason }));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async openEvent(eventId) {
    const res = await fetch(`${API_BASE_URL}/events/${eventId}/open`, getRequestOptions('PATCH'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async closeEvent(eventId, payload) {
    const res = await fetch(`${API_BASE_URL}/events/${eventId}/close`, getRequestOptions('PATCH', payload));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getFeedbackReport({ period = 'monthly', year } = {}) {
    const query = new URLSearchParams({ period });
    if (year) query.set('year', year);
    const res = await fetch(`${API_BASE_URL}/reports/feedback?${query.toString()}`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getNotifications(userId, offset = 0, limit = 10) {
    const query = new URLSearchParams({ offset, limit });
    const res = await fetch(`${API_BASE_URL}/notifications?${query.toString()}`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async markNotificationAsRead(notificationId) {
    const res = await fetch(`${API_BASE_URL}/notifications/${notificationId}/read`, getRequestOptions('PATCH'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async markAllNotificationsAsRead(userId) {
    const res = await fetch(`${API_BASE_URL}/notifications/read-all`, getRequestOptions('PATCH', {}));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async createFeedback(feedbackData) {
    const res = await fetch(`${API_BASE_URL}/feedbacks`, getRequestOptions('POST', feedbackData));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getFeedback(feedbackId) {
    const res = await fetch(`${API_BASE_URL}/feedbacks/${feedbackId}`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getFeedbacksByEvent(eventId) {
    const res = await fetch(`${API_BASE_URL}/feedbacks?eventId=${eventId}`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getFeedbacksByUser() {
    const res = await fetch(`${API_BASE_URL}/feedbacks`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },

  async getAllFeedback() {
    const res = await fetch(`${API_BASE_URL}/feedbacks`, getRequestOptions('GET'));
    if (!res.ok) await handleApiError(res);
    return res.json();
  },
};
