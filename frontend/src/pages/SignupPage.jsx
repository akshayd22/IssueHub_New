import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import Input from "../components/Input.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import { useAuth } from "../state/AuthContext.jsx";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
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
      await signup(form.name, form.email, form.password);
      navigate("/projects");
    } catch (err) {
      setError(err?.message || "Unable to sign up");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900">
      <div className="relative mx-auto flex min-h-screen max-w-6xl items-center px-4 py-12 sm:px-6">
        <div className="pointer-events-none absolute -left-28 top-8 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="relative grid w-full items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 lg:pr-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-brand-300 shadow-sm">
              IssueHub
            </span>
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">
                Create your account
              </h1>
              <p className="text-base text-slate-400 sm:text-lg">
                Start tracking issues with a streamlined workspace built for teams.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-100">All in one place</p>
                <p className="mt-1 text-xs text-slate-500">Projects, issues, and updates together.</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm">
                <p className="text-sm font-semibold text-slate-100">Stay aligned</p>
                <p className="mt-1 text-xs text-slate-500">Keep your team focused on next steps.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Guided setup</span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Secure access</span>
              <span className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1">Built for teams</span>
            </div>
          </div>
          <Card className="w-full max-w-md justify-self-center">
            <h2 className="text-2xl font-semibold text-white">Get started</h2>
            <p className="mt-2 text-sm text-slate-400">Start tracking issues in minutes.</p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Input
                label="Full name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your name"
                autoComplete="name"
                required
              />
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
                helper="Use at least 8 characters."
                placeholder="Create a password"
                autoComplete="new-password"
                required
              />
              <Alert variant="error" message={error} />
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner />
                    Creating account...
                  </span>
                ) : (
                  "Sign Up"
                )}
              </Button>
            </form>
            <p className="mt-4 text-sm text-slate-400">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-brand-300 hover:text-brand-200">
                Log in
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
