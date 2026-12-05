import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface NumberStepperInputProps {
    /** Kept as a string (not number) so the field can be blank or mid-edit
     * (e.g. "-" while typing a negative number) without fighting the user. */
    value: string;
    onChange: (value: string) => void;
    min?: number;
    max?: number;
    /** Amount +/- adjusts by, and the fallback starting point when the
     * field is empty and a step button is pressed. Defaults to 1. */
    step?: number;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    "aria-label"?: string;
}

// Only digits, an optional single leading "-", and an optional single ".".
const PARTIAL_NUMBER = /^-?\d*\.?\d*$/;

/**
 * A number field that can be typed into directly (as text — so it's never
 * stuck showing just a static counter) while still offering +/- buttons for
 * quick single-step adjustments. Used for every numeric field across the
 * post-property / post-PG forms (price, deposit, floor, beds, baths, etc.)
 * instead of a bare `<input type="number">`, which hides the spinner on
 * some browsers/devices and offers no quick-increment affordance at all.
 */
export function NumberStepperInput({
                                       value,
                                       onChange,
                                       min,
                                       max,
                                       step = 1,
                                       placeholder,
                                       disabled,
                                       className,
                                       ...aria
                                   }: NumberStepperInputProps) {
    const numeric = value.trim() === "" ? undefined : Number(value);
    const hasNumber = numeric !== undefined && Number.isFinite(numeric);

    const clamp = (n: number) => {
        let result = n;
        if (min !== undefined) result = Math.max(min, result);
        if (max !== undefined) result = Math.min(max, result);
        return result;
    };

    const handleStep = (delta: number) => {
        const base = hasNumber ? (numeric as number) : min ?? 0;
        const next = clamp(base + delta);
        // Keep whole numbers looking whole (avoid "5.0000000001" drift).
        onChange(Number.isInteger(step) ? String(Math.round(next)) : String(next));
    };

    const atMin = min !== undefined && hasNumber && (numeric as number) <= min;
    const atMax = max !== undefined && hasNumber && (numeric as number) >= max;

    return (
        <div
            className={cn(
                "flex h-10 items-center overflow-hidden rounded-md border border-input bg-background",
                disabled && "opacity-50",
                className
            )}
        >
            <button
                type="button"
                onClick={() => handleStep(-step)}
                disabled={disabled || atMin}
                className="flex h-full shrink-0 items-center px-3 text-muted-foreground transition-colors hover:bg-muted hover:text-primary disabled:pointer-events-none disabled:opacity-40"
                aria-label="Decrease"
            >
                <Minus className="h-4 w-4" />
            </button>

            <input
                type="text"
                inputMode="decimal"
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                onChange={(e) => {
                    const next = e.target.value;
                    if (next === "" || PARTIAL_NUMBER.test(next)) {
                        onChange(next);
                    }
                }}
                onBlur={() => {
                    if (!hasNumber) return;
                    const clamped = clamp(numeric as number);
                    if (clamped !== numeric) onChange(String(clamped));
                }}
                className="h-full min-w-0 flex-1 bg-transparent text-center text-sm font-medium outline-none [appearance:textfield]"
                {...aria}
            />

            <button
                type="button"
                onClick={() => handleStep(step)}
                disabled={disabled || atMax}
                className="flex h-full shrink-0 items-center px-3 text-muted-foreground transition-colors hover:bg-muted hover:text-primary disabled:pointer-events-none disabled:opacity-40"
                aria-label="Increase"
            >
                <Plus className="h-4 w-4" />
            </button>
        </div>
    );
}