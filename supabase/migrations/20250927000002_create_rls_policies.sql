-- Enable Row Level Security on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_generations ENABLE ROW LEVEL SECURITY;

-- Products table can be public read, admin write (no RLS for now)
-- ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Workspaces RLS policies
CREATE POLICY "Users can view own workspaces" ON workspaces
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own workspaces" ON workspaces
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workspaces" ON workspaces
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own workspaces" ON workspaces
  FOR DELETE USING (auth.uid() = user_id);

-- Workspace images RLS policies
CREATE POLICY "Users can view images in own workspaces" ON workspace_images
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create images in own workspaces" ON workspace_images
  FOR INSERT WITH CHECK (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update images in own workspaces" ON workspace_images
  FOR UPDATE USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete images in own workspaces" ON workspace_images
  FOR DELETE USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE user_id = auth.uid()
    )
  );

-- Cart items RLS policies
CREATE POLICY "Users can view own cart items" ON cart_items
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own cart items" ON cart_items
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items" ON cart_items
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items" ON cart_items
  FOR DELETE USING (auth.uid() = user_id);

-- Image generations RLS policies
CREATE POLICY "Users can view generations from own workspace images" ON image_generations
  FOR SELECT USING (
    workspace_image_id IN (
      SELECT wi.id FROM workspace_images wi
      JOIN workspaces w ON wi.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create generations for own workspace images" ON image_generations
  FOR INSERT WITH CHECK (
    workspace_image_id IN (
      SELECT wi.id FROM workspace_images wi
      JOIN workspaces w ON wi.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update generations for own workspace images" ON image_generations
  FOR UPDATE USING (
    workspace_image_id IN (
      SELECT wi.id FROM workspace_images wi
      JOIN workspaces w ON wi.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete generations for own workspace images" ON image_generations
  FOR DELETE USING (
    workspace_image_id IN (
      SELECT wi.id FROM workspace_images wi
      JOIN workspaces w ON wi.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

-- Products policies (allow everyone to read, but only authenticated users can suggest new products)
CREATE POLICY "Anyone can view products" ON products
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create products" ON products
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');