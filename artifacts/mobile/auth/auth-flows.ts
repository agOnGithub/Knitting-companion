export type FlowResult = { ok: true } | { ok: false; error: string };

type ApiResult = { error?: { message?: string } | null } | void;

function apiError(result: ApiResult): string | null {
  return result && result.error ? result.error.message || 'The request could not be completed.' : null;
}

function thrownError(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function usernameValidationError(username: string): string | null {
  return /^[a-zA-Z0-9_]{3,24}$/.test(username.trim())
    ? null
    : 'Choose a username with 3–24 letters, numbers, or underscores.';
}

export function canSubmitSignUpDetails(
  username: string,
  emailAddress: string,
  password: string,
): boolean {
  return Boolean(username.trim() && emailAddress.trim() && password.length >= 8);
}

export function canSubmitSignUpCode(code: string): boolean {
  return code.trim().length >= 4;
}

export type PasswordResetStage = 'email' | 'code' | 'password';

export function canSubmitPasswordReset(
  stage: PasswordResetStage,
  emailAddress: string,
  code: string,
  password: string,
): boolean {
  if (stage === 'email') return Boolean(emailAddress.trim());
  if (stage === 'code') return Boolean(code.trim());
  return password.length >= 8;
}

export async function beginUsernameSignUp(
  input: { username: string; emailAddress: string; password: string },
  api: {
    create: (input: { username: string; emailAddress: string; password: string }) => Promise<ApiResult>;
    sendVerification: () => Promise<ApiResult>;
  },
): Promise<FlowResult> {
  const username = input.username.trim();
  const validationError = usernameValidationError(username);
  if (validationError) return { ok: false, error: validationError };

  try {
    const created = await api.create({
      username,
      emailAddress: input.emailAddress.trim(),
      password: input.password,
    });
    const createError = apiError(created);
    if (createError) return { ok: false, error: createError };

    const sent = await api.sendVerification();
    const sendError = apiError(sent);
    if (sendError) return { ok: false, error: sendError };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: thrownError(error, 'Your account could not be created.') };
  }
}

export async function verifySignUpEmail(
  input: {
    code: string;
    verify: (input: { code: string }) => Promise<ApiResult>;
    isComplete: () => boolean;
    finalize: () => Promise<unknown>;
  },
): Promise<FlowResult> {
  try {
    const result = await input.verify({ code: input.code.trim() });
    const verificationError = apiError(result);
    if (verificationError) return { ok: false, error: verificationError };
    if (!input.isComplete()) {
      return { ok: false, error: 'Your account needs another step before it can be finished.' };
    }
    await input.finalize();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: thrownError(error, 'That code could not be verified.') };
  }
}

export async function requestPasswordReset(
  emailAddress: string,
  api: {
    create: (input: { identifier: string }) => Promise<ApiResult>;
    sendCode: () => Promise<ApiResult>;
  },
): Promise<FlowResult> {
  try {
    const created = await api.create({ identifier: emailAddress.trim() });
    const createError = apiError(created);
    if (createError) return { ok: false, error: createError };

    const sent = await api.sendCode();
    const sendError = apiError(sent);
    if (sendError) return { ok: false, error: sendError };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: thrownError(error, 'A reset code could not be sent.') };
  }
}

export async function verifyPasswordResetCode(
  code: string,
  verify: (input: { code: string }) => Promise<ApiResult>,
): Promise<FlowResult> {
  try {
    const result = await verify({ code: code.trim() });
    const verificationError = apiError(result);
    return verificationError ? { ok: false, error: verificationError } : { ok: true };
  } catch (error) {
    return { ok: false, error: thrownError(error, 'That code could not be verified.') };
  }
}

export async function submitPasswordReset(
  password: string,
  input: {
    submit: (input: { password: string }) => Promise<ApiResult>;
    isComplete: () => boolean;
    finalize: () => Promise<unknown>;
  },
): Promise<FlowResult> {
  try {
    const result = await input.submit({ password });
    const submitError = apiError(result);
    if (submitError) return { ok: false, error: submitError };
    if (!input.isComplete()) {
      return { ok: false, error: 'Your password reset needs another step before it can be finished.' };
    }
    await input.finalize();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: thrownError(error, 'Your password could not be changed.') };
  }
}
