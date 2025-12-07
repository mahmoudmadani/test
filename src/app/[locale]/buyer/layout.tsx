import AuthGuard from "@/components/auth/AuthGuard";
import { ReactNode } from "react";

export default function BuyerLayout({
    children,
}: {
    children: ReactNode;
}) {
    return <AuthGuard roles={['buyer']}>{children}</AuthGuard>;
}
