"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db } from "@/lib/db";
import { toast } from "react-toastify";
import { ThemeToggle } from "@/components/ThemeToggle";
import styles from "./RegisterPage.module.scss";

// Regex do veryfikacji numeru telefonu
const phoneRegExp = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;

// Schemat do veryfikacji formularza
const schema = yup.object({
  email: yup.string().email("Invalid email").required("Email is required"),
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .matches(/[a-z]/, "Passowrd must contain at least one lower letter")
    .matches(/[A-Z]/, "Passowrd must contain at least one capital letter")
    .matches(/[0-9]/, "Password must contain at least one number")
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Password must contain at least one special character"
    )
    .required("Password is required"),
  confirmPassword: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
  name: yup.string().required("Name is required"),
  surname: yup.string().required("Surname is required"),
  dateOfBirth: yup
    .date()
    .typeError("Please enter a valid date")
    .max(
      new Date(new Date().setFullYear(new Date().getFullYear() - 16)),
      "You must be at least 16 years old"
    )
    .required("Date of birth is required"),
  phoneNumber: yup
    .string()
    .matches(phoneRegExp, "Phone number is not valid")
    .required("Phone number is required"),
});

type RegisterFormData = yup.InferType<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setError,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: yupResolver(schema),
    mode: "onBlur",
  });

  const nextStep = async () => {
    const isValid = await trigger(["email", "password", "confirmPassword"]);
    if (!isValid) return;

    if (db.isEmailUsed(getValues("email"))) {
      setError("email", { type: "manual", message: "Email is already used" });
      return;
    }
    setStep(2);
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      db.addUser({
        ...data,
        dateOfBirth: new Date(data.dateOfBirth).toISOString().split("T")[0],
        role: "USER",
        bio: "",
      });
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.push("/login");
    } catch (error) {
      toast.error("Registration error");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <ThemeToggle />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className={styles.formCard}>
        <h2 className={styles.title}>Create Account - Step {step} of 2</h2>

        {step === 1 && (
          <>
            <label className={styles.label}>Email</label>
            <input
              {...register("email")}
              className={styles.inputField}
              autoFocus
            />
            <p className={styles.error}>{errors.email?.message}</p>

            <label className={styles.label}>Password</label>
            <input
              {...register("password")}
              type="password"
              className={styles.inputField}
              onChange={(e) => {
                register("password").onChange(e);
                trigger("password");
                if (getValues("confirmPassword")) trigger("confirmPassword");
              }}
            />
            <p className={styles.error}>{errors.password?.message}</p>

            <label className={styles.label}>Confirm Password</label>
            <input
              {...register("confirmPassword")}
              type="password"
              className={styles.inputField}
              onChange={(e) => {
                register("confirmPassword").onChange(e);
                trigger("confirmPassword");
              }}
            />
            <p className={styles.error}>{errors.confirmPassword?.message}</p>

            <div className={styles.centerBtnWrapper}>
              <button
                type="button"
                className={styles.btnNext}
                onClick={nextStep}
              >
                Next Step
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <label className={styles.label}>Name</label>
            <input {...register("name")} className={styles.inputField} />
            <p className={styles.error}>{errors.name?.message}</p>

            <label className={styles.label}>Surname</label>
            <input {...register("surname")} className={styles.inputField} />
            <p className={styles.error}>{errors.surname?.message}</p>

            <label className={styles.label}>Date of Birth</label>
            <input
              {...register("dateOfBirth")}
              type="date"
              className={styles.inputField}
            />
            <p className={styles.error}>{errors.dateOfBirth?.message}</p>

            <label className={styles.label}>Phone Number</label>
            <input {...register("phoneNumber")} className={styles.inputField} />
            <p className={styles.error}>{errors.phoneNumber?.message}</p>

            <div className={styles.buttonGroup}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setStep(1)}
              >
                Back
              </button>
              <button
                type="submit"
                className={styles.btnPrimary}
                style={{ flex: 1.5 }}
              >
                Complete
              </button>
            </div>
          </>
        )}

        <Link href="/login" className={styles.link}>
          Already have an account? Log in
        </Link>
      </form>
    </div>
  );
}
