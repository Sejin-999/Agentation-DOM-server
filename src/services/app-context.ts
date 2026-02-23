import type { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';
import { MemoryStore } from '../store/memory-store.js';
import { ForwarderService } from './forwarder-service.js';

let context: {
  store: MemoryStore;
  service: ForwarderService;
} | null = null;

export function getAppContext(app: FastifyInstance) {
  if (context) return context;

  const store = new MemoryStore();
  const service = new ForwarderService(store, app.log);

  service.createEndpoint({
    name: 'Default Local Endpoint',
    key: env.DEFAULT_ENDPOINT_KEY,
    secret: env.DEFAULT_ENDPOINT_SECRET,
    enabled: true,
    allowedModes: ['ai', 'json', 'plain']
  });

  context = {
    store,
    service
  };

  return context;
}
