import cors from '@fastify/cors';
import Fastify from 'fastify';
import { env } from './config/env.js';
import { bridgeRoutes } from './routes/bridge.js';
import { endpointRoutes } from './routes/endpoints.js';
import { eventRoutes } from './routes/events.js';
import { forwarderRoutes } from './routes/forwarders.js';
import { healthRoutes } from './routes/health.js';
import { inboundRoutes } from './routes/inbound.js';
import { uiRoutes } from './routes/ui.js';

async function createServer() {
  const usePrettyLog = env.LOG_PRETTY === 'true';
  const app = Fastify({
    logger: usePrettyLog
      ? {
          level: env.LOG_LEVEL,
          transport: {
            target: 'pino-pretty',
            options: {
              translateTime: 'SYS:standard',
              colorize: true,
              singleLine: false,
              ignore: 'pid,hostname'
            }
          }
        }
      : {
          level: env.LOG_LEVEL
        }
  });

  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'x-webhook-secret',
      'x-admin-token'
    ]
  });

  await app.register(uiRoutes);
  await app.register(healthRoutes);
  await app.register(inboundRoutes);
  await app.register(endpointRoutes);
  await app.register(forwarderRoutes);
  await app.register(eventRoutes);
  await app.register(bridgeRoutes);

  return app;
}

async function bootstrap() {
  const app = await createServer();
  await app.listen({
    host: env.HOST,
    port: env.PORT
  });

  app.log.info(
    {
      host: env.HOST,
      port: env.PORT,
      defaultEndpointKey: env.DEFAULT_ENDPOINT_KEY
    },
    'agentation-dom-server started'
  );
}

void bootstrap();
