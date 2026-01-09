# Bookmark Optimistic Updates Implementation

## Overview

The bookmark toggle feature now implements **zero-latency optimistic updates**, providing instant UI feedback without waiting for network responses.

## Implementation

### Hooks Updated

**File**: `src/hooks/useUserMovies.ts`

#### `useAddToUserMovies()`

Implements optimistic updates when adding a bookmark:

```typescript
onMutate: async (variables) => {
  // 1. Cancel outgoing refetches
  await queryClient.cancelQueries({ queryKey: ['user-movies'] });

  // 2. Find all matching query cache entries
  const queryCache = queryClient.getQueryCache();
  const userMoviesQueries = queryCache.findAll({ queryKey: ['user-movies'] });

  // 3. Save current state for rollback
  const previousData: any[] = [];

  // 4. Optimistically add movie to cache
  userMoviesQueries.forEach((query) => {
    const queryKey = query.queryKey;

    if (queryKey[1] === variables.status) { // Match status
      const oldData = queryClient.getQueryData(queryKey);

      if (oldData) {
        previousData.push({ queryKey, data: oldData });

        queryClient.setQueryData(queryKey, (old: any) => {
          const newEntry = {
            movie_id: variables.movieId,
            status: variables.status,
            created_at: new Date().toISOString(),
            movies: variables.movieDetails,
          };

          return [newEntry, ...old]; // Add to beginning
        });
      }
    }
  });

  return { previousData }; // For rollback
}
```

#### `useRemoveFromUserMovies()`

Implements optimistic updates when removing a bookmark:

```typescript
onMutate: async (variables) => {
  // Similar structure, but filters out the movie:
  queryClient.setQueryData(queryKey, (old: any) => {
    return old.filter((item: any) => item.movie_id !== variables.movieId);
  });
}
```

### Component Integration

**File**: `src/components/social/ActivityFeedItem.tsx`

The bookmark toggle handler now properly checks state:

```typescript
const handleBookmark = (e?: any) => {
  e?.stopPropagation();

  if (isBookmarked) {
    // Remove bookmark (optimistically updated)
    removeFromUserMovies({
      movieId: activity.movie_id,
      status: 'bookmarked',
    });
  } else {
    // Add bookmark (optimistically updated)
    addToUserMovies({
      movieId: activity.movie_id,
      status: 'bookmarked',
      movieDetails: { ... },
    });
  }
};
```

## How It Works

### 1. User Clicks Bookmark Icon

When the user taps the bookmark icon:

```
User Tap → handleBookmark() → Check isBookmarked state
```

### 2. Optimistic Update (0ms)

**BEFORE** the API call:

```
onMutate:
  1. Cancel ongoing queries
  2. Find all ['user-movies', 'bookmarked'] cache entries
  3. Save current state
  4. Update cache (add/remove movie)

Result: UI updates INSTANTLY ⚡
```

### 3. API Call (100-2000ms)

The mutation runs in the background:

```typescript
mutationFn: async ({ movieId, status, ... }) => {
  const result = await addToUserMovies(...);
  if (!result.success) throw new Error(...);
}
```

### 4. Error Handling

If the API call fails:

```
onError:
  1. Restore previousData to ALL affected cache entries
  2. User sees rollback (bookmark state reverts)
  3. Error alert shown
```

### 5. Success Confirmation

If the API call succeeds:

```
onSettled:
  1. Invalidate queries to refetch from server
  2. Ensures UI matches server state
  3. User never notices (already updated)
```

## Key Features

### Multi-Query Update Pattern

Uses `queryCache.findAll()` to update **ALL variations** of the query key:

```typescript
const userMoviesQueries = queryCache.findAll({
  queryKey: ['user-movies']
});

// Updates all of:
// - ['user-movies', 'bookmarked']
// - ['user-movies', 'watched']
// - ['user-movies', 'avoided']
// (filtered by status match)
```

### Status Filtering

Only updates cache entries matching the operation status:

```typescript
if (queryKey[1] === variables.status) {
  // Update this cache entry
}
```

This prevents accidentally modifying the "watched" list when toggling a bookmark.

### Automatic Rollback

On error, ALL optimistic updates are reverted:

```typescript
onError: (err, variables, context) => {
  if (context?.previousData) {
    context.previousData.forEach(({ queryKey, data }) => {
      queryClient.setQueryData(queryKey, data);
    });
  }
}
```

## Testing

### Manual Test Procedure

1. **Test Bookmark Add (Offline)**
   - Turn on Airplane Mode
   - Tap bookmark icon on unbookmarked movie
   - ✅ Icon should fill INSTANTLY
   - Wait 5 seconds
   - ❌ Should revert + show error

2. **Test Bookmark Remove (Offline)**
   - Turn on Airplane Mode
   - Tap bookmark icon on bookmarked movie
   - ✅ Icon should empty INSTANTLY
   - Wait 5 seconds
   - ❌ Should revert + show error

3. **Test Rapid Toggling (Online)**
   - Tap bookmark icon 5 times rapidly
   - ✅ Should toggle smoothly each time
   - ✅ Final state should match API

4. **Test Cross-Screen Sync**
   - Open Feed screen (shows bookmarked movie)
   - Navigate to Profile → Bookmarks list
   - Unbookmark from Feed
   - ✅ Bookmarks list should update instantly

## Performance

- **Before**: 500-2000ms delay
- **After**: 0ms perceived latency
- **Network time**: Hidden in background
- **User experience**: Instant, native-feeling

## Edge Cases Handled

1. ✅ **Multiple rapid taps**: Each mutation queues properly
2. ✅ **Network failure**: Reverts all changes
3. ✅ **Partial failure**: Rollback prevents inconsistent state
4. ✅ **Concurrent bookmarks**: Query cache handles multiple movies
5. ✅ **Status isolation**: Bookmarked vs Watched lists don't interfere

## Comparison with Like Feature

Both Like and Bookmark now use the same optimistic update pattern:

| Feature | Cache Key | Update Type |
|---------|-----------|-------------|
| Like | `['activity-feed', limit, userId]` | Toggle field in array |
| Bookmark | `['user-movies', status]` | Add/remove from array |

## Future Enhancements

Possible improvements:

1. **Optimistic Count Updates**: Update bookmark counts in other components
2. **Toast Notifications**: Show success/error toasts instead of alerts
3. **Undo Action**: Allow user to undo bookmark within 5 seconds
4. **Batch Operations**: Bulk bookmark/unbookmark with single API call

## References

- Similar implementation: `src/hooks/useSocial.ts` (Like toggle)
- Pattern documentation: `OPTIMISTIC_UPDATES_IMPLEMENTATION.md`
- Service layer: `src/services/movies.ts`
