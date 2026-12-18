'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthService } from '@/lib/services/authService';
import { VaiTro } from '@/lib/types';

export function RoleGuard({
  requiredRole,
  children,
}: {
  requiredRole: VaiTro;
  children: ReactNode;
}) {
  const router = useRouter();
  const [choPhep, setChoPhep] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const kq = await AuthService.kiemTraQuyen(requiredRole);
      if (!mounted) return;
      if (kq.hopLe) {
        setChoPhep(true);
        return;
      }
      if (requiredRole === 'ADMIN') {
        const userSession = await AuthService.layPhienTheoVaiTro('USER');
        router.replace(userSession ? '/giao-dich' : '/dang-nhap');
      } else {
        router.replace('/dang-nhap');
      }
    })();
    return () => {
      mounted = false;
    };
  }, [requiredRole, router]);

  if (!choPhep) {
    return (
      <div className="min-h-screen bg-vibrant-canvas flex items-center justify-center p-6">
        <div className="bg-white/95 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-medium text-slate-600 shadow-xs animate-pulse">
          Đang kiểm tra quyền truy cập phiên làm việc...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
