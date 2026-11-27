import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',
  withCredentials: true, // CRITICAL: Sends the JWT cookie to NestJS
  headers: {
    'Content-Type': 'application/json',
  },
});