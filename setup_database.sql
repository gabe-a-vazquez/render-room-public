-- Complete Database Setup for Render Room Application
-- Run this in the Supabase SQL Editor

-- ============================================================================
-- STEP 1: Create core tables
-- ============================================================================

-- Workspaces table
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Untitled Workspace',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at trigger to workspaces
DROP TRIGGER IF EXISTS update_workspaces_updated_at ON workspaces;
CREATE TRIGGER update_workspaces_updated_at
  BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Workspace images table
CREATE TABLE IF NOT EXISTS workspace_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  original_image_url TEXT NOT NULL,
  current_image_url TEXT NOT NULL,
  original_file_name TEXT,
  current_file_name TEXT,
  selected_areas JSONB DEFAULT '[]'::jsonb,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add updated_at trigger to workspace_images
DROP TRIGGER IF EXISTS update_workspace_images_updated_at ON workspace_images;
CREATE TRIGGER update_workspace_images_updated_at
  BEFORE UPDATE ON workspace_images
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  description TEXT,
  image_url TEXT,
  source_url TEXT,
  category TEXT,
  extracted_from_url BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Cart items table
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  workspace_image_id UUID REFERENCES workspace_images(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  placement_position JSONB, -- stores x/y coordinates where product was placed
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Image generations table (for tracking AI-generated composite images)
CREATE TABLE IF NOT EXISTS image_generations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_image_id UUID REFERENCES workspace_images(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  original_image_url TEXT NOT NULL,
  generated_image_url TEXT NOT NULL,
  debug_image_url TEXT,
  placement_description TEXT,
  generation_prompt TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- STEP 2: Create indexes for better performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_workspaces_user_id ON workspaces(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_images_workspace_id ON workspace_images(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_images_position ON workspace_images(workspace_id, position);
CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_workspace_image_id ON cart_items(workspace_image_id);
CREATE INDEX IF NOT EXISTS idx_image_generations_workspace_image_id ON image_generations(workspace_image_id);

-- ============================================================================
-- STEP 3: Enable Row Level Security
-- ============================================================================

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 4: Create RLS Policies
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own workspaces" ON workspaces;
DROP POLICY IF EXISTS "Users can create own workspaces" ON workspaces;
DROP POLICY IF EXISTS "Users can update own workspaces" ON workspaces;
DROP POLICY IF EXISTS "Users can delete own workspaces" ON workspaces;

-- Workspaces RLS policies
CREATE POLICY "Users can view own workspaces" ON workspaces
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own workspaces" ON workspaces
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own workspaces" ON workspaces
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own workspaces" ON workspaces
  FOR DELETE USING (auth.uid() = user_id);

-- Drop existing workspace_images policies
DROP POLICY IF EXISTS "Users can view images in own workspaces" ON workspace_images;
DROP POLICY IF EXISTS "Users can create images in own workspaces" ON workspace_images;
DROP POLICY IF EXISTS "Users can update images in own workspaces" ON workspace_images;
DROP POLICY IF EXISTS "Users can delete images in own workspaces" ON workspace_images;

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

-- Drop existing cart_items policies
DROP POLICY IF EXISTS "Users can view own cart items" ON cart_items;
DROP POLICY IF EXISTS "Users can create own cart items" ON cart_items;
DROP POLICY IF EXISTS "Users can update own cart items" ON cart_items;
DROP POLICY IF EXISTS "Users can delete own cart items" ON cart_items;

-- Cart items RLS policies
CREATE POLICY "Users can view own cart items" ON cart_items
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own cart items" ON cart_items
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items" ON cart_items
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items" ON cart_items
  FOR DELETE USING (auth.uid() = user_id);

-- Drop existing image_generations policies
DROP POLICY IF EXISTS "Users can view generations from own workspace images" ON image_generations;
DROP POLICY IF EXISTS "Users can create generations for own workspace images" ON image_generations;
DROP POLICY IF EXISTS "Users can update generations for own workspace images" ON image_generations;
DROP POLICY IF EXISTS "Users can delete generations for own workspace images" ON image_generations;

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

-- Drop existing products policies
DROP POLICY IF EXISTS "Anyone can view products" ON products;
DROP POLICY IF EXISTS "Authenticated users can create products" ON products;

-- Products policies (allow everyone to read, but only authenticated users can suggest new products)
CREATE POLICY "Anyone can view products" ON products
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create products" ON products
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================================================
-- STEP 5: Create storage buckets (if they don't exist)
-- ============================================================================

-- Insert storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('workspace-images', 'workspace-images', true),
  ('generated-images', 'generated-images', true),
  ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- STEP 6: Storage Policies
-- ============================================================================

-- Drop existing storage policies
DROP POLICY IF EXISTS "Users can upload to workspace-images" ON storage.objects;
DROP POLICY IF EXISTS "Users can view workspace-images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own workspace-images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own workspace-images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload generated images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view generated images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own generated images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own generated images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete product images" ON storage.objects;

-- Storage policies for workspace-images bucket
CREATE POLICY "Users can upload to workspace-images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'workspace-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view workspace-images" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'workspace-images' AND (
      auth.uid()::text = (storage.foldername(name))[1] OR
      -- Allow public read if the image is shared
      true
    )
  );

CREATE POLICY "Users can update own workspace-images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'workspace-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own workspace-images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'workspace-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for generated-images bucket
CREATE POLICY "Users can upload generated images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'generated-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Anyone can view generated images" ON storage.objects
  FOR SELECT USING (bucket_id = 'generated-images');

CREATE POLICY "Users can update own generated images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'generated-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own generated images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'generated-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for product-images bucket
CREATE POLICY "Anyone can upload product images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Anyone can view product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Anyone can update product images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images');

CREATE POLICY "Anyone can delete product images" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images');