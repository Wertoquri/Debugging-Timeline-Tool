import * as React from "react"
import { cn } from "@/lib/utils"
import { Search, X } from "lucide-react"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  error?: boolean
  errorMessage?: string
  clearable?: boolean
  onClear?: () => void
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, leftIcon, rightIcon, error, errorMessage, clearable, onClear, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false)
    const hasValue = props.value && props.value !== ''

    return (
      <div className="w-full">
        <div className="relative group">
          {/* Left Icon */}
          {leftIcon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none z-10">
              {leftIcon}
            </div>
          )}

          {/* Input Field */}
          <input
            type={type}
            className={cn(
              "flex h-12 w-full rounded-xl border-2 bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
              "hover:border-border/80",
              leftIcon ? "pl-11" : "",
              rightIcon || clearable ? "pr-11" : "",
              error 
                ? "border-destructive focus-visible:ring-destructive focus-visible:border-destructive" 
                : "border-border/60 focus-visible:border-primary focus-visible:ring-primary",
              isFocused && "shadow-lg shadow-primary/10",
              className
            )}
            ref={ref}
            onFocus={(e) => {
              setIsFocused(true)
              props.onFocus?.(e)
            }}
            onBlur={(e) => {
              setIsFocused(false)
              props.onBlur?.(e)
            }}
            {...props}
          />

          {/* Right Icon or Clear Button */}
          {(rightIcon || (clearable && hasValue && isFocused)) && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10">
              {clearable && hasValue && isFocused ? (
                <button
                  type="button"
                  onClick={onClear}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted/50"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                rightIcon
              )}
            </div>
          )}

          {/* Focus Glow Effect */}
          <div className={cn(
            "absolute inset-0 rounded-xl pointer-events-none transition-opacity duration-200",
            isFocused ? "opacity-100" : "opacity-0",
            error ? "shadow-[0_0_0_4px_rgba(239,68,68,0.1)]" : "shadow-[0_0_0_4px_rgba(99,102,241,0.1)]"
          )} />
        </div>

        {/* Error Message */}
        {error && errorMessage && (
          <p className="mt-1.5 text-xs text-destructive flex items-center gap-1.5 animate-in slide-in-from-top-2">
            <span className="inline-block w-1 h-1 rounded-full bg-destructive" />
            {errorMessage}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

// Search Input Component
interface SearchInputProps extends Omit<InputProps, 'leftIcon'> {
  onSearch?: (value: string) => void
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, onSearch, ...props }, ref) => {
    const handleClear = () => {
      props.onChange?.({ target: { value: '' } } as React.ChangeEvent<HTMLInputElement>)
      onSearch?.('')
    }

    return (
      <Input
        ref={ref}
        leftIcon={<Search className="w-4 h-4" />}
        clearable
        onClear={handleClear}
        className={className}
        {...props}
      />
    )
  }
)
SearchInput.displayName = "SearchInput"

export { Input, SearchInput }
