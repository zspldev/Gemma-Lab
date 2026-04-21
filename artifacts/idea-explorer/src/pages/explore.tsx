import { PageTransition } from "@/components/page-transition";
import { useState } from "react";
import { useOllama } from "@/hooks/use-ollama";
import { useStore } from "@/lib/store";
import { useFiles } from "@/hooks/use-files";
import { FileUpload } from "@/components/file-upload";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Play, Sparkles, StopCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const capabilities = [
  { id: "text-completion", title: "Text Completion", prompt: "The quick brown fox jumps over the lazy dog and then", description: "Continue the text naturally." },
  { id: "summarization", title: "Summarization", prompt: "Summarize this: [Insert long text here]", description: "Condense long text into key points." },
  { id: "rewriting", title: "Rewriting / Tone Shift", prompt: "Rewrite this to be more professional: Hey guys, I need that report by tomorrow.", description: "Change the tone or style of a message." },
  { id: "sentiment", title: "Sentiment Analysis", prompt: "What is the sentiment of: 'I absolutely love this new feature, but the UI is a bit clunky.'?", description: "Determine the emotional tone of text." },
  { id: "translation", title: "Translation", prompt: "Translate to French: Hello, where is the nearest train station?", description: "Translate text between languages." },
  { id: "reasoning", title: "Step-by-step Reasoning", prompt: "Explain how a refrigerator works step by step.", description: "Break down complex processes logically." },
  { id: "math", title: "Math Solving", prompt: "If a train travels 60mph for 2 hours, then 80mph for 1 hour, what is the average speed?", description: "Solve mathematical word problems." },
  { id: "logic", title: "Logic Puzzles", prompt: "I am not alive, but I grow; I don't have lungs, but I need air; I don't have a mouth, but water kills me. What am I?", description: "Solve riddles and logic problems." },
  { id: "qa", title: "Q&A", prompt: "What are the main differences between React and Vue?", description: "Answer specific questions clearly." },
  { id: "code-gen", title: "Code Generation", prompt: "Write a Python function to calculate the Fibonacci sequence.", description: "Generate code from a description." },
  { id: "code-explain", title: "Code Explanation", prompt: "Explain this code: const add = (a, b) => a + b;", description: "Explain what a piece of code does." },
  { id: "story", title: "Story Writing", prompt: "Write a short sci-fi story about a robot who discovers coffee.", description: "Generate creative fictional stories." },
  { id: "persona", title: "Persona / Roleplay", prompt: "Act like a pirate captain giving orders to his crew.", description: "Adopt a specific persona or character." },
  { id: "brainstorm", title: "Brainstorming", prompt: "Give me 5 unique ideas for a hackathon project using AI.", description: "Generate creative ideas on a topic." },
  { id: "poetry", title: "Poetry", prompt: "Write a haiku about programming late at night.", description: "Compose poems in various styles." },
  { id: "json", title: "JSON Generation", prompt: "Generate a JSON array of 3 users with id, name, and email.", description: "Output structured data formats." },
];

function CapabilityCard({ cap, fileContext }: { cap: typeof capabilities[0]; fileContext: string }) {
  const [prompt, setPrompt] = useState(cap.prompt);
  const { generateStream, streamState, abort } = useOllama();
  const { addSession } = useStore();

  const handleRun = async () => {
    if (streamState.isStreaming) return;
    const fullPrompt = fileContext ? `${fileContext}${prompt}` : prompt;
    const response = await generateStream([{ role: "user", content: fullPrompt }]);
    if (response) {
      addSession({
        id: Date.now().toString(),
        title: cap.title,
        timestamp: Date.now(),
        capability: cap.id,
        messages: [
          { role: "user", content: prompt },
          { role: "assistant", content: response }
        ]
      });
    }
  };

  return (
    <Card className="flex flex-col h-[400px] border border-border overflow-hidden transition-all hover:border-primary/30">
      <CardHeader className="bg-muted/30 pb-4 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            {cap.title}
          </CardTitle>
          <Button
            size="sm"
            variant={streamState.isStreaming ? "destructive" : "default"}
            onClick={streamState.isStreaming ? abort : handleRun}
            disabled={!prompt.trim() && !streamState.isStreaming}
          >
            {streamState.isStreaming ? (
              <><StopCircle className="w-4 h-4 mr-2" /> Stop</>
            ) : (
              <><Play className="w-4 h-4 mr-2" /> Run</>
            )}
          </Button>
        </div>
        <CardDescription>{cap.description}</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <div className="p-4 border-b bg-background">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[80px] resize-none border-0 focus-visible:ring-0 p-0 shadow-none"
            placeholder="Enter your prompt..."
          />
        </div>
        <ScrollArea className="flex-1 bg-muted/10 p-4">
          {streamState.text ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap">{streamState.text}</div>
              {streamState.isStreaming && (
                <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
              )}
            </div>
          ) : streamState.error ? (
            <div className="text-destructive text-sm">{streamState.error}</div>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground/50 italic text-sm">
              Output will appear here...
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

export default function Explore() {
  const { files, attachFiles, removeFile, clearFiles, getContext, processing, error } = useFiles();

  return (
    <PageTransition>
      <div className="p-8 h-full flex flex-col">
        <div className="mb-4">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Capability Explorer</h1>
          <p className="text-muted-foreground mb-4">Test specific skills and see how Gemma responds. Edit the prompts to try your own variations.</p>

          <FileUpload
            files={files}
            onAttach={attachFiles}
            onRemove={removeFile}
            onClear={clearFiles}
            processing={processing}
            error={error}
            label="Attach File Context"
          />
          {files.length > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              Attached file context will be prepended to every capability run below.
            </p>
          )}
        </div>

        <ScrollArea className="flex-1 -mx-8 px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-8">
            {capabilities.map((cap) => (
              <CapabilityCard key={cap.id} cap={cap} fileContext={getContext()} />
            ))}
          </div>
        </ScrollArea>
      </div>
    </PageTransition>
  );
}
