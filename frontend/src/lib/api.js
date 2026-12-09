const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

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
