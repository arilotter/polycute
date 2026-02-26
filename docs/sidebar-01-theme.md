# Design System & Theming Guide

This document defines the visual design language and implementation patterns for polycute.

## Core Philosophy

**Brutalist minimalism.** Sharp edges, monospace everything, high contrast, no gradients, no shadows, no border-radius.

### Visual Principles

1. **Monospace typography everywhere** - Labels, buttons, inputs, panels. No exceptions.
2. **Sharp corners only** - Never use `border-radius` or `rounded` classes
3. **High contrast** - Pure black/white as primary colors
4. **Flat design** - No shadows, gradients, or depth effects
5. **Single-pixel borders** - Always `1px solid var(--border)`
6. **Semantic spacing** - Use consistent padding/margin values

## Theme System

### CSS Variables

All colors are defined as CSS custom properties and injected at runtime:

```typescript
// src/styles/theme.ts
export const themes = {
  dark: {
    bg: '#000000',           // Background
    fg: '#ffffff',           // Foreground text
    border: '#ffffff',       // Borders
    bgSubtle: '#111111',     // Subtle background (unused currently)
    fgSubtle: '#888888',     // Subtle text (unused currently)
    danger: '#ff0000',       // Danger/delete actions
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
```

### Usage

Always reference theme colors via CSS variables:

```css
/* ✓ Correct */
background-color: var(--bg);
color: var(--fg);
border: 1px solid var(--border);

/* ✗ Wrong */
background-color: #000000;
color: theme === 'dark' ? '#ffffff' : '#000000';
```

### Theme Switching

Theme is injected via `injectThemeVars()` which sets CSS custom properties on `:root`. Called once on load and when theme changes.

```typescript
// src/styles/theme.ts
export function injectThemeVars(mode: 'light' | 'dark') {
  const theme = themes[mode]
  const root = document.documentElement

  Object.entries(theme).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value)
  })
}
```

## Component Primitives

All UI components use a small set of primitive components defined in `src/components/primitives/`.

### Button

```tsx
import { Button } from './primitives'

// Standard button
<Button onClick={handleClick}>save</Button>

// Danger variant
<Button onClick={handleDelete} variant="danger">delete</Button>
```

Styling: `src/styles/primitives.css`
- Font: monospace, 0.75rem (12px)
- Padding: 0.25rem 0.5rem
- Border: 1px solid var(--border)
- Hover: opacity 0.7

### Input

```tsx
import { Input } from './primitives'

<Input
  value={name}
  onChange={(e) => setName(e.target.value)}
  placeholder="enter name"
/>
```

Styling:
- Font: monospace, 0.75rem
- Padding: 0.25rem 0.5rem
- Border: 1px solid var(--border)
- Background: var(--bg)
- Color: var(--fg)

### Panel

```tsx
import { Panel } from './primitives'

<Panel className="p-4">
  {/* content */}
</Panel>
```

Styling:
- Background: var(--bg)
- Border: 1px solid var(--border)
- No padding by default (add via className)

### Text

```tsx
import { Text } from './primitives'

<Text>normal text</Text>
<Text variant="label">label text</Text>
<Text variant="subtle">subtle text</Text>
```

Variants:
- `default`: var(--fg)
- `label`: var(--fg), font-weight bold
- `subtle`: opacity 0.6

### Checkbox

```tsx
import { Checkbox } from './primitives/Checkbox'

<Checkbox
  checked={isChecked}
  onChange={() => setIsChecked(!isChecked)}
/>
```

Styling:
- Custom checkbox rendering (not native input)
- Border: 1px solid var(--border)
- Checked: filled with var(--fg)

### Select

```tsx
import { Select } from './primitives'

<Select value={selected} onChange={(e) => setSelected(e.target.value)}>
  <option value="a">option a</option>
  <option value="b">option b</option>
</Select>
```

Styling:
- Font: monospace, 0.75rem
- Border: 1px solid var(--border)
- Background: var(--bg)

## Layout Patterns

### Fixed Positioning

Use absolute positioning for fixed UI elements:

```tsx
// Top bar
<div className="absolute top-0 left-0 right-0" style={{ height: '33px' }}>

// Sidebar
<div className="absolute top-[33px] left-0 bottom-0" style={{ width: '193px' }}>

// Main content
<div className="absolute top-[33px] left-[193px] right-0 bottom-0">
```

