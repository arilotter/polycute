# Theme System Refactor Plan

## Current State Analysis

### Problems Identified

1. **122 instances of `theme === 'dark' ? x : y` ternaries** scattered across 13 component files
2. **Mixed styling approaches**:
   - Tailwind classes (`className="absolute top-4 right-4 px-2 py-1"`)
   - Inline styles (`style={{ backgroundColor: theme === 'dark' ? '#000000' : '#ffffff' }}`)
   - Hybrid approach (both on same element)
3. **Repetitive patterns** for common elements:
   - Buttons with borders
   - Input fields
   - Panels with borders
   - Text colors
4. **No component abstractions** - every styled element is rebuilt from scratch
5. **Hard-coded color values** repeated everywhere (`#000000`, `#ffffff`)

### Affected Files

Components with heavy theme logic:
- `TopBar.tsx` (21 theme checks)
- `PersonDetailPanel.tsx` (22 theme checks)
- `ClaimDetailPanel.tsx` (18 theme checks)
- `ContextMenu.tsx` (11 theme checks)
- `Sidebar.tsx` (6 theme checks)
- `Legend.tsx` (8 theme checks)
- `AddRelationshipPanel.tsx` (9 theme checks)
- `SettingsModal.tsx` (10 theme checks)
- `AutocompleteInput.tsx` (7 theme checks)
- And more...

## Proposed Solution

### Approach: CSS-in-TS with Theme Provider

**Why CSS-in-TS over Tailwind:**
1. Type-safe theming
2. Dynamic theme switching without className bloat
3. Reusable styled components
4. Better integration with theme context
5. Cleaner separation of concerns

**Library Choice: Vanilla Extract or Styled Components?**

Recommendation: **Vanilla Extract**
- Zero-runtime CSS-in-TS
- Type-safe themes
- Works with Vite out of the box
- No runtime overhead
- CSS variables for theme switching

Alternative: Keep it simple with **CSS custom properties + TypeScript utilities**
- No new dependencies
- Use CSS variables for theming
- TypeScript utilities for type-safe styling
- Most aligned with existing minimalist approach

### Phase 1: Create Theme System Foundation

#### 1.1 Define Theme Types
```typescript
// src/styles/theme.ts
export const themes = {
  dark: {
    bg: '#000000',
    fg: '#ffffff',
    border: '#ffffff',
    bgSubtle: '#111111',
    fgSubtle: '#888888',
    danger: '#ff0000',
    // ... more semantic colors
  },
  light: {
    bg: '#ffffff',
    fg: '#000000',
    border: '#000000',
    bgSubtle: '#f5f5f5',
    fgSubtle: '#666666',
    danger: '#ff0000',
  },
} as const

export type Theme = typeof themes.dark
export type ThemeMode = keyof typeof themes
```

#### 1.2 Create CSS Variable System
```typescript
// src/styles/inject.ts
export function injectThemeVars(mode: ThemeMode) {
  const theme = themes[mode]
  const root = document.documentElement

  Object.entries(theme).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value)
  })
}
```

#### 1.3 Create Styled Component Primitives
```typescript
// src/components/primitives/Button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'danger'
}

export const Button = ({ variant = 'default', className, ...props }: ButtonProps) => {
  return (
    <button
      className={`btn btn-${variant} ${className || ''}`}
      {...props}
    />
  )
}
```

```css
/* src/styles/primitives.css */
.btn {
  padding: 0.25rem 0.5rem;
  font-family: monospace;
  font-size: 0.75rem;
  background-color: var(--bg);
  color: var(--fg);
  border: 1px solid var(--border);
  cursor: pointer;
}

.btn:hover {
  opacity: 0.7;
}

.btn-danger {
  color: var(--danger);
  border-color: var(--danger);
}
```

### Phase 2: Create Component Primitives

Build reusable styled primitives:

1. **`<Button>`** - Standard button with variants
2. **`<Input>`** - Text input with theme
3. **`<Panel>`** - Container with border
4. **`<Text>`** - Themed text with variants (body, label, subtle)
5. **`<Checkbox>`** - Themed checkbox
6. **`<Select>`** - Themed select dropdown

