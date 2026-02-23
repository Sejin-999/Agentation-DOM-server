import type { FastifyPluginAsync } from 'fastify';
import {
  createForwarderSchema,
  updateTerminalForwarderSchema,
  updateWebhookForwarderSchema
} from '../domain/schemas.js';
import { ensureAdmin } from './helpers.js';
import { getAppContext } from '../services/app-context.js';

export const forwarderRoutes: FastifyPluginAsync = async (app) => {
  app.get('/v1/forwarders', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const endpointId = typeof request.query === 'object' && request.query
      ? String((request.query as Record<string, unknown>).endpointId || '')
      : '';

    const { service } = getAppContext(app);
    return reply.send({
      ok: true,
      items: service.listForwarders(endpointId || undefined)
    });
  });

  app.post('/v1/forwarders', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const parsed = createForwarderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        ok: false,
        message: 'Invalid forwarder payload',
        issues: parsed.error.issues
      });
    }

    const { service } = getAppContext(app);

    try {
      const forwarder = service.createForwarder(parsed.data as never);
      return reply.code(201).send({ ok: true, forwarder });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'CREATE_FORWARDER_FAILED';
      return reply.code(400).send({ ok: false, message });
    }
  });

  app.patch('/v1/forwarders/:forwarderId', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const forwarderId = String((request.params as { forwarderId?: string }).forwarderId || '');
    const rawType = typeof request.query === 'object' && request.query
      ? String((request.query as Record<string, unknown>).type || '')
      : '';

    const parsed = rawType === 'terminal'
      ? updateTerminalForwarderSchema.safeParse(request.body)
      : updateWebhookForwarderSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        ok: false,
        message: 'Invalid forwarder patch payload',
        issues: parsed.error.issues
      });
    }

    const { service } = getAppContext(app);
    const forwarder = service.updateForwarder(forwarderId, parsed.data);
    if (!forwarder) {
      return reply.code(404).send({ ok: false, message: 'FORWARDER_NOT_FOUND' });
    }

    return reply.send({ ok: true, forwarder });
  });
};
