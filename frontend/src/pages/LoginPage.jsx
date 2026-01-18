import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import Input from "../components/Input.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import { useAuth } from "../state/AuthContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      navigate("/projects");
    } catch (err) {
      setError(err?.message || "Unable to log in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900">
      <div className="relative mx-auto flex min-h-screen max-w-6xl items-center px-4 py-12 sm:px-6">
        <div className="pointer-events-none absolute -left-32 top-10 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 bottom-6 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative grid w-full items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 lg:pr-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-brand-300 shadow-sm">
              IssueHub
            </span>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">Welcome back</h1>
              <p className="text-base text-slate-400 sm:text-lg">
                Log in to manage projects and issues with a clean, focused workflow.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-100">Track faster</p>
                <p className="mt-1 text-xs text-slate-500">Stay on top of priorities in seconds.</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-100">Collaborate</p>
                <p className="mt-1 text-xs text-slate-500">Keep updates in one shared space.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Fast setup</span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Role-based access</span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Team-ready</span>
            </div>
          </div>
          <Card className="w-full max-w-md justify-self-center">
            <h2 className="text-2xl font-semibold text-white">Sign in</h2>
            <p className="mt-2 text-sm text-slate-400">Log in to manage projects and issues.</p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Input
                label="Email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
              <Input
                label="Password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <Alert variant="error" message={error} />
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner />
                    Signing in...
                  </span>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
            <p className="mt-4 text-sm text-slate-400">
              New here?{" "}
              <Link to="/signup" className="font-medium text-brand-300 hover:text-brand-200">
                Create an account
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
