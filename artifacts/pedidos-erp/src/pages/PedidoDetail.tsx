import { Link, useParams } from "wouter";
import { useGetPedido, getGetPedidoQueryKey } from "@workspace/api-client-react";
import { 
  ArrowLeft, 
  Calendar, 
  User, 
  FileText, 
  AlertCircle,
  PackageSearch,
  ShoppingCart
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

import { formatCurrency, formatDate } from "@/lib/formatters";
import { StatusBadge } from "@/components/StatusBadge";

export default function PedidoDetail() {
  const params = useParams();
  const numeroPedido = params.numeroPedido || "";

  const { data: pedido, isLoading, isError, error } = useGetPedido(numeroPedido, {
    query: {
      enabled: !!numeroPedido,
      queryKey: getGetPedidoQueryKey(numeroPedido)
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-md" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !pedido) {
    return (
      <div className="space-y-6">
        <Button variant="outline" asChild className="mb-4">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Erro</AlertTitle>
          <AlertDescription>
            {error?.error || "Não foi possível carregar os detalhes do pedido."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              Pedido #{pedido.numeroPedido}
              <StatusBadge status={pedido.status} />
            </h1>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-muted-foreground">Valor Total</div>
          <div className="text-2xl font-bold text-primary">{formatCurrency(pedido.valorTotal)}</div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5 text-muted-foreground" />
              Dados do Cliente
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm font-medium text-muted-foreground">Nome / Razão Social</div>
              <div className="text-lg font-medium">{pedido.nomeCliente || "-"}</div>
            </div>
            <Separator />
            <div>
              <div className="text-sm font-medium text-muted-foreground">Código do Cliente</div>
              <div>{pedido.codigoCliente || "-"}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-muted-foreground" />
              Detalhes Comerciais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1.5 mb-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Data de Emissão
                </div>
                <div className="font-medium">{formatDate(pedido.dataPedido)}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground flex items-center gap-1.5 mb-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Previsão de Entrega
                </div>
                <div className="font-medium">{formatDate(pedido.dataEntrega)}</div>
              </div>
            </div>
            
            {pedido.observacao && (
              <>
                <Separator />
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Observações</div>
                  <div className="text-sm bg-muted/50 p-3 rounded-md border text-foreground/80 whitespace-pre-wrap">
                    {pedido.observacao}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingCart className="h-5 w-5 text-muted-foreground" />
            Itens do Pedido
          </CardTitle>
          <CardDescription>
            {pedido.itens?.length || 0} produto(s) neste pedido.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {!pedido.itens || pedido.itens.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center justify-center text-muted-foreground">
              <PackageSearch className="h-12 w-12 mb-3 text-muted" />
              <p>Nenhum item encontrado para este pedido.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[80px] text-center">Seq.</TableHead>
                    <TableHead className="w-[120px]">Código</TableHead>
                    <TableHead>Descrição do Produto</TableHead>
                    <TableHead className="text-right">Quantidade</TableHead>
                    <TableHead className="text-right">Valor Unitário</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pedido.itens.map((item) => (
                    <TableRow key={item.sequencia || Math.random()} className="hover:bg-muted/30">
                      <TableCell className="text-center font-medium text-muted-foreground">
                        {item.sequencia}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {item.codigoProduto}
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.descricao}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantidade}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.valorUnitario)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-primary">
                        {formatCurrency(item.valorTotal)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
