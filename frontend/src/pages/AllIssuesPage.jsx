import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Alert from "../components/Alert.jsx";
import Badge from "../components/Badge.jsx";
import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import EmptyState from "../components/EmptyState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiRequest } from "../api.js";
import { useAuth } from "../state/AuthContext.jsx";

export default function AllIssuesPage() {
  const { token } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadIssues = async () => {
    setLoading(true);
    setError("");
    try {
      const projects = await apiRequest("/api/projects", { token });
      const results = await Promise.all(
        (projects || []).map(async (project) => {
          const data = await apiRequest(`/api/projects/${project.id}/issues?limit=50`, { token });
          return (data.items || []).map((issue) => ({ ...issue, project }));
        })
      );
      const flattened = results.flat();
      const sorted = flattened.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setIssues(sorted);
    } catch (err) {
      setError(err?.message || "Unable to load issues");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="All issues"
        subtitle="Review recent work across your projects."
        action={
          <Button variant="secondary" onClick={loadIssues}>
            Refresh
          </Button>
        }
      />

      <Alert variant="error" message={error} />

      {loading ? (
        <div className="text-sm text-slate-400">Loading issues...</div>
      ) : issues.length === 0 ? (
        <EmptyState
          title="No issues yet"
          message="Create a project and add your first issue."
        />
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
            <Link key={issue.id} to={`/issues/${issue.id}`}>
              <Card className="flex flex-col gap-4 transition hover:-translate-y-0.5 hover:border-brand-500/60">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-100">{issue.title}</h3>
                    <p className="text-xs text-slate-500">
                      {issue.project?.name || "Project"} · {issue.project?.key || "PRJ"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge value={issue.status} />
                    <Badge value={issue.priority} />
                  </div>
                </div>
                <p className="text-sm text-slate-400">
                  {issue.description || "No description provided."}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
