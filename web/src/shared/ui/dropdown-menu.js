import { jsx as _jsx } from "react/jsx-runtime";
// shadcn/ui "dropdown-menu" component, generated for this app's Tailwind
// theme -- a thin, accessible wrapper around Radix's primitive so menus
// get focus trapping, keyboard nav (arrow keys, typeahead, Esc-to-close),
// and outside-click handling for free instead of hand-rolled state.
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { forwardRef } from "react";
import { cn } from "../../lib/utils";
export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuContent = forwardRef(({ className, sideOffset = 8, ...props }, ref) => (_jsx(DropdownMenuPrimitive.Portal, { children: _jsx(DropdownMenuPrimitive.Content, { ref: ref, sideOffset: sideOffset, className: cn("z-50 min-w-[220px] overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--popover))] p-1.5 text-[hsl(var(--foreground))] shadow-lg", "data-[state=open]:animate-[blocks-menu-in_0.12s_ease-out]", className), ...props }) })));
DropdownMenuContent.displayName = "DropdownMenuContent";
export const DropdownMenuLabel = forwardRef(({ className, ...props }, ref) => (_jsx(DropdownMenuPrimitive.Label, { ref: ref, className: cn("px-2.5 py-2 text-sm font-semibold", className), ...props })));
DropdownMenuLabel.displayName = "DropdownMenuLabel";
export const DropdownMenuItem = forwardRef(({ className, destructive, ...props }, ref) => (_jsx(DropdownMenuPrimitive.Item, { ref: ref, className: cn("flex cursor-pointer select-none items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium outline-none", "data-[highlighted]:bg-[hsl(var(--secondary))]", "data-[disabled]:pointer-events-none data-[disabled]:opacity-50", destructive ? "text-[hsl(var(--destructive))]" : undefined, className), ...props })));
DropdownMenuItem.displayName = "DropdownMenuItem";
export const DropdownMenuSeparator = forwardRef(({ className, ...props }, ref) => (_jsx(DropdownMenuPrimitive.Separator, { ref: ref, className: cn("my-1.5 h-px bg-[hsl(var(--border))]", className), ...props })));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
