"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Profile, Video } from "@/lib/types";
import VideoCard from "@/components/VideoCard";
import { useAuth } from "@/components/AuthProvider";

export default function ChannelPage() {
  const { id } = useParams<{id:string}>();
  const { user } = useAuth();
  const [profile,setProfile] = useState<Profile|null>(null);
  const [videos,setVideos] = useState<Video[]>([]);
  const [subscribed,setSubscribed] = useState(false);
  useEffect(()=>{ (async()=>{
    const [{data:p},{data:v}] = await Promise.all([
      supabase.from("profiles").select("*").eq("id",id).maybeSingle(),
      supabase.from("videos").select("*, profiles(display_name, avatar_url)").eq("user_id",id).order("created_at",{ascending:false})
    ]);
    setProfile(p as Profile|null); setVideos((v as Video[])??[]);
    if(user && user.id !== id) {
      const {data:s}=await supabase.from("subscriptions").select("channel_id").eq("subscriber_id",user.id).eq("channel_id",id).maybeSingle();
      setSubscribed(!!s);
    }
  })(); },[id,user?.id]);
  async function toggle() {
    if(!user) return;
    if(subscribed) await supabase.from("subscriptions").delete().eq("subscriber_id",user.id).eq("channel_id",id);
    else await supabase.from("subscriptions").insert({subscriber_id:user.id,channel_id:id});
    setSubscribed(!subscribed);
  }
  return <main className="page">
    <section className="profile-head">
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <div className="profile-avatar">{(profile?.display_name||"N")[0].toUpperCase()}</div>}
      <div style={{flex:1}}><h1>{profile?.display_name || "NEW WORLD creator"}</h1><p className="muted">{profile?.bio || "Welcome to my channel"} · {videos.length} videos</p></div>
      {user && user.id!==id && <button className="primary" onClick={toggle}>{subscribed?"Subscribed":"Subscribe"}</button>}
    </section>
    <div className="section-head"><h2>Videos</h2></div>
    {videos.length?<div className="video-grid">{videos.map(v=><VideoCard key={v.id} video={v}/>)}</div>:<div className="empty">This channel has not uploaded videos yet.</div>}
  </main>;
}
