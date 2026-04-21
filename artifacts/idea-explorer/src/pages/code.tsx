import { PageTransition } from "@/components/page-transition";
import { useState, useEffect } from "react";
import { useOllama } from "@/hooks/use-ollama";
import { useStore } from "@/lib/store";
import { useFiles } from "@/hooks/use-files";
import { FileUpload } from "@/components/file-upload";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Play, Code2, Bug, Zap, ArrowRightLeft, Copy, Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

const LANGUAGES = [
  "Python", "JavaScript", "TypeScript", "Rust", "Go", "Java", "C++", "HTML/CSS"
];

const ACTIONS = [
  { id: "generate", label: "Generate", icon: Play, prompt: "Write code for: " },
  { id: "explain", label: "Explain", icon: Code2, prompt: "Explain this code:\n\n" },
  { id: "debug", label: "Debug", icon: Bug, prompt: "Find and fix bugs in this code:\n\n" },
  { id: "convert", label: "Convert", icon: ArrowRightLeft, prompt: "Convert this code to another language:\n\n" },
  { id: "optimize", label: "Optimize", icon: Zap, prompt: "Optimize this code for performance and readability:\n\n" }
];

export default function CodeStudio() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("Python");
  const [action, setAction] = useState(ACTIONS[0]);
  const [copied, setCopied] = useState(false);

  const { generateStream, streamState, abort } = useOllama();
  const { addSession } = useStore();
  const { files, attachFiles, removeFile, clearFiles, getContext, processing, error } = useFiles();

  useEffect(() => {
    const codeFiles = files.filter((f) => f.category === 'code' || f.category === 'text' || f.category === 'data');
    if (codeFiles.length === 1 && !code.trim()) {
      setCode(codeFiles[0].content);
    }
  }, [files]);

  const handleRun = async () => {
    if (!code.trim() || streamState.isStreaming) return;

    const fileContext = getContext();
    let finalPrompt = '';

    if (action.id === "generate") {
      finalPrompt = `Write ${language} code for: ${code}`;
    } else if (action.id === "convert") {
      finalPrompt = `Convert this code to ${language}:\n\n${code}`;
    } else {
      finalPrompt = action.prompt + code;
    }

    if (fileContext) {
      finalPrompt = `${fileContext}${finalPrompt}`;
    }

    const systemPrompt = `You are an expert ${language} developer. Always provide clean, efficient, and well-commented code. Format code blocks properly using markdown.`;

    const response = await generateStream(
      [{ role: "user", content: finalPrompt }],
      { systemPrompt, temperature: 0.2 }
    );

    if (response) {
      addSession({
        id: Date.now().toString(),
        title: `${action.label} Code`,
        timestamp: Date.now(),
        capability: "code",
        messages: [
          { role: "user", content: finalPrompt },
          { role: "assistant", content: response }
        ]
      });
    }
  };

  const copyToClipboard = () => {
    if (streamState.text) {
      navigator.clipboard.writeText(streamState.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <PageTransition>
      <div className="p-8 h-full flex flex-col max-w-6xl mx-auto w-full">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Code Studio</h1>
            <p className="text-muted-foreground">Generate, explain, debug, and translate code using Gemma.</p>
          </div>
        </div>

        <div className="mb-4">
          <FileUpload
            files={files}
            onAttach={attachFiles}
            onRemove={removeFile}
            onClear={clearFiles}
            processing={processing}
            error={error}
            label="Load Code File"
          />
          {files.some(f => f.category === 'code' || f.category === 'text') && !code.trim() && (
            <p className="text-xs text-muted-foreground mt-2">
              Code files will be loaded into the editor automatically.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
          {/* Input Area */}
          <Card className="flex flex-col border-border overflow-hidden shadow-sm">
            <div className="p-4 border-b bg-muted/30 flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Select value={action.id} onValueChange={(val) => setAction(ACTIONS.find(a => a.id === val) || ACTIONS[0])}>
                  <SelectTrigger className="w-[140px] bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIONS.map(a => (
                      <SelectItem key={a.id} value={a.id}>
                        <div className="flex items-center gap-2">
                          <a.icon className="w-4 h-4" />
                          {a.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {(action.id === "generate" || action.id === "convert") && (
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map(lang => (
                        <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <Button
                onClick={streamState.isStreaming ? abort : handleRun}
                disabled={!code.trim() && !streamState.isStreaming}
                variant={streamState.isStreaming ? "destructive" : "default"}
              >
                {streamState.isStreaming ? "Stop" : "Run Action"}
              </Button>
            </div>

            <div className="flex-1 bg-zinc-950 p-4 relative font-mono text-sm">
              <Textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={action.id === "generate" ? "Describe the code you want to generate..." : "Paste your code here, or attach a file above..."}
                className="w-full h-full resize-none border-0 bg-transparent text-zinc-100 focus-visible:ring-0 p-0 shadow-none selection:bg-zinc-800"
                spellCheck={false}
              />
            </div>
          </Card>

          {/* Output Area */}
          <Card className="flex flex-col border-border overflow-hidden shadow-sm relative group">
            <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Code2 className="w-4 h-4 text-primary" />
                Output
              </h3>

              {streamState.text && (
                <Button variant="ghost" size="sm" onClick={copyToClipboard} className="h-8">
                  {copied ? <Check className="w-4 h-4 mr-2 text-green-500" /> : <Copy className="w-4 h-4 mr-2" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
            </div>

            <ScrollArea className="flex-1 bg-zinc-950 p-4 font-mono text-sm text-zinc-100">
              {streamState.text ? (
                <div>
                  <div className="whitespace-pre-wrap">{streamState.text}</div>
                  {streamState.isStreaming && (
                    <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse" />
                  )}
                </div>
              ) : streamState.error ? (
                <div className="text-red-400">{streamState.error}</div>
              ) : (
                <div className="h-full flex items-center justify-center text-zinc-700 italic">
                  Results will appear here...
                </div>
              )}
            </ScrollArea>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
