import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { v7 as uuidv7 } from 'uuid';

declare global {
  interface Window {
    generateUUIDv7: () => string;
  }
}

window.generateUUIDv7 = uuidv7;

function requireElement<T extends HTMLElement>(
  id: string,
  isExpectedType: (element: HTMLElement) => element is T
): T {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement) || !isExpectedType(element)) {
    throw new Error(`Required authentication element "${id}" is missing or has the wrong type.`);
  }
  return element;
}

function requireHtmlElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Required authentication element "${id}" is missing.`);
  }
  return element;
}

const authContainer = requireHtmlElement('auth-container');
const appContainer = requireHtmlElement('app-container');
const authFeedback = requireHtmlElement('auth-feedback');
const appStatus = requireHtmlElement('app-status');
const userEmail = requireHtmlElement('user-email');
const loginForm = requireElement('login-form', (element): element is HTMLFormElement => element instanceof HTMLFormElement);
const registerForm = requireElement('register-form', (element): element is HTMLFormElement => element instanceof HTMLFormElement);
const loginTab = requireElement('show-login', (element): element is HTMLButtonElement => element instanceof HTMLButtonElement);
const registerTab = requireElement('show-register', (element): element is HTMLButtonElement => element instanceof HTMLButtonElement);
const logoutButton = requireElement('logout-button', (element): element is HTMLButtonElement => element instanceof HTMLButtonElement);

let supabaseConfigurationError = '';

function showAuthFeedback(message: string, state: 'info' | 'error' = 'info'): void {
  authFeedback.textContent = message;
  authFeedback.dataset.state = state;
  authFeedback.hidden = message.length === 0;
}

function showAppStatus(message: string, state: 'info' | 'error' = 'info'): void {
  appStatus.textContent = message;
  appStatus.dataset.state = state;
}

function showLogin(): void {
  loginForm.style.display = 'block';
  registerForm.style.display = 'none';
  loginTab.classList.add('active');
  registerTab.classList.remove('active');
  loginTab.setAttribute('aria-pressed', 'true');
  registerTab.setAttribute('aria-pressed', 'false');
  showAuthFeedback(supabaseConfigurationError, supabaseConfigurationError ? 'error' : 'info');
}

function showRegister(): void {
  loginForm.style.display = 'none';
  registerForm.style.display = 'block';
  loginTab.classList.remove('active');
  registerTab.classList.add('active');
  loginTab.setAttribute('aria-pressed', 'false');
  registerTab.setAttribute('aria-pressed', 'true');
  showAuthFeedback(supabaseConfigurationError, supabaseConfigurationError ? 'error' : 'info');
}

function setFormBusy(form: HTMLFormElement, busy: boolean): void {
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!submitButton) {
    throw new Error('Authentication form is missing its submit button.');
  }
  submitButton.disabled = busy;
  submitButton.setAttribute('aria-busy', String(busy));
}

function authErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Không thể kết nối dịch vụ xác thực. Vui lòng thử lại.';
  }

  if (error.message.includes('Invalid login credentials')) {
    return 'Email hoặc mật khẩu không chính xác.';
  }
  if (error.message.includes('Email not confirmed')) {
    return 'Hãy xác nhận địa chỉ email trước khi đăng nhập.';
  }
  if (error.message.includes('User already registered')) {
    return 'Email này đã có tài khoản. Hãy chuyển sang Đăng nhập.';
  }
  if (error.message.includes('Password should be at least')) {
    return 'Mật khẩu chưa đạt độ dài tối thiểu do hệ thống yêu cầu.';
  }
  return error.message;
}

function createSupabaseClient(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    supabaseConfigurationError = 'Chưa cấu hình Supabase. Hãy tạo file .env.local theo hướng dẫn rồi tải lại trang.';
    showAuthFeedback(supabaseConfigurationError, 'error');
    return null;
  }

  try {
    const parsedUrl = new URL(url);
    const isLocalDevelopment = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';
    if (parsedUrl.protocol !== 'https:' && !(isLocalDevelopment && parsedUrl.protocol === 'http:')) {
      throw new Error('URL Supabase phải sử dụng HTTPS.');
    }

    return createClient(url, key, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
  } catch (error) {
    supabaseConfigurationError = `Cấu hình Supabase không hợp lệ: ${authErrorMessage(error)}`;
    showAuthFeedback(supabaseConfigurationError, 'error');
    return null;
  }
}

function setAuthenticatedUser(user: { id: string; email?: string } | null): void {
  authContainer.style.display = user ? 'none' : 'block';
  appContainer.style.display = user ? 'block' : 'none';
  userEmail.textContent = user?.email ?? '';

  document.dispatchEvent(new CustomEvent('app:auth-state', {
    detail: { userId: user?.id ?? null }
  }));
}

loginTab.addEventListener('click', showLogin);
registerTab.addEventListener('click', showRegister);
showLogin();

document.addEventListener('app:local-state-error', event => {
  const detail = (event as CustomEvent<{ message?: string }>).detail;
  showAppStatus(
    `Không thể đọc dữ liệu cục bộ; dữ liệu chưa bị ghi đè. ${detail?.message ?? 'Hãy tải lại trang hoặc khôi phục bản sao lưu.'}`,
    'error'
  );
  appContainer
    .querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>(
      'input, select, button:not(#logout-button)'
    )
    .forEach(control => {
      control.disabled = true;
    });
});

const supabase = createSupabaseClient();
if (!supabase) {
  for (const form of [loginForm, registerForm]) {
    const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!submitButton) {
      throw new Error('Authentication form is missing its submit button.');
    }
    submitButton.disabled = true;
  }
  for (const form of [loginForm, registerForm]) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      showAuthFeedback(supabaseConfigurationError, 'error');
    });
  }
} else {
  document.addEventListener('app:local-state-ready', () => {
    appContainer
      .querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>(
        'input, select, button:not(#logout-button)'
      )
      .forEach(control => {
        control.disabled = false;
      });
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    setAuthenticatedUser(session?.user ?? null);
    if (session?.user) {
      showAppStatus('Dữ liệu giao dịch hiện lưu riêng trên thiết bị này; đồng bộ đám mây sẽ được bật ở bước tiếp theo.');
    }
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const email = new FormData(loginForm).get('email');
    const password = new FormData(loginForm).get('password');
    if (typeof email !== 'string' || typeof password !== 'string') {
      showAuthFeedback('Vui lòng nhập email và mật khẩu.', 'error');
      return;
    }

    setFormBusy(loginForm, true);
    showAuthFeedback('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        showAuthFeedback(authErrorMessage(error), 'error');
      }
    } catch (error) {
      showAuthFeedback(authErrorMessage(error), 'error');
    } finally {
      setFormBusy(loginForm, false);
    }
  });

  registerForm.addEventListener('submit', async event => {
    event.preventDefault();
    const data = new FormData(registerForm);
    const email = data.get('email');
    const password = data.get('password');
    const confirmation = data.get('confirmation');
    if (typeof email !== 'string' || typeof password !== 'string' || typeof confirmation !== 'string') {
      showAuthFeedback('Vui lòng nhập đầy đủ email và mật khẩu.', 'error');
      return;
    }
    if (password !== confirmation) {
      showAuthFeedback('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    if (password.length < 8) {
      showAuthFeedback('Mật khẩu cần có ít nhất 8 ký tự.', 'error');
      return;
    }

    setFormBusy(registerForm, true);
    showAuthFeedback('');
    try {
      const { data: result, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: new URL(window.location.pathname, window.location.origin).toString()
        }
      });
      if (error) {
        showAuthFeedback(authErrorMessage(error), 'error');
      } else if (!result.session) {
        registerForm.reset();
        showLogin();
        showAuthFeedback('Tài khoản đã được tạo. Hãy kiểm tra email để xác nhận trước khi đăng nhập.');
      }
    } catch (error) {
      showAuthFeedback(authErrorMessage(error), 'error');
    } finally {
      setFormBusy(registerForm, false);
    }
  });

  logoutButton.addEventListener('click', async () => {
    if (!window.confirm('Bạn có chắc muốn đăng xuất?')) {
      return;
    }

    logoutButton.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        showAppStatus(`Đăng xuất không thành công: ${authErrorMessage(error)}`, 'error');
      }
    } catch (error) {
      showAppStatus(`Đăng xuất không thành công: ${authErrorMessage(error)}`, 'error');
    } finally {
      logoutButton.disabled = false;
    }
  });
}
