import { PageTransition } from "@/components/page-transition";
import { useState, useRef, useEffect } from "react";
import { useOllama, Message } from "@/hooks/use-ollama";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Settings2, Trash2, StopCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Chat() {
  const { settings, addSession } = useStore();
  const { generateStream, streamState, abort } = useOllama();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [systemPrompt, setSystemPrompt] = useState(settings.systemPrompt);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamState.text]);

  const handleSubmit = async () => {
    if (!input.trim() || streamState.isStreaming) return;

    const userMessage: Message = { role: "user", content: input };
    const newMessages = [...messages, userMessage];
    
    setMessages(newMessages);
    setInput("");

    const fullResponse = await generateStream(newMessages, { systemPrompt });
    
    if (fullResponse) {
      const finalMessages = [...newMessages, { role: "assistant" as const, content: fullResponse }];
      setMessages(finalMessages);
      
      // Auto-save session on first few messages
      if (finalMessages.length <= 3) {
        addSession({
          id: Date.now().toString(),
          title: userMessage.content.slice(0, 40) + "...",
          timestamp: Date.now(),
          capability: "chat",
          messages: finalMessages,
        });
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <PageTransition>
      <div className="flex flex-col h-full bg-background">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h1 className="text-xl font-bold flex items-center gap-2">
            Free Chat
          </h1>
          
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Settings2 className="w-4 h-4" />
                  System Prompt
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="system-prompt">System Prompt</Label>
                    <Textarea 
                      id="system-prompt"
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      placeholder="You are a helpful AI assistant..."
                      className="min-h-[100px]"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This prompt guides the behavior of the model.
                  </p>
                </div>
              </PopoverContent>
            </Popover>

            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={() => setMessages([])}
              disabled={messages.length === 0}
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </Button>
          </div>
        </div>

        {/* Chat Area */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="max-w-3xl mx-auto space-y-6 pb-20">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[50vh] text-muted-foreground opacity-50">
                <MessageSquare className="w-16 h-16 mb-4" />
                <p className="text-lg">Start a conversation with Gemma.</p>
              </div>
            )}
            
            {messages.map((msg, i) => (
              <div 
                key={i} 
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                    msg.role === 'user' 
                      ? 'bg-primary text-primary-foreground rounded-br-none' 
                      : 'bg-muted text-foreground rounded-bl-none'
                  }`}
                >
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                </div>
              </div>
            ))}
            
            {streamState.isStreaming && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl rounded-bl-none px-5 py-3 bg-muted text-foreground">
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {streamState.text}
                    <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse align-middle" />
                  </div>
                </div>
              </div>
            )}
            
            {streamState.error && (
              <div className="flex justify-center">
                <div className="bg-destructive/10 text-destructive px-4 py-2 rounded-md text-sm">
                  {streamState.error}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t bg-background">
          <div className="max-w-3xl mx-auto relative flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Gemma... (Shift+Enter for newline)"
              className="min-h-[60px] max-h-[200px] resize-none rounded-xl pr-12 bg-muted/50 border-transparent focus-visible:bg-background transition-colors"
            />
            {streamState.isStreaming ? (
              <Button 
                onClick={abort}
                size="icon"
                variant="destructive"
                className="absolute right-3 bottom-3 rounded-full h-8 w-8"
              >
                <StopCircle className="h-4 w-4" />
              </Button>
            ) : (
              <Button 
                onClick={handleSubmit}
                disabled={!input.trim()}
                size="icon"
                className="absolute right-3 bottom-3 rounded-full h-8 w-8 transition-transform hover:scale-105 active:scale-95"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
