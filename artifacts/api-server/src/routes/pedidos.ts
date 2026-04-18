import { Router, type IRouter } from "express";
import {
  ListPedidosQueryParams,
  ListPedidosResponse,
  GetPedidoParams,
  GetPedidoResponse,
  GetPedidosResumoResponse,
} from "@workspace/api-zod";
import { listPedidos, getPedido } from "../lib/mega-client";

const router: IRouter = Router();

router.get("/pedidos", async (req, res): Promise<void> => {
  const parsed = ListPedidosQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const result = await listPedidos({
      page: parsed.data.page ?? 1,
      pageSize: parsed.data.pageSize ?? 20,
      dataInicio: parsed.data.dataInicio ?? null,
      dataFim: parsed.data.dataFim ?? null,
      status: parsed.data.status ?? null,
      search: parsed.data.search ?? null,
    });

    res.json(ListPedidosResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "Error fetching pedidos from Mega ERP");
    res.status(500).json({ error: String(err instanceof Error ? err.message : err) });
  }
});

router.get("/pedidos/stats/resumo", async (req, res): Promise<void> => {
  try {
    const result = await listPedidos({ page: 1, pageSize: 200 });
    const allPedidos = result.data;

    const porStatusMap: Record<string, { quantidade: number; valorTotal: number }> = {};

    for (const pedido of allPedidos) {
      const status = pedido.status ?? "Desconhecido";
      if (!porStatusMap[status]) {
        porStatusMap[status] = { quantidade: 0, valorTotal: 0 };
      }
      porStatusMap[status].quantidade += 1;
      porStatusMap[status].valorTotal += pedido.valorTotal ?? 0;
    }

    const porStatus = Object.entries(porStatusMap).map(([status, vals]) => ({
      status,
      quantidade: vals.quantidade,
      valorTotal: vals.valorTotal,
    }));

    const resumo = {
      totalPedidos: result.totalRegistros,
      valorTotalGeral: allPedidos.reduce((sum, p) => sum + (p.valorTotal ?? 0), 0),
      porStatus,
    };

    res.json(GetPedidosResumoResponse.parse(resumo));
  } catch (err) {
    req.log.error({ err }, "Error fetching pedidos resumo");
    res.status(500).json({ error: String(err instanceof Error ? err.message : err) });
  }
});

router.get("/pedidos/:numeroPedido", async (req, res): Promise<void> => {
  const rawParam = Array.isArray(req.params.numeroPedido)
    ? req.params.numeroPedido[0]
    : req.params.numeroPedido;

  const params = GetPedidoParams.safeParse({ numeroPedido: rawParam });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  try {
    const pedido = await getPedido(params.data.numeroPedido);

    if (!pedido) {
      res.status(404).json({ error: "Pedido não encontrado" });
      return;
    }

    res.json(GetPedidoResponse.parse(pedido));
  } catch (err) {
    req.log.error({ err }, "Error fetching pedido by number");
    res.status(500).json({ error: String(err instanceof Error ? err.message : err) });
  }
});

export default router;
