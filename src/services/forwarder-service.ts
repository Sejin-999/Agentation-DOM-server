import type { FastifyBaseLogger } from 'fastify';
import type {
  DeliveryStatus,
  Endpoint,
  ExportFormat,
  Forwarder,
  InboundExportPayload,
  InboundPayload,
  StoredEvent
} from '../domain/types.js';
import { MemoryStore } from '../store/memory-store.js';

export interface ReceiveResult {
  event: StoredEvent;
  summary: {
    accepted: boolean;
    forwarded: number;
    queued: number;
    failed: number;
  };
}

export class ForwarderService {
  constructor(
    private readonly store: MemoryStore,
    private readonly logger: FastifyBaseLogger
  ) {}

  receiveInbound(endpointKey: string, providedSecret: string | undefined, payload: InboundPayload): ReceiveResult {
    const endpoint = this.store.getEndpointByKey(endpointKey);
    if (!endpoint) {
      throw new Error('ENDPOINT_NOT_FOUND');
    }
    if (!endpoint.enabled) {
      throw new Error('ENDPOINT_DISABLED');
    }
    if (endpoint.secret && endpoint.secret !== providedSecret) {
      throw new Error('ENDPOINT_SECRET_MISMATCH');
    }

    if (payload.event === 'agentation.export' && !endpoint.allowedModes.includes(payload.triggeredFormat)) {
      throw new Error('MODE_NOT_ALLOWED');
    }

    const event = this.store.createEvent({
      endpointId: endpoint.id,
      eventType: payload.event,
      payload
    });

    const summary = this.dispatchToForwarders(endpoint, event);
    return {
      event,
      summary
    };
  }

  private dispatchToForwarders(endpoint: Endpoint, event: StoredEvent): ReceiveResult['summary'] {
    const forwarders = this.store
      .listForwarders(endpoint.id)
      .filter((forwarder) => forwarder.enabled);

    let forwarded = 0;
    let queued = 0;
    let failed = 0;

    for (const forwarder of forwarders) {
      const result = this.dispatchOne(forwarder, endpoint, event);
      if (result === 'sent') forwarded += 1;
      if (result === 'queued') queued += 1;
      if (result === 'failed') failed += 1;
    }

    return {
      accepted: true,
      forwarded,
      queued,
      failed
    };
  }

  private dispatchOne(forwarder: Forwarder, endpoint: Endpoint, event: StoredEvent): DeliveryStatus {
    if (forwarder.type === 'terminal') {
      const queuedCount = this.enqueueTerminalJobs(forwarder, endpoint, event);
      if (!queuedCount) return 'failed';

      this.store.createDelivery({
        eventId: event.id,
        endpointId: endpoint.id,
        forwarderId: forwarder.id,
        forwarderType: 'terminal',
        status: 'queued',
        attempt: 1,
        responseCode: 202
      });
      return 'queued';
    }

    void this.dispatchWebhookAsync(forwarder, endpoint, event);
    this.store.createDelivery({
      eventId: event.id,
      endpointId: endpoint.id,
      forwarderId: forwarder.id,
      forwarderType: 'webhook',
      status: 'queued',
      attempt: 1,
      responseCode: 202
    });
    return 'queued';
  }

  private enqueueTerminalJobs(forwarder: Extract<Forwarder, { type: 'terminal' }>, endpoint: Endpoint, event: StoredEvent): number {
    if (event.payload.event === 'agentation.webhook_test') {
      this.store.enqueueTerminalJob({
        bridgeKey: forwarder.bridgeKey,
        endpointId: endpoint.id,
        eventId: event.id,
        format: 'plain',
        content: JSON.stringify(event.payload, null, 2)
      });
      return 1;
    }

    const exportPayload = event.payload as InboundExportPayload;
    const requestedFormats: ExportFormat[] = forwarder.formats.length
      ? forwarder.formats
      : ['ai', 'json', 'plain'];
    let queuedCount = 0;

    requestedFormats.forEach((format) => {
      const content = exportPayload.exports[format];
      if (!content) return;
      this.store.enqueueTerminalJob({
        bridgeKey: forwarder.bridgeKey,
        endpointId: endpoint.id,
        eventId: event.id,
        format,
        content
      });
      queuedCount += 1;
    });

    return queuedCount;
  }

