-- Function to restrict user signups to allowed emails
CREATE OR REPLACE FUNCTION public.check_allowed_user()
RETURNS trigger AS $$
DECLARE
  allowed_emails TEXT[] := ARRAY[
    -- Add more allowed emails here, comma-separated
    -- 'another-email@gmail.com',
    -- 'third-email@gmail.com'
  ];
BEGIN
  -- Check if the email is in the allowed list
  IF NOT (NEW.email = ANY(allowed_emails)) THEN
    RAISE EXCEPTION 'Access denied: Email not authorized for this application';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to run the function on user creation
CREATE TRIGGER on_auth_user_created
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.check_allowed_user();

-- Note: To add/remove allowed emails in the future, you can run:
-- DROP TRIGGER on_auth_user_created ON auth.users;
-- DROP FUNCTION public.check_allowed_user();
-- Then recreate with updated email list
