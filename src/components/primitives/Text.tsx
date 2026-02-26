/**
 * Text primitive components
 */

import React from 'react'

interface TextProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'subtle'
}

export const Text = ({ variant = 'default', className = '', ...props }: TextProps) => {
  const variantClass = variant === 'subtle' ? 'text-subtle' : 'text'
  return (
    <span
      className={`${variantClass} ${className}`}
      {...props}
    />
  )
}
