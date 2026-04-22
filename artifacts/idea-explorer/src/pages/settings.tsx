import { PageTransition } from "@/components/page-transition";
import { useStore } from "@/lib/store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RefreshCw, Trash2, Save, HardDrive } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function Settings() {
  const { settings, updateSettings, clearSessions, isConnected, checkConnection } = useStore();
  
  // Local state for immediate typing before applying to store
  const [localSettings, setLocalSettings] = useState(settings);

  const handleSave = () => {
    updateSettings(localSettings);
    toast.success("Settings saved successfully");
  };

  const handleCheckConnection = async () => {
    try {
      const res = await fetch(`${localSettings.baseUrl}/api/tags`);
      if (res.ok) {
        toast.success("Connected to Ollama successfully");
      } else {
        toast.error(`Ollama responded with status ${res.status}`);
      }
    } catch {
      toast.error("Could not reach Ollama. Make sure it is running and the URL is correct.");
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
                    onChange={(e) => setLocalSettings({...localSettings, baseUrl: e.target.value})}
                  />
                  <Button variant="secondary" onClick={handleCheckConnection}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Test
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="model">Model Name</Label>
                <Input 
                  id="model" 
                  value={localSettings.model}
                  onChange={(e) => setLocalSettings({...localSettings, model: e.target.value})}
                  placeholder="e.g., gemma:2b or gemma:7b"
                />
                <p className="text-xs text-muted-foreground">Must be a model you have pulled via `ollama run &lt;model&gt;`.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Default Generation Parameters</CardTitle>
              <CardDescription>These apply globally across the lab unless overridden.</CardDescription>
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
                  onValueChange={([val]) => setLocalSettings({...localSettings, temperature: val})}
                />
                <p className="text-xs text-muted-foreground">Higher values make output more creative and random. Lower values make it more focused and deterministic.</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input 
                  id="maxTokens" 
                  type="number"
                  value={localSettings.maxTokens}
                  onChange={(e) => setLocalSettings({...localSettings, maxTokens: parseInt(e.target.value) || 2048})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="systemPrompt">Default System Prompt</Label>
                <Textarea 
                  id="systemPrompt" 
                  className="min-h-[100px]"
                  value={localSettings.systemPrompt}
                  onChange={(e) => setLocalSettings({...localSettings, systemPrompt: e.target.value})}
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
