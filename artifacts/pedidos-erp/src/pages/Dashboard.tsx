import { useState } from "react";
import { Link } from "wouter";
import { 
  useListPedidos, 
  useGetPedidosResumo
} from "@workspace/api-client-react";
import { 
  Search, 
  Filter, 
  ArrowRight, 
  Calendar, 
  Package, 
  TrendingUp, 
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { formatCurrency, formatDate } from "@/lib/formatters";
import { StatusBadge } from "@/components/StatusBadge";

export default function Dashboard() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  
  const [activeSearch, setActiveSearch] = useState("");
  const [activeDataInicio, setActiveDataInicio] = useState("");
  const [activeDataFim, setActiveDataFim] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(search);
    setActiveDataInicio(dataInicio);
    setActiveDataFim(dataFim);
    setPage(1);
  };

  const { 
    data: resumoData, 
    isLoading: isLoadingResumo, 
    isError: isErrorResumo 
  } = useGetPedidosResumo();

  const { 
    data: pedidosData, 
    isLoading: isLoadingPedidos, 
    isError: isErrorPedidos,
    error: pedidosError
  } = useListPedidos({
    page,
    pageSize,
    search: activeSearch || undefined,
    status: status === "all" ? undefined : status,
    dataInicio: activeDataInicio || undefined,
    dataFim: activeDataFim || undefined,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard de Vendas</h1>
        <p className="text-muted-foreground mt-1">Visão geral dos pedidos do Mega ERP.</p>
      </div>

      {isErrorResumo ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Erro</AlertTitle>
          <AlertDescription>Não foi possível carregar o resumo dos pedidos.</AlertDescription>
        </Alert>
      ) : isLoadingResumo ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[120px] mb-1" />
                <Skeleton className="h-3 w-[150px]" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : resumoData ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{resumoData.totalPedidos}</div>
              <p className="text-xs text-muted-foreground">Pedidos registrados no sistema</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Valor Total Geral</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{formatCurrency(resumoData.valorTotalGeral)}</div>
              <p className="text-xs text-muted-foreground">Soma de todos os pedidos</p>
            </CardContent>
          </Card>
          <Card className="col-span-1 md:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Por Status</CardTitle>
              <Filter className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mt-2">
                {resumoData.porStatus.map(s => (
                  <div key={s.status} className="flex items-center justify-between text-sm">
                    <StatusBadge status={s.status} />
                    <span className="font-medium">{s.quantidade}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader className="px-6 py-4 border-b">
          <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">
            <div>
              <CardTitle>Pedidos de Venda</CardTitle>
              <CardDescription>Gerencie e visualize todos os pedidos.</CardDescription>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2 w-full xl:w-auto items-end">
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 w-full">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Input
                    type="date"
                    className="w-full sm:w-36 bg-background text-sm"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    title="Data Inicial"
                  />
                  <span className="text-muted-foreground">até</span>
                  <Input
                    type="date"
                    className="w-full sm:w-36 bg-background text-sm"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    title="Data Final"
                  />
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Buscar cliente ou pedido..."
                    className="pl-9 w-full bg-background"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="secondary" className="w-full sm:w-auto">
                  Filtrar
                </Button>
              </form>
              <Select 
                value={status || "all"} 
                onValueChange={(val) => {
                  setStatus(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-40 bg-background">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="Aberto">Aberto</SelectItem>
                  <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                  <SelectItem value="Faturado">Faturado</SelectItem>
                  <SelectItem value="Cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isErrorPedidos ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Erro ao carregar pedidos</AlertTitle>
                <AlertDescription>
                  {pedidosError?.error || "Verifique sua conexão e tente novamente."}
                </AlertDescription>
              </Alert>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px]">Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data Emissão</TableHead>
                    <TableHead>Previsão Entrega</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                    <TableHead className="w-[140px]">Status</TableHead>
                    <TableHead className="w-[80px] text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingPedidos ? (
                    Array.from({ length: pageSize }).map((_, index) => (
                      <TableRow key={index}>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-5 w-24 ml-auto" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-8 rounded-md ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : pedidosData?.data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        Nenhum pedido encontrado com os filtros atuais.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pedidosData?.data.map((pedido) => (
                      <TableRow key={pedido.numeroPedido} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium text-primary">#{pedido.numeroPedido}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground">{pedido.nomeCliente}</span>
                            <span className="text-xs text-muted-foreground">{pedido.codigoCliente}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(pedido.dataPedido)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {formatDate(pedido.dataEntrega)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(pedido.valorTotal)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={pedido.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" asChild className="hover:text-primary">
                            <Link href={`/pedidos/${pedido.numeroPedido}`}>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        
        {!isErrorPedidos && !isLoadingPedidos && pedidosData && (
          <div className="px-6 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              Mostrando <span className="font-medium text-foreground">{((page - 1) * pageSize) + 1}</span> a <span className="font-medium text-foreground">{Math.min(page * pageSize, pedidosData.totalRegistros)}</span> de <span className="font-medium text-foreground">{pedidosData.totalRegistros}</span> registros
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Itens por pág:</span>
                <Select 
                  value={pageSize.toString()} 
                  onValueChange={(val) => {
                    setPageSize(Number(val));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center gap-1">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8" 
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="h-8 px-3 flex items-center justify-center text-sm font-medium border rounded-md min-w-[2rem]">
                  {page}
                </div>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8" 
                  disabled={page * pageSize >= pedidosData.totalRegistros}
                  onClick={() => setPage(p => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
