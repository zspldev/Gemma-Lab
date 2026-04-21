import React, { createContext, useContext, useEffect, useState } from "react";

type Settings = {
  baseUrl: string;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
};

const defaultSettings: Settings = {
  baseUrl: "http://localhost:11434",
  model: "gemma:2b",
  temperature: 0.7,
  maxTokens: 2048,
  systemPrompt: "You are a helpful AI assistant.",
};

type Session = {
  id: string;
  title: string;
  timestamp: number;
  messages: { role: string; content: string }[];
  capability: string;
};

interface StoreContextType {
  settings: Settings;
  updateSettings: (newSettings: Partial<Settings>) => void;
  sessions: Session[];
  addSession: (session: Session) => void;
  updateSession: (id: string, session: Partial<Session>) => void;
  deleteSession: (id: string) => void;
  clearSessions: () => void;
  isConnected: boolean;
  checkConnection: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load from local storage
  useEffect(() => {
    try {
      const storedSettings = localStorage.getItem("gemma-settings");
      if (storedSettings) {
        setSettings({ ...defaultSettings, ...JSON.parse(storedSettings) });
      }
      
      const storedSessions = localStorage.getItem("gemma-sessions");
      if (storedSessions) {
        setSessions(JSON.parse(storedSessions));
      }
    } catch (e) {
      console.error("Failed to load store from localStorage", e);
    }
    setIsInitialized(true);
  }, []);

  // Save settings to local storage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("gemma-settings", JSON.stringify(settings));
    }
  }, [settings, isInitialized]);

  // Save sessions to local storage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("gemma-sessions", JSON.stringify(sessions));
    }
  }, [sessions, isInitialized]);

  const updateSettings = (newSettings: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const addSession = (session: Session) => {
    setSessions((prev) => [session, ...prev]);
  };

  const updateSession = (id: string, sessionUpdate: Partial<Session>) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...sessionUpdate } : s))
    );
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const clearSessions = () => {
    setSessions([]);
  };

  const checkConnection = async () => {
    try {
      const res = await fetch(`${settings.baseUrl}/api/tags`);
      setIsConnected(res.ok);
    } catch (e) {
      setIsConnected(false);
    }
  };

  // Check connection periodically
  useEffect(() => {
    if (!isInitialized) return;
    
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, [settings.baseUrl, isInitialized]);

  if (!isInitialized) return null;

  return (
    <StoreContext.Provider
      value={{
        settings,
        updateSettings,
        sessions,
        addSession,
        updateSession,
        deleteSession,
        clearSessions,
        isConnected,
        checkConnection,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
