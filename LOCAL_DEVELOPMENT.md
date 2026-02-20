# Local Development Guide

## Quick Start

Your local Supabase environment is now set up and running! Here's everything you need to know:

## Current Status ✅

- ✅ Docker running
- ✅ Local Supabase instance running
- ✅ Database migrations applied
- ✅ Storage buckets created
- ✅ Helper functions installed
- ✅ Sample data loaded
- ✅ Environment variables configured

## Local URLs

- **Supabase Studio**: http://127.0.0.1:54323
- **API URL**: http://127.0.0.1:54321
- **Database**: postgresql://postgres:postgres@127.0.0.1:54322/postgres
- **Storage**: http://127.0.0.1:54321/storage/v1

## Environment Files

Your app will automatically use `.env.local` for local development, which contains:
- Local Supabase URLs and keys
- Same API keys as production (Google AI, CJ)

## Useful Commands

### Supabase Management
```bash
# Start local Supabase (if not running)
supabase start

# Stop local Supabase
supabase stop

# Reset database (applies all migrations)
supabase db reset

# Check status
supabase status

# View logs
supabase logs
```

### Database Access
```bash
# Connect to local database
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres"

# Run SQL file
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f your_file.sql

# Quick query
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -c "SELECT * FROM products;"
```

### Your App
```bash
# Start your React app (uses .env.local automatically)
npm run dev
```

## Database Structure

### Core Tables
- `workspaces` - User workspaces
- `workspace_images` - Images within workspaces
- `products` - Product catalog
- `cart_items` - Shopping cart items
- `image_generations` - AI generation history

### Helper Functions
- `create_workspace(name)` - Create a new workspace
- `add_workspace_image(...)` - Add image to workspace
- `add_to_cart(...)` - Add product to cart

### Views
- `workspace_summary` - Workspace with image counts
- `cart_summary` - Cart items with product details

## Storage Buckets
- `workspace-images` - User uploaded images
- `generated-images` - AI generated composite images
- `product-images` - Product catalog images

## Sample Data

5 sample products are pre-loaded:
- Modern Leather Sofa ($1,299.99)
- Glass Coffee Table ($449.99)
- Floor Lamp ($189.99)
- Wall Art Print ($79.99)
- Throw Pillow Set ($39.99)

## Testing Authentication

When you run your app locally, you can:
1. Sign up with any email (no verification needed locally)
2. Use the local Supabase Studio to manage users
3. Test with real Google OAuth (configured in your project)

## Troubleshooting

### If Supabase won't start:
```bash
# Make sure Docker is running
docker ps

# If containers are stuck, reset everything
supabase stop
supabase start
```

### If environment issues:
- Make sure `.env.local` exists and has correct values
- Restart your React dev server: `npm run dev`

### If database issues:
```bash
# Reset and reapply all migrations
supabase db reset
```

## Next Steps

1. Your React app should now connect to the local database
2. Test user authentication and workspace creation
3. Upload images and test the AI generation workflow
4. Use Supabase Studio to inspect data in real-time

## Production vs Local

- **Local**: Uses `.env.local` → connects to `127.0.0.1:54321`
- **Production**: Uses `.env` → connects to your remote Supabase project

The app automatically switches based on which environment file is present.