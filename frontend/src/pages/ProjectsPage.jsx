import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Input from "../components/Input.jsx";
import Spinner from "../components/Spinner.jsx";
import Textarea from "../components/Textarea.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiRequest } from "../api.js";
import { useAuth } from "../state/AuthContext.jsx";
import { useToast } from "../state/ToastContext.jsx";

export default function ProjectsPage() {
  const { token } = useAuth();
  const { addToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", key: "", description: "" });
  const [creating, setCreating] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/api/projects", { token });
      setProjects(data);
    } catch (err) {
      addToast({
        title: "Unable to load projects",
        message: err?.message || "Check your connection and try again.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      const payload = {
        name: form.name.trim(),
        key: form.key.trim().toUpperCase(),
        description: form.description?.trim() || null,
      };
      if (!payload.name || !payload.key) {
        addToast({
          title: "Missing required fields",
          message: "Project name and key are required.",
          variant: "error",
        });
        return;
      }
      if (!/^[A-Z0-9]{2,20}$/.test(payload.key)) {
        addToast({
          title: "Invalid project key",
          message: "Use 2-20 uppercase letters or numbers.",
          variant: "error",
        });
        return;
      }
      await apiRequest("/api/projects", {
        token,
        method: "POST",
        body: payload,
      });
      setForm({ name: "", key: "", description: "" });
      await loadProjects();
      addToast({
        title: "Project created",
        message: `${payload.name} is ready.`,
        variant: "success",
      });
    } catch (err) {
      addToast({
        title: "Project not created",
        message: err?.message || "Please try again.",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-10">
      <PageHeader
        title="Projects"
        subtitle="Create and manage issue tracking spaces for your teams."
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Create a project</h2>
            <p className="mt-1 text-sm text-slate-400">Spin up a new workspace in minutes.</p>
          </div>
        </div>
        <form className="mt-6 grid gap-4 md:grid-cols-3" onSubmit={handleCreate}>
          <Input label="Project name" name="name" value={form.name} onChange={handleChange} required />
          <Input
            label="Project key"
            name="key"
            value={form.key}
            onChange={handleChange}
            helper="Short code like PAY"
            required
          />
          <Textarea
            label="Description"
            name="description"
            value={form.description}
            onChange={handleChange}
            className="md:col-span-3"
            rows={3}
          />
          <div className="md:col-span-3">
            <Button type="submit" disabled={creating}>
              {creating ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Creating...
                </span>
              ) : (
                "Create project"
              )}
            </Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <div className="text-sm text-slate-400">Loading projects...</div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          message="Create your first project to start tracking issues."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id} className="flex flex-col gap-4 transition hover:-translate-y-0.5">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">{project.name}</h3>
                <p className="text-sm text-slate-400">{project.description || "No description provided."}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-brand-300">
                  {project.key}
                </span>
                <Link to={`/projects/${project.id}`} className="text-sm font-medium text-brand-300">
                  View issues →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
