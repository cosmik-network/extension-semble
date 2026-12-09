import { getClient, unwrap } from "./semble";
import { toMetadata, type UrlMetadata } from "./library";

export interface ConnectionCurator {
  name: string;
  handle: string;
  avatarUrl?: string;
}

export interface Connection {
  id: string;
  /** The relationship type, when set (free-form strings are passed through). */
  type?: string;
  note?: string;
  curator: ConnectionCurator;
  /** The page on the other end of the connection from the queried URL. */
  other: UrlMetadata;
  /** "outgoing" when the queried URL is the connection's source. */
  direction: "outgoing" | "incoming";
}

export interface ConnectionsPage {
  connections: Connection[];
  page: number;
  hasMore: boolean;
}

/** The typed-link kinds accepted by the create endpoint. */
export const CONNECTION_TYPES = [
  "RELATED",
  "SUPPORTS",
  "OPPOSES",
  "ADDRESSES",
  "HELPFUL",
  "LEADS_TO",
  "EXPLAINER",
  "SUPPLEMENT",
  "SAME_AS",
  "REFERENCES",
] as const;

export type ConnectionType = (typeof CONNECTION_TYPES)[number];

/** Narrows a free-form type string from the API to a known connection type. */
export function isConnectionType(value: string): value is ConnectionType {
  return (CONNECTION_TYPES as readonly string[]).includes(value);
}

/**
 * One end of a connection: a URL, or a card id (annotation cards connect by
 * their card id). Mirrors the wire contract's sourceType/sourceValue pair.
 */
export type ConnectionEndpoint =
  | { type: "URL"; value: string }
  | { type: "CARD"; value: string };

export type CreateConnectionInput = {
  connectionType?: ConnectionType;
  note?: string;
} & (
  | { sourceUrl: string; targetUrl: string }
  | { source: ConnectionEndpoint; target: ConnectionEndpoint }
);

/**
 * Creates a typed connection. URL ends are raw URLs — the server resolves or
 * creates the underlying records, so neither page needs to be in the library
 * first. A CARD end is an annotation card, by id. Returns the new
 * connection's id.
 */
export async function createConnection(
  input: CreateConnectionInput,
): Promise<string> {
  const note = input.note?.trim();
  const [source, target]: [ConnectionEndpoint, ConnectionEndpoint] =
    "source" in input
      ? [input.source, input.target]
      : [
          { type: "URL", value: input.sourceUrl },
          { type: "URL", value: input.targetUrl },
        ];
  const body = await unwrap(
    getClient().connections.createConnection({
      body: {
        sourceType: source.type,
        sourceValue: source.value,
        targetType: target.type,
        targetValue: target.value,
        connectionType: input.connectionType,
        note: note ? note : undefined,
      },
    }),
  );
  return body.connectionId;
}

/**
 * Lists connections where the given URL is either end, mapping each to the
 * page on its *other* end (so the UI shows what this page links to / from).
 * Pages are 1-based.
 */
export async function listConnectionsForUrl(
  url: string,
  page = 1,
  limit = 20,
): Promise<ConnectionsPage> {
  const body = await unwrap(
    getClient().connections.connectionsForUrl({
      // `anchorType` postdates the SDK types, so it's spread in untyped (same
      // loophole ts-rest leaves open at runtime). URL-only: annotation (CARD)
      // endpoints nest their payload under `.card` and would break the
      // metadata mapping below — this view only renders URL-to-URL links.
      query: { url, page, limit, ...({ anchorType: "URL" } as object) },
    }),
  );
  return {
    connections: body.connections.map((item) => {
      const isSource = item.source.url === url;
      const other = isSource ? item.target : item.source;
      return {
        id: item.connection.id,
        type: item.connection.type,
        note: item.connection.note,
        curator: {
          name: item.connection.curator.name,
          handle: item.connection.curator.handle,
          avatarUrl: item.connection.curator.avatarUrl,
        },
        other: toMetadata(other.metadata),
        direction: isSource ? "outgoing" : "incoming",
      };
    }),
    page: body.pagination.currentPage,
    hasMore: body.pagination.hasMore,
  };
}
