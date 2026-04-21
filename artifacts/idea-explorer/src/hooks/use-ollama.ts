import { useState, useCallback } from 'react';
import { useStore } from '../lib/store';

export type Message = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type StreamState = {
  text: string;
  isStreaming: boolean;
  error: string | null;
};

export function useOllama() {
  const { settings } = useStore();
  const [streamState, setStreamState] = useState<StreamState>({
    text: '',
    isStreaming: false,
    error: null,
  });

  const generateStream = useCallback(async (
    messages: Message[],
    options?: {
      temperature?: number;
      systemPrompt?: string;
    }
  ) => {
    setStreamState({ text: '', isStreaming: true, error: null });
    
    const apiMessages = [...messages];
    const sysPrompt = options?.systemPrompt || settings.systemPrompt;
    
    if (sysPrompt && apiMessages[0]?.role !== 'system') {
      apiMessages.unshift({ role: 'system', content: sysPrompt });
    }

    try {
      const response = await fetch(`${settings.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settings.model,
          messages: apiMessages,
          stream: true,
          options: {
            temperature: options?.temperature ?? settings.temperature,
            num_predict: settings.maxTokens,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let fullText = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((l) => l.trim().length > 0);

        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (data.message?.content) {
              fullText += data.message.content;
              setStreamState({ text: fullText, isStreaming: true, error: null });
            }
          } catch (e) {
            console.error('Failed to parse chunk', line);
          }
        }
      }
      
      setStreamState({ text: fullText, isStreaming: false, error: null });
      return fullText;
      
    } catch (err: any) {
      setStreamState((prev) => ({ 
        ...prev, 
        isStreaming: false, 
        error: err.message || 'Failed to connect to Ollama' 
      }));
      return null;
    }
  }, [settings]);

  const abort = useCallback(() => {
    // Basic abort implementation - would ideally use AbortController
    setStreamState(prev => ({ ...prev, isStreaming: false }));
  }, []);

  return {
    streamState,
    generateStream,
    abort
  };
}
