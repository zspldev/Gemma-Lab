import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/lib/store";
import { ThemeProvider } from "next-themes";
import { Sidebar } from "@/components/layout";

import Home from "@/pages/home";
import Chat from "@/pages/chat";
import Explore from "@/pages/explore";
import Compare from "@/pages/compare";
import CodeStudio from "@/pages/code";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Sidebar>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/chat" component={Chat} />
        <Route path="/explore" component={Explore} />
        <Route path="/compare" component={Compare} />
        <Route path="/code" component={CodeStudio} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </Sidebar>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <StoreProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </StoreProvider>
    </ThemeProvider>
  );
}

export default App;
