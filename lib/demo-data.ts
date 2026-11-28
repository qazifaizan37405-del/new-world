export type Video = {
  id: string; title: string; channel: string; views: string; age: string;
  duration: string; category: string; thumbnail: string; verified?: boolean;
};

export const categories = ["All", "Gaming", "Music", "Movies", "Live", "Sports", "Education", "Technology", "Travel"];

export const videos: Video[] = [
  { id:"1", title:"The Power of Dreams 🔥", channel:"New World Official", views:"12M views", age:"1 month ago", duration:"12:34", category:"Movies", thumbnail:"https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=900&q=85", verified:true },
  { id:"2", title:"Best Music Mix 2025 🎵", channel:"New World Music", views:"8.5M views", age:"2 months ago", duration:"15:20", category:"Music", thumbnail:"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900&q=85", verified:true },
  { id:"3", title:"BGMI Update – New Features & Gameplay", channel:"New World Gaming", views:"20M views", age:"3 months ago", duration:"18:45", category:"Gaming", thumbnail:"https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&q=85", verified:true },
  { id:"4", title:"Explore the World 🌍", channel:"New World Travel", views:"6.7M views", age:"3 months ago", duration:"14:12", category:"Travel", thumbnail:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&q=85", verified:true },
  { id:"5", title:"Learn Something New Today", channel:"New World Learning", views:"950K views", age:"5 days ago", duration:"09:48", category:"Education", thumbnail:"https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=900&q=85" },
  { id:"6", title:"Latest Tech & Gadgets Review", channel:"New World Tech", views:"1.2M views", age:"6 days ago", duration:"11:06", category:"Technology", thumbnail:"https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=900&q=85", verified:true },
  { id:"7", title:"Live Stadium Highlights", channel:"New World Sports", views:"780K views", age:"1 day ago", duration:"08:21", category:"Sports", thumbnail:"https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900&q=85" },
  { id:"8", title:"A Beautiful Night of Music", channel:"New World Music", views:"2.1M views", age:"2 weeks ago", duration:"21:10", category:"Music", thumbnail:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900&q=85" }
];
