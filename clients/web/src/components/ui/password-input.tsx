import { forwardRef, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useFieldContext } from './field-context'
import { Button } from './button'
import { Input, type InputProps } from './input'
import { cx } from './utils'

export type PasswordInputProps = Omit<InputProps, 'type'> & {
  /** Accessible name for the reveal toggle while the password is hidden. */
  showLabel?: string
  /** Accessible name for the reveal toggle while the password is visible. */
  hideLabel?: string
  /** Start with the password visible (rare; default hidden). */
  defaultVisible?: boolean
}

/**
 * Password field with a show / hide toggle (M7). Works inside `Field` (inherits id,
 * aria-describedby and aria-invalid) or standalone. Paste is never blocked.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { showLabel = 'Show password', hideLabel = 'Hide password', defaultVisible = false, className = '', id, disabled, ...props },
  ref,
) {
  const field = useFieldContext()
  const autoId = useId()
  const inputId = id ?? field?.id ?? autoId
  const [visible, setVisible] = useState(defaultVisible)

  return (
    <div className="relative">
      <Input
        ref={ref}
        id={inputId}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cx('pe-11', className)}
        {...props}
      />
      {/* Name comes from visually-hidden text (not aria-label) so label queries for the
          field itself ("Password") stay unambiguous for assistive tech and tests. */}
      <Button
        variant="ghost"
        size="sm"
        static
        aria-controls={inputId}
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 end-2 my-auto h-7 w-7 p-0"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        <span className="sr-only">{visible ? hideLabel : showLabel}</span>
      </Button>
    </div>
  )
})
