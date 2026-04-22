import { PageTransition } from "@/components/page-transition";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RefreshCw, Trash2, Save, HardDrive, AlertTriangle, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const isNonLocalOrigin = typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(window.location.hostname);

function CopyableCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 bg-black/40 rounded px-3 py-2 font-mono text-xs text-emerald-400 border border-white/10">
      <span className="flex-1 select-all">{code}</span>
      <button
        onClick={() => {
          navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export default function Settings() {
  const { settings, updateSettings, clearSessions } = useStore();
  const [localSettings, setLocalSettings] = useState(settings);
  const [testing, setTesting] = useState(false);

  const handleSave = () => {
    updateSettings(localSettings);
    toast.success("Settings saved");
  };

  const handleCheckConnection = async () => {
    setTesting(true);
    try {
      const res = await fetch(`${localSettings.baseUrl}/api/tags`);
      if (res.ok) {
        toast.success("Connected to Ollama successfully");
      } else {
        toast.error(`Ollama responded with status ${res.status}`);
      }
    } catch {
      if (isNonLocalOrigin) {
        toast.error("CORS blocked. Ollama needs OLLAMA_ORIGINS=* — see the setup notice above.");
      } else {
        toast.error("Could not reach Ollama. Is it running on the right port?");
      }
    } finally {
      setTesting(false);
    }
  };

  const handleClearHistory = () => {
    if (confirm("Are you sure you want to clear all session history?")) {
      clearSessions();
      toast.success("History cleared");
    }
  };

  return (
    <PageTransition>
      <div className="p-8 max-w-3xl mx-auto w-full">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Settings</h1>
            <p className="text-muted-foreground">Configure your local Gemma connection and defaults.</p>
          </div>
          <Button onClick={handleSave} className="gap-2">
            <Save className="w-4 h-4" />
            Save Changes
          </Button>
        </div>

        <div className="space-y-6">

          {/* CORS warning — only shown when accessed from a non-local URL */}
          {isNonLocalOrigin && (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-amber-400 text-base">
                  <AlertTriangle className="w-4 h-4" />
                  One-time setup required
                </CardTitle>
                <CardDescription className="text-amber-300/70">
                  This app is served from a remote URL, so the browser enforces CORS. Ollama blocks
                  cross-origin requests by default. You need to allow all origins once, then restart Ollama.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Option A — run from Terminal each time:</p>
                <CopyableCode code="OLLAMA_ORIGINS='*' ollama serve" />

                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mt-2">Option B — set it permanently (Mac):</p>
                <CopyableCode code='launchctl setenv OLLAMA_ORIGINS "*"' />
                <p className="text-xs text-muted-foreground">Then quit and relaunch Ollama from the menu bar.</p>

                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mt-2">Option C — install the app as a PWA and open it from localhost</p>
                <p className="text-xs text-muted-foreground">
                  Once installed as a PWA on your Mac, open <span className="font-mono bg-black/30 px-1 rounded">http://localhost:25325</span> directly in your browser — no CORS issue.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-primary" />
                Ollama Connection
              </CardTitle>
              <CardDescription>Configure where to find your local Ollama instance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="baseUrl">Base URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="baseUrl"
                    value={localSettings.baseUrl}
                    onChange={(e) => setLocalSettings({ ...localSettings, baseUrl: e.target.value })}
                  />
                  <Button variant="secondary" onClick={handleCheckConnection} disabled={testing}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${testing ? "animate-spin" : ""}`} />
                    {testing ? "Testing..." : "Test"}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="model">Model Name</Label>
                <Input
                  id="model"
                  value={localSettings.model}
                  onChange={(e) => setLocalSettings({ ...localSettings, model: e.target.value })}
                  placeholder="e.g., gemma:2b or gemma3:1b"
                />
                <p className="text-xs text-muted-foreground">Must be a model you have pulled via <code className="bg-muted px-1 rounded">ollama pull &lt;model&gt;</code>.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Default Generation Parameters</CardTitle>
              <CardDescription>These apply globally across the lab unless overridden per-section.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Temperature</Label>
                  <span className="font-mono bg-muted px-2 py-1 rounded text-sm">{localSettings.temperature.toFixed(2)}</span>
                </div>
                <Slider
                  value={[localSettings.temperature]}
                  min={0}
                  max={2}
                  step={0.1}
                  onValueChange={([val]) => setLocalSettings({ ...localSettings, temperature: val })}
                />
                <p className="text-xs text-muted-foreground">Higher = more creative and random. Lower = more focused and deterministic.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  value={localSettings.maxTokens}
                  onChange={(e) => setLocalSettings({ ...localSettings, maxTokens: parseInt(e.target.value) || 2048 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="systemPrompt">Default System Prompt</Label>
                <Textarea
                  id="systemPrompt"
                  className="min-h-[100px]"
                  value={localSettings.systemPrompt}
                  onChange={(e) => setLocalSettings({ ...localSettings, systemPrompt: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 bg-destructive/10 rounded-lg border border-destructive/20">
                <div>
                  <h4 className="font-semibold text-destructive">Clear History</h4>
                  <p className="text-sm text-destructive/80">Delete all saved sessions and prompt history.</p>
                </div>
                <Button variant="destructive" onClick={handleClearHistory}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear Data
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </PageTransition>
  );
}
