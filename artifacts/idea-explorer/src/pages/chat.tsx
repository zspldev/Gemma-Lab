import { PageTransition } from "@/components/page-transition";
import { useState, useRef, useEffect } from "react";
import { useOllama, Message } from "@/hooks/use-ollama";
import { useStore } from "@/lib/store";
import { useFiles } from "@/hooks/use-files";
import { FileUpload } from "@/components/file-upload";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Settings2, Trash2, StopCircle, MessageSquare, Eye } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Chat() {
  const { settings, addSession } = useStore();
  const { generateStream, streamState, abort } = useOllama();
  const { files, attachFiles, removeFile, clearFiles, getContext, getImages, processing, error } = useFiles();
  const hasImages = files.some((f) => f.category === 'image');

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

    const fileContext = getContext();
    const contentWithContext = fileContext ? `${fileContext}${input}` : input;
    const imageBase64s = getImages();

    const userMessage: Message = {
      role: "user",
      content: contentWithContext,
      ...(imageBase64s.length > 0 ? { images: imageBase64s } : {}),
    };
    const displayMessage: Message = { role: "user", content: input };
    const newMessages = [...messages, displayMessage];

    setMessages(newMessages);
    setInput("");
    clearFiles();

    const fullResponse = await generateStream(
      [...messages, userMessage],
      { systemPrompt }
    );

    if (fullResponse) {
      const finalMessages = [...newMessages, { role: "assistant" as const, content: fullResponse }];
      setMessages(finalMessages);

      if (finalMessages.length <= 3) {
        addSession({
          id: Date.now().toString(),
          title: input.slice(0, 40) + (input.length > 40 ? "..." : ""),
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
          <h1 className="text-xl font-bold">Free Chat</h1>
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
          <div className="max-w-3xl mx-auto space-y-6 pb-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[50vh] text-muted-foreground opacity-50">
                <MessageSquare className="w-16 h-16 mb-4" />
                <p className="text-lg">Start a conversation with Gemma.</p>
                <p className="text-sm mt-1">Attach files below to give the model context.</p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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
        <div className="p-4 border-t bg-background space-y-3">
          <div className="max-w-3xl mx-auto">
            <FileUpload
              files={files}
              onAttach={attachFiles}
              onRemove={removeFile}
              onClear={clearFiles}
              processing={processing}
              error={error}
            />
            {hasImages && (
              <div className="mt-2 flex items-start gap-2 text-xs text-amber-400/80 bg-amber-400/5 border border-amber-400/20 rounded-lg px-3 py-2">
                <Eye className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  Image attached — vision requires a multimodal model such as{" "}
                  <code className="font-mono bg-black/20 px-1 rounded">llava</code> or{" "}
                  <code className="font-mono bg-black/20 px-1 rounded">gemma3:4b</code>.
                  Run <code className="font-mono bg-black/20 px-1 rounded">ollama pull llava</code> and update Model Name in Settings if needed.
                </span>
              </div>
            )}
          </div>

          <div className="max-w-3xl mx-auto relative flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={files.length > 0 ? `Ask about ${files.length} attached file(s)... (Shift+Enter for newline)` : "Message Gemma... (Shift+Enter for newline)"}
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
