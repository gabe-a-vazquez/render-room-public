-- Create storage buckets for different types of images

-- Insert storage buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('workspace-images', 'workspace-images', true),
  ('generated-images', 'generated-images', true),
  ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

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