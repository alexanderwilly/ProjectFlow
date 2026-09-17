import axios from 'axios';

export const api = axios.create({
  // Same-origin by default: Next rewrites /api/* to the backend (see next.config.ts),
  // which keeps the HTTP-only auth cookie first-party.
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});
