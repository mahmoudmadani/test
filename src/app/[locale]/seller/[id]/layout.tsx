import AuthGuard from "@/components/auth/AuthGuard";
import { ReactNode } from "react";

export default function SellerLayout({
    children,
}: {
    children: ReactNode;
}) {
    // This layout protects both seller and admin roles for viewing seller pages.
    return <AuthGuard roles={['seller', 'admin']}>{children}</AuthGuard>;
}
