"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";

type Project = {
  id: string;
  title: string;
  description: string | null;
  status: string;
};

type Member = {
  id: string;
  user_id: string;
  earning_percentage: number;
};

type Clip = {
  id: string;
  title: string;
  video_url: string;
  user_id: string;
  created_at: string;
};

export default function WorldMergePage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [memberId, setMemberId] = useState("");
  const [percentage, setPercentage] = useState("0");
  const [clipTitle, setClipTitle] = useState("");
  const [clipFile, setClipFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadProjects() {
    const { data, error } = await supabase
      .from("video_projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setProjects((data ?? []) as Project[]);
  }

  async function loadMembers() {
    if (!selectedProject) {
      setMembers([]);
      return;
    }

    const { data, error } = await supabase
      .from("video_project_members")
      .select("id, user_id, earning_percentage")
      .eq("project_id", selectedProject);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMembers((data ?? []) as Member[]);
  }

  async function loadClips() {
    if (!selectedProject) {
      setClips([]);
      return;
    }

    const { data, error } = await supabase
      .from("video_project_clips")
      .select("*")
      .eq("project_id", selectedProject)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setClips((data ?? []) as Clip[]);
  }

  useEffect(() => {
    void loadProjects();
  }, []);

  useEffect(() => {
    void loadMembers();
    void loadClips();
  }, [selectedProject]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      setMessage("Please log in first.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("video_projects")
      .insert({
        creator_id: user.id,
        title: title.trim(),
        description: description.trim(),
      })
      .select()
      .single();

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTitle("");
    setDescription("");
    setMessage("Project created successfully!");
    await loadProjects();
    setSelectedProject(data.id);
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();

    if (!user || !selectedProject) {
      setMessage("Please select a project first.");
      return;
    }

    const share = Number(percentage);

    if (!memberId.trim() || !Number.isFinite(share) || share <= 0 || share > 100) {
      setMessage("Enter a valid member ID and percentage.");
      return;
    }

    setLoading(true);

    const { error } = await supabase
      .from("video_project_members")
      .insert({
        project_id: selectedProject,
        user_id: memberId.trim(),
        earning_percentage: share,
      });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMemberId("");
    setPercentage("0");
    setMessage("Team member added successfully!");
    await loadMembers();
  }

  async function uploadClip(e: React.FormEvent) {
    e.preventDefault();

    if (!user || !selectedProject) {
      setMessage("Please log in and select a project.");
      return;
    }

    if (!clipFile || !clipTitle.trim()) {
      setMessage("Enter a clip title and choose a video.");
      return;
    }

    const allowedTypes = ["video/mp4", "video/webm", "video/quicktime"];

    if (!allowedTypes.includes(clipFile.type)) {
      setMessage("Please choose an MP4, WebM, or MOV video.");
      return;
    }

    setLoading(true);
    setMessage("Uploading your video...");

    const extension = clipFile.name.split(".").pop() || "mp4";
    const filePath = `${user.id}/world-merge/${`${Date.now()}-${Math.random().toString(36).slice(2)}`}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("videos")
      .upload(filePath, clipFile, {
        contentType: clipFile.type,
        upsert: false,
      });

    if (uploadError) {
      setLoading(false);
      setMessage(uploadError.message);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("videos")
      .getPublicUrl(filePath);

    const { error: insertError } = await supabase
      .from("video_project_clips")
      .insert({
        project_id: selectedProject,
        user_id: user.id,
        title: clipTitle.trim(),
        video_url: urlData.publicUrl,
      });

    setLoading(false);

    if (insertError) {
      setMessage(insertError.message);
      return;
    }

    setClipTitle("");
    setClipFile(null);
    setMessage("Video clip uploaded successfully!");
    await loadClips();
  }

  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 20 }}>
      <h1>🌍 Video World Merge</h1>
      <p>Create videos together and share the credit with your team.</p>

      <section style={{ padding: 16, border: "1px solid #888", borderRadius: 12, marginTop: 20 }}>
        <h2>Create a Team Project</h2>
        <form onSubmit={createProject}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project title"
            required
            maxLength={120}
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your video project"
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          />
          <button disabled={loading} type="submit">
            Create Project
          </button>
        </form>
      </section>

      <section style={{ padding: 16, border: "1px solid #888", borderRadius: 12, marginTop: 20 }}>
        <h2>Add Team Member</h2>
        <form onSubmit={addMember}>
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            required
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          >
            <option value="">Choose a project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>

          <input
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            placeholder="Team member's User ID"
            required
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          />

          <input
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            value={percentage}
            onChange={(e) => setPercentage(e.target.value)}
            placeholder="Earning percentage"
            required
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          />

          <button disabled={loading} type="submit">
            Add Member
          </button>
        </form>
      </section>

      <section style={{ padding: 16, border: "1px solid #888", borderRadius: 12, marginTop: 20 }}>
        <h2>Upload Team Video Clip</h2>
        <p>Select a project, give your clip a title, and choose your video.</p>

        <form onSubmit={uploadClip}>
          <input
            value={clipTitle}
            onChange={(e) => setClipTitle(e.target.value)}
            placeholder="Clip title"
            required
            style={{ display: "block", width: "100%", padding: 12, marginBottom: 12 }}
          />

          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => setClipFile(e.target.files?.[0] ?? null)}
            required
            style={{ display: "block", width: "100%", marginBottom: 12 }}
          />

          <button disabled={loading || !selectedProject} type="submit">
            {loading ? "Please wait..." : "Upload Clip"}
          </button>
        </form>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Team Members</h2>
        {!selectedProject && <p>Select a project to see its team.</p>}
        {selectedProject && members.length === 0 && (
          <p>No team members added yet.</p>
        )}
        {members.map((member) => (
          <article
            key={member.id}
            style={{
              padding: 12,
              border: "1px solid #888",
              borderRadius: 10,
              marginBottom: 10,
            }}
          >
            <p><strong>User ID:</strong> {member.user_id}</p>
            <p><strong>Earning share:</strong> {member.earning_percentage}%</p>
          </article>
        ))}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Uploaded Team Clips</h2>
        {!selectedProject && <p>Select a project to see its clips.</p>}
        {selectedProject && clips.length === 0 && <p>No clips uploaded yet.</p>}

        {clips.map((clip) => (
          <article
            key={clip.id}
            style={{
              padding: 12,
              border: "1px solid #888",
              borderRadius: 10,
              marginBottom: 14,
            }}
          >
            <h3>{clip.title}</h3>
            <video
              src={clip.video_url}
              controls
              playsInline
              style={{ width: "100%", borderRadius: 8 }}
            />
            <small>Uploaded by: {clip.user_id}</small>
          </article>
        ))}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Your Projects</h2>
        {projects.map((project) => (
          <article
            key={project.id}
            style={{
              padding: 12,
              border: "1px solid #888",
              borderRadius: 10,
              marginBottom: 10,
            }}
          >
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <small>Status: {project.status}</small>
          </article>
        ))}
        {projects.length === 0 && <p>No projects yet. Create your first one!</p>}
      </section>

      {message && <p role="status">{message}</p>}
    </main>
  );
}
