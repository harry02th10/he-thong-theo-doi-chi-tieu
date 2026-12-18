'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import { AppNav } from '@/components/AppNav';

interface PageShellProps {
    title: string;
    subtitle: string;
    badge: string;
    backHref?: string;
    showBackButton?: boolean;
    showHomeButton?: boolean;
    actions?: ReactNode;
    children: ReactNode;
}

export function PageShell({
    title,
    subtitle,
    badge,
    backHref = '/giao-dich',
    showBackButton,
    showHomeButton = true,
    actions,
    children,
}: PageShellProps) {
    const pathname = usePathname();
    const isTrangChinh = pathname === '/giao-dich';
    const hienThiQuayLai = showBackButton ?? !isTrangChinh;

    return (
        <div className="min-h-screen lg:flex bg-slate-50 text-slate-900 overflow-x-hidden">
            <AppNav
                roleScope="USER"
                title={title}
                subtitle={subtitle}
                backHref={hienThiQuayLai ? backHref : undefined}
            />

            <main className="flex-1 min-w-0 p-3.5 sm:p-5 md:p-6 lg:p-8">
                <div className="w-full max-w-[1536px] mx-auto space-y-4 sm:space-y-6">
                    <header className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 sm:gap-4">
                        <div className="space-y-1 min-w-0">
                            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                {badge}
                            </div>
                            <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                                {title}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                            {showHomeButton && !isTrangChinh && (
                                <Link
                                    href="/giao-dich"
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors"
                                >
                                    <span aria-hidden="true">⌂</span>
                                    <span>Trang chủ</span>
                                </Link>
                            )}
                            {actions}
                        </div>
                    </header>

                    {children}
                </div>
            </main>
        </div>
    );
}