import { PageTransition } from "@/components/page-transition";
import { useStore } from "@/lib/store";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Compass, Columns, Code, Activity, History, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Free Chat",
    description: "Open-ended conversation with your local model. Customize system prompts on the fly.",
    icon: MessageSquare,
    href: "/chat",
    color: "text-blue-500"
  },
  {
    title: "Capability Explorer",
    description: "Test specific skills like summarization, reasoning, coding, and roleplay.",
    icon: Compass,
    href: "/explore",
    color: "text-green-500"
  },
  {
    title: "Prompt Comparator",
    description: "A/B test different temperatures or system prompts side-by-side.",
    icon: Columns,
    href: "/compare",
    color: "text-purple-500"
  },
  {
    title: "Code Studio",
    description: "Dedicated environment for generating, explaining, and refactoring code.",
    icon: Code,
    href: "/code",
    color: "text-orange-500"
  }
];

export default function Home() {
  const { isConnected, sessions } = useStore();
  const recentSessions = sessions.slice(0, 5);

  return (
    <PageTransition>
      <div className="p-8 max-w-6xl mx-auto w-full flex-1 overflow-y-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">Gemma Lab</h1>
            <p className="text-muted-foreground text-lg">Your local hacker's workbench for AI experimentation.</p>
          </div>
          
          <div className="flex items-center gap-3 px-4 py-2 rounded-full border bg-card shadow-sm">
            <Activity className={isConnected ? "text-green-500" : "text-red-500"} size={20} />
            <span className="font-medium">{isConnected ? "Ollama Connected" : "Ollama Offline"}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link key={feature.title} href={feature.href}>
                <Card className="hover-elevate cursor-pointer h-full transition-all hover:border-primary/50 group">
                  <CardHeader>
                    <Icon className={`w-8 h-8 mb-2 ${feature.color} group-hover:scale-110 transition-transform`} />
                    <CardTitle>{feature.title}</CardTitle>
                    <CardDescription className="text-base">{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>

        <div>
          <div className="flex items-center gap-2 mb-6">
            <History className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-2xl font-semibold">Recent Sessions</h2>
          </div>
          
          {recentSessions.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {recentSessions.map((session) => (
                <Link key={session.id} href={`/${session.capability === 'chat' ? 'chat' : 'explore'}`}>
                  <Card className="hover:bg-accent/5 cursor-pointer transition-colors">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-lg">{session.title}</h3>
                        <p className="text-muted-foreground capitalize">{session.capability}</p>
                      </div>
                      <div className="flex items-center text-muted-foreground text-sm gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(session.timestamp).toLocaleDateString()}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card className="border-dashed bg-transparent">
              <CardContent className="p-8 text-center text-muted-foreground flex flex-col items-center justify-center min-h-[200px]">
                <History className="w-12 h-12 mb-4 opacity-20" />
                <p>No recent sessions found.</p>
                <p className="text-sm mt-1">Start an experiment to see your history here.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
