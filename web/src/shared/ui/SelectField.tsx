import type { SelectHTMLAttributes } from "react";

export type Option = { value: string; label: string };

export function SelectField({ label, options, placeholder, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: Option[]; placeholder?: string }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select {...props}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
