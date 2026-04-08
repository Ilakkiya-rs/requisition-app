const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api';

const requireFetch = () => {
  if (typeof fetch !== 'function') {
    throw new Error('fetch is not available. Use Node 18+ or set up a fetch polyfill.');
  }
  return fetch;
};

const requestJson = async (url, options) => {
  const fetchFn = requireFetch();
  const res = await fetchFn(url, options);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (error) {
    throw new Error(`Invalid JSON response from ${url}: ${text}`);
  }
  if (!res.ok) {
    const message = data && data.error ? data.error : res.statusText;
    throw new Error(`HTTP ${res.status} for ${url}: ${message}`);
  }
  return data;
};

const run = async () => {
  const login = await requestJson(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.com', password: 'pass' }),
  });

  const userId = login?.user?.id;
  if (!userId) {
    throw new Error('Login response missing user id.');
  }

  const event = await requestJson(`${API_BASE_URL}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Test Event',
      date: '2026-02-13',
      startTime: '10:00',
      endTime: '11:00',
      venue: 'Main Hall',
      conceptNote: 'Smoke test event',
      brandingReqs: 'None',
      designFiles: ['logo.png'],
      userId,
    }),
  });

  const eventId = event?.id;
  if (!eventId) {
    throw new Error('Event creation failed to return an id.');
  }

  const events = await requestJson(`${API_BASE_URL}/events`);
  const hasEvent = Array.isArray(events) && events.some((item) => item.id === eventId);
  if (!hasEvent) {
    throw new Error('Created event not found in event list.');
  }

  const requisition = await requestJson(`${API_BASE_URL}/requisitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId,
      stepData: { registrationTables: 1, podiums: 1 },
    }),
  });

  if (!requisition?.id) {
    throw new Error('Requisition creation failed to return an id.');
  }

  const tickets = await requestJson(`${API_BASE_URL}/tickets`);
  if (!Array.isArray(tickets)) {
    throw new Error('Tickets response is not an array.');
  }

  console.log('Smoke test passed.');
  console.log(`User id: ${userId}`);
  console.log(`Event id: ${eventId}`);
  console.log(`Requisition id: ${requisition.id}`);
};

run().catch((error) => {
  console.error('Smoke test failed:', error.message);
  process.exit(1);
});
