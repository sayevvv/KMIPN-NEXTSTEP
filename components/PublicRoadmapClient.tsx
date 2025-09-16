"use client";
import RoadmapGraph from '@/components/RoadmapGraph';

export default function PublicRoadmapClient({ content }: { content: any }) {
  return (
    <div className="h-[70vh]">
      <RoadmapGraph data={{ milestones: content?.milestones || [] }} onNodeClick={() => {}} promptMode={'advanced'} />
    </div>
  );
}
