/** Fills `{name}` placeholders; unknown placeholders are left as they are. */
export function format(template, vars) {
    return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}
/**
 * Locale for dates and times. Bangla gets Bangla month and day names but keeps
 * Latin digits; English keeps the browser's own format.
 */
export function dateLocale(language) {
    return language.toLowerCase().startsWith("bn") ? "bn-BD-u-nu-latn" : undefined;
}
// Blocks answers "[ KEY MISSING ]" (or an empty value) for a key it hasn't published yet, for a
// while after a push. Those fall back to the app's own dictionary instead of showing on screen.
export function usableCloudText(value) {
    if (!value || !value.trim() || /^\[\s*KEY MISSING\s*\]$/i.test(value.trim()))
        return undefined;
    return value;
}
