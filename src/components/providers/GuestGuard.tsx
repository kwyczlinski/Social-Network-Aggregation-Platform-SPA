import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserCtx } from "@/contexts/UserContext";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    if (session_token) {
      toast.info("Logged in", {
        autoClose: 500,
        hideProgressBar: true,
        toastId: "guest-guard",
      });
      router.push("/");
    }
  }, [session_token, isLoading, router]);

  if (isLoading) return <Spinner />;

  return !session_token ? <>{children}</> : null;
}
