-- Helper functions and sample data for Render Room Application
-- Run this AFTER running setup_database.sql

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to create a new workspace for a user
CREATE OR REPLACE FUNCTION create_workspace(workspace_name TEXT DEFAULT 'Untitled Workspace')
RETURNS UUID AS $$
DECLARE
  new_workspace_id UUID;
BEGIN
  INSERT INTO workspaces (user_id, name)
  VALUES (auth.uid(), workspace_name)
  RETURNING id INTO new_workspace_id;

  RETURN new_workspace_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add an image to a workspace
CREATE OR REPLACE FUNCTION add_workspace_image(
  p_workspace_id UUID,
  p_name TEXT,
  p_original_image_url TEXT,
  p_current_image_url TEXT DEFAULT NULL,
  p_original_file_name TEXT DEFAULT NULL,
  p_current_file_name TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  new_image_id UUID;
  max_position INTEGER;
BEGIN
  -- Verify the user owns the workspace
  IF NOT EXISTS (
    SELECT 1 FROM workspaces
    WHERE id = p_workspace_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Access denied to workspace';
  END IF;

  -- Get the next position
  SELECT COALESCE(MAX(position), -1) + 1
  INTO max_position
  FROM workspace_images
  WHERE workspace_id = p_workspace_id;

  -- Insert the new image
  INSERT INTO workspace_images (
    workspace_id,
    name,
    original_image_url,
    current_image_url,
    original_file_name,
    current_file_name,
    position
  )
  VALUES (
    p_workspace_id,
    p_name,
    p_original_image_url,
    COALESCE(p_current_image_url, p_original_image_url),
    p_original_file_name,
    p_current_file_name,
    max_position
  )
  RETURNING id INTO new_image_id;

  RETURN new_image_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add a product to cart
CREATE OR REPLACE FUNCTION add_to_cart(
  p_workspace_id UUID,
  p_workspace_image_id UUID,
  p_product_name TEXT,
  p_product_price DECIMAL,
  p_product_image_url TEXT DEFAULT NULL,
  p_product_source_url TEXT DEFAULT NULL,
  p_quantity INTEGER DEFAULT 1,
  p_placement_position JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_product_id UUID;
  v_cart_item_id UUID;
BEGIN
  -- Verify the user owns the workspace
  IF NOT EXISTS (
    SELECT 1 FROM workspaces
    WHERE id = p_workspace_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Access denied to workspace';
  END IF;

  -- Create or find the product
  INSERT INTO products (name, price, image_url, source_url)
  VALUES (p_product_name, p_product_price, p_product_image_url, p_product_source_url)
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_product_id;

  -- If product already exists, get its ID
  IF v_product_id IS NULL THEN
    SELECT id INTO v_product_id
    FROM products
    WHERE name = p_product_name AND price = p_product_price
    LIMIT 1;
  END IF;

  -- Check if item already exists in cart
  SELECT id INTO v_cart_item_id
  FROM cart_items
  WHERE user_id = auth.uid()
    AND product_id = v_product_id
    AND workspace_image_id = p_workspace_image_id;

  IF v_cart_item_id IS NOT NULL THEN
    -- Update existing cart item
    UPDATE cart_items
    SET quantity = quantity + p_quantity,
        placement_position = COALESCE(p_placement_position, placement_position)
    WHERE id = v_cart_item_id;
  ELSE
    -- Add new cart item
    INSERT INTO cart_items (
      user_id,
      workspace_id,
      workspace_image_id,
      product_id,
      quantity,
      placement_position
    )
    VALUES (
      auth.uid(),
      p_workspace_id,
      p_workspace_image_id,
      v_product_id,
      p_quantity,
      p_placement_position
    )
    RETURNING id INTO v_cart_item_id;
  END IF;

  RETURN v_cart_item_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================================

-- Insert some sample products
INSERT INTO products (name, price, description, category, image_url) VALUES
  ('Modern Leather Sofa', 1299.99, 'Contemporary 3-seater leather sofa in brown', 'Furniture', 'https://example.com/sofa.jpg'),
  ('Glass Coffee Table', 449.99, 'Modern glass-top coffee table with metal legs', 'Furniture', 'https://example.com/coffee-table.jpg'),
  ('Floor Lamp', 189.99, 'Minimalist floor lamp with adjustable head', 'Lighting', 'https://example.com/floor-lamp.jpg'),
  ('Wall Art Print', 79.99, 'Abstract geometric wall art print', 'Decor', 'https://example.com/wall-art.jpg'),
  ('Throw Pillow Set', 39.99, 'Set of 2 decorative throw pillows', 'Decor', 'https://example.com/pillows.jpg')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- VIEWS FOR EASY QUERYING
-- ============================================================================

-- View to get workspace summary with image count
CREATE OR REPLACE VIEW workspace_summary AS
SELECT
  w.id,
  w.name,
  w.user_id,
  w.created_at,
  w.updated_at,
  COUNT(wi.id) as image_count
FROM workspaces w
LEFT JOIN workspace_images wi ON w.id = wi.workspace_id
GROUP BY w.id, w.name, w.user_id, w.created_at, w.updated_at;

-- View to get cart summary with product details
CREATE OR REPLACE VIEW cart_summary AS
SELECT
  ci.id as cart_item_id,
  ci.user_id,
  ci.workspace_id,
  ci.workspace_image_id,
  ci.quantity,
  ci.placement_position,
  ci.created_at,
  p.id as product_id,
  p.name as product_name,
  p.price as product_price,
  p.description as product_description,
  p.image_url as product_image_url,
  p.source_url as product_source_url,
  (p.price * ci.quantity) as total_price,
  w.name as workspace_name,
  wi.name as workspace_image_name
FROM cart_items ci
JOIN products p ON ci.product_id = p.id
JOIN workspaces w ON ci.workspace_id = w.id
JOIN workspace_images wi ON ci.workspace_image_id = wi.id;