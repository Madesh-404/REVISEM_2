import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const TONE_MAP = {
  error: { className: 'banner-error', Icon: AlertCircle },
  warning: { className: 'banner-warning', Icon: AlertTriangle },
  success: { className: 'banner-success', Icon: CheckCircle2 },
  info: { className: 'banner-info', Icon: Info },
};

const ErrorBanner = ({ message, tone = 'error', onDismiss }) => {
  if (!message) {
    return null;
  }

  const { className, Icon } = TONE_MAP[tone] || TONE_MAP.error;

  return (
    <div className={`banner ${className}`} role={tone === 'error' ? 'alert' : 'status'}>
      <div className="banner-content">
        <Icon size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="icon-btn"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

export default ErrorBanner;
