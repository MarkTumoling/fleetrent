import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { signOutAccount } from "@/services/auth-client";
export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await signOutAccount();
      await navigate({ to: "/auth", replace: true });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Sign-out failed."); }
  };
}