"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { GuestGuard } from "@/components/guards/GuestGuard";
import { toast } from "react-toastify";
import { useUserCtx } from "@/contexts/UserContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import styles from "./LoginPage.module.scss";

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
  const { setUser } = useUserCtx();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      const [session_token, userId] = db.createSession(data);
      setUser({ session_token, userId });
      toast.success("Logged in successfully", { toastId: "guest-guard" });
      router.push("/");
    } catch (error: any) {
      error?.message
        ? toast.error(error.message)
        : toast.error("Błąd logowania");
      console.log(error);
    }
  };

  return (
    <GuestGuard>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <ThemeToggle />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.loginCard}>
          <h1 className={styles.title}>Log in</h1>

          <label htmlFor="email" className={styles.label}>
            Email
          </label>
          <input
            {...register("email")}
            id="email"
            type="email"
            placeholder="Email"
            className={styles.inputField}
            autoFocus
          />
          <p className={styles.error}>{errors.email?.message}</p>

          <label htmlFor="password" className={styles.label}>
            Password
          </label>
          <input
            {...register("password")}
            id="password"
            type="password"
            placeholder="Password"
            className={styles.inputField}
          />
          <p className={styles.error}>{errors.password?.message}</p>

          <button type="submit" className={styles.submitBtn}>
            Log in
          </button>

          <Link className={styles.link} href="/register">
            Register
          </Link>
        </form>
      </div>
    </GuestGuard>
  );
}
