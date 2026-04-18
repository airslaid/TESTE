import { logger } from "./logger";

const BASE_URL = process.env.MEGA_BASE_URL ?? "https://rest.megaerp.online";
const TENANT_ID = process.env.MEGA_TENANT_ID ?? "";
const USERNAME = process.env.MEGA_USERNAME ?? "";
const PASSWORD = process.env.MEGA_PASSWORD ?? "";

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

  const response = await fetch(`${BASE_URL}/api/seguranca/v1/autenticar`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tenantId: TENANT_ID,
      userName: USERNAME,
      password: PASSWORD,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Authentication failed: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const data = (await response.json()) as {
    accessToken?: string;
    token?: string;
    expiresIn?: number;
  };

  const token = data.accessToken ?? data.token;
  if (!token) {
    throw new Error("No access token in authentication response");
  }

  const expiresIn = data.expiresIn ?? 7200;
  tokenCache = {
    accessToken: token,
    expiresAt: Date.now() + (expiresIn - 60) * 1000,
  };

  logger.info("Successfully authenticated with Mega ERP");
  return token;
}

function buildHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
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
  const numero = String(
    item.numeroPedido ??
      item.numero ??
      item.numPedido ??
      item.numped ??
      item.id ??
      ""
  );
  return {
    numeroPedido: numero,
    codigoCliente: (item.codigoCliente ??
      item.codCliente ??
      item.clienteCodigo ??
      item.codcli ??
      null) as string | null,
    nomeCliente: (item.nomeCliente ??
      item.nomCliente ??
      item.cliente ??
      item.nomeFantasia ??
      item.nomcli ??
      null) as string | null,
    dataPedido: (item.dataPedido ??
      item.datEmissao ??
      item.dataEmissao ??
      item.data ??
      item.datped ??
      null) as string | null,
    dataEntrega: (item.dataEntrega ??
      item.datEntrega ??
      item.previsaoEntrega ??
      item.datent ??
      null) as string | null,
    status: (item.status ??
      item.situacao ??
      item.statusPedido ??
      item.sitped ??
      null) as string | null,
    valorTotal: (item.valorTotal ??
      item.valTotal ??
      item.total ??
      item.valtot ??
      null) as number | null,
    observacao: (item.observacao ??
      item.obs ??
      item.complemento ??
      null) as string | null,
    itens: Array.isArray(item.itens)
      ? (item.itens as Record<string, unknown>[]).map(normalizeItem)
      : Array.isArray(item.items)
      ? (item.items as Record<string, unknown>[]).map(normalizeItem)
      : [],
  };
}

function normalizeItem(item: Record<string, unknown>): MegaItemPedido {
  return {
    sequencia: (item.sequencia ??
      item.seq ??
      item.ordem ??
      item.seqitem ??
      null) as number | null,
    codigoProduto: (item.codigoProduto ??
      item.codProduto ??
      item.produto ??
      item.codpro ??
      null) as string | null,
    descricao: (item.descricao ??
      item.desc ??
      item.nomProduto ??
      item.nome ??
      item.despro ??
      null) as string | null,
    quantidade: (item.quantidade ??
      item.qtd ??
      item.qtdPedida ??
      item.qtdped ??
      null) as number | null,
    valorUnitario: (item.valorUnitario ??
      item.valUnitario ??
      item.precoUnitario ??
      item.preuni ??
      null) as number | null,
    valorTotal: (item.valorTotal ??
      item.valTotal ??
      item.total ??
      item.valtot ??
      null) as number | null,
  };
}

export async function listPedidos(
  params: ListPedidosParams
): Promise<MegaListResponse> {
  const token = await authenticate();

  const qs = new URLSearchParams();
  if (params.page != null) qs.set("page", String(params.page));
  if (params.pageSize != null) qs.set("pageSize", String(params.pageSize));
  if (params.dataInicio) qs.set("dataInicio", params.dataInicio);
  if (params.dataFim) qs.set("dataFim", params.dataFim);
  if (params.status) qs.set("status", params.status);
  if (params.search) qs.set("search", params.search);

  const url = `${BASE_URL}/api/vendas/v1/pedidos?${qs.toString()}`;

  logger.info({ path: "/api/vendas/v1/pedidos" }, "Fetching pedidos from Mega ERP");

  const response = await fetch(url, {
    headers: buildHeaders(token),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Mega ERP API error: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const raw = (await response.json()) as unknown;

  if (Array.isArray(raw)) {
    const data = raw.map((item) =>
      normalizePedido(item as Record<string, unknown>)
    );
    return {
      data,
      totalRegistros: data.length,
      pagina: params.page ?? 1,
      itensPorPagina: params.pageSize ?? 20,
    };
  }

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const dataArr = Array.isArray(obj.data)
      ? obj.data
      : Array.isArray(obj.items)
      ? obj.items
      : Array.isArray(obj.pedidos)
      ? obj.pedidos
      : [];

    const data = (dataArr as Record<string, unknown>[]).map(normalizePedido);
    return {
      data,
      totalRegistros: (obj.totalRegistros ??
        obj.total ??
        obj.count ??
        data.length) as number,
      pagina: (obj.pagina ?? obj.page ?? params.page ?? 1) as number,
      itensPorPagina: (obj.itensPorPagina ??
        obj.pageSize ??
        params.pageSize ??
        20) as number,
    };
  }

  return { data: [], totalRegistros: 0, pagina: 1, itensPorPagina: 20 };
}

export async function getPedido(
  numeroPedido: string
): Promise<MegaPedido | null> {
  const token = await authenticate();

  const url = `${BASE_URL}/api/vendas/v1/pedidos/${encodeURIComponent(numeroPedido)}`;

  logger.info({ numeroPedido }, "Fetching single pedido from Mega ERP");

  const response = await fetch(url, {
    headers: buildHeaders(token),
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Mega ERP API error: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const raw = (await response.json()) as unknown;
  if (!raw || typeof raw !== "object") return null;
  return normalizePedido(raw as Record<string, unknown>);
}
