import React, { createContext, useContext, useState, ReactNode } from 'react';

interface SocietyContextType {
  selectedSocietyId: string;
  setSelectedSocietyId: (id: string) => void;
  societies: Array<{ id: string; name: string }>;

  setSocieties: (societies: Array<{ id: string; name: string }>) => void;
}

const SocietyContext = createContext<SocietyContextType | undefined>(undefined);

export const useSociety = () => {
  const context = useContext(SocietyContext);
  if (context === undefined) {
    throw new Error('useSociety must be used within a SocietyProvider');
  }
  return context;
};

interface SocietyProviderProps {
  children: ReactNode;
}

export const SocietyProvider: React.FC<SocietyProviderProps> = ({ children }) => {
  const [selectedSocietyId, setSelectedSocietyId] = useState<string>('');
  const [societies, setSocieties] = useState<Array<{ id: string; name: string }>>([]);

  return (
    <SocietyContext.Provider value={{ selectedSocietyId, setSelectedSocietyId, societies, setSocieties }}>
      {children}
    </SocietyContext.Provider>
  );
};
