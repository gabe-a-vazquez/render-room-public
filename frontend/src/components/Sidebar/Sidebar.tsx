import React, { useState, useRef, useEffect } from "react";
import { useCart } from "../../context/CartContext";
import { useSidebar } from "../../context/SidebarContext";
import { useShoppingPanel } from "../../context/ShoppingPanelContext";
import { useAuth } from "../../hooks/useAuth";
import { searchGoogleShopping } from "../../services/serpApiService";
import ConfirmationModal from "../ConfirmationModal/ConfirmationModal";

type TabType = "cart" | "shopping";

const Sidebar: React.FC = () => {
  const { state, getItemsForActiveImage, updateItem, updateQuantity, removeItem } =
    useCart();
  const { shoppingResults, searchQuery, isLoading, selectProduct, setShoppingResults, setSearchQuery, setIsLoading: setShoppingLoading } = useShoppingPanel();
  const { sidebarWidth, setSidebarWidth, isCollapsed, setIsCollapsed, activeTab, setActiveTab } = useSidebar();
  const { isAuthenticated } = useAuth();
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editLink, setEditLink] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [menuOpenItem, setMenuOpenItem] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [expandedProductIndex, setExpandedProductIndex] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const activeImageItems = getItemsForActiveImage();
  const displayItems = state.activeImageId ? activeImageItems : [];
  const displayTotal = state.activeImageId
    ? activeImageItems.reduce(
        (sum, item) => sum + (item.price ?? 0) * item.quantity,
        0
      )
    : 0;
  const isActiveImageProcessing = state.processingImageId === state.activeImageId;
  const hasItemsOrProcessing = displayItems.length > 0 || isActiveImageProcessing;
  const sidebarRef = useRef<HTMLElement>(null);
  const [expandedWidth] = useState(380); // Store the expanded width
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Auto-switch to shopping tab when shopping results are available
  useEffect(() => {
    if (shoppingResults.length > 0 || isLoading) {
      setActiveTab("shopping");
    }
  }, [shoppingResults, isLoading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;

    const query = searchInput.trim();
    setShoppingLoading(true);
    setSearchQuery(query);

    try {
      const result = await searchGoogleShopping(query, {
        maxResults: 20,
      });

      if (result.success && result.products.length > 0) {
        setShoppingResults(result.products);
      } else {
        setShoppingResults([]);
      }
    } catch (error) {
      console.error("Shopping search error:", error);
      setShoppingResults([]);
    } finally {
      setShoppingLoading(false);
    }
  };

  const startEditing = (item: (typeof displayItems)[0]) => {
    setEditingItem(item.id);
    setEditName(item.name);
    setEditPrice(item.price.toString());
    setEditLink(item.link || "");
    setEditQuantity(item.quantity.toString());
    setMenuOpenItem(null); // Close menu when editing starts
  };

  const cancelEditing = () => {
    setEditingItem(null);
    setEditName("");
    setEditPrice("");
    setEditLink("");
    setEditQuantity("");
  };

  const toggleMenu = (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpenItem(menuOpenItem === itemId ? null : itemId);
  };

  const handleDelete = (itemId: string) => {
    setItemToDelete(itemId);
    setDeleteConfirmOpen(true);
    setMenuOpenItem(null);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      removeItem(itemToDelete);
      setDeleteConfirmOpen(false);
      setItemToDelete(null);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmOpen(false);
    setItemToDelete(null);
  };

  const saveEditing = (itemId: string) => {
    const price = parseFloat(editPrice);
    const quantity = parseInt(editQuantity);
    if (
      editName.trim() &&
      !isNaN(price) &&
      price >= 0 &&
      !isNaN(quantity) &&
      quantity > 0
    ) {
      updateItem(itemId, {
        name: editName.trim(),
        price,
        link: editLink.trim() || undefined,
      });
      updateQuantity(itemId, quantity);
      cancelEditing();
    }
  };

  // Update context width when sidebar collapses/expands
  useEffect(() => {
    setIsTransitioning(true);
    if (isCollapsed) {
      setSidebarWidth(0);
    } else {
      setSidebarWidth(expandedWidth);
    }
    const timeout = setTimeout(() => setIsTransitioning(false), 500);
    return () => clearTimeout(timeout);
  }, [isCollapsed, expandedWidth, setSidebarWidth]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpenItem) {
        setMenuOpenItem(null);
      }
    };

    if (menuOpenItem) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [menuOpenItem]);

  return (
    <>
      {/* Unified Sidebar */}
      <aside
        ref={sidebarRef}
        className="bg-white border-r border-gray-200 min-h-screen h-full flex flex-col relative transition-all duration-500 ease-in-out"
        style={{
          width: isCollapsed ? '60px' : `${sidebarWidth}px`,
          overflow: 'hidden'
        }}
      >
        {/* Collapsed View */}
        {isCollapsed && (
          <div className="flex flex-col items-center py-6 px-3">
            {/* Logo */}
            <button
              onClick={() => setIsCollapsed(false)}
              className="text-2xl font-bold text-gray-900 mb-6 hover:bg-gray-100 w-10 h-10 rounded flex items-center justify-center transition-colors group relative"
              title="Expand sidebar"
            >
              <span className="group-hover:hidden" style={{ fontFamily: "'Pacifico', cursive" }}>R</span>
              <svg
                className="w-4 h-4 hidden group-hover:block"
                style={{ transform: 'rotate(180deg)' }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Icon Buttons */}
            <div className="flex flex-col items-center space-y-6 mt-2">
              {/* Shopping Icon */}
              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setActiveTab("shopping");
                }}
                className={`p-2 rounded-lg transition-colors ${
                  activeTab === "shopping"
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
                title="Shopping"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                  />
                </svg>
              </button>

              {/* Cart Icon */}
              <button
                onClick={() => {
                  setIsCollapsed(false);
                  setActiveTab("cart");
                }}
                className={`p-2 rounded-lg transition-colors relative ${
                  activeTab === "cart"
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
                title="Cart"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                  />
                </svg>
                {activeImageItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-xs bg-blue-600 text-white rounded-full min-w-[18px] text-center">
                    {activeImageItems.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Expanded View */}
        {!isCollapsed && (
          <>
        {/* App Name */}
        <div className="px-6 pt-6 pb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: "'Pacifico', cursive" }}>Render Room</h1>
          <button
            onClick={() => setIsCollapsed(true)}
            className="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
            title="Collapse sidebar"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 px-6">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab("shopping")}
              className={`flex-1 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors flex items-center justify-center ${
                activeTab === "shopping"
                  ? "bg-white text-gray-900 border-b-2 border-blue-500"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
              title="Shopping"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                />
              </svg>
              {shoppingResults.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-600 rounded-full">
                  {shoppingResults.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("cart")}
              className={`flex-1 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors flex items-center justify-center ${
                activeTab === "cart"
                  ? "bg-white text-gray-900 border-b-2 border-blue-500"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
              title="Cart"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                />
              </svg>
              {activeImageItems.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-600 rounded-full">
                  {activeImageItems.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col">
        {activeTab === "cart" ? (
          <>
          {state.activeImageId && state.activeImageName && (
            <div className="mb-4 pb-3 border-b border-gray-200">
              <p className="text-sm font-medium text-gray-400">{state.activeImageName}</p>
            </div>
          )}
          {!state.activeImageId ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-gray-400 text-sm text-center">
              <svg
                className="w-12 h-12 mx-auto mb-4 text-gray-300"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
              <div className="mb-2">Create or select a design</div>
              <div>to view your cart items</div>
            </div>
          </div>
        ) : !hasItemsOrProcessing ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-gray-400 text-sm text-center">
              <svg
                className="w-12 h-12 mx-auto mb-4 text-gray-300"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
              <div className="text-gray-400 text-sm text-center">
                No items for this design
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isActiveImageProcessing && (
              <div className="flex items-center space-x-3 p-2 bg-gray-50 rounded-lg animate-pulse">
                <div className="w-10 h-10 bg-gray-300 rounded"></div>
                <div className="flex-1 min-w-0">
                  <div className="h-4 w-24 bg-gray-300 rounded mb-1"></div>
                  <div className="h-3 w-16 bg-gray-300 rounded"></div>
                </div>
              </div>
            )}
            {displayItems.map((item) =>
              editingItem === item.id ? (
                <div
                  key={item.id}
                  className="p-2 bg-gray-50 rounded-lg space-y-2"
                >
                  <div className="flex items-center space-x-2">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded flex-shrink-0"
                    />
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full text-sm font-medium border border-gray-300 rounded px-2 py-1"
                      placeholder="Item name"
                      autoFocus
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-10 h-10 flex-shrink-0"></div>
                    <div className="relative flex-1">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                        $
                      </span>
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-full text-sm border border-gray-300 rounded pl-6 pr-2 py-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                    </div>
                    <div className="relative w-20 flex-shrink-0">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                        Qty
                      </span>
                      <input
                        type="number"
                        value={editQuantity}
                        onChange={(e) => setEditQuantity(e.target.value)}
                        className="w-full text-sm border border-gray-300 rounded pl-10 pr-2 py-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        placeholder="1"
                        min="1"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-10 h-10 flex-shrink-0"></div>
                    <input
                      type="url"
                      value={editLink}
                      onChange={(e) => setEditLink(e.target.value)}
                      className="w-full text-sm border border-gray-300 rounded px-2 py-1"
                      placeholder="Link (optional)"
                    />
                  </div>
                  <div className="flex space-x-2 ml-12">
                    <button
                      onClick={() => saveEditing(item.id)}
                      className="flex-1 text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={cancelEditing}
                      className="flex-1 text-xs bg-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={item.id}
                  className={`p-2 rounded-lg relative group ${
                    item.link
                      ? "bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors"
                      : "bg-gray-50"
                  }`}
                  onClick={() => {
                    if (item.link) {
                      window.open(item.link, "_blank", "noopener,noreferrer");
                    }
                  }}
                >
                  <div className="flex items-center space-x-2">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        ${item.price?.toFixed(2) ?? '0.00'} × {item.quantity}
                      </div>
                    </div>
                    <div className="relative flex-shrink-0">
                      <button
                        onClick={(e) => toggleMenu(item.id, e)}
                        className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition-colors z-10"
                        title="Options"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="12" cy="5" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="12" cy="19" r="2" />
                        </svg>
                      </button>
                      {menuOpenItem === item.id && (
                        <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditing(item);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-t-lg transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(item.id);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}
        </>
        ) : (
          /* Shopping Results Tab */
          <>
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={isAuthenticated ? "Search for products..." : "Login to search products"}
                  className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!isAuthenticated}
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!isAuthenticated || isLoading || !searchInput.trim()}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
            </form>

            {isLoading ? (
              // Loading State
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="p-3 border border-gray-200 rounded-lg animate-pulse"
                  >
                    <div className="flex gap-3">
                      <div className="w-20 h-20 bg-gray-200 rounded" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                        <div className="h-6 bg-gray-200 rounded w-1/4" />
                        <div className="h-3 bg-gray-200 rounded w-1/2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : shoppingResults.length > 0 ? (
              // Product Results
              <div className="space-y-3">
                {shoppingResults.map((product, index) => {
                  const isExpanded = expandedProductIndex === index;

                  return (
                    <div
                      key={index}
                      className={`border border-gray-200 rounded-lg hover:border-blue-400 transition-all ${
                        isExpanded ? "bg-gray-50" : "hover:bg-blue-50"
                      }`}
                    >
                      <div
                        className={`p-3 group ${isAuthenticated ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                        onClick={() => {
                          if (isAuthenticated) {
                            selectProduct(product);
                            console.log("Selected product:", product);
                          }
                        }}
                      >
                        <div className="flex gap-3">
                          <div
                            className={`overflow-hidden transition-all duration-300 ease-in-out ${
                              isExpanded ? "w-0 opacity-0" : "w-20 opacity-100"
                            }`}
                          >
                            <img
                              src={product.image}
                              alt={product.title}
                              className="w-20 h-20 object-cover rounded cursor-pointer hover:opacity-75 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedProductIndex(index);
                              }}
                              onError={(e) => {
                                e.currentTarget.src =
                                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 24 24'%3E%3Cpath fill='%23ccc' d='M5 3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2H5zm0 2h14v10.5l-3.5-3.5c-.78-.78-2.05-.78-2.83 0L9 15.67l-2.17-2.17c-.78-.78-2.05-.78-2.83 0L5 12.5V5zm4.5 5c.83 0 1.5-.67 1.5-1.5S10.33 7 9.5 7 8 7.67 8 8.5 8.67 10 9.5 10z'/%3E%3C/svg%3E";
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <a
                              href={product.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-blue-700 hover:underline block"
                            >
                              {product.title}
                            </a>
                            <p className="text-lg font-bold text-gray-900 mt-1">
                              ${product.price?.toFixed(2) ?? '0.00'}
                            </p>
                            <p className="text-xs text-gray-500">{product.source}</p>
                            {product.rating && (
                              <div className="flex items-center gap-1 mt-1">
                                <span className="text-xs text-yellow-500">★</span>
                                <span className="text-xs text-gray-600">
                                  {product.rating}
                                </span>
                                {product.reviews && (
                                  <span className="text-xs text-gray-400">
                                    ({product.reviews})
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expanded Image View */}
                      <div
                        className={`overflow-hidden transition-all duration-300 ease-in-out ${
                          isExpanded ? "max-h-96" : "max-h-0"
                        }`}
                      >
                        <div className="px-3 pb-3">
                          <div className="relative bg-white rounded-lg overflow-hidden border border-gray-200">
                            <img
                              src={product.image}
                              alt={product.title}
                              className="w-full h-auto object-contain max-h-80"
                              onError={(e) => {
                                e.currentTarget.src =
                                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 24 24'%3E%3Cpath fill='%23ccc' d='M5 3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2H5zm0 2h14v10.5l-3.5-3.5c-.78-.78-2.05-.78-2.83 0L9 15.67l-2.17-2.17c-.78-.78-2.05-.78-2.83 0L5 12.5V5zm4.5 5c.83 0 1.5-.67 1.5-1.5S10.33 7 9.5 7 8 7.67 8 8.5 8.67 10 9.5 10z'/%3E%3C/svg%3E";
                              }}
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedProductIndex(null);
                              }}
                              className="absolute top-2 right-2 bg-white/90 hover:bg-white p-1.5 rounded-full shadow-md transition-colors"
                              title="Close preview"
                            >
                              <svg
                                className="w-4 h-4 text-gray-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Fixed Total at Bottom - Only show for Cart tab */}
      {activeTab === "cart" && (
        <div className="border-t border-gray-200 p-6 bg-white">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-900">Total:</span>
            <span className="text-lg font-semibold text-gray-900">
              ${displayTotal.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* Footer for Shopping tab */}
      {activeTab === "shopping" && shoppingResults.length > 0 && (
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            Click a product to attach it to the bottom input
          </p>
        </div>
      )}
      </>
        )}
    </aside>

    {/* Delete Confirmation Modal */}
    <ConfirmationModal
      isOpen={deleteConfirmOpen}
      onClose={cancelDelete}
      onConfirm={confirmDelete}
      title="Delete Item from Cart"
      message="This will remove the item from your cart but not from your design."
      confirmText="Delete"
      cancelText="Cancel"
      isDestructive={true}
    />
    </>
  );
};

export default Sidebar;
