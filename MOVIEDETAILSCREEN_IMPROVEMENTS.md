# MovieDetailScreen Refinements

## Overview

Refined the Movie Detail Screen to fix visual bugs and improve content organization with better UX patterns.

## Changes Implemented

### ✅ STEP 1: Visual Fixes

#### 1.1 Fixed Backdrop Overlay Issue

**Before:**
- Solid background color (`rgba(26, 26, 26, 0.7)`) was bleeding over the backdrop image
- Created a "weird background color overlay" that obscured the image

**After:**
- Installed `expo-linear-gradient` package
- Replaced solid overlay with `LinearGradient`:
  ```typescript
  <LinearGradient
    colors={['transparent', 'rgba(26, 26, 26, 0.4)', 'rgba(26, 26, 26, 0.9)']}
    className="absolute bottom-0 w-full h-32"
  />
  ```
- Gradient is positioned **only at the bottom** for text readability
- Top of image remains clear without any overlay

**File**: `src/screens/MovieDetailScreen.tsx:185-189`

#### 1.2 Improved Spacing

**Before:**
- Only `mt-6` between Movie Info and Action Buttons
- Sections felt cramped

**After:**
- Changed to `mt-8` between major sections
- Added consistent `mt-8` spacing for:
  - Movie Info → Action Buttons
  - Action Buttons → Plot Section
  - Plot → Cast & Crew
  - Cast → Details Section
  - Details → Friends' Reviews

**Files**: Lines 268, 330, 353, 410, 502

---

### ✅ STEP 2: Content Truncation (Accordions)

#### 2.1 Plot Summary - Number of Lines Truncation

**Before:**
- Character count truncation (300 chars)
- Inconsistent visual truncation (could cut mid-word)

