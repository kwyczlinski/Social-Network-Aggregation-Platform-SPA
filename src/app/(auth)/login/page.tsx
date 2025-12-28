"use client";

import { FieldErrors, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { GuestGuard } from "@/components/providers/GuestGuard";

interface LoginFormData {
  email: string;
  password: string;
}

const schema = yup
  .object({
    email: yup.string().email("Invalid email").required("Email is required"),
    password: yup
      .string()
      .min(8, "Password must be at least 8 characters")
      .required("Password is required"),
  })
  .required();

export default function LoginPage() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const local_session_token = localStorage.getItem("session_token");
      if (local_session_token) db.removeSession(local_session_token);

      const session_token = db.createSession(data);
      localStorage.setItem("session_token", session_token);
      router.push("/");
    } catch (error) {
      console.error("Błąd logowania:", error);
      // Tutaj możesz dodać obsługę błędu, np. wyświetlenie komunikatu dla użytkownika
    }
  };

  const onError = (errors: FieldErrors<LoginFormData>) => {
    console.log("Walidacja nie przeszła:", errors);
  };

  return (
    <GuestGuard>
      <form onSubmit={handleSubmit(onSubmit, onError)}>
        <input {...register("email")} placeholder="Email" />
        <p>{errors.email?.message}</p>

        <input
          type="password"
          {...register("password")}
          placeholder="Password"
        />
        <p>{errors.password?.message}</p>

        <button type="submit">Login</button>
        <Link href="/register">Register</Link>
      </form>
    </GuestGuard>
  );
}
