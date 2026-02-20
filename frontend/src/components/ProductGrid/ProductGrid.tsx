import React from 'react'
import { sampleProducts } from '../../utils/sampleData'
import { useCart } from '../../context/CartContext'
import { supabase } from '../../lib/supabase'

interface ProductGridProps {
  workspaceId?: string
  workspaceImageId?: string
}

const ProductGrid: React.FC<ProductGridProps> = ({ workspaceId, workspaceImageId }) => {
  const { addItem } = useCart()

  const handleAddToCart = async (product: typeof sampleProducts[0]) => {
    // Add to local cart state
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image
    })

    // Save to database if workspace info is available
    if (workspaceId && workspaceImageId) {
      try {
        const { error } = await supabase.rpc('add_to_cart', {
          p_workspace_id: workspaceId,
          p_workspace_image_id: workspaceImageId,
          p_product_name: product.name,
          p_product_price: product.price,
          p_product_image_url: product.image,
          p_product_source_url: null,
          p_quantity: 1,
          p_placement_position: null
        })

        if (error) {
          console.error('Failed to save cart item to database:', error)
        }
      } catch (error) {
        console.error('Error saving to cart:', error)
      }
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {sampleProducts.map((product) => (
        <div
          key={product.id}
          className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
        >
          <div className="aspect-square bg-gray-100 overflow-hidden">
            <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
              <span className="text-gray-500 text-sm">Product Image</span>
            </div>
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
            <p className="text-sm text-gray-600 mb-3">{product.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-gray-900">
                ${product.price}
              </span>
              <button
                onClick={() => handleAddToCart(product)}
                className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ProductGrid