import type { FastifyPluginAsync } from 'fastify';
import { createEndpointSchema, updateEndpointSchema } from '../domain/schemas.js';
import { ensureAdmin } from './helpers.js';
import { getAppContext } from '../services/app-context.js';

export const endpointRoutes: FastifyPluginAsync = async (app) => {
  app.get('/v1/endpoints', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const { service } = getAppContext(app);
    return reply.send({
      ok: true,
      items: service.listEndpoints()
    });
  });

  app.post('/v1/endpoints', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const parsed = createEndpointSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        ok: false,
        message: 'Invalid endpoint payload',
        issues: parsed.error.issues
      });
    }

    const { service } = getAppContext(app);

    try {
      const endpoint = service.createEndpoint(parsed.data);
      return reply.code(201).send({
        ok: true,
        endpoint
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'CREATE_ENDPOINT_FAILED';
      return reply.code(400).send({ ok: false, message });
    }
  });

  app.patch('/v1/endpoints/:endpointId', async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const endpointId = String((request.params as { endpointId?: string }).endpointId || '');
    const parsed = updateEndpointSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        ok: false,
        message: 'Invalid endpoint patch payload',
        issues: parsed.error.issues
      });
    }

    const { service } = getAppContext(app);
    try {
      const endpoint = service.updateEndpoint(endpointId, parsed.data);
      if (!endpoint) {
        return reply.code(404).send({ ok: false, message: 'ENDPOINT_NOT_FOUND' });
      }

      return reply.send({ ok: true, endpoint });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'UPDATE_ENDPOINT_FAILED';
      return reply.code(400).send({ ok: false, message });
    }
  });
};
