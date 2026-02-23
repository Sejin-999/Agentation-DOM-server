import { createId } from '../lib/id.js';
import type {
  Delivery,
  Endpoint,
  Forwarder,
  StoredEvent,
  TerminalJob
} from '../domain/types.js';

interface CreateEndpointInput {
  name: string;
  key: string;
  secret: string;
  enabled?: boolean;
  allowedModes: Endpoint['allowedModes'];
}

interface UpdateEndpointInput {
  name?: string;
  key?: string;
  secret?: string;
  enabled?: boolean;
  allowedModes?: Endpoint['allowedModes'];
}

interface CreateForwarderInput {
  endpointId: string;
  type: Forwarder['type'];
  name: string;
  enabled?: boolean;
  targetUrl?: string;
  customHeaders?: Record<string, string>;
  bridgeKey?: string;
  formats?: ('ai' | 'json' | 'plain')[];
}

interface UpdateForwarderInput {
  name?: string;
  enabled?: boolean;
  targetUrl?: string;
  customHeaders?: Record<string, string>;
  bridgeKey?: string;
  formats?: ('ai' | 'json' | 'plain')[];
}

export class MemoryStore {
  private endpoints: Endpoint[] = [];
  private forwarders: Forwarder[] = [];
  private events: StoredEvent[] = [];
  private deliveries: Delivery[] = [];
  private terminalJobs: TerminalJob[] = [];

  listEndpoints(): Endpoint[] {
    return [...this.endpoints];
  }

  getEndpointById(endpointId: string): Endpoint | undefined {
    return this.endpoints.find((endpoint) => endpoint.id === endpointId);
  }

  getEndpointByKey(endpointKey: string): Endpoint | undefined {
    return this.endpoints.find((endpoint) => endpoint.key === endpointKey);
  }

  createEndpoint(input: CreateEndpointInput): Endpoint {
    const now = new Date().toISOString();
    const endpoint: Endpoint = {
      id: createId('ep'),
      name: input.name,
      key: input.key,
      secret: input.secret,
      enabled: input.enabled ?? true,
      allowedModes: input.allowedModes,
      createdAt: now,
      updatedAt: now
    };
    this.endpoints.push(endpoint);
    return endpoint;
  }

  updateEndpoint(endpointId: string, patch: UpdateEndpointInput): Endpoint | undefined {
    const index = this.endpoints.findIndex((endpoint) => endpoint.id === endpointId);
    if (index < 0) return undefined;

    const current = this.endpoints[index];
    const next: Endpoint = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.endpoints[index] = next;
    return next;
  }

  listForwarders(endpointId?: string): Forwarder[] {
    if (!endpointId) return [...this.forwarders];
    return this.forwarders.filter((forwarder) => forwarder.endpointId === endpointId);
  }

  getForwarderById(forwarderId: string): Forwarder | undefined {
    return this.forwarders.find((forwarder) => forwarder.id === forwarderId);
  }

  createForwarder(input: CreateForwarderInput): Forwarder {
    const now = new Date().toISOString();
    const base = {
      id: createId('fw'),
      endpointId: input.endpointId,
      name: input.name,
      enabled: input.enabled ?? true,
      createdAt: now,
      updatedAt: now
    };

    const forwarder: Forwarder = input.type === 'webhook'
      ? {
          ...base,
          type: 'webhook',
          targetUrl: input.targetUrl ?? '',
          customHeaders: input.customHeaders ?? {}
        }
      : {
          ...base,
          type: 'terminal',
          bridgeKey: input.bridgeKey ?? '',
          formats: input.formats ?? ['ai', 'json', 'plain']
        };

    this.forwarders.push(forwarder);
    return forwarder;
  }

  updateForwarder(forwarderId: string, patch: UpdateForwarderInput): Forwarder | undefined {
    const index = this.forwarders.findIndex((forwarder) => forwarder.id === forwarderId);
    if (index < 0) return undefined;

    const current = this.forwarders[index];
    const next: Forwarder = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString()
    } as Forwarder;

    this.forwarders[index] = next;
    return next;
  }

  createEvent(event: Omit<StoredEvent, 'id' | 'receivedAt'>): StoredEvent {
    const record: StoredEvent = {
      id: createId('evt'),
      receivedAt: new Date().toISOString(),
      ...event
    };
    this.events.unshift(record);
    return record;
  }

  listEvents(limit = 100): StoredEvent[] {
    return this.events.slice(0, limit);
  }

  getEventById(eventId: string): StoredEvent | undefined {
    return this.events.find((event) => event.id === eventId);
  }

  createDelivery(delivery: Omit<Delivery, 'id' | 'createdAt'>): Delivery {
    const record: Delivery = {
      id: createId('dlv'),
      createdAt: new Date().toISOString(),
      ...delivery
    };
    this.deliveries.unshift(record);
    return record;
  }

  listDeliveriesByEvent(eventId: string): Delivery[] {
    return this.deliveries.filter((delivery) => delivery.eventId === eventId);
  }

  enqueueTerminalJob(job: Omit<TerminalJob, 'id' | 'createdAt'>): TerminalJob {
    const record: TerminalJob = {
      id: createId('job'),
      createdAt: new Date().toISOString(),
      ...job
    };
    this.terminalJobs.push(record);
    return record;
  }

  pullTerminalJobs(bridgeKey: string, limit: number): TerminalJob[] {
    const selected: TerminalJob[] = [];
    const remained: TerminalJob[] = [];

    for (const job of this.terminalJobs) {
      if (selected.length < limit && job.bridgeKey === bridgeKey) {
        selected.push(job);
      } else {
        remained.push(job);
      }
    }

    this.terminalJobs = remained;
    return selected;
  }
}
