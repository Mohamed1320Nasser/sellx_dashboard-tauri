import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * Google reCAPTCHA v2 checkbox ("أنا لست روبوت"), in Arabic.
 * Turned on by VITE_RECAPTCHA_SITE_KEY; without it nothing is shown (local development).
 * The server checks the answer (RECAPTCHA_SECRET in the API's .env).
 */
export const RECAPTCHA_SITE_KEY: string = (import.meta.env.VITE_RECAPTCHA_SITE_KEY || '').trim();

declare global {
    interface Window {
        grecaptcha?: {
            render: (el: HTMLElement, opts: Record<string, unknown>) => number;
            reset: (id?: number) => void;
        };
        __sellxRecaptchaReady?: () => void;
    }
}

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
    if (window.grecaptcha?.render) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
        window.__sellxRecaptchaReady = () => resolve();
        const s = document.createElement('script');
        s.src = 'https://www.google.com/recaptcha/api.js?onload=__sellxRecaptchaReady&render=explicit&hl=ar';
        s.async = true;
        s.defer = true;
        s.onerror = () => {
            loading = null;
            reject(new Error('recaptcha script failed'));
        };
        document.head.appendChild(s);
    });
    return loading;
}

export interface RecaptchaHandle {
    reset: () => void;
}

interface Props {
    /** the answer token, or '' when it expires or fails */
    onChange: (token: string) => void;
    error?: string;
}

const Recaptcha = forwardRef<RecaptchaHandle, Props>(({ onChange, error }, ref) => {
    const box = useRef<HTMLDivElement>(null);
    const widget = useRef<number | null>(null);
    const change = useRef(onChange);
    change.current = onChange;

    useImperativeHandle(ref, () => ({
        reset: () => {
            if (widget.current !== null) window.grecaptcha?.reset(widget.current);
            change.current('');
        },
    }));

    useEffect(() => {
        if (!RECAPTCHA_SITE_KEY) return;
        let alive = true;
        loadScript()
            .then(() => {
                if (!alive || !box.current || widget.current !== null || !window.grecaptcha) return;
                widget.current = window.grecaptcha.render(box.current, {
                    sitekey: RECAPTCHA_SITE_KEY,
                    callback: (t: string) => change.current(t),
                    'expired-callback': () => change.current(''),
                    'error-callback': () => change.current(''),
                });
            })
            .catch(() => change.current(''));
        return () => {
            alive = false;
        };
    }, []);

    if (!RECAPTCHA_SITE_KEY) return null;
    return (
        <div className="flex flex-col items-center gap-1">
            <div ref={box} />
            {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
    );
});

Recaptcha.displayName = 'Recaptcha';
export default Recaptcha;
