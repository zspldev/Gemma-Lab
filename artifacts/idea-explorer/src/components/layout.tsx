import { Link, useLocation } from "wouter";
import { useStore } from "@/lib/store";
import { 
  Home, MessageSquare, Compass, Columns, Code, Settings, 
  PanelLeftClose, PanelLeft, Moon, Sun
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Sidebar({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const { isConnected } = useStore();
  const { theme, setTheme } = useTheme();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/chat", label: "Free Chat", icon: MessageSquare },
    { href: "/explore", label: "Explorer", icon: Compass },
    { href: "/compare", label: "Compare", icon: Columns },
    { href: "/code", label: "Code Studio", icon: Code },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <div 
        className={cn(
          "flex flex-col border-r bg-sidebar border-sidebar-border transition-all duration-300 ease-in-out z-20",
          collapsed ? "w-[70px]" : "w-[240px]"
        )}
      >
        <div className="flex items-center justify-between p-4 h-16 border-b border-sidebar-border">
          {!collapsed && (
            <div className="font-bold tracking-tight text-sidebar-foreground truncate">
              Gemma Lab
            </div>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setCollapsed(!collapsed)}
            className="text-sidebar-foreground"
          >
            {collapsed ? <PanelLeft /> : <PanelLeftClose />}
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-1 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div 
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer",
                    active 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={20} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-sidebar-border flex flex-col gap-2">
          {/* Connection Status */}
          <div 
            className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground"
            title={collapsed ? (isConnected ? "Connected to Ollama" : "Disconnected") : undefined}
          >
            <div className={cn("w-2 h-2 rounded-full shrink-0", isConnected ? "bg-green-500" : "bg-red-500")} />
            {!collapsed && <span className="truncate">{isConnected ? "Ollama Online" : "Ollama Offline"}</span>}
          </div>

          {/* Settings & Theme */}
          <Link href="/settings">
            <div className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer",
              location === "/settings" 
                ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
            )}>
              <Settings size={20} className="shrink-0" />
              {!collapsed && <span className="truncate">Settings</span>}
            </div>
          </Link>
          
          <Button 
            variant="ghost" 
            className="justify-start px-3 w-full text-sidebar-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={collapsed ? "Toggle Theme" : undefined}
          >
            {theme === "dark" ? <Sun size={20} className="shrink-0" /> : <Moon size={20} className="shrink-0" />}
            {!collapsed && <span className="ml-3">Toggle Theme</span>}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
        {children}
      </main>
    </div>
  );
}
