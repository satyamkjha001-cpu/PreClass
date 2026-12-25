"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { loginSchema } from "@/modules/auth/schemas/auth.schema";

export default function LoginForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      await apiRequest("/api/auth/login", "POST", input);
      // A full page load, so nothing from a previous user stays in memory.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/teacher");
    } catch (error) {
      setError("root", { message: errorMessage(error) });
    }
  });

  // method="post" keeps the password out of the URL if the form is submitted
  // before JavaScript has loaded.
  return (
    <form method="post" onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
      <TextField
        id="email"
        label="Email address"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isSubmitting}>Log in</SubmitButton>
    </form>
  );
}
