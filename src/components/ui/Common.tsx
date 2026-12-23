import React from 'react';
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import type { ToastMessage } from '../../context/EMSContext';

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }> = ({
  className = '',
  hover = false,
  children,
  ...props
}) => (
  <div className={`ems-card ${hover ? 'ems-card-hover' : ''} ${className}`} {...props}>
    {children}
  </div>
);

export const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold tracking-tight ${className}`}>
    {children}
  </span>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger' | 'mint';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const variants = {
    primary: 'bg-[#1A120F] text-white hover:bg-[#312520]',
    dark: 'bg-[#1A120F] text-white hover:bg-[#312520]',
    secondary: 'bg-white text-[#1A120F] border border-[#E4E2DD] hover:bg-[#F7F6F3] hover:border-[#CFCCC6]',
    ghost: 'bg-transparent text-[#57504C] hover:bg-[#EFEDE9] hover:text-[#1A120F]',
    danger: 'bg-[#C4314B] text-white hover:bg-[#A6263E]',
    mint: 'bg-[#6DB6F4] text-[#0E2438] hover:bg-[#52A5EE]',
  };
  const sizes = {
    sm: 'px-3.5 py-1.5 text-[12.5px] rounded-full gap-1.5',
    md: 'px-4.5 py-2 text-[13px] rounded-full gap-2',
    lg: 'px-5.5 py-2.5 text-sm rounded-full gap-2',
  };
  return (
    <button
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, actions }) => (
  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-[24px] font-medium tracking-tight text-[#1A120F]">{title}</h1>
        {badge}
      </div>
      {subtitle && <p className="mt-0.5 text-[13.5px] text-[#6B6460]">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl' | '2xl' | 'full';
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children, footer }) => {
  if (!open) return null;
  const maxW = {
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
    full: 'max-w-6xl',
  }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A120F]/50 p-3 backdrop-blur-[2px] no-print" onClick={onClose}>
      <div
        className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[22px] border border-[#E9E7E3] bg-white shadow-2xl ${maxW}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#EFECE8] px-6 py-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1A120F]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#6B6460]">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-[#6B6460] transition hover:bg-[#F3F1ED] hover:text-[#1A120F]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2.5 border-t border-[#EFECE8] bg-[#FAF9F7] px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, description, confirmText = 'Confirm', danger = false }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="md"
    footer={
      <>
        <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          size="sm"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmText}
        </Button>
      </>
    }
  >
    <div className="flex items-start gap-3">
      <div className={`rounded-full p-2.5 ${danger ? 'bg-[#FDF0F2] text-[#C4314B]' : 'bg-[#FEF6E8] text-[#B4690E]'}`}>
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="pt-1 text-sm text-[#4F4844]">{description}</p>
    </div>
  </Modal>
);

export const Field: React.FC<{ label: string; required?: boolean; hint?: string; children: React.ReactNode; className?: string }> = ({
  label,
  required,
  hint,
  children,
  className = '',
}) => (
  <div className={className}>
    <label className="mb-1.5 block text-[12px] font-semibold text-[#47413D]">
      {label} {required && <span className="text-[#C4314B]">*</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-[11px] text-[#7D7570]">{hint}</p>}
  </div>
);

export const inputCls =
  'w-full rounded-xl border border-[#E4E2DD] bg-white px-3.5 py-2 text-[13px] text-[#1A120F] outline-none transition placeholder:text-[#9D9691] focus:border-[#6DB6F4] focus:ring-2 focus:ring-[#6DB6F4]/25 disabled:bg-[#F3F2EF] disabled:text-[#8E8782]';

export const selectCls =
  'w-full rounded-xl border border-[#E4E2DD] bg-white px-3.5 py-2 text-[13px] text-[#1A120F] outline-none transition focus:border-[#6DB6F4] focus:ring-2 focus:ring-[#6DB6F4]/25 disabled:bg-[#F3F2EF] disabled:text-[#8E8782]';

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#D9D6D0] bg-white px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF5FE] text-[#2E86E5]">{icon}</div>
    <h3 className="text-[16px] font-semibold text-[#1A120F]">{title}</h3>
    <p className="mt-1 max-w-md text-[13px] text-[#6B6460]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ToastStack: React.FC<{ toasts: ToastMessage[]; onDismiss: (id: string) => void }> = ({ toasts, onDismiss }) => (
  <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2.5 no-print">
    {toasts.map((t) => {
      const icon = {
        success: <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#2E86E5]" />,
        error: <AlertCircle className="h-4.5 w-4.5 shrink-0 text-[#C4314B]" />,
        warning: <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#D9822B]" />,
        info: <Info className="h-4.5 w-4.5 shrink-0 text-[#6DB6F4]" />,
      }[t.type];
      return (
        <div
          key={t.id}
          className="flex items-start gap-2.5 rounded-2xl border border-[#2D221D] bg-[#1A120F] px-4 py-3 text-white shadow-xl"
        >
          {icon}
          <p className="flex-1 text-[13px] font-medium leading-snug">{t.text}</p>
          <button onClick={() => onDismiss(t.id)} className="text-white/50 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      );
    })}
  </div>
);

export const TabPills: React.FC<{
  tabs: { id: string; label: string; count?: number; icon?: React.ReactNode }[];
  active: string;
  onChange: (id: string) => void;
}> = ({ tabs, active, onChange }) => (
  <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#E6E4DF] bg-white p-1">
    {tabs.map((tab) => {
      const isAct = tab.id === active;
      return (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
            isAct ? 'bg-[#1A120F] text-white' : 'text-[#5C5550] hover:bg-[#F4F3F0] hover:text-[#1A120F]'
          }`}
        >
          {tab.icon}
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className={`rounded-full px-1.5 text-[10.5px] ${isAct ? 'bg-white/20 text-white' : 'bg-[#EFEDE9] text-[#5C5550]'}`}>
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
