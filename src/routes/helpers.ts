import type { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env.js';

export function ensureAdmin(request: FastifyRequest, reply: FastifyReply): boolean {
  if (!env.ADMIN_TOKEN) return true;
  const token = request.headers['x-admin-token'];
  if (typeof token !== 'string' || token !== env.ADMIN_TOKEN) {
    void reply.code(401).send({
      ok: false,
      message: 'Invalid admin token'
    });
    return false;
  }
  return true;
}
