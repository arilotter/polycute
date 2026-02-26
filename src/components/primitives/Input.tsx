/**
 * Input primitive components
 */

import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className = '', ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={`input ${className}`}
      {...props}
    />
  )
})

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = ({ className = '', ...props }: TextareaProps) => {
  return (
    <textarea
      className={`textarea ${className}`}
      {...props}
    />
  )
}