### Borders

Always use CSS variables for borders:

```tsx
style={{
  borderRight: '1px solid var(--border)',
  borderBottom: '1px solid var(--border)',
}}
```

Set `borderTop: 'none'` etc. explicitly when needed to avoid conflicts.

### Spacing

Common spacing values (in CSS or Tailwind):
- `0.25rem` / `p-1` - Tight padding
- `0.5rem` / `p-2` - Default padding
- `0.75rem` / `p-3` - Comfortable padding
- `1rem` / `p-4` - Spacious padding

## Anti-Patterns

### ✗ Don't Use Theme Ternaries

```tsx
// ✗ Wrong
<div style={{
  backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
  color: theme === 'dark' ? '#ffffff' : '#000000',
}}>
```

```tsx
// ✓ Correct
<div style={{
  backgroundColor: 'var(--bg)',
  color: 'var(--fg)',
}}>
```

### ✗ Don't Use border-radius

```tsx
// ✗ Wrong
<button className="rounded-lg">

// ✓ Correct
<button>
```

### ✗ Don't Mix Styling Approaches

```tsx
// ✗ Wrong - mixing Tailwind and inline styles for same property
<div className="bg-black" style={{ backgroundColor: '#000000' }}>

// ✓ Correct - use one approach
<div style={{ backgroundColor: 'var(--bg)' }}>
```

### ✗ Don't Hardcode Colors

```tsx
// ✗ Wrong
<div style={{ borderColor: '#ffffff' }}>

// ✓ Correct
<div style={{ borderColor: 'var(--border)' }}>
```

## Component Guidelines

### Building New Components

1. Use primitive components (`Button`, `Input`, `Panel`, etc.)
2. Reference theme via CSS variables only
3. Use monospace font (font-mono or primitives handle this)
4. Sharp corners always (no border-radius)
5. Consistent spacing (0.25rem, 0.5rem, 0.75rem, 1rem)

### Example Component

```tsx
import { Button, Input, Panel } from './primitives'

export function MyComponent() {
  return (
    <Panel className="p-3 font-mono text-xs">
      <div className="mb-2 font-bold">Title</div>
      <Input placeholder="enter value" />
      <div className="flex gap-2 mt-2">
        <Button>cancel</Button>
        <Button variant="danger">delete</Button>
      </div>
    </Panel>
  )
}
```

## Tailwind Usage

Tailwind is used **only** for:
- Layout utilities (`flex`, `grid`, `absolute`, `relative`)
- Spacing utilities (`p-*`, `m-*`, `gap-*`)
- Typography sizing (`text-xs`, `text-sm`)
- Font family (`font-mono`)

Tailwind is **not** used for:
- Colors (use CSS variables)
- Borders (use inline styles with CSS variables)
- Rounded corners (we don't use them)
- Shadows (we don't use them)

## Adding New Themes

To add a new theme (e.g., "high-contrast"):

1. Add to `themes` object in `src/styles/theme.ts`:
   ```typescript
   export const themes = {
     dark: { /* ... */ },
     light: { /* ... */ },
     highContrast: {
       bg: '#000000',
       fg: '#ffff00',
       border: '#ffff00',
       // ...
     },
   }
   ```

2. Update `ThemeMode` type:
   ```typescript
   export type ThemeMode = 'dark' | 'light' | 'highContrast'
   ```

3. Add UI to select it in `TopBar.tsx` or `SettingsModal.tsx`

That's it! All components automatically support the new theme via CSS variables.

## File Structure

```
src/
├── styles/
│   ├── theme.ts          # Theme definitions + injection
│   ├── primitives.css    # Primitive component styles
│   └── index.css         # Global styles
├── components/
│   ├── primitives/       # Reusable primitive components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Panel.tsx
│   │   ├── Text.tsx
│   │   ├── Checkbox.tsx
│   │   └── Select.tsx
│   └── [features]        # Feature components use primitives
```

## Summary

- **Brutalist aesthetic**: Sharp, monospace, high contrast, no frills
- **CSS variables**: Single source of truth for theme colors
- **Primitive components**: Reusable, styled building blocks
- **No theme ternaries**: CSS variables handle theme switching
- **No border-radius**: Sharp corners only
- **Minimal dependencies**: CSS + primitives, no CSS-in-JS runtime
