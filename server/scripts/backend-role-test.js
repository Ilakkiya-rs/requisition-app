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
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (error) {
    throw new Error(`Invalid JSON response from ${url}: ${text}`);
  }
  return { ok: res.ok, status: res.status, data };
};

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const login = async (email, password) => {
  const { ok, status, data } = await requestJson(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert(ok, `Login failed for ${email} (status ${status}).`);
  assert(data && data.user && data.user.id, `Login response missing user id for ${email}.`);
  return data.user;
};

const createEvent = async (userId, name) => {
  const { ok, status, data } = await requestJson(`${API_BASE_URL}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      date: '2026-02-13',
      startTime: '10:00',
      endTime: '11:00',
      venue: 'Main Hall',
      conceptNote: 'Backend role test',
      brandingReqs: 'None',
      designFiles: ['logo.png'],
      userId,
    }),
  });
  assert(ok, `Event creation failed (status ${status}).`);
  assert(data && data.id, 'Event creation did not return an id.');
  return data.id;
};

const run = async () => {
  const adminUser = await login('admin@test.com', 'pass');
  const teamUser = await login('team@test.com', 'pass');

  assert(String(adminUser.role).toLowerCase() === 'admin', 'Admin role mismatch.');
  assert(String(teamUser.role).toLowerCase() === 'team', 'Team role mismatch.');

  const adminEventId = await createEvent(adminUser.id, 'Admin Test Event');
  const teamEventId = await createEvent(teamUser.id, 'Team Test Event');

  const eventsRes = await requestJson(`${API_BASE_URL}/events`);
  assert(eventsRes.ok, `Fetching events failed (status ${eventsRes.status}).`);
  const events = Array.isArray(eventsRes.data) ? eventsRes.data : [];
  assert(events.some((event) => event.id === adminEventId), 'Admin event not found.');
  assert(events.some((event) => event.id === teamEventId), 'Team event not found.');

  const requisitionRes = await requestJson(`${API_BASE_URL}/requisitions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: teamEventId,
      stepData: { registrationTables: 1, podiums: 1 },
    }),
  });
  assert(requisitionRes.ok, `Requisition creation failed (status ${requisitionRes.status}).`);
  assert(requisitionRes.data && requisitionRes.data.id, 'Requisition creation did not return an id.');

  const fetchFn = requireFetch();
  const registerRes = await fetchFn(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Team Beta', email: 'team-beta@test.com', password: 'pass' }),
  });

  if (registerRes.status === 404) {
    console.log('Registration endpoint not implemented (404).');
  } else if (!registerRes.ok) {
    throw new Error(`Registration failed (status ${registerRes.status}).`);
  } else {
    console.log('Registration endpoint responded with success.');
  }

  console.log('Backend role checks passed.');
  console.log(`Admin user id: ${adminUser.id}`);
  console.log(`Team user id: ${teamUser.id}`);
  console.log(`Admin event id: ${adminEventId}`);
  console.log(`Team event id: ${teamEventId}`);
  console.log(`Requisition id: ${requisitionRes.data.id}`);
};

run().catch((error) => {
  console.error('Backend role checks failed:', error.message);
  process.exit(1);
});
