# Auto-Save Implementation Plan

## Current State
The application currently stores workspace data only in memory (React state). No persistence to Supabase database exists yet for workspace state management.

## Implementation Requirements

### 1. Database Integration
- Add workspace persistence functions to save to Supabase tables
- Implement debounced auto-save to avoid excessive API calls
- Handle offline scenarios with local storage fallback

### 2. Auto-Save Trigger Points
- **Workspace name changes** (`EditableWorkspaceName:28-34`)
- **Image name changes** (`App:345-349`)
- **Image uploads/updates** (`App:264-275`)
- **Design operations** (add/copy/remove) (`App:277-355`)

### 3. Technical Considerations

#### Performance
- Debounce saves (500ms-1s delay)
- Only save changed fields using dirty tracking
- Batch multiple rapid changes
- Compress images before storage

#### User Experience
- Visual save indicators (saving/saved states)
- Conflict resolution for concurrent edits
- Optimistic updates with rollback capability

#### Data Integrity
- Implement proper error handling and retry logic
- Version control for workspace states
- Handle browser crashes/refreshes gracefully

#### Storage Costs
- Implement image deduplication
- Compress workspace images
- Clean up unused generated images

## Cost and Load Analysis

### Database Load Concerns
**Low Risk** - Supabase PostgreSQL can easily handle:
- 100+ workspace saves per minute per user
- Current schema is simple with efficient indexes
- Small JSON payloads for workspace metadata

### Storage Cost Analysis
**Primary Cost Driver**: Images in storage buckets
- Original images: ~2-5MB each
- Generated images: ~2-5MB each
- Debug images: ~2-5MB each

**Auto-save won't significantly increase storage costs** since we're mainly saving:
- Workspace metadata (< 1KB)
- Image references (URLs, not files)
- Workspace configuration (< 10KB typically)

### Cost Mitigation Strategies

**Most Important**:
1. **Debounce saves** to 500ms-1s (reduces API calls by 80-90%)
2. **Only save changed fields** using dirty tracking
3. **Image deduplication** - check if image already exists before upload

**Secondary**:
- Clean up unused generated images after 30 days
- Compress workspace thumbnails for previews
- Batch related changes (name + metadata in single transaction)

### Realistic Usage Estimate
For a typical user session:
- ~10-50 auto-saves per hour (with debouncing)
- Supabase free tier: 500MB database, 1GB storage, 2GB bandwidth
- Workspace metadata will use <1MB database space per 1000 workspaces

## Implementation Strategy

### Phase 1: Core Auto-Save Infrastructure
1. **Create workspace service layer** with auto-save hooks
2. **Add save status indicators** in UI components
3. **Implement debounced persistence** for all state changes

### Phase 2: Advanced Features
4. **Add conflict resolution** for multi-device scenarios
5. **Include offline support** with sync on reconnection
6. **Implement image optimization** and deduplication

### Phase 3: Monitoring & Optimization
7. **Add usage analytics** to monitor save frequency
8. **Implement cleanup jobs** for unused resources
9. **Performance monitoring** and cost tracking

## Key Takeaways
- **Low risk for database overload** with proper debouncing
- **Image storage is the main cost factor**, not auto-save metadata
- **Focus on user experience** with visual feedback and offline support
- **Implement incrementally** starting with basic auto-save, then add optimizations

## Files to Modify
- `src/hooks/useWorkspace.ts` (new) - Workspace persistence logic
- `src/services/workspaceService.ts` (new) - API layer for workspace operations
- `src/App.tsx` - Integrate auto-save hooks
- `src/components/EditableWorkspaceName/EditableWorkspaceName.tsx` - Add save status
- `src/components/EditableDesignName/EditableDesignName.tsx` - Add save status