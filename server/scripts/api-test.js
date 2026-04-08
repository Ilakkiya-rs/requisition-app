/**
 * API test: login (cookie-based) and hit all frontend-used endpoints.
 * Run: node scripts/api-test.js
 * Ensure server is running and seed users exist: node scripts/seed-users.js
 */
const BASE = process.env.API_BASE_URL || 'http://localhost:5000/api';
const EMAIL = process.env.TEST_EMAIL || 'admin@test.com';
const PASSWORD = process.env.TEST_PASSWORD || 'admin123';

function cookieFromResponse(res) {
  const set = res.headers.get('set-cookie');
  if (!set) return null;
  const match = set.match(/auth_token=([^;]+)/);
  return match ? `auth_token=${match[1]}` : null;
}

async function request(path, options = {}, cookie = null) {
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {}
  return { ok: res.ok, status: res.status, data, headers: res.headers };
}

async function run() {
  const results = [];
  function pass(name) {
    results.push({ name, ok: true });
    console.log('  ✓', name);
  }
  function fail(name, msg) {
    results.push({ name, ok: false, msg });
    console.log('  ✗', name, msg);
  }

  console.log('1. Login (POST /api/auth/login)...');
  const loginRes = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!loginRes.ok) {
    console.error('Login failed:', loginRes.status, loginRes.data);
    console.error('Ensure server is running and users exist: node scripts/seed-users.js');
    process.exit(1);
  }
  const cookie = cookieFromResponse(loginRes);
  if (!cookie) {
    console.error('No auth cookie in login response');
    process.exit(1);
  }
  pass('Login + cookie');

  console.log('2. Auth & session...');
  let r = await request('/auth/me', { method: 'GET' }, cookie);
  if (r.ok && (r.data?.user != null)) pass('GET /auth/me');
  else fail('GET /auth/me', r.status + (r.data?.error ? ' ' + r.data.error : ''));

  console.log('3. Events...');
  r = await request('/events', { method: 'GET' }, cookie);
  if (r.ok && Array.isArray(r.data)) pass('GET /events');
  else fail('GET /events', r.status + '');

  r = await request('/events', {
    method: 'POST',
    body: JSON.stringify({
      name: 'API Test Event',
      date: '2026-06-01',
      startTime: '10:00',
      endTime: '12:00',
      venue: 'Test Venue',
      conceptNote: 'Test',
      brandingReqs: '',
      designFiles: [],
      autoOpen: false,
    }),
  }, cookie);
  const eventId = r.ok && r.data?.id ? r.data.id : null;
  if (eventId) pass('POST /events');
  else fail('POST /events', r.status + (r.data?.error ? ' ' + r.data.error : ''));

  console.log('4. Requisitions (draft + submit)...');
  if (eventId) {
    r = await request(`/requisitions/draft/${eventId}`, { method: 'GET' }, cookie);
    if (r.status === 404 || (r.ok && r.data)) pass('GET /requisitions/draft/:eventId');
    else fail('GET /requisitions/draft/:eventId', r.status + '');

    r = await request(`/requisitions/draft/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify({ stepData: { registrationTables: 1 } }),
    }, cookie);
    if (r.ok && r.data) pass('PUT /requisitions/draft/:eventId');
    else fail('PUT /requisitions/draft/:eventId', r.status + '');

    r = await request('/requisitions', {
      method: 'POST',
      body: JSON.stringify({ eventId, stepData: { registrationTables: 1 } }),
    }, cookie);
    if (r.ok && r.data) pass('POST /requisitions');
    else fail('POST /requisitions', r.status + '');
  }

  console.log('5. Tickets...');
  r = await request('/tickets', { method: 'GET' }, cookie);
  if (r.ok && Array.isArray(r.data)) pass('GET /tickets');
  else fail('GET /tickets', r.status + '');

  r = await request('/tickets', {
    method: 'POST',
    body: JSON.stringify({ subject: 'API test ticket', category: 'General', description: 'Test' }),
  }, cookie);
  const ticketId = r.ok && r.data?.id ? r.data.id : null;
  if (ticketId) pass('POST /tickets');
  else fail('POST /tickets', r.status + '');

  if (ticketId) {
    r = await request(`/tickets/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ARCHIVED' }),
    }, cookie);
    if (r.ok) pass('PATCH /tickets/:id');
    else fail('PATCH /tickets/:id', r.status + '');
  }

  console.log('6. Notifications...');
  r = await request('/notifications?offset=0&limit=10', { method: 'GET' }, cookie);
  if (r.ok && r.data?.notifications != null) pass('GET /notifications');
  else fail('GET /notifications', r.status + '');

  r = await request('/notifications/read-all', { method: 'PATCH', body: '{}' }, cookie);
  if (r.ok) pass('PATCH /notifications/read-all');
  else fail('PATCH /notifications/read-all', r.status + '');

  const notifId = (await request('/notifications?offset=0&limit=1', { method: 'GET' }, cookie)).data?.notifications?.[0]?.id;
  if (notifId) {
    r = await request(`/notifications/${notifId}/read`, { method: 'PATCH' }, cookie);
    if (r.ok) pass('PATCH /notifications/:id/read');
    else fail('PATCH /notifications/:id/read', r.status + '');
  }

  console.log('7. Feedbacks...');
  r = await request('/feedbacks', { method: 'GET' }, cookie);
  if (r.ok && Array.isArray(r.data)) pass('GET /feedbacks');
  else fail('GET /feedbacks', r.status + '');

  if (eventId) {
    r = await request('/feedbacks', {
      method: 'POST',
      body: JSON.stringify({ eventId, rating: 5, comment: 'API test' }),
    }, cookie);
    if (r.ok && r.data?.id) pass('POST /feedbacks');
    else fail('POST /feedbacks', r.status + '');
  }

  console.log('8. Reports (admin)...');
  r = await request('/reports/feedback?period=monthly', { method: 'GET' }, cookie);
  if (r.ok && r.data != null) pass('GET /reports/feedback');
  else fail('GET /reports/feedback', r.status + (r.data?.error ? ' ' + r.data.error : ''));

  console.log('9. Admin event actions (PATCH status/open/close)...');
  if (eventId) {
    r = await request(`/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'APPROVED', rejection_reason: null }),
    }, cookie);
    if (r.ok) pass('PATCH /events/:id (status)');
    else fail('PATCH /events/:id', r.status + (r.data?.error ? ' ' + r.data.error : ''));

    r = await request(`/events/${eventId}/open`, { method: 'PATCH' }, cookie);
    if (r.ok) pass('PATCH /events/:id/open');
    else fail('PATCH /events/:id/open', r.status + '');

    r = await request(`/events/${eventId}/close`, {
      method: 'PATCH',
      body: JSON.stringify({ closeFeedback: 'Done', closedAt: new Date().toISOString() }),
    }, cookie);
    if (r.ok) pass('PATCH /events/:id/close');
    else fail('PATCH /events/:id/close', r.status + '');
  }

  console.log('10. Logout...');
  r = await request('/auth/logout', { method: 'POST' }, cookie);
  if (r.ok) pass('POST /auth/logout');
  else fail('POST /auth/logout', r.status + '');

  const failed = results.filter((x) => !x.ok);
  if (failed.length) {
    console.log('\nFailed:', failed.length);
    failed.forEach((f) => console.log('  -', f.name, f.msg));
    process.exit(1);
  }
  console.log('\nAll', results.length, 'API checks passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