  private async dispatchWebhookAsync(
    forwarder: Extract<Forwarder, { type: 'webhook' }>,
    endpoint: Endpoint,
    event: StoredEvent
  ): Promise<void> {
    try {
      const response = await fetch(forwarder.targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...forwarder.customHeaders
        },
        body: JSON.stringify({
          endpoint: {
            id: endpoint.id,
            key: endpoint.key,
            name: endpoint.name
          },
          event
        })
      });

      this.store.createDelivery({
        eventId: event.id,
        endpointId: endpoint.id,
        forwarderId: forwarder.id,
        forwarderType: 'webhook',
        status: response.ok ? 'sent' : 'failed',
        attempt: 1,
        responseCode: response.status,
        errorMessage: response.ok ? undefined : `Webhook status ${response.status}`
      });
    } catch (error) {
      this.store.createDelivery({
        eventId: event.id,
        endpointId: endpoint.id,
        forwarderId: forwarder.id,
        forwarderType: 'webhook',
        status: 'failed',
        attempt: 1,
        errorMessage: error instanceof Error ? error.message : 'Webhook request failed'
      });

      this.logger.error(
        {
          err: error,
          forwarderId: forwarder.id,
          eventId: event.id
        },
        'webhook forward failed'
      );
    }
  }

  listEvents(limit: number) {
    return this.store.listEvents(limit);
  }

  getEventWithDeliveries(eventId: string) {
    const event = this.store.getEventById(eventId);
    if (!event) return null;
    return {
      event,
      deliveries: this.store.listDeliveriesByEvent(event.id)
    };
  }

  listEndpoints() {
    return this.store.listEndpoints();
  }

  createEndpoint(input: {
    name: string;
    key: string;
    secret?: string;
    enabled?: boolean;
    allowedModes?: ExportFormat[];
  }) {
    if (this.store.getEndpointByKey(input.key)) {
      throw new Error('ENDPOINT_KEY_EXISTS');
    }

    return this.store.createEndpoint({
      name: input.name,
      key: input.key,
      secret: input.secret ?? '',
      enabled: input.enabled,
      allowedModes: input.allowedModes ?? ['ai', 'json', 'plain']
    });
  }

  updateEndpoint(endpointId: string, patch: {
    name?: string;
    key?: string;
    secret?: string;
    enabled?: boolean;
    allowedModes?: ExportFormat[];
  }) {
    if (patch.key) {
      const sameKey = this.store.getEndpointByKey(patch.key);
      if (sameKey && sameKey.id !== endpointId) {
        throw new Error('ENDPOINT_KEY_EXISTS');
      }
    }

    return this.store.updateEndpoint(endpointId, patch);
  }

  listForwarders(endpointId?: string) {
    return this.store.listForwarders(endpointId);
  }

  createForwarder(input:
    | {
        endpointId: string;
        type: 'webhook';
        name: string;
        enabled?: boolean;
        targetUrl: string;
        customHeaders?: Record<string, string>;
      }
    | {
        endpointId: string;
        type: 'terminal';
        name: string;
        enabled?: boolean;
        bridgeKey: string;
        formats?: ExportFormat[];
      }
  ) {
    if (!this.store.getEndpointById(input.endpointId)) {
      throw new Error('ENDPOINT_NOT_FOUND');
    }

    if (input.type === 'webhook') {
      return this.store.createForwarder({
        endpointId: input.endpointId,
        type: 'webhook',
        name: input.name,
        enabled: input.enabled,
        targetUrl: input.targetUrl,
        customHeaders: input.customHeaders ?? {}
      });
    }

    return this.store.createForwarder({
      endpointId: input.endpointId,
      type: 'terminal',
      name: input.name,
      enabled: input.enabled,
      bridgeKey: input.bridgeKey,
      formats: input.formats ?? ['ai', 'json', 'plain']
    });
  }

  updateForwarder(forwarderId: string, patch: {
    name?: string;
    enabled?: boolean;
    targetUrl?: string;
    customHeaders?: Record<string, string>;
    bridgeKey?: string;
    formats?: ExportFormat[];
  }) {
    return this.store.updateForwarder(forwarderId, patch);
  }

  pullTerminalJobs(bridgeKey: string, limit: number) {
    return this.store.pullTerminalJobs(bridgeKey, limit);
  }
}
