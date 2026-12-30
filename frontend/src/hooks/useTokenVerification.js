import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { post } from "../services/api/api";

export function useTokenVerification(endpoint, token) {
  const { mutate, variables, isPending, isSuccess, data, error } = useMutation({
    mutationFn: (value) => post(endpoint, { token: value }),
    retry: false,
  });
  useEffect(() => {
    if (!token) return;
    // Cancel the first Strict Mode setup before it starts a single-use request.
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) mutate(token);
    });
    return () => { cancelled = true; };
  }, [token, mutate]);

  // A changed link must not display the previous token's result.
  const current = Boolean(token) && variables === token;
  return {
    isPending: Boolean(token) && (!current || isPending),
    isSuccess: current && isSuccess,
    data: current ? data : undefined,
    error: current ? error : null,
  };
}
