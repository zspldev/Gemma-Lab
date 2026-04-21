import { PageTransition } from "@/components/page-transition";
import { useState } from "react";
import { useOllama } from "@/hooks/use-ollama";
import { useStore } from "@/lib/store";
import { useFiles } from "@/hooks/use-files";
import { FileUpload } from "@/components/file-upload";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Play, StopCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

function CompareColumn({
  prompt,
  fileContext,
  title,
  settings,
  onChangeSettings,
}: {
  prompt: string;
  fileContext: string;
  title: string;
  settings: { temperature: number; systemPrompt: string };
  onChangeSettings: (settings: { temperature: number; systemPrompt: string }) => void;
}) {
  const { generateStream, streamState, abort } = useOllama();

  const handleRun = async () => {
    const fullPrompt = fileContext ? `${fileContext}${prompt}` : prompt;
    await generateStream([{ role: "user", content: fullPrompt }], settings);
  };

  return (
    <Card className="flex flex-col h-full border-border">
      <CardHeader className="pb-4 border-b bg-muted/30">
        <div className="flex items-center justify-between mb-4">
          <CardTitle className="text-lg">{title}</CardTitle>
          <Button
            size="sm"
            variant={streamState.isStreaming ? "destructive" : "secondary"}
            onClick={streamState.isStreaming ? abort : handleRun}
            disabled={!prompt.trim() && !streamState.isStreaming}
          >
            {streamState.isStreaming ? <StopCircle className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Temperature</Label>
              <span className="text-xs font-mono">{settings.temperature.toFixed(1)}</span>
            </div>
            <Slider
              value={[settings.temperature]}
              min={0}
              max={2}
              step={0.1}
              onValueChange={([v]) => onChangeSettings({ ...settings, temperature: v })}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">System Prompt</Label>
            <Textarea
              value={settings.systemPrompt}
              onChange={(e) => onChangeSettings({ ...settings, systemPrompt: e.target.value })}
              className="min-h-[60px] text-xs resize-none"
              placeholder="System prompt..."
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 overflow-hidden bg-background">
        <ScrollArea className="h-full p-4">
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
              Waiting to run...
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

export default function Compare() {
  const { settings: globalSettings } = useStore();
  const { files, attachFiles, removeFile, clearFiles, getContext, processing, error } = useFiles();
  const [prompt, setPrompt] = useState("Write a short story about a brave toaster.");

  const [settingsA, setSettingsA] = useState({
    temperature: 0.1,
    systemPrompt: globalSettings.systemPrompt,
  });

  const [settingsB, setSettingsB] = useState({
    temperature: 1.5,
    systemPrompt: globalSettings.systemPrompt,
  });

  return (
    <PageTransition>
      <div className="p-8 h-full flex flex-col max-w-7xl mx-auto w-full">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Prompt Comparator</h1>
          <p className="text-muted-foreground">
            Run the same prompt with different temperatures or system prompts to see how it affects the output.
          </p>
        </div>

        <Card className="mb-4 border-primary/20">
          <CardContent className="p-4 space-y-4">
            <div>
              <Label className="mb-2 block font-semibold text-primary">Shared Prompt</Label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="min-h-[80px] resize-y text-lg"
                placeholder="Enter a prompt to run in both environments..."
              />
            </div>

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
              <p className="text-xs text-muted-foreground">
                File context will be prepended to the prompt in both environments.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-0">
          <CompareColumn
            title="Environment A (Low Temp)"
            prompt={prompt}
            fileContext={getContext()}
            settings={settingsA}
            onChangeSettings={setSettingsA}
          />
          <CompareColumn
            title="Environment B (High Temp)"
            prompt={prompt}
            fileContext={getContext()}
            settings={settingsB}
            onChangeSettings={setSettingsB}
          />
        </div>
      </div>
    </PageTransition>
  );
}
