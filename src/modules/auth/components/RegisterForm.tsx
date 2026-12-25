"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { registerSchema } from "@/modules/auth/schemas/auth.schema";

export default function RegisterForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      teacherInviteCode: "",
    },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      await apiRequest("/api/auth/register", "POST", input);
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/teacher");
    } catch (error) {
      setError("root", { message: errorMessage(error) });
    }
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
      <TextField
        id="name"
        label="Full name"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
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
        label="Password (at least 8 characters)"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <TextField
        id="teacher-invite-code"
        label="Teacher invite code"
        autoComplete="off"
        error={errors.teacherInviteCode?.message}
        {...register("teacherInviteCode")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isSubmitting}>Create account</SubmitButton>
    </form>
  );
}
