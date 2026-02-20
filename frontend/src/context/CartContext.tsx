import React, { createContext, useContext, useReducer, ReactNode, useCallback } from 'react'
import { CartItem } from '../types'
import { supabase } from '../lib/supabase'

interface CartState {
  items: CartItem[]
  total: number
  activeImageId?: string
  activeImageName?: string
  processingImageId?: string
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: CartItem }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'UPDATE_ITEM'; payload: { id: string; updates: Partial<Pick<CartItem, 'name' | 'price' | 'link'>> } }
  | { type: 'CLEAR_CART' }
  | { type: 'SET_ACTIVE_IMAGE'; payload: { id: string; name: string } }
  | { type: 'CLEAR_ACTIVE_IMAGE' }
  | { type: 'LOAD_ITEMS'; payload: CartItem[] }
  | { type: 'SET_PROCESSING'; payload: string | undefined }

interface CartContextType {
  state: CartState
  dispatch: React.Dispatch<CartAction>
  addItem: (item: Omit<CartItem, 'quantity'>) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  updateItem: (id: string, updates: Partial<Pick<CartItem, 'name' | 'price' | 'link'>>) => void
  clearCart: () => void
  setActiveImage: (imageId: string, imageName: string) => void
  clearActiveImage: () => void
  getItemsForImage: (imageId: string) => CartItem[]
  getItemsForActiveImage: () => CartItem[]
  loadCartItems: (workspaceId: string) => Promise<void>
  setProcessing: (imageId: string | undefined) => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existingItem = state.items.find(item => item.id === action.payload.id)
      if (existingItem) {
        const updatedItems = state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
        return {
          ...state,
          items: updatedItems,
          total: updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        }
      } else {
        const newItems = [...state.items, { ...action.payload, quantity: 1 }]
        return {
          ...state,
          items: newItems,
          total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        }
      }
    }
    case 'REMOVE_ITEM': {
      const newItems = state.items.filter(item => item.id !== action.payload)
      return {
        ...state,
        items: newItems,
        total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      }
    }
    case 'UPDATE_QUANTITY': {
      const newItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      )
      return {
        ...state,
        items: newItems,
        total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      }
    }
    case 'UPDATE_ITEM': {
      const newItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, ...action.payload.updates }
          : item
      )
      return {
        ...state,
        items: newItems,
        total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      }
    }
    case 'CLEAR_CART':
      return { items: [], total: 0, activeImageId: state.activeImageId, activeImageName: state.activeImageName, processingImageId: state.processingImageId }
    case 'SET_ACTIVE_IMAGE':
      return { ...state, activeImageId: action.payload.id, activeImageName: action.payload.name }
    case 'CLEAR_ACTIVE_IMAGE':
      return { ...state, activeImageId: undefined, activeImageName: undefined }
    case 'LOAD_ITEMS': {
      const items = action.payload
      return {
        ...state,
        items,
        total: items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      }
    }
    case 'SET_PROCESSING':
      return { ...state, processingImageId: action.payload }
    default:
      return state
  }
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, { items: [], total: 0, activeImageId: undefined, activeImageName: undefined, processingImageId: undefined })

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>) => {
    // Add to local state for immediate UI feedback
    // Database persistence is handled by the backend or separately
    dispatch({ type: 'ADD_ITEM', payload: { ...item, quantity: 1 } })
  }, [])

  const removeItem = useCallback(async (id: string) => {
    // Remove from local state immediately
    dispatch({ type: 'REMOVE_ITEM', payload: id })

    // Delete from backend
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"
      const response = await fetch(`${API_URL}/api/products/cart/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        console.error('Failed to delete cart item from backend')
      }
    } catch (error) {
      console.error('Error deleting cart item:', error)
    }
  }, [])

  const updateQuantity = useCallback(async (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id)
    } else {
      // Update local state immediately
      dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } })

      // Update backend
      try {
        const API_URL = import.meta.env.API_URL || "http://localhost:8000"
        const response = await fetch(`${API_URL}/api/products/cart/${id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ quantity }),
        })

        if (!response.ok) {
          console.error('Failed to update cart item quantity on backend')
        }
      } catch (error) {
        console.error('Error updating cart item quantity:', error)
      }
    }
  }, [removeItem])

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' })
  }, [])

  const setActiveImage = useCallback((imageId: string, imageName: string) => {
    dispatch({ type: 'SET_ACTIVE_IMAGE', payload: { id: imageId, name: imageName } })
  }, [])

  const clearActiveImage = useCallback(() => {
    dispatch({ type: 'CLEAR_ACTIVE_IMAGE' })
  }, [])

  const getItemsForImage = useCallback((imageId: string) => {
    return state.items.filter(item => item.imageId === imageId)
  }, [state.items])

  const getItemsForActiveImage = useCallback(() => {
    if (!state.activeImageId) return []
    return state.items.filter(item => item.imageId === state.activeImageId);
  }, [state.activeImageId, state.items])

  const loadCartItems = useCallback(async (workspaceId: string) => {
    try {
      const { data, error } = await supabase
        .from('cart_items')
        .select('*, products(*)')
        .eq('workspace_id', workspaceId)

      if (error) {
        console.error('Failed to load cart items:', error)
        return
      }

      // Convert database format to CartItem format
      const cartItems: CartItem[] = data.map(item => ({
        id: item.id,
        name: item.products?.name || '',
        price: item.products?.price || 0,
        image: item.products?.image_url || '',
        quantity: item.quantity,
        imageId: item.workspace_image_id,
        link: item.products?.source_url || undefined
      }))

      dispatch({ type: 'LOAD_ITEMS', payload: cartItems })
    } catch (error) {
      console.error('Error loading cart items:', error)
    }
  }, [])

  const updateItem = useCallback(async (id: string, updates: Partial<Pick<CartItem, 'name' | 'price' | 'link'>>) => {
    // Update local state immediately for responsive UI
    dispatch({ type: 'UPDATE_ITEM', payload: { id, updates } })

    // Update backend if item has been persisted
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"
      const response = await fetch(`${API_URL}/api/products/cart/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        console.error('Failed to update cart item on backend')
      }
    } catch (error) {
      console.error('Error updating cart item:', error)
    }
  }, [])

  const setProcessing = useCallback((imageId: string | undefined) => {
    dispatch({ type: 'SET_PROCESSING', payload: imageId })
  }, [])

  return (
    <CartContext.Provider value={{
      state,
      dispatch,
      addItem,
      removeItem,
      updateQuantity,
      updateItem,
      clearCart,
      setActiveImage,
      clearActiveImage,
      getItemsForImage,
      getItemsForActiveImage,
      loadCartItems,
      setProcessing
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = (): CartContextType => {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}