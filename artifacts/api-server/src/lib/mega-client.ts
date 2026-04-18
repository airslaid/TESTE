import { logger } from "./logger";

const BASE_URL = process.env.MEGA_BASE_URL ?? "https://rest.megaerp.online";
const TENANT_ID = process.env.MEGA_TENANT_ID ?? "";
const USERNAME = process.env.MEGA_USERNAME ?? "";
const PASSWORD = process.env.MEGA_PASSWORD ?? "";

const ALL_STATUSES = [
  "aberto",
  "aprovado",
  "bloqueado",
  "cancelado",
  "encerrado",
  "faturado",
  "faturadoParcial",
  "vencido",
];

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

let tokenCache: TokenCache | null = null;

async function authenticate(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.accessToken;
  }

  logger.info("Authenticating with Mega ERP API");

  const response = await fetch(`${BASE_URL}/api/auth/signin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      TenantId: TENANT_ID,
    },
    body: JSON.stringify({
      userName: USERNAME,
      password: PASSWORD,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Falha na autenticação Mega ERP: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const data = (await response.json()) as {
    accessToken?: string;
    expirationToken?: string;
  };

  const token = data.accessToken;
  if (!token) {
    throw new Error("Token de acesso não encontrado na resposta de autenticação");
  }

  let expiresAt: number;
  if (data.expirationToken) {
    expiresAt = new Date(data.expirationToken).getTime() - 60_000;
  } else {
    expiresAt = Date.now() + 7_140_000;
  }

  tokenCache = { accessToken: token, expiresAt };
  logger.info("Autenticado com sucesso no Mega ERP");
  return token;
}

function buildHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    TenantId: TENANT_ID,
  };
}

function toOleDate(dateStr: string | null | undefined): number {
  if (!dateStr) {
    return (new Date("2000-01-01").getTime() - new Date("1899-12-30T00:00:00.000Z").getTime()) / 86_400_000;
  }
  return (new Date(dateStr).getTime() - new Date("1899-12-30T00:00:00.000Z").getTime()) / 86_400_000;
}

function oleDateToIso(oleDate: number): string {
  const ms = oleDate * 86_400_000 + new Date("1899-12-30T00:00:00.000Z").getTime();
  return new Date(ms).toISOString();
}

export interface MegaPedido {
  numeroPedido: string;
  codigoCliente?: string | null;
  nomeCliente?: string | null;
  dataPedido?: string | null;
  dataEntrega?: string | null;
  status?: string | null;
  valorTotal?: number | null;
  observacao?: string | null;
  itens?: MegaItemPedido[];
}

export interface MegaItemPedido {
  sequencia?: number | null;
  codigoProduto?: string | null;
  descricao?: string | null;
  quantidade?: number | null;
  valorUnitario?: number | null;
  valorTotal?: number | null;
}

export interface MegaListResponse {
  data: MegaPedido[];
  totalRegistros: number;
  pagina: number;
  itensPorPagina: number;
}

export interface ListPedidosParams {
  page?: number;
  pageSize?: number;
  dataInicio?: string | null;
  dataFim?: string | null;
  status?: string | null;
  search?: string | null;
}

function normalizePedido(item: Record<string, unknown>): MegaPedido {
  const organizacao = item.organizacao as Record<string, unknown> | null | undefined;
  const serie = (item.serie as string | null) ?? "";
  const codigo = item.codigo as number | string | null | undefined;
  const numeroPedido = codigo != null
    ? `${organizacao?.codigo ?? ""}/${serie}/${codigo}`
    : String(item.sequencia ?? item.id ?? "");

  const cliente = item.cliente as Record<string, unknown> | null | undefined;
  const nomeCliente = (
    cliente?.nome ??
    cliente?.nomeFantasia ??
    cliente?.razaoSocial ??
    item.nomeCliente ??
    null
  ) as string | null;
  const codigoCliente = (
    cliente?.codigo ??
    item.codigoCliente ??
    null
  ) as string | null;

  const dataEmissaoRaw = item.dataEmissao as string | number | null | undefined;
  const dataEntregaRaw = item.dataEntrega as string | number | null | undefined;
  const dataPedido = dataEmissaoRaw != null
    ? typeof dataEmissaoRaw === "number"
      ? oleDateToIso(dataEmissaoRaw)
      : String(dataEmissaoRaw)
    : null;
  const dataEntrega = dataEntregaRaw != null
    ? typeof dataEntregaRaw === "number"
      ? oleDateToIso(dataEntregaRaw)
      : String(dataEntregaRaw)
    : null;

  const status = (item.situacao ?? item.status ?? null) as string | null;
  const valorTotal = (item.total ?? item.valorTotal ?? null) as number | null;

  const itensRaw = Array.isArray(item.itensWeb)
    ? item.itensWeb
    : Array.isArray(item.itens)
    ? item.itens
    : [];

  return {
    numeroPedido,
    codigoCliente,
    nomeCliente,
    dataPedido,
    dataEntrega,
    status,
    valorTotal,
    observacao: null,
    itens: (itensRaw as Record<string, unknown>[]).map(normalizeItem),
  };
}

function normalizeItem(item: Record<string, unknown>): MegaItemPedido {
  const produto = item.produto as Record<string, unknown> | null | undefined;
  return {
    sequencia: (item.sequencia ?? null) as number | null,
    codigoProduto: (produto?.codigo ?? item.codigoProduto ?? null) as string | null,
    descricao: (produto?.descricao ?? item.descricao ?? null) as string | null,
    quantidade: (item.quantidade ?? item.qtd ?? null) as number | null,
    valorUnitario: (item.valorUnitario ?? item.precoUnitario ?? null) as number | null,
    valorTotal: (item.valorTotal ?? item.total ?? null) as number | null,
  };
}

async function fetchPedidosByStatus(
  token: string,
  status: string,
  startOle: number,
  endOle: number
): Promise<MegaPedido[]> {
  const url = `${BASE_URL}/api/pedidovenda/PedidoVenda/status/${encodeURIComponent(status)}/${startOle}/${endOle}`;
  logger.info({ status, startOle, endOle }, "Fetching pedidos by status from Mega ERP");

  const response = await fetch(url, { headers: buildHeaders(token) });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    logger.warn({ status, statusCode: response.status, text }, "Error fetching pedidos by status");
    return [];
  }

  const raw = (await response.json()) as unknown;
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => normalizePedido(item as Record<string, unknown>));
}

export async function listPedidos(
  params: ListPedidosParams
): Promise<MegaListResponse> {
  const token = await authenticate();

  const defaultStart = "2000-01-01";
  const defaultEnd = new Date().toISOString().split("T")[0];

  const startOle = toOleDate(params.dataInicio ?? defaultStart);
  const endOle = toOleDate(params.dataFim ?? defaultEnd);

  const statusesToFetch = params.status
    ? [params.status]
    : ALL_STATUSES;

  const results = await Promise.all(
    statusesToFetch.map((s) => fetchPedidosByStatus(token, s, startOle, endOle))
  );

  let allPedidos = results.flat();

  if (params.search) {
    const q = params.search.toLowerCase();
    allPedidos = allPedidos.filter(
      (p) =>
        p.numeroPedido.toLowerCase().includes(q) ||
        (p.nomeCliente ?? "").toLowerCase().includes(q) ||
        (p.codigoCliente ?? "").toLowerCase().includes(q)
    );
  }

  allPedidos.sort((a, b) => {
    const da = a.dataPedido ? new Date(a.dataPedido).getTime() : 0;
    const db = b.dataPedido ? new Date(b.dataPedido).getTime() : 0;
    return db - da;
  });

  const total = allPedidos.length;
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const start = (page - 1) * pageSize;
  const paginated = allPedidos.slice(start, start + pageSize);

  return {
    data: paginated,
    totalRegistros: total,
    pagina: page,
    itensPorPagina: pageSize,
  };
}

export async function getPedido(
  numeroPedido: string
): Promise<MegaPedido | null> {
  const token = await authenticate();

  const sequencia = parseInt(numeroPedido, 10);
  if (!isNaN(sequencia)) {
    const url = `${BASE_URL}/api/pedidovenda/PedidoVendaWeb/${sequencia}`;
    logger.info({ sequencia }, "Fetching single pedido by sequencia");

    const response = await fetch(url, { headers: buildHeaders(token) });

    if (response.status === 404) return null;

    if (response.ok) {
      const raw = (await response.json()) as unknown;
      if (!raw || typeof raw !== "object") return null;
      return normalizePedido(raw as Record<string, unknown>);
    }
  }

  const parts = numeroPedido.split("/");
  if (parts.length === 3) {
    const [org, serie, cod] = parts;
    const url = `${BASE_URL}/api/pedidovenda/PedidoVenda/${encodeURIComponent(org)}/${encodeURIComponent(serie)}/${encodeURIComponent(cod)}`;
    logger.info({ org, serie, cod }, "Fetching single pedido by org/serie/codigo");

    const response = await fetch(url, { headers: buildHeaders(token) });

    if (response.status === 404) return null;

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(`Mega ERP API error: ${response.status} - ${text}`);
    }

    const raw = (await response.json()) as unknown;
    if (!raw || typeof raw !== "object") return null;
    return normalizePedido(raw as Record<string, unknown>);
  }

  return null;
}
