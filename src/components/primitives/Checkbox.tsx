/**
 * Checkbox primitive component
 */

import React from 'react'

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Checkbox = ({ className = '', ...props }: CheckboxProps) => {
  return (
    <label className={`checkbox-container ${className}`}>
      <input 
        type="checkbox" 
        className="checkbox-input" 
        {...props} 
      />
      
      <span className="checkbox-visual">
        <span className="checkbox-square" />
      </span>
    </label>
  )
}

