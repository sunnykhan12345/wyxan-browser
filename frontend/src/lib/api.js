const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const ADDRESS_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function normalizeAddress(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

export function isValidAddress(address) {
  return address.length <= 253 && ADDRESS_PATTERN.test(address);
}

async function readErrorMessage(response, fallback) {
  try {
    const payload = await response.json();
    if (payload && typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error;
    }
  } catch {
    // Ignore non-JSON error responses.
  }
  return fallback;
}

export async function getUsers(signal) {
  const response = await fetch(`${API_URL}/users`, { signal });
  if (!response.ok) {
    throw new Error(`The API returned ${response.status}.`);
  }

  const users = await response.json();
  if (!Array.isArray(users)) {
    throw new Error('The API returned an invalid people list.');
  }

  return users;
}

export async function resolveSite(address, signal) {
  const normalized = normalizeAddress(address);
  const response = await fetch(
    `${API_URL}/sites/resolve?address=${encodeURIComponent(normalized)}`,
    { signal },
  );

  if (response.status === 404) {
    return { status: 'not_found', address: normalized };
  }
  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Could not load ${normalized}.`),
    );
  }

  const site = await response.json();
  return { status: 'found', site };
}

export async function publishSite({ address, title, author, html }) {
  const response = await fetch(`${API_URL}/sites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, title, author, html }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Could not publish site (${response.status}).`),
    );
  }

  return response.json();
}

export async function searchSites(query, signal) {
  const response = await fetch(
    `${API_URL}/search?q=${encodeURIComponent(query)}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Search failed (${response.status}).`),
    );
  }

  const results = await response.json();
  return Array.isArray(results) ? results : [];
}

export async function recordVisit({ userId, address, via }) {
  const response = await fetch(`${API_URL}/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, address, via }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Could not record visit (${response.status}).`),
    );
  }

  return response.json();
}

export async function getHistory(userId, signal) {
  const response = await fetch(
    `${API_URL}/history?userId=${encodeURIComponent(userId)}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Could not load history (${response.status}).`),
    );
  }

  const history = await response.json();
  return Array.isArray(history) ? history : [];
}
