import siteContent from "./site-content.json";

export interface SocialItem {
  id: string;
  name: string;
  icon: string;
  url?: string;
  isCopy?: boolean;
  copyValue?: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  imageSrc: string;
  videoUrl: string;
  platform: "vimeo" | "bilibili";
}

export interface WorkExperienceDetail {
  id: string;
  company: string;
  url?: string;
  favicon?: string;
  role: string;
  period: string;
  tags?: string[];
  description: string;
  highlights: {
    label: string;
    items: string[];
  }[];
  earlyItems?: string[];
  openSourceRepos?: {
    name: string;
    url: string;
  }[];
}

export type SkillCategory = "software" | "others";

export interface SkillItem {
  id: string;
  name: string;
  badge?: string;
}

export const SITE_PROFILE = siteContent.profile;
export const SOCIAL_LINKS: SocialItem[] = siteContent.socials;
export const WORK_EXPERIENCES: WorkExperienceDetail[] = siteContent.experiences;
export const VIDEO_PROJECTS: ProjectItem[] = siteContent.videos as ProjectItem[];

export const SKILL_DATA: Record<SkillCategory, SkillItem[]> = siteContent.skills;

export const SKILL_CATEGORIES: { id: SkillCategory; label: string; count: number }[] = [
  { id: "software", label: "软件", count: SKILL_DATA.software.length },
  { id: "others", label: "其它", count: SKILL_DATA.others.length },
];
