"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

// Regex for phone validation
const phoneRegExp = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;

// Define the schema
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
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: yupResolver(schema),
    mode: "onBlur",
    // keeps values in state even if inputs unmount
    shouldUnregister: false,
  });

  // Step 1 Validation: only check email/password before proceeding
  const nextStep = async () => {
    const isValid = await trigger(["email", "password", "confirmPassword"]);
    if (isValid) setStep(2);
  };

  const onSubmit = async (data: RegisterFormData) => {
    try {
      console.log("Final Data:", data);
      // Add backend post here
      await new Promise((resolve) => setTimeout(resolve, 1000));
      router.push("/login");
    } catch (error) {
      console.error("Registration Error:", error);
    }
  };

  return (
    <div className="registration-container">
      <h2>Create Account - Step {step} of 2</h2>

      <form onSubmit={handleSubmit(onSubmit)}>
        {step === 1 && (
          <div className="step-one">
            <input {...register("email")} type="email" placeholder="Email" />
            <p className="error">{errors.email?.message}</p>

            <input
              {...(register("password"),
              {
                onBlur: () => {
                  if (errors.confirmPassword) {
                    trigger("confirmPassword");
                  }
                },
              })}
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
  );
}
