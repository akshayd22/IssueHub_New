import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import Alert from "../components/Alert.jsx";
import Badge from "../components/Badge.jsx";
import Button from "../components/Button.jsx";
import Card from "../components/Card.jsx";
import Textarea from "../components/Textarea.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiRequest } from "../api.js";
import { useAuth } from "../state/AuthContext.jsx";

const statusOptions = ["open", "in_progress", "resolved", "closed"];
const priorityOptions = ["low", "medium", "high", "critical"];

export default function IssueDetailPage() {
  const { issueId } = useParams();
  const { token } = useAuth();
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [members, setMembers] = useState([]);
  const [membership, setMembership] = useState(null);
  const [error, setError] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const isMaintainer = membership?.role === "maintainer";

  const loadIssue = async () => {
    setError("");
    setLoading(true);
    try {
      const issueData = await apiRequest(`/api/issues/${issueId}`, { token });
      setIssue(issueData);
      const [commentsData, membersData, membershipData] = await Promise.all([
        apiRequest(`/api/issues/${issueId}/comments`, { token }),
        apiRequest(`/api/projects/${issueData.project_id}/members`, { token }),
        apiRequest(`/api/projects/${issueData.project_id}/members/me`, { token }),
      ]);
      setComments(commentsData);
      setMembers(membersData);
      setMembership(membershipData);
    } catch (err) {
      setError(err?.message || "Unable to load issue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssue();
  }, []);

  const handleUpdate = async (updates) => {
    setSaving(true);
    setError("");
    try {
      const updated = await apiRequest(`/api/issues/${issueId}`, {
        token,
        method: "PATCH",
        body: updates,
      });
      setIssue(updated);
    } catch (err) {
      setError(err?.message || "Unable to update issue");
    } finally {
      setSaving(false);
    }
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await apiRequest(`/api/issues/${issueId}/comments`, {
        token,
        method: "POST",
        body: { body: commentBody },
      });
      setCommentBody("");
      const commentsData = await apiRequest(`/api/issues/${issueId}/comments`, { token });
      setComments(commentsData);
    } catch (err) {
      setError(err?.message || "Unable to add comment");
    }
  };

  const memberOptions = useMemo(
    () =>
      members.map((member) => ({
        id: member.user?.id || member.user_id,
        name: member.user?.name || "Unknown",
      })),
    [members]
  );

  if (loading) {
    return <div className="text-sm text-slate-400">Loading issue...</div>;
  }

  if (!issue) {
    return <Alert variant="error" message={error || "Issue not found."} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={issue.title}
        subtitle={
          <span className="text-sm text-slate-400">
            <Link to={`/projects/${issue.project_id}`} className="text-brand-300">
              Back to project
            </Link>
          </span>
        }
      />

      <Alert variant="error" message={error} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Issue details</h2>
            <p className="mt-1 text-sm text-slate-400">Track status, owner, and priority.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge value={issue.status} />
            <Badge value={issue.priority} />
          </div>
          <p className="text-sm text-slate-400">{issue.description || "No description provided."}</p>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs uppercase text-slate-500">Reporter</p>
              <p className="text-sm text-slate-200">{issue.reporter?.name || issue.reporter_id}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Assignee</p>
              <p className="text-sm text-slate-200">{issue.assignee?.name || "Unassigned"}</p>
            </div>
          </div>

          {isMaintainer && (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm text-slate-300">
                Status
                <select
                  value={issue.status}
                  onChange={(event) => handleUpdate({ status: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                  disabled={saving}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm text-slate-300">
                Assignee
                <select
                  value={issue.assignee_id || ""}
                  onChange={(event) =>
                    handleUpdate({
                      assignee_id: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                  disabled={saving}
                >
                  <option value="">Unassigned</option>
                  {memberOptions.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm text-slate-300">
                Priority
                <select
                  value={issue.priority}
                  onChange={(event) => handleUpdate({ priority: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-100 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40"
                  disabled={saving}
                >
                  {priorityOptions.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-slate-100">Comments</h3>
          <p className="mt-1 text-sm text-slate-400">Share updates with the team.</p>
          <div className="mt-4 space-y-3">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-400">No comments yet.</p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm"
                >
                  <p className="text-xs text-slate-500">
                    {comment.author?.name || `User #${comment.author_id}`}
                  </p>
                  <p className="mt-1 text-sm text-slate-300">{comment.body}</p>
                </div>
              ))
            )}
          </div>
          <form className="mt-4 space-y-3" onSubmit={handleCommentSubmit}>
            <Textarea
              label="Add a comment"
              name="comment"
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
              rows={3}
              required
            />
            <Button type="submit">Post comment</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
