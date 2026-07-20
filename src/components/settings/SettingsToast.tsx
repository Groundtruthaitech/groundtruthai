/**
 * SettingsToast — settings.md §Persistence: bottom-right mono micro toast,
 * 32px tall, auto-dismiss 2.4s. Confirms structural changes.
 */
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSystem } from '@/components/settings/systemStore';

export default function SettingsToast() {
  const toast = useSystem((s) => s.toast);
  const clearToast = useSystem((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(clearToast, 2400);
    return () => window.clearTimeout(id);
  }, [toast, clearToast]);

  return (
    <div className="pointer-events-none fixed bottom-[46px] right-6 z-[90] flex flex-col items-end gap-2">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-8 items-center gap-2 rounded-chip border border-gt-teal/40 bg-gt-abyss/95 px-3 font-mono text-[10px] font-medium uppercase tracking-label text-gt-teal shadow-teal-glow backdrop-blur-sm"
          >
            <span className="inline-block h-1.5 w-1.5 rotate-45 bg-gt-teal" />
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
