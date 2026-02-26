/**
 * Panel primitive components
 */

import React from 'react'

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'bordered' | 'subtle'
}

export const Panel = React.forwardRef<HTMLDivElement, PanelProps>(({ variant = 'default', className = '', ...props }, ref) => {
  const variantClass = variant === 'bordered' ? 'panel-bordered' : variant === 'subtle' ? 'panel-subtle' : 'panel'
  return (
    <div
      ref={ref}
      className={`${variantClass} ${className}`}
      {...props}
    />
  )
})
