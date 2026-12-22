import { codeInputSchema } from './code-input.js';

/** PIN Input (Modula WDS PinInput): four Code Cells showing the PIN, masked by default. See code-input.js. */
export const PIN_INPUT = codeInputSchema({ id: 'antd-pin-input', name: 'PIN Input', length: 4, masked: true });
