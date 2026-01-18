import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import Input from "../components/Input.jsx";
import Modal from "../components/Modal.jsx";
import Spinner from "../components/Spinner.jsx";
import Textarea from "../components/Textarea.jsx";
import { apiRequest } from "../api.js";
import { useAuth } from "../state/AuthContext.jsx";
import { useToast } from "../state/ToastContext.jsx";

export default function AppShell({ children }) {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [projects, setProjects] = useState([]);
  const [recentIssues, setRecentIssues] = useState([]);
  const [menuOpen, setMenuOpen] = useState({
    projects: false,
    issues: false,
    create: false,
    profile: false,
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: "", key: "", description: "" });
  const [issueForm, setIssueForm] = useState({
    project_id: "",
    title: "",
    description: "",
    priority: "medium",
  });
  const [projectErrors, setProjectErrors] = useState({});
  const [issueErrors, setIssueErrors] = useState({});
  const [submittingProject, setSubmittingProject] = useState(false);
  const [submittingIssue, setSubmittingIssue] = useState(false);

  const closeMenus = () =>
    setMenuOpen({
      projects: false,
      issues: false,
      create: false,
      profile: false,
    });

  const toggleMenu = (menuKey) => {
    setMenuOpen((prev) => ({
      projects: menuKey === "projects" ? !prev.projects : false,
      issues: menuKey === "issues" ? !prev.issues : false,
      create: menuKey === "create" ? !prev.create : false,
      profile: menuKey === "profile" ? !prev.profile : false,
    }));
  };

  const loadProjects = async () => {
    if (!token) return;
    try {
      const data = await apiRequest("/api/projects", { token });
      setProjects(data || []);
    } catch (err) {
      setProjects([]);
      addToast({
        title: "Unable to load projects",
        message: err?.message || "Check your connection and try again.",
        variant: "error",
      });
    }
  };

  const loadRecentIssues = async (sourceProjects) => {
    if (!token || sourceProjects.length === 0) {
      setRecentIssues([]);
      return;
    }
    const results = await Promise.all(
      sourceProjects.map(async (project) => {
        try {
          const data = await apiRequest(`/api/projects/${project.id}/issues?limit=5`, { token });
          return (data.items || []).map((issue) => ({ ...issue, project }));
        } catch (err) {
          return [];
        }
      })
    );
    const flattened = results.flat();
    const sorted = flattened.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    setRecentIssues(sorted.slice(0, 5));
  };

  useEffect(() => {
    loadProjects();
  }, [token]);

  useEffect(() => {
    if (projects.length > 0) {
      loadRecentIssues(projects.slice(0, 5));
    }
  }, [projects, token]);

  const projectOptions = useMemo(
    () =>
      projects.map((project) => ({
        id: project.id,
        name: project.name,
        key: project.key,
      })),
    [projects]
  );

  const openProjectModal = () => {
    setProjectModalOpen(true);
    setProjectErrors({});
  };

  const openIssueModal = () => {
    setIssueErrors({});
    setIssueForm((prev) => ({
      ...prev,
      project_id: prev.project_id || projectOptions[0]?.id || "",
    }));
    setIssueModalOpen(true);
  };

  const handleProjectChange = (event) => {
    setProjectForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleIssueChange = (event) => {
    setIssueForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const validateProjectForm = () => {
    const errors = {};
    if (!projectForm.name.trim()) errors.name = "Project name is required.";
    if (!projectForm.key.trim()) {
      errors.key = "Project key is required.";
    } else if (!/^[A-Z0-9]{2,20}$/.test(projectForm.key.trim().toUpperCase())) {
      errors.key = "Use 2-20 letters or numbers.";
    }
    setProjectErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateIssueForm = () => {
    const errors = {};
    if (!issueForm.project_id) errors.project_id = "Select a project.";
    if (!issueForm.title.trim()) errors.title = "Title is required.";
    setIssueErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProjectSubmit = async (event) => {
    event.preventDefault();
    if (!validateProjectForm()) return;
    setSubmittingProject(true);
    try {
      const payload = {
        name: projectForm.name.trim(),
        key: projectForm.key.trim().toUpperCase(),
        description: projectForm.description?.trim() || null,
      };
      const created = await apiRequest("/api/projects", {
        token,
        method: "POST",
        body: payload,
      });
      setProjectForm({ name: "", key: "", description: "" });
      setProjectModalOpen(false);
      await loadProjects();
      addToast({
        title: "Project created",
        message: `${created.name} is ready to use.`,
        variant: "success",
      });
      navigate(`/projects/${created.id}`);
    } catch (err) {
      addToast({
        title: "Project not created",
        message: err?.message || "Please try again.",
        variant: "error",
      });
    } finally {
      setSubmittingProject(false);
    }
  };

  const handleIssueSubmit = async (event) => {
    event.preventDefault();
    if (!validateIssueForm()) return;
    setSubmittingIssue(true);
    try {
      const payload = {
        title: issueForm.title.trim(),
        description: issueForm.description?.trim() || null,
        priority: issueForm.priority,
      };
      const created = await apiRequest(`/api/projects/${issueForm.project_id}/issues`, {
        token,
        method: "POST",
        body: payload,
      });
      setIssueForm({ project_id: "", title: "", description: "", priority: "medium" });
      setIssueModalOpen(false);
      await loadRecentIssues(projects.slice(0, 5));
      addToast({
        title: "Issue created",
        message: created.title,
        variant: "success",
      });
      navigate(`/issues/${created.id}`);
    } catch (err) {
      addToast({
        title: "Issue not created",
        message: err?.message || "Please try again.",
        variant: "error",
      });
    } finally {
      setSubmittingIssue(false);
    }
  };

  const logo = (
    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 via-indigo-500 to-purple-500 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40">
      IH
    </span>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900">
      <header className="fixed top-0 z-40 w-full border-b border-slate-800/70 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/projects" className="flex items-center gap-3 text-lg font-semibold text-white">
            {logo}
            IssueHub
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            <div className="relative">
              <button
                type="button"
                className="flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white"
                onClick={() => toggleMenu("projects")}
              >
                Projects
                <span className="text-xs text-slate-400">▾</span>
              </button>
              {menuOpen.projects && (
                <div className="absolute left-0 mt-3 w-64 rounded-2xl border border-slate-800 bg-slate-950/95 p-3 shadow-xl">
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-left text-sm text-slate-100 hover:border-brand-500/60"
                    onClick={() => {
                      closeMenus();
                      openProjectModal();
                    }}
                  >
                    + Create project
                  </button>
                  <div className="mt-3 border-t border-slate-800 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      Your projects
                    </p>
                    <div className="mt-2 space-y-1">
                      {projectOptions.length === 0 ? (
                        <p className="text-xs text-slate-500">No projects yet.</p>
                      ) : (
                        projectOptions.map((project) => (
                          <Link
                            key={project.id}
                            to={`/projects/${project.id}`}
                            onClick={closeMenus}
                            className="flex items-center justify-between rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-slate-900"
                          >
                            <span>{project.name}</span>
                            <span className="text-xs text-slate-500">{project.key}</span>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                className="flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white"
                onClick={() => toggleMenu("issues")}
              >
                Issues
                <span className="text-xs text-slate-400">▾</span>
              </button>
              {menuOpen.issues && (
                <div className="absolute left-0 mt-3 w-72 rounded-2xl border border-slate-800 bg-slate-950/95 p-3 shadow-xl">
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-left text-sm text-slate-100 hover:border-brand-500/60"
                    onClick={() => {
                      closeMenus();
                      openIssueModal();
                    }}
                  >
                    + Create issue
                  </button>
                  <Link
                    to="/issues"
                    onClick={closeMenus}
                    className="mt-2 block rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2 text-sm text-slate-200 hover:border-brand-500/60"
                  >
                    View all issues
                  </Link>
                  <div className="mt-3 border-t border-slate-800 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                      Recent issues
                    </p>
                    <div className="mt-2 space-y-2">
                      {recentIssues.length === 0 ? (
                        <p className="text-xs text-slate-500">No recent issues yet.</p>
                      ) : (
                        recentIssues.map((issue) => (
                          <Link
                            key={issue.id}
                            to={`/issues/${issue.id}`}
                            onClick={closeMenus}
                            className="block rounded-lg border border-slate-800/60 bg-slate-900/70 px-3 py-2 text-sm text-slate-200 hover:border-brand-500/60"
                          >
                            <p className="truncate font-semibold text-slate-100">{issue.title}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {issue.project?.name || "Project"} · {issue.status?.replace("_", " ")}
                            </p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-3">
            <div className="relative hidden lg:block">
              <button
                type="button"
                className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-100 hover:border-brand-500/60"
                onClick={() => toggleMenu("create")}
              >
                Create
              </button>
              {menuOpen.create && (
                <div className="absolute right-0 mt-3 w-52 rounded-2xl border border-slate-800 bg-slate-950/95 p-3 shadow-xl">
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-left text-sm text-slate-100 hover:border-brand-500/60"
                    onClick={() => {
                      closeMenus();
                      openIssueModal();
                    }}
                  >
                    New issue
                  </button>
                  <button
                    type="button"
                    className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-left text-sm text-slate-100 hover:border-brand-500/60"
                    onClick={() => {
                      closeMenus();
                      openProjectModal();
                    }}
                  >
                    New project
                  </button>
                </div>
              )}
            </div>

            <div className="relative hidden lg:block">
              <button
                type="button"
                className="flex items-center gap-3 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm text-slate-200 hover:border-brand-500/60"
                onClick={() => toggleMenu("profile")}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-slate-100">
                  {user?.name?.slice(0, 1) || "U"}
                </span>
                <span className="hidden sm:inline">{user?.name || "User"}</span>
                <span className="text-xs text-slate-400">▾</span>
              </button>
              {menuOpen.profile && (
                <div className="absolute right-0 mt-3 w-56 rounded-2xl border border-slate-800 bg-slate-950/95 p-3 shadow-xl">
                  <p className="text-xs uppercase tracking-widest text-slate-500">Account</p>
                  <p className="mt-2 text-sm font-semibold text-slate-100">{user?.name || "User"}</p>
                  <button
                    type="button"
                    className="mt-4 w-full rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 hover:border-brand-500/60"
                    onClick={() => {
                      closeMenus();
                      logout();
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm font-semibold text-slate-100 lg:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              ☰
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-800/70 bg-slate-950/90 px-4 py-4 sm:px-6 lg:hidden">
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">Projects</p>
                <div className="mt-2 space-y-2">
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-left text-sm text-slate-100"
                    onClick={() => {
                      setMobileOpen(false);
                      openProjectModal();
                    }}
                  >
                    + Create project
                  </button>
                  {projectOptions.map((project) => (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-slate-900"
                    >
                      {project.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">Issues</p>
                <div className="mt-2 space-y-2">
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-left text-sm text-slate-100"
                    onClick={() => {
                      setMobileOpen(false);
                      openIssueModal();
                    }}
                  >
                    + Create issue
                  </button>
                  <Link
                    to="/issues"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-slate-900"
                  >
                    View all issues
                  </Link>
                  {recentIssues.map((issue) => (
                    <Link
                      key={issue.id}
                      to={`/issues/${issue.id}`}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-slate-900"
                    >
                      {issue.title}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">Account</p>
                <div className="mt-2 space-y-2">
                  <span className="block rounded-lg px-2 py-2 text-sm text-slate-200">
                    {user?.name || "User"}
                  </span>
                  <button
                    type="button"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-left text-sm text-slate-100"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-12 pt-28 sm:px-6">{children}</main>

      <Modal
        open={projectModalOpen}
        title="Create project"
        description="Start a new workspace for your team."
        onClose={() => {
          setProjectModalOpen(false);
          setProjectErrors({});
        }}
        footer={
          <>
            <Button variant="secondary" onClick={() => setProjectModalOpen(false)} type="button">
              Cancel
            </Button>
            <Button type="submit" form="create-project-form" disabled={submittingProject}>
              {submittingProject ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Creating...
                </span>
              ) : (
                "Create project"
              )}
            </Button>
          </>
        }
      >
        <form id="create-project-form" className="space-y-4" onSubmit={handleProjectSubmit}>
          <Input
            label="Project name"
            name="name"
            value={projectForm.name}
            onChange={handleProjectChange}
            error={projectErrors.name}
            placeholder="Payments revamp"
            required
          />
          <Input
            label="Project key"
            name="key"
            value={projectForm.key}
            onChange={handleProjectChange}
            error={projectErrors.key}
            placeholder="PAY"
            helper="2-10 uppercase letters or numbers."
            required
          />
          <Textarea
            label="Description"
            name="description"
            value={projectForm.description}
            onChange={handleProjectChange}
            placeholder="Short summary for the team."
            rows={3}
          />
        </form>
      </Modal>

      <Modal
        open={issueModalOpen}
        title="Create issue"
        description="Log a new issue and keep your team aligned."
        onClose={() => {
          setIssueModalOpen(false);
          setIssueErrors({});
        }}
        footer={
          <>
            <Button variant="secondary" onClick={() => setIssueModalOpen(false)} type="button">
              Cancel
            </Button>
            <Button type="submit" form="create-issue-form" disabled={submittingIssue}>
              {submittingIssue ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Creating...
                </span>
              ) : (
                "Create issue"
              )}
            </Button>
          </>
        }
      >
        <form id="create-issue-form" className="space-y-4" onSubmit={handleIssueSubmit}>
          <label className="block text-sm text-slate-300">
            Project
            <select
              name="project_id"
              value={issueForm.project_id}
              onChange={handleIssueChange}
              className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
              required
            >
              <option value="">Select project</option>
              {projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            {issueErrors.project_id && (
              <span className="mt-1 block text-xs text-red-400">{issueErrors.project_id}</span>
            )}
          </label>
          <Input
            label="Title"
            name="title"
            value={issueForm.title}
            onChange={handleIssueChange}
            error={issueErrors.title}
            placeholder="Login button misaligned"
            required
          />
          <Textarea
            label="Description"
            name="description"
            value={issueForm.description}
            onChange={handleIssueChange}
            placeholder="Describe the bug or request..."
            rows={4}
          />
          <label className="block text-sm text-slate-300">
            Priority
            <select
              name="priority"
              value={issueForm.priority}
              onChange={handleIssueChange}
              className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
        </form>
      </Modal>
    </div>
  );
}
