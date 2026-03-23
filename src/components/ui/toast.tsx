import { Toaster } from 'sonner';
import { cn } from '@/lib/utils';

interface ToastProviderProps {
  children?: React.ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  return (
    <>
      {children}
      <Toaster
        richColors
        position="top-right"
        expand={false}
        visibleToasts={5}
        duration={3000}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: cn(
              'flex items-center gap-3 px-4 py-3.5 rounded-xl shadow-2xl border-2 backdrop-blur-lg',
              'animate-in slide-in-from-right-full fade-in duration-300',
              'bg-card/95 border-border/50'
            ),
            title: 'text-sm font-medium text-foreground',
            description: 'text-xs text-muted-foreground',
            icon: 'flex items-center justify-center w-5 h-5',
            success: 'border-emerald-500/50 bg-emerald-500/10',
            error: 'border-destructive/50 bg-destructive/10',
            warning: 'border-amber-500/50 bg-amber-500/10',
            info: 'border-primary/50 bg-primary/10',
          },
        }}
      />
    </>
  );
}

// Toast helper functions
import { toast as sonnerToast } from 'sonner';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

interface ToastOptions {
  title?: string;
  description?: string;
  duration?: number;
  action?: React.ReactNode;
}

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export const toast = {
  success: ({ title, description, duration = 3000, action }: ToastOptions) => {
    const Icon = icons.success;
    return sonnerToast.success(title || 'Success', {
      description,
      duration,
      icon: <Icon className="w-5 h-5 text-emerald-500" />,
      action,
    });
  },

  error: ({ title, description, duration = 5000, action }: ToastOptions) => {
    const Icon = icons.error;
    return sonnerToast.error(title || 'Error', {
      description,
      duration,
      icon: <Icon className="w-5 h-5 text-destructive" />,
      action,
    });
  },

  warning: ({ title, description, duration = 4000, action }: ToastOptions) => {
    const Icon = icons.warning;
    return sonnerToast.warning(title || 'Warning', {
      description,
      duration,
      icon: <Icon className="w-5 h-5 text-amber-500" />,
      action,
    });
  },

  info: ({ title, description, duration = 3000, action }: ToastOptions) => {
    const Icon = icons.info;
    return sonnerToast.info(title || 'Info', {
      description,
      duration,
      icon: <Icon className="w-5 h-5 text-primary" />,
      action,
    });
  },

  loading: ({ title, description, action }: ToastOptions) => {
    return sonnerToast.loading(title || 'Loading...', {
      description,
      action,
    });
  },

  custom: ({ title, description, icon, duration = 3000, action }: ToastOptions & { icon?: React.ReactNode }) => {
    return sonnerToast(title || '', {
      description,
      duration,
      icon,
      action,
    });
  },

  dismiss: (toastId: string | number) => {
    sonnerToast.dismiss(toastId);
  },
};

export default toast;
