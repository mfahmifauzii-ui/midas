import { codeInputSchema } from './code-input.js';

/** OTP Input (Modula WDS OtpInput): six Code Cells showing the one-time code. See code-input.js. */
export const OTP_INPUT = codeInputSchema({ id: 'antd-otp-input', name: 'OTP Input', length: 6, masked: false });
