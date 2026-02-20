import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ShoppingProduct } from '../services/serpApiService';

interface ShoppingPanelContextType {
  isOpen: boolean;
  shoppingResults: ShoppingProduct[];
  searchQuery: string;
  isLoading: boolean;
  selectedProduct: ShoppingProduct | null;
  openPanel: () => void;
  closePanel: () => void;
  setShoppingResults: (results: ShoppingProduct[]) => void;
  setSearchQuery: (query: string) => void;
  setIsLoading: (loading: boolean) => void;
  selectProduct: (product: ShoppingProduct) => void;
  clearSelectedProduct: () => void;
}

const ShoppingPanelContext = createContext<ShoppingPanelContextType | undefined>(undefined);

export const useShoppingPanel = (): ShoppingPanelContextType => {
  const context = useContext(ShoppingPanelContext);
  if (!context) {
    throw new Error('useShoppingPanel must be used within a ShoppingPanelProvider');
  }
  return context;
};

interface ShoppingPanelProviderProps {
  children: ReactNode;
}

export const ShoppingPanelProvider: React.FC<ShoppingPanelProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [shoppingResults, setShoppingResults] = useState<ShoppingProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ShoppingProduct | null>(null);

  const openPanel = () => setIsOpen(true);
  const closePanel = () => setIsOpen(false);

  const selectProduct = (product: ShoppingProduct) => {
    setSelectedProduct(product);
  };

  const clearSelectedProduct = () => {
    setSelectedProduct(null);
  };

  return (
    <ShoppingPanelContext.Provider
      value={{
        isOpen,
        shoppingResults,
        searchQuery,
        isLoading,
        selectedProduct,
        openPanel,
        closePanel,
        setShoppingResults,
        setSearchQuery,
        setIsLoading,
        selectProduct,
        clearSelectedProduct,
      }}
    >
      {children}
    </ShoppingPanelContext.Provider>
  );
};
