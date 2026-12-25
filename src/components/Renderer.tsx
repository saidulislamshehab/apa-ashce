import { Component, type ReactNode } from 'react';
import { MonitorX, RotateCcw, Home } from 'lucide-react';
import { useLanguage } from './UI';

export function checkWebGL() {
  const canvas = document.createElement('canvas');
  const gl =
    canvas.getContext('webgl2') ||
    canvas.getContext('webgl') ||
    canvas.getContext('experimental-webgl');
  if (!gl || (gl as WebGLRenderingContext).isContextLost?.()) {
    throw Error('WebGL unavailable');
  }
}

export class RendererBoundary extends Component<{ children: ReactNode; fail: (error: unknown) => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.fail(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Recovery({ retry, back, error }: { retry: () => void; back: () => void; error: unknown }) {
  const { bn, t } = useLanguage();
  const webgl = error instanceof Error && /webgl|context lost/i.test(error.message);
  return (
    <div className="overlay">
      <section role="alert" className="compact">
        <MonitorX size={36} color="var(--gold)" />
        <h2>{bn ? 'থ্রিডি চালু হয়নি' : webgl ? 'WebGL unavailable' : '3D interrupted'}</h2>
        <p>
          {bn
            ? 'ইন্টারনেট সংযোগ পরীক্ষা করুন। ব্রাউজারে হার্ডওয়্যার অ্যাক্সেলারেশন চালু করে আবার চেষ্টা করুন।'
            : 'Check your connection and enable hardware acceleration in a WebGL 2 browser. Close other 3D tabs or reload if the problem continues.'}
        </p>
        <button className="btn primary" onClick={retry}>
          <RotateCcw />
          {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
        </button>
        <button className="btn" onClick={back}>
          <Home />
          {t.mainMenu}
        </button>
      </section>
    </div>
  );
}
