import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  status: string | null | undefined;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (!status) return <Badge variant="outline">Desconhecido</Badge>;

  const normalizedStatus = status.toLowerCase().trim();
  
  let variant: "default" | "secondary" | "destructive" | "outline" = "outline";
  let colorClass = "";

  switch (normalizedStatus) {
    case "aberto":
      colorClass = "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-blue-500/20";
      break;
    case "faturado":
      colorClass = "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/20";
      break;
    case "cancelado":
      colorClass = "bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20";
      break;
    case "em andamento":
    case "andamento":
      colorClass = "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-amber-500/20";
      break;
    default:
      colorClass = "bg-slate-500/10 text-slate-500 hover:bg-slate-500/20 border-slate-500/20";
      break;
  }

  return (
    <Badge variant="outline" className={`${colorClass} font-medium`}>
      {status}
    </Badge>
  );
}
