/**
 * Button primitive component
 */

import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'danger'
}

export const Button = ({ variant = 'default', className = '', ...props }: ButtonProps) => {
  const variantClass = variant === 'danger' ? 'btn-danger' : ''
  return (
    <button
      className={`btn ${variantClass} ${className}`}
      {...props}
    />
  )
}
