import { useEffect, useState, type FormEvent } from 'react';
import { getIdTokenResult, onAuthStateChanged, signInWithCustomToken, signOut, type User } from 'firebase/auth';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { getFirebaseRuntime, getWorkerUrl, type FirebaseRuntime } from '../../lib/firebase';
import { AdminPanel } from './AdminPanel';

export function AdminGate() {
  const [runtime, setRuntime] = useState<FirebaseRuntime | null>(null);
  const [admin, setAdmin] = useState<User | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let stop = () => {};
    let live = true;
    getFirebaseRuntime()
      .then((services) => {
        if (!live) return;
        setRuntime(services);
        stop = onAuthStateChanged(services.auth, async (user) => {
          if (!user) {
            setAdmin(null);
            setChecking(false);
            return;
          }
          try {
            const token = await getIdTokenResult(user, true);
            if (token.claims.admin === true && token.claims.username === 'ezra') setAdmin(user);
            else {
              setAdmin(null);
              await signOut(services.auth);
              if (!user.isAnonymous) setError('هذا الحساب لا يحمل صلاحية المدير.');
            }
          } catch {
            setAdmin(null);
            setError('تعذر التحقق من صلاحيات الحساب.');
          } finally {
            setChecking(false);
          }
        });
      })
      .catch(() => {
        setError('Worker وإعداد Firebase غير مهيأين بعد.');
        setChecking(false);
      });
    return () => {
      live = false;
      stop();
    };
  }, []);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    if (!runtime) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${getWorkerUrl()}/admin/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'ezra', password }),
      });
      const result = (await response.json()) as {
        customToken?: string;
        error?: string;
        diagnostic?: string;
        diagnosticCode?: string;
        firstLogin?: boolean;
      };
      if (!response.ok || !result.customToken) {
        const messages: Record<string, string> = {
          invalid_credentials:
            'بيانات الدخول غير مطابقة. تأكد من إدخال كلمة المرور التي اخترتها أول مرة، مع لغة لوحة المفاتيح والمسافات، من دون إرسالها هنا.',
          admin_setup_conflict: 'اكتمل الإعداد الأولي؛ استخدم كلمة المرور التي حُفظت أولًا.',
          admin_backend_not_configured: 'اعتماد Firebase الإداري غير مضبوط على Worker.',
          admin_store_unavailable:
            'تعذر على Worker الوصول إلى سجل EZRA في Firestore؛ هذه مشكلة خدمة وليست دليلًا على أن كلمة المرور خاطئة.',
          admin_auth_unavailable:
            'تعذرت خدمة المصادقة بين Worker وFirebase (503)؛ هذا لا يثبت أن كلمة المرور خاطئة. إذا كانت هذه أول محاولة، استخدم كلمة المرور نفسها التي اخترتها أول مرة ولا تنشئ بديلة.',
          origin_not_allowed: 'عنوان الموقع غير مسموح به في إعداد Worker؛ تحقق من إعداد SITE_ORIGIN.',
        };
        const diagnostics: Record<string, string> = {
          service_account_parse: 'قراءة إعداد حساب الخدمة والتحقق من المشروع',
          private_key_import: 'تحويل المفتاح الخاص إلى مفتاح توقيع صالح',
          jwt_sign: 'توقيع رمز حساب الخدمة محليًا',
          google_oauth_request: 'إرسال طلب اعتماد إلى Google',
          google_oauth_response: 'استجابة Google لطلب اعتماد الخدمة',
          firestore_read: 'إرسال طلب قراءة سجل المدير إلى Firestore',
          password_hash: 'حساب تحقق كلمة المرور داخل Worker',
          create_admin_record: 'حفظ سجل المدير الأولي في Firestore',
          sign_custom_token: 'توقيع رمز جلسة Firebase',
        };
        const message = messages[result.error || ''] || `تعذر إكمال طلب تسجيل الدخول (HTTP ${response.status}).`;
        const diagnostic = diagnostics[result.diagnostic || ''];
        const diagnosticCode = result.diagnosticCode ? ` رمز التشخيص: ${result.diagnosticCode}.` : '';
        throw new Error(
          result.error === 'admin_auth_unavailable' && diagnostic
            ? `${message} المرحلة المتعثرة: ${diagnostic}.${diagnosticCode}`
            : message,
        );
      }
      let credential;
      try {
        credential = await signInWithCustomToken(runtime.auth, result.customToken);
      } catch {
        throw new Error(
          'استجاب Worker لكن Firebase لم يُنشئ جلسة EZRA. هذه مشكلة ربط أو مصادقة خدمة، وليست تأكيدًا على خطأ كلمة المرور.',
        );
      }
      const claims = await getIdTokenResult(credential.user, true);
      if (claims.claims.admin !== true || claims.claims.username !== 'ezra') {
        await signOut(runtime.auth);
        throw new Error('تعذر إثبات صلاحية EZRA.');
      }
      setAdmin(credential.user);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'تعذر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  };

  if (admin && runtime) {
    return (
      <AdminPanel
        db={runtime.db}
        workerUrl={getWorkerUrl() || ''}
        user={admin}
        onSignOut={() => signOut(runtime.auth)}
      />
    );
  }

  return (
    <main className="page admin-login">
      <div className="admin-login-card">
        <div className="admin-login-badge" aria-hidden="true">
          <ShieldCheck size={26} />
        </div>
        <div>
          <span className="eyebrow">مساحة الإدارة المحمية</span>
          <h1>دخول EZRA</h1>
        </div>
        <p>
          اسم المستخدم ثابت: <code>ezra</code>. عند أول تسجيل دخول تُحفظ كلمة المرور التي تختارها ككلمة المرور
          الأساسية. استخدم كلمة مرور لا تقل عن 12 محرفًا.
        </p>
        {checking && <p>جارٍ التحقق من الجلسة…</p>}
        {!getWorkerUrl() && <p className="alert">Worker Cloudflare غير مضبوط.</p>}
        <form onSubmit={login}>
          <label>
            اسم المستخدم
            <input value="ezra" readOnly aria-readonly="true" />
          </label>
          <label>
            كلمة المرور الرئيسية
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={12}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>
          <button className="cta" disabled={busy || !runtime || checking}>
            {busy ? 'جارٍ التحقق…' : 'دخول EZRA'}
          </button>
        </form>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