### Phase 3: Refactor Components by Priority

#### High Priority (most theme ternaries)
1. `PersonDetailPanel.tsx` (22 → ~5)
2. `TopBar.tsx` (21 → ~8)
3. `ClaimDetailPanel.tsx` (18 → ~5)
4. `ContextMenu.tsx` (11 → ~3)

#### Medium Priority
5. `SettingsModal.tsx` (10 → ~3)
6. `AddRelationshipPanel.tsx` (9 → ~3)
7. `Legend.tsx` (8 → ~3)
8. `AutocompleteInput.tsx` (7 → ~2)

#### Low Priority
9. `Sidebar.tsx` (6 → ~2)
10. Remaining components

### Phase 4: Remove Tailwind (Optional)

If keeping Tailwind:
- Use only for layout utilities (flex, grid, positioning)
- Remove from theme-dependent properties

If removing Tailwind:
- Replace utility classes with CSS equivalents
- Use CSS modules or vanilla CSS files
- Keep codebase dependency-light

## Implementation Strategy

### Step-by-step Execution

1. **Create theme system** (`src/styles/theme.ts`, `src/styles/inject.ts`)
2. **Add CSS variables** to global styles
3. **Build primitive components** (`src/components/primitives/`)
4. **Refactor one high-priority component** as proof of concept
5. **Iterate through remaining components**
6. **Remove theme ternaries** from all components
7. **Clean up unused Tailwind classes** (if decided)

### Migration Example

**Before:**
```tsx
<button
  onClick={handleClose}
  className="px-2 py-1"
  style={{
    border: `1px solid ${theme === 'dark' ? '#ffffff' : '#000000'}`,
    backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
    color: theme === 'dark' ? '#ffffff' : '#000000',
  }}
>
  close
</button>
```

**After:**
```tsx
<Button onClick={handleClose}>
  close
</Button>
```

### Estimated Impact

- **Lines of code removed**: ~400-500 lines of repetitive style logic
- **Components simplified**: All 13 components significantly cleaner
- **Maintainability**: Single source of truth for theme colors
- **Performance**: Marginal improvement (fewer inline style recalculations)
- **Developer experience**: Massive improvement (no more copy-paste styling)

## Alternative Approaches Considered

### 1. Keep Tailwind + Add Theme Plugin
- Pros: Familiar, fast to write
- Cons: Still requires className ternaries, CSS bundle bloat

### 2. Emotion / Styled Components
- Pros: Popular, well-documented
- Cons: Runtime overhead, adds dependencies

### 3. Plain CSS + BEM
- Pros: No dependencies, simple
- Cons: No type safety, manual class management

### 4. Recommended: CSS Variables + Primitives + Minimal Utils
- Pros: Zero dependencies, fast, type-safe, simple
- Cons: Requires building primitives from scratch

## Success Metrics

- [ ] Reduce `theme === 'dark'` occurrences from 122 to < 10
- [ ] All components use primitive components
- [ ] Single theme definition file
- [ ] CSS bundle size manageable
- [ ] No runtime performance regression
- [ ] Easy to add new theme variants

## Timeline Estimate

- **Phase 1**: 1-2 hours (foundation)
- **Phase 2**: 2-3 hours (primitives)
- **Phase 3**: 3-4 hours (component refactoring)
- **Phase 4**: 1-2 hours (Tailwind cleanup, optional)

**Total**: 7-11 hours of focused work

## Questions for Discussion

1. Keep Tailwind for layout utilities only, or remove completely?
2. Use CSS modules, vanilla CSS, or inline styles for primitives?
3. Priority on minimizing dependencies vs. developer convenience?
4. Should we support more than 2 themes in the future?

## Recommendation

**Go with CSS Variables + Primitive Components + Drop Tailwind**

Reasoning:
- Aligns with the minimalist, clean aesthetic of the app
- No runtime overhead
- Type-safe through TypeScript utilities
- Easy to maintain
- Single source of truth
- Can iterate quickly without fighting with Tailwind
