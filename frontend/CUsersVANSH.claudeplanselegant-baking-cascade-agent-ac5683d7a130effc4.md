# AuthPage Improvements Plan

## Issues Identified

### 1. Label Overlap Issue (InputField.tsx lines 138-146)
**Problem**: Label uses solid background (`bg-white` / `dark:bg-stone-950`) while input uses semi-transparent background (`bg-white/70` / `dark:bg-stone-900/70`), causing visual mismatch.

**Fix**: Make label background match input's semi-transparent background with backdrop blur, or use the same semi-transparent color values.

### 2. AuthBackground Light Mode Gradient (lines 53-57)
**Problem**: `from-stone-50 via-emerald-50 to-sky-50` - all near-white, flat appearance.

**Fix**: Use more contrasting gradient like `from-emerald-50 via-stone-100 to-sky-100` or `from-emerald-100 via-stone-100 to-blue-100` for depth.

### 3. Feature Cards Need Custom Illustrations (lines 567-591)
**Problem**: Only Lucide icons in simple circles.

**Fix**: Create custom SVG illustrations for:
- Water Tracking: Water drop with wave lines
- Crop Analysis: Plant/sprout with measurement marks
- Smart Insights: Chart/graph with upward trend

### 4. Theme Sync Between App.tsx and AuthPage
**Problem**: AuthPage only syncs via `storage` event (cross-tab only), missing same-tab updates when ThemeToggle changes theme.

**Fix Options**:
- **Option A**: Pass `isDarkMode` as prop from App.tsx to AuthPage (cleanest)
- **Option B**: Use React Context for theme
- **Option C**: Dispatch custom event on theme change in App.tsx

**Recommended**: Option A - pass `isDarkMode` prop from App.tsx since AuthPage is only rendered in unauthenticated state.

## Implementation Order
1. Fix theme sync (pass isDarkMode prop from App.tsx)
2. Fix label overlap (match semi-transparent backgrounds)
3. Improve light mode gradient
4. Add custom SVG illustrations for feature cards
