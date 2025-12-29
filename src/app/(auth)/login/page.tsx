"use client";

import { FieldErrors, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { GuestGuard } from "@/components/providers/GuestGuard";
import { toast } from "react-toastify";
import { useUserCtx } from "@/contexts/UserContext";
import { ThemeToggle } from "@/components/Navbar/ThemeToggle";
// import { DarkModeButton } from "@/components/Navbar/ThemeToggle";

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
  const userCtx = useUserCtx();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const [session_token, userId] = db.createSession(data);

      localStorage.setItem("session_token", session_token);

      userCtx.setUser({ session_token, userId });

      toast.success("Logged in succesfully", {
        autoClose: 1000,
        hideProgressBar: false,
        toastId: "guest-guard",
      });
      router.push("/");
    } catch (error) {
      toast.error("Błąd logowania");
    }
  };

  const onError = (errors: FieldErrors<LoginFormData>) => {
    toast.error("Wrong email or password");
  };

  return (
    <GuestGuard>
      <ThemeToggle />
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
