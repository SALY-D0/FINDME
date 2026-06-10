"use client";

type ToastProps = {
  message: string;
  type?: "success" | "error" | "info";
};

export function Toast({ message, type = "info" }: ToastProps) {
  if (!message) return null;

  return (
    <div className={`auth-toast ${type}`} role="status">
      {message}
    </div>
  );
}
