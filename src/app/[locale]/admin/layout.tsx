import AuthGuard from "@/components/auth/AuthGuard";
import { ReactNode } from "react";

export default function AdminLayout({
    children,
}: {
    children: ReactNode;
}) {
    return <AuthGuard roles={['admin']}>{children}</AuthGuard>;
}
