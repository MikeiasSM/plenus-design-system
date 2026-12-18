import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { Field } from '../Field';
import { useMergedRefs } from '../../../hooks/useMergedRefs';
import { blockRepeatedPress } from '../../../utils/press/press';
import styles from './InputPassword.module.css';

export type InputPasswordSize = 'sm' | 'md' | 'lg';

export interface InputPasswordProps extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'size'> {
  /** Ao lado do campo, na mesma linha, como o botao que o completa. Fica fora da descricao do campo. */
  aside?: ReactNode;
  error?: string;
  hint?: string;
  label?: string;
  /** Ao lado do rotulo e fora dele, como o link de recuperar a senha. Nao entra no nome do campo. */
  labelAddon?: ReactNode;
  allowCopy?: boolean;
  onValidationChange?: (message?: string) => void;
  /** O texto a cada mudanca, ao lado do `onChange` nativo. */
  onValueChange?: (value: string) => void;
  showToggle?: boolean;
  validate?: (value: string) => string | undefined;
  validateOnBlur?: boolean;
  size?: InputPasswordSize;
}

export function InputPassword({
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  allowCopy = false,
  aside,
  className,
  defaultValue,
  disabled = false,
  error,
  hint,
  id: providedId,
  label,
  labelAddon,
  maxLength,
  onChange,
  onCopy,
  onCut,
  onBlur,
  onValidationChange,
  onValueChange,
  required = false,
  showToggle = true,
  size = 'md',
  validate,
  validateOnBlur = true,
  value,
  ref,
  ...props
}: InputPasswordProps) {
  const [visible, setVisible] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(inputRef, ref);
  const displayedError = error ?? validationMessage;
  const inputClasses = [
    styles.input,
    styles[size],
    showToggle && styles.withToggle,
    displayedError && styles.error,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    const form = inputRef.current?.form;

    if (!form) {
      return;
    }

    function ocultar() {
      setVisible(false);
    }

    form.addEventListener('submit', ocultar);

    return () => form.removeEventListener('submit', ocultar);
  }, []);

  function runValidation(nextValue: string) {
    const message = validate?.(nextValue);

    setValidationMessage(message);
    onValidationChange?.(message);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    if (validate && (blurred || !validateOnBlur)) {
      runValidation(event.target.value);
    }
    onChange?.(event);
    onValueChange?.(event.target.value);
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    setBlurred(true);
    if (validate && validateOnBlur) {
      runValidation(event.target.value);
    }
    onBlur?.(event);
  }

  function handleCopy(event: ClipboardEvent<HTMLInputElement>) {
    onCopy?.(event);
    if (!allowCopy) {
      event.preventDefault();
    }
  }

  function handleCut(event: ClipboardEvent<HTMLInputElement>) {
    onCut?.(event);
    if (!allowCopy) {
      event.preventDefault();
    }
  }

  return (
    <Field
      aria-describedby={ariaDescribedBy}
      aside={aside}
      error={displayedError}
      hint={hint}
      id={providedId}
      label={label}
      labelAddon={labelAddon}
      maxLength={maxLength}
      required={required}
    >
      {({ id, describedBy, invalid }) => (
        <div className={styles.control}>
          <input
            {...props}
            autoComplete={props.autoComplete ?? 'current-password'}
            className={inputClasses}
            defaultValue={defaultValue}
            disabled={disabled}
            id={id}
            ref={mergedRef}
            aria-describedby={describedBy}
            aria-invalid={invalid || ariaInvalid}
            maxLength={maxLength}
            onChange={handleChange}
            onCopy={handleCopy}
            onCut={handleCut}
            onBlur={handleBlur}
            required={required}
            type={visible ? 'text' : 'password'}
            value={value}
          />
          {showToggle && (
            <button
              className={styles.toggle}
              type="button"
              aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
              disabled={disabled}
              onClick={() => setVisible((current) => !current)}
              onKeyDown={blockRepeatedPress}
            >
              {visible ? 'Ocultar' : 'Mostrar'}
            </button>
          )}
        </div>
      )}
    </Field>
  );
}
