import { ReactNode } from "react";
import { Link } from "wouter";
import { Layers, Search, Bell, UserCircle } from "lucide-react";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-x-4 border-b bg-card px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight">
          <Layers className="h-6 w-6" />
          <span>MegaERP</span>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <button className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors">
            <Search className="h-5 w-5" />
          </button>
          <button className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors relative">
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
          </button>
          <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center border border-border">
            <UserCircle className="h-5 w-5 text-muted-foreground" />
          </div>
        </div>
      </header>
      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
