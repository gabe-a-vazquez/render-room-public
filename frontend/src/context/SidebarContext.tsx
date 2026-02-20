import React, { createContext, useContext, useState, ReactNode } from 'react';

type TabType = "cart" | "shopping";

interface SidebarContextType {
  sidebarWidth: number;
  setSidebarWidth: (width: number) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export const useSidebar = (): SidebarContextType => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

interface SidebarProviderProps {
  children: ReactNode;
}

export const SidebarProvider: React.FC<SidebarProviderProps> = ({ children }) => {
  const [sidebarWidth, setSidebarWidth] = useState(380); // 380px default
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("cart");

  return (
    <SidebarContext.Provider value={{ sidebarWidth, setSidebarWidth, isCollapsed, setIsCollapsed, activeTab, setActiveTab }}>
      {children}
    </SidebarContext.Provider>
  );
};