import { createContext, useContext, useState, type ReactNode } from 'react';

interface SessionContextType {
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
  filename: string | null;
  setFilename: (name: string | null) => void;
  participantCount: number;
  setParticipantCount: (n: number) => void;
  messageCount: number;
  setMessageCount: (n: number) => void;
}

const SessionContext = createContext<SessionContextType | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessionId, setSessionId] = useState<string | null>(
    () => localStorage.getItem('chatroast_session_id')
  );
  const [filename, setFilename] = useState<string | null>(
    () => localStorage.getItem('chatroast_filename')
  );
  const [participantCount, setParticipantCount] = useState<number>(0);
  const [messageCount, setMessageCount] = useState<number>(0);

  const setSessionIdPersisted = (id: string | null) => {
    setSessionId(id);
    if (id) localStorage.setItem('chatroast_session_id', id);
    else localStorage.removeItem('chatroast_session_id');
  };

  const setFilenamePersisted = (name: string | null) => {
    setFilename(name);
    if (name) localStorage.setItem('chatroast_filename', name);
    else localStorage.removeItem('chatroast_filename');
  };

  return (
    <SessionContext.Provider
      value={{
        sessionId,
        setSessionId: setSessionIdPersisted,
        filename,
        setFilename: setFilenamePersisted,
        participantCount,
        setParticipantCount,
        messageCount,
        setMessageCount,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
