import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import Alert from "../components/Alert.jsx";
import Badge from "../components/Badge.jsx";
import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Input from "../components/Input.jsx";
import Textarea from "../components/Textarea.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiRequest } from "../api.js";
import { useAuth } from "../state/AuthContext.jsx";
import { useToast } from "../state/ToastContext.jsx";

const statusOptions = ["open", "in_progress", "resolved", "closed"];
const priorityOptions = ["low", "medium", "high", "critical"];

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const { token } = useAuth();
  const { addToast } = useToast();
  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [issuesTotal, setIssuesTotal] = useState(0);
  const [members, setMembers] = useState([]);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    priority: "",
    assignee: "",
    sort: "created_at",
  });
  const [issueForm, setIssueForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    assignee_id: "",
  });
  const [inviteForm, setInviteForm] = useState({ email: "", role: "member" });

  const isMaintainer = membership?.role === "maintainer";

  const loadProject = async () => {
    setLoading(true);
    setError("");
    try {
      const [projectData, membersData, membershipData] = await Promise.all([
        apiRequest(`/api/projects/${projectId}`, { token }),
        apiRequest(`/api/projects/${projectId}/members`, { token }),
        apiRequest(`/api/projects/${projectId}/members/me`, { token }),
      ]);
      setProject(projectData);
      setMembers(membersData);
      setMembership(membershipData);
      await loadIssues();
    } catch (err) {
      setError(err?.message || "Unable to load project");
    } finally {
      setLoading(false);
    }
  };

  const loadIssues = async (nextOffset = 0, append = false) => {
    const params = new URLSearchParams();
    if (filters.q) params.append("q", filters.q);
    if (filters.status) params.append("status", filters.status);
    if (filters.priority) params.append("priority", filters.priority);
    if (filters.assignee) params.append("assignee", filters.assignee);
    if (filters.sort && filters.sort !== "created_at") params.append("sort", filters.sort);
    params.append("limit", "20");
    params.append("offset", String(nextOffset));

    const data = await apiRequest(`/api/projects/${projectId}/issues?${params.toString()}`, { token });
    const items = data.items || [];
    setIssuesTotal(data.total || items.length);
    setIssues((prev) => (append ? [...prev, ...items] : items));
  };

  useEffect(() => {
    loadProject();
  }, []);

  const handleFilterChange = (event) => {
    setFilters((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleIssueChange = (event) => {
    setIssueForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleInviteChange = (event) => {
    setInviteForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleIssueCreate = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await apiRequest(`/api/projects/${projectId}/issues`, {
        token,
        method: "POST",
        body: {
          ...issueForm,
          assignee_id: issueForm.assignee_id ? Number(issueForm.assignee_id) : null,
        },
      });
      setIssueForm({ title: "", description: "", priority: "medium", assignee_id: "" });
      await loadIssues();
      addToast({
        title: "Issue created",
        message: "New issue added to the project.",
        variant: "success",
      });
    } catch (err) {
      setError(err?.message || "Unable to create issue");
      addToast({
        title: "Issue not created",
        message: err?.message || "Please try again.",
        variant: "error",
      });
    }
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await apiRequest(`/api/projects/${projectId}/members`, {
        token,
        method: "POST",
        body: inviteForm,
      });
      setInviteForm({ email: "", role: "member" });
      const membersData = await apiRequest(`/api/projects/${projectId}/members`, { token });
      setMembers(membersData);
      addToast({
        title: "Member invited",
        message: `${inviteForm.email} added to the project.`,
        variant: "success",
      });
    } catch (err) {
      setError(err?.message || "Unable to add member");
      addToast({
        title: "Invite failed",
        message: err?.message || "Please try again.",
        variant: "error",
      });
    }
  };

  const memberOptions = useMemo(
    () =>
      members.map((member) => ({
        id: member.user?.id || member.user_id,
        name: member.user?.name || "Unknown",
        role: member.role,
      })),
    [members]
  );

  if (loading) {
    return <div className="text-sm text-slate-400">Loading project...</div>;
  }

  if (!project) {
    return <Alert variant="error" message="Project not found." />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={project.name}
        subtitle={`Key: ${project.key} · ${project.description || "No description"}`}
        action={
          <Button variant="secondary" onClick={loadIssues}>
            Refresh issues
          </Button>
        }
      />

      <Alert variant="error" message={error} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Issues</h2>
              <p className="mt-1 text-sm text-slate-400">Filter and manage work for this project.</p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Search" name="q" value={filters.q} onChange={handleFilterChange} />
            <label className="block text-sm text-slate-300">
                Status
                <select
                  name="status"
                  value={filters.status}
                  onChange={handleFilterChange}
                className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="">All</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            <label className="block text-sm text-slate-300">
                Priority
                <select
                  name="priority"
                  value={filters.priority}
                  onChange={handleFilterChange}
                className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="">All</option>
                  {priorityOptions.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
            <label className="block text-sm text-slate-300">
                Assignee
                <select
                  name="assignee"
                  value={filters.assignee}
                  onChange={handleFilterChange}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="">Any</option>
                  {memberOptions.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
            <label className="block text-sm text-slate-300">
                Sort by
                <select
                  name="sort"
                  value={filters.sort}
                  onChange={handleFilterChange}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="created_at">Created</option>
                  <option value="priority">Priority</option>
                  <option value="status">Status</option>
                </select>
              </label>
            </div>
          </div>
          <div className="mt-4">
            <Button variant="secondary" onClick={() => loadIssues()}>
              Apply filters
            </Button>
          </div>

          <div className="mt-6 space-y-4">
            {issues.length === 0 ? (
              <EmptyState title="No issues yet" message="Create the first issue for this project." />
            ) : (
              issues.map((issue) => (
                <Link key={issue.id} to={`/issues/${issue.id}`}>
                  <Card className="mb-4 cursor-pointer transition hover:-translate-y-0.5 hover:border-brand-500/60 hover:shadow-md">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-base font-semibold text-slate-100">{issue.title}</h3>
                        <p className="text-xs text-slate-500">
                          Reporter: {issue.reporter?.name || `User #${issue.reporter_id}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge value={issue.status} />
                        <Badge value={issue.priority} />
                      </div>
                    </div>
                  </Card>
                </Link>
              ))
            )}
            {issues.length < issuesTotal && (
              <div className="pt-2">
                <Button
                  variant="secondary"
                  onClick={() => loadIssues(issues.length, true)}
                >
                  Load more
                </Button>
              </div>
            )}
            {issues.length > 0 && (
              <p className="text-xs text-slate-500">
                Showing {issues.length} of {issuesTotal} issues
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <h3 className="text-lg font-semibold text-slate-100">New issue</h3>
            <p className="mt-1 text-sm text-slate-400">Capture a bug or request quickly.</p>
            <form className="mt-4 space-y-3" onSubmit={handleIssueCreate}>
              <Input label="Title" name="title" value={issueForm.title} onChange={handleIssueChange} required />
              <Textarea
                label="Description"
                name="description"
                value={issueForm.description}
                onChange={handleIssueChange}
                rows={3}
              />
              <label className="block text-sm text-slate-300">
                Priority
                <select
                  name="priority"
                  value={issueForm.priority}
                  onChange={handleIssueChange}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  {priorityOptions.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm text-slate-300">
                Assignee
                <select
                  name="assignee_id"
                  value={issueForm.assignee_id}
                  onChange={handleIssueChange}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="">Unassigned</option>
                  {memberOptions.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit">Create issue</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold text-slate-100">Project members</h3>
            <p className="mt-1 text-sm text-slate-400">People with access to this project.</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              {memberOptions.map((member) => (
                <li key={member.id} className="flex items-center justify-between">
                  <span>{member.name}</span>
                  <span className="text-xs uppercase text-slate-500">{member.role}</span>
                </li>
              ))}
            </ul>
            {isMaintainer && (
              <form className="mt-4 space-y-3" onSubmit={handleInvite}>
                <Input
                  label="Invite by email"
                  name="email"
                  value={inviteForm.email}
                  onChange={handleInviteChange}
                  required
                />
                <label className="block text-sm text-slate-300">
                  Role
                  <select
                    name="role"
                    value={inviteForm.role}
                    onChange={handleInviteChange}
                    className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                  >
                    <option value="member">Member</option>
                    <option value="maintainer">Maintainer</option>
                  </select>
                </label>
                <Button type="submit" variant="secondary">
                  Add member
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
