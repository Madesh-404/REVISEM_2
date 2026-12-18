import { Loader2 } from 'lucide-react';

const LoadingState = ({ message = 'Loading...', fullPage = false }) => {
  return (
    <div
      className="state-box"
      style={
        fullPage
          ? { minHeight: '100vh', border: 'none', borderRadius: 0, justifyContent: 'center' }
          : undefined
      }
      role="status"
      aria-live="polite"
    >
      <span className="state-icon" aria-hidden="true">
        <Loader2 size={20} className="spinner" />
      </span>
      <p className="state-title">{message}</p>
    </div>
  );
};

export default LoadingState;
