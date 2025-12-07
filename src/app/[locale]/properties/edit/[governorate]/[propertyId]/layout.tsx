import AuthGuard from "@/components/auth/AuthGuard";
import { ReactNode } from "react";

export default function EditPropertyLayout({
    children,
}: {
    children: ReactNode;
}) {
    return <AuthGuard roles={['seller', 'admin']}>{children}</AuthGuard>;
}