**After:**
- Uses `numberOfLines={3}` for clean line-based truncation
- Shows/hides based on `showFullOverview` state
- "more" / "show less" toggle in Cinema Violet (#8b5cf6)

**Implementation:**
```typescript
<Text
  className="text-text text-sm leading-6"
  numberOfLines={showFullOverview ? undefined : 3}
>
  {movie.overview}
</Text>
<TouchableOpacity onPress={() => setShowFullOverview(!showFullOverview)}>
  <Text className="text-primary text-sm font-bodyBold">
    {showFullOverview ? 'show less' : 'more'}
  </Text>
</TouchableOpacity>
```

**File**: `src/screens/MovieDetailScreen.tsx:334-347`

#### 2.2 Movie Details Section - Show/Hide Extended Info

**Always Visible (Core Details):**
- Runtime
- Genres
- Release Date

**Hidden by Default (Extended Details):**
- Language
- Status
- Budget
- Revenue

**Toggle Button:**
- Gray text (`text-textTertiary`)
- "Show full details" / "Hide full details"
- Located at bottom of details section

**Implementation:**
```typescript
const [showExtendedDetails, setShowExtendedDetails] = useState(false);

{/* Core details always shown */}
{movie.runtime > 0 && <RuntimeRow />}
{movie.genres && <GenresRow />}
{movie.release_date && <ReleaseDateRow />}

{/* Extended details conditionally shown */}
{showExtendedDetails && (
  <>
    {movie.original_language && <LanguageRow />}
    {movie.status && <StatusRow />}
    {movie.budget && <BudgetRow />}
    {movie.revenue && <RevenueRow />}
  </>
)}

<TouchableOpacity onPress={() => setShowExtendedDetails(!showExtendedDetails)}>
  <Text className="text-textTertiary text-sm">
    {showExtendedDetails ? 'Hide full details' : 'Show full details'}
  </Text>
</TouchableOpacity>
```

**File**: `src/screens/MovieDetailScreen.tsx:415-498`

---

### ✅ STEP 3: Friends' Reviews Section

#### 3.1 New Section Added

**Location**: Bottom of ScrollView, before closing tag

**Current Implementation**: Empty state placeholder

**UI Features:**
- Section header: "Friends' Reviews" (font-bodyBold, textSecondary)
- Empty state card with:
  - Chat bubbles icon (48px, gray #404040)
  - "No reviews yet" message
  - "Be the first to review this movie!" subtitle
  - "Write a Review" button (Cinema Violet style)
  - Button triggers `handleWatched()` (opens rating modal)

**Empty State Design:**
```typescript
<View className="bg-card rounded-lg p-6 items-center border border-white/10">
  <Ionicons name="chatbubbles-outline" size={48} color="#404040" />
  <Text className="text-textSecondary text-center mt-3">
    No reviews yet
  </Text>
  <Text className="text-textTertiary text-center text-sm mt-1">
    Be the first to review this movie!
  </Text>

  <TouchableOpacity
    onPress={handleWatched}
    className="mt-4 px-6 py-2 rounded-full bg-primary/20 border border-primary"
  >
    <Text className="text-primary text-sm font-bodyBold">
      Write a Review
    </Text>
  </TouchableOpacity>
</View>
```

**File**: `src/screens/MovieDetailScreen.tsx:501-540`

#### 3.2 Future Implementation (TODO)

Add actual reviews functionality:

```typescript
// 1. Create hook to fetch movie-specific reviews
const { data: reviews } = useMovieReviews(movieId);

// 2. Render reviews using ActivityFeedItem component
{reviews && reviews.length > 0 ? (
  reviews.map((review) => (
    <ActivityFeedItem key={review.id} activity={review} />
  ))
) : (
  <EmptyState />
)}
```

**Required:**
- New hook: `src/hooks/useMovieReviews.ts`
- Service function: `getMovieReviews(movieId)`
- Database query: Filter `activity_feed` by `movie_id`

---

## Summary of Changes

| Feature | Before | After |
|---------|--------|-------|
| **Backdrop Overlay** | Solid dark background | Transparent-to-black gradient (bottom only) |
| **Spacing** | `mt-6` (cramped) | `mt-8` (comfortable) |
| **Plot Truncation** | 300 char count | 3 lines (`numberOfLines`) |
| **Plot Toggle** | "more" / "show less" | Same, but cleaner implementation |
| **Details Section** | All details visible | Core details + toggle for extended |
| **Extended Details** | Always shown | Hidden by default (Language, Status, Budget, Revenue) |
| **Friends' Reviews** | None | Empty state with CTA button |

---

## Visual Improvements

### Backdrop Gradient

**Before:**
```
┌─────────────────────────┐
│                         │ ← Image fully visible
│      Movie Backdrop     │
│                         │
├─────────────────────────┤ ← Solid gray overlay starts here
│   █████████████████     │ ← BLOCKS the image
│   Title / Poster Info   │
└─────────────────────────┘
```

**After:**
```
┌─────────────────────────┐
│                         │ ← Image fully visible
│      Movie Backdrop     │
│                         │
├─────────────────────────┤ ← Gradient starts (transparent)
│   ░░░░░░░░░░░░░░░░░     │ ← Smooth fade to dark
│   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓     │ ← Text readable
│   Title / Poster Info   │
└─────────────────────────┘
```

### Content Hierarchy

**Before:**
```
[Poster + Title]  ← mt-6
[Bookmark | Watched]  ← mt-6
[Plot]  ← mt-6
[Cast]  ← mt-6
[All Details Including Budget/Revenue]
```

**After:**
```
[Poster + Title]  ← mt-8 (better breathing room)
[Bookmark | Watched]  ← mt-8
[Plot with 3-line truncation]  ← mt-8
[Cast]  ← mt-8
[Core Details (Runtime, Genres, Date)]
[Toggle → Extended Details (Budget, etc.)]  ← mt-8
[Friends' Reviews Section]
```

---

## Testing

### Manual Test Checklist

- [ ] **Backdrop Gradient**
  - Open any movie detail screen
  - Verify no solid overlay on backdrop image
  - Verify smooth gradient at bottom for text readability

- [ ] **Plot Truncation**
  - Find movie with long overview (e.g., "Inception")
  - Verify text shows only 3 lines initially
  - Tap "more" → Should expand to full text
  - Tap "show less" → Should collapse back to 3 lines

- [ ] **Extended Details**
  - Scroll to Details section
  - Verify only Runtime, Genres, Release Date are visible
  - Tap "Show full details"
  - Verify Language, Status, Budget, Revenue appear
  - Tap "Hide full details" → Should hide extended info

- [ ] **Friends' Reviews**
  - Scroll to bottom of movie detail
  - Verify "Friends' Reviews" section exists
  - Verify empty state shows chat icon + message
  - Tap "Write a Review" → Should open rating modal

- [ ] **Spacing**
  - Visually inspect spacing between sections
  - Should feel comfortable, not cramped
  - All major sections should have `mt-8`

---

## Code Quality

### State Management

```typescript
const [showFullOverview, setShowFullOverview] = useState(false);    // Plot toggle
const [showRatingModal, setShowRatingModal] = useState(false);      // Rating modal
const [showExtendedDetails, setShowExtendedDetails] = useState(false); // Details toggle
```

All state is local to the component - no global state needed.

### Styling Consistency

- Cinema Violet theme: `#8b5cf6` (primary)
- Text hierarchy:
  - `text-text` - Primary text (#ffffff)
  - `text-textSecondary` - Section headers (#a3a3a3)
  - `text-textTertiary` - Disabled/subtle text (#737373)
- Spacing: `mt-8`, `mb-8`, `gap-3` for consistency
- Border: `border border-white/10` for subtle separation

---

## Future Enhancements

1. **Animated Transitions**
   - Use `LayoutAnimation` for plot expansion
   - Smooth fade-in for extended details

2. **Movie Reviews Hook**
   ```typescript
   // src/services/activityFeed.ts
   export async function getMovieReviews(movieId: number, limit: number = 10) {
     const { data, error } = await supabase
       .from('activity_feed')
       .select('*, users(*), movies(*)')
       .eq('movie_id', movieId)
       .eq('action_type', 'reviewed')
       .order('created_at', { ascending: false })
       .limit(limit);

     return { reviews: data, error };
   }

   // src/hooks/useMovieReviews.ts
   export function useMovieReviews(movieId: number) {
     return useQuery({
       queryKey: ['movie-reviews', movieId],
       queryFn: async () => {
         const result = await getMovieReviews(movieId);
         if (result.error) throw new Error(result.error);
         return result.reviews;
       },
       staleTime: 1000 * 60 * 5, // 5 minutes
     });
   }
   ```

3. **Share Button**
   - Add share icon to header
   - Share movie with friends

4. **Similar Movies**
   - New section: "You might also like"
   - TMDB recommendations API

---

## Files Modified

- ✅ `src/screens/MovieDetailScreen.tsx` (main changes)
- ✅ `package.json` (added expo-linear-gradient)

## Dependencies Added

```json
{
  "expo-linear-gradient": "^14.0.1"
}
```

---

**Last Updated**: 2026-01-02
**Status**: Complete ✅
**Ready for Testing**: Yes
