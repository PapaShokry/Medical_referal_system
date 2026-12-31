/**
 * A date field that reads day first.
 *
 * The browser's own date control formats itself in the browser's locale, so an
 * Arabic page showed mm/dd/yyyy. This is a plain text field that says what it
 * wants and is converted on the way in by `toStoredDate`.
 */
export function DateField({
  name,
  placeholder,
  defaultValue,
  required,
}: {
  name: string;
  placeholder: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <input
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      dir="ltr"
      maxLength={10}
      placeholder={placeholder}
      defaultValue={defaultValue}
      required={required}
    />
  );
}
