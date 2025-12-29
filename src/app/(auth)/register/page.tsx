"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db } from "@/lib/db";
import { toast } from "react-toastify";
import { ThemeToggle } from "@/components/Navbar/ThemeToggle";
// import { DarkModeButton } from "@/components/Navbar/ThemeToggle";

// Regex do veryfikacji numeru telefonu
const phoneRegExp = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;

// Schemat do veryfikacji formularza
const schema = yup.object({
  email: yup.string().email("Invalid email").required("Email is required"),
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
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
  dateOfBirth: yup.string().required("Date of birth is required"),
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
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: yupResolver(schema),
    mode: "onBlur",
    // zachowuje dane z inputów które nie są renderowane
    shouldUnregister: false,
  });

  // Krok 1 veryfikacji, sprawdzenie emaila/hasła przed krokiem 2
  const nextStep = async () => {
    const isValid = await trigger(["email", "password", "confirmPassword"]);
    if (!isValid) {
      toast.error("Verify typed in data", {
        autoClose: 1000,
        hideProgressBar: false,
      });
      return;
    }

    const currentEmail = getValues("email");
    const isFree = !db.isEmailUsed(currentEmail);

    !isFree
      ? toast.error("Email is already used", {
          autoClose: 1000,
          hideProgressBar: false,
        })
      : setStep(2);
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      db.addUser({
        name: data.name,
        surname: data.surname,
        email: data.email,
        password: data.password,
        dateOfBirth: data.dateOfBirth,
        phoneNumber: data.phoneNumber,
        role: "USER",
        bio: "",
      });

      // UX server simulation
      await new Promise((resolve) => setTimeout(resolve, 800));

      router.push("/login");
    } catch (error: any) {
      toast.error("Registration error try again later", {
        autoClose: 1000,
        hideProgressBar: false,
      });
    }
  };

  return (
    <div>
      <ThemeToggle />
      <div className="registration-container">
        <h2>Create Account - Step {step} of 2</h2>

        <form onSubmit={handleSubmit(onSubmit)}>
          {step === 1 && (
            <div className="step-one">
              <input {...register("email")} type="email" placeholder="Email" />
              <p className="error">{errors.email?.message}</p>

              <input
                {...register("password")}
                type="password"
                placeholder="Password"
              />
              <p className="error">{errors.password?.message}</p>

              <input
                {...register("confirmPassword")}
                type="password"
                placeholder="Confirm Password"
              />
              <p className="error">{errors.confirmPassword?.message}</p>

              <button type="button" onClick={nextStep}>
                Next Step
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="step-two">
              <input {...register("name")} placeholder="Name" />
              <p className="error">{errors.name?.message}</p>

              <input {...register("surname")} placeholder="Surname" />
              <p className="error">{errors.surname?.message}</p>

              <input {...register("dateOfBirth")} type="date" />
              <p className="error">{errors.dateOfBirth?.message}</p>

              <input {...register("phoneNumber")} placeholder="Phone Number" />
              <p className="error">{errors.phoneNumber?.message}</p>

              <div className="button-group">
                <button type="button" onClick={() => setStep(1)}>
                  Back
                </button>
                <button type="submit">Complete Registration</button>
              </div>
            </div>
          )}
        </form>

        <p>
          Already have an account? <Link href="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
