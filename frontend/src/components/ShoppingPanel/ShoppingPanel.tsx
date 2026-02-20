import React, { useState } from "react";
import { useShoppingPanel } from "../../context/ShoppingPanelContext";

const ShoppingPanel: React.FC = () => {
  const {
    isOpen,
    shoppingResults,
    searchQuery,
    isLoading,
    closePanel,
    selectProduct,
  } = useShoppingPanel();
  const [expandedProductIndex, setExpandedProductIndex] = useState<
    number | null
  >(null);

  if (!isOpen) return null;

  return (
    <aside className="fixed top-0 right-0 h-screen w-96 bg-white border-l border-gray-200 shadow-xl z-50 overflow-hidden flex flex-col transition-transform duration-300 ease-in-out">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold text-gray-900">
            Shopping Results
          </h2>
          <button
            onClick={closePanel}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            title="Close shopping panel"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        {searchQuery && (
          <>
            <p className="text-sm text-gray-500">
              Searching for: <span className="font-medium">{searchQuery}</span>
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {shoppingResults.length} products found
            </p>
          </>
        )}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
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
        ) : shoppingResults.length === 0 ? (
          // Empty State
          <div className="flex flex-col items-center justify-center h-full text-center">
            <svg
              className="w-16 h-16 text-gray-300 mb-4"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
            <p className="text-gray-500 text-sm">No products found</p>
            <p className="text-gray-400 text-xs mt-1">
              Try a different search query
            </p>
          </div>
        ) : (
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
                    className="p-3 cursor-pointer group"
                    onClick={() => {
                      selectProduct(product);
                      console.log("Selected product:", product);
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
                            // Fallback if image fails to load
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
                          ${product.price.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {product.source}
                        </p>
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
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <p className="text-xs text-gray-500 text-center">
          Click a product to attach it to the bottom input
        </p>
      </div>
    </aside>
  );
};

export default ShoppingPanel;
