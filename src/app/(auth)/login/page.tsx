"use client";

import { FieldErrors, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
interface LoginFormData {
  email: string;
  password: string;
}

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
}).required();

export default function LoginPage() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema)
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      // Tutaj zazwyczaj wysyłasz dane do API (np. fetch('/api/login', ...))
      console.log('Wysyłanie danych:', data);
      
      // Po sukcesie przekieruj do strony głównej
      router.push('/');
    } catch (error) {
      console.error('Błąd logowania:', error);
      // Tutaj możesz dodać obsługę błędu, np. wyświetlenie komunikatu dla użytkownika
    }
  };

  const onError = (errors: FieldErrors<LoginFormData>) => {
    console.log("Walidacja nie przeszła:", errors);
  };


  return (
    <form onSubmit={handleSubmit(onSubmit, onError)}>
      <input {...register("email")} placeholder="Email" />
      <p>{errors.email?.message}</p>

      <input type="password" {...register("password")} placeholder="Password" />
      <p>{errors.password?.message}</p>

      <button type="submit">Login</button>
      <Link href="/register">Register</Link>
    </form>
  );
}