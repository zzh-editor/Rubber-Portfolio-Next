// src/data/portfolio-data.ts

export interface ProjectItem {
  id: number;
  title: string;
  imageSrc: string;
  videoUrl: string;
  platform: "vimeo" | "bilibili";
}

export const personalProfile = {
  name: "张壮浩",
  nickname: "张橡胶",
  englishName: "Rubber",
  siteTitle: "张橡胶 / Rubber — 视频团队负责人 & 创作者",
  role: "视频团队负责人",
  currentFocus: "现负责游戏留学行业视频内容体系搭建",
  tagline: "从镜头后的创作者到团队前的管理者",
  birthYear: 1998,
  hometown: "汕尾",
  heroWords: {
    topWord: "creating",
    rightWord: "your",
    bottomWord: "story",
  },
  bioParagraphs: [
    "1998 年生于汕尾，从摄影工作室学徒到视频团队负责人，用 8 年时间完成从执行到管理的跨越。",
    "一个脱离了信息茧房的人，具备极高的信息检索能力和学习能力，审美在线，在内容创作上具备一定的悟性和灵性。",
    "擅长将创意转化为可执行的标准流程，让团队产出既有质量又有效率。",
    "现负责游戏留学行业视频内容体系搭建。",
  ],
  assets: {
    logo: "/images/logo.png",
    heroVideoMp4: "/hero.mp4",
    heroVideoWebm: "/hero.webm",
    resumePdf: {
      path: "/Rubber-Resume.pdf",
      buttonText: "下载简历",
      metaLabel: "PDF · A4 · 641 KB",
      ariaLabel: "下载简历 PDF",
    },
    aboutPhotos: [],
  },
};

export const projectsPage = {
  title: "项目案例",
  subtitle: "从直播体系 0-1 搭建，到视频内容标准化生产",
  description: "以下是我在不同团队与赛道中，主导参与的核心项目。",
  items: [
    {
      id: 1,
      title: "我们「偷窥」了爱人们的深度对话",
      imageSrc: "/images/thumbnails/lovers-talk.png",
      videoUrl: "https://vimeo.com/1180287591",
      platform: "vimeo",
    },
    {
      id: 3,
      title: "巴西战舞神经科学工作坊",
      imageSrc: "/images/thumbnails/capoeira.png",
      videoUrl: "https://vimeo.com/1180288148",
      platform: "vimeo",
    },
    {
      id: 4,
      title: "2024/03/23 香港",
      imageSrc: "/images/thumbnails/hk-2024.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1S2421P7mv/",
      platform: "bilibili",
    },
    {
      id: 5,
      title: "Phuket, Phi Phi, Chiang Mai(2024)",
      imageSrc: "/images/thumbnails/thailand-2024.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1rXg5eFEHS/",
      platform: "bilibili",
    },
    {
      id: 6,
      title: "低苦艾乐队 2023 巡演 上海站",
      imageSrc: "/images/thumbnails/dimu-ai.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1aQ4y1j7aE/",
      platform: "bilibili",
    },
    {
      id: 7,
      title: "椎名林檎：苹果女王的音乐旅程",
      imageSrc: "/images/thumbnails/bilibili-1.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1PqkdY5EjV/",
      platform: "bilibili",
    },
    {
      id: 8,
      title: "塑造Afrobeats未来的那些重要音乐人",
      imageSrc: "/images/thumbnails/bilibili-2.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1w7knY3EEA/",
      platform: "bilibili",
    },
    {
      id: 9,
      title: "星际牛仔中不容错过的隐藏佳作！",
      imageSrc: "/images/thumbnails/bilibili-3.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1VHzzYzEp4/",
      platform: "bilibili",
    },
    {
      id: 10,
      title: "对话｜超马跑者郭苡彤：女人强起来，就像女人一样",
      imageSrc: "/images/thumbnails/bilibili-4.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1zsNuzREZE/",
      platform: "bilibili",
    },
    {
      id: 11,
      title: "A Trip to Vietnam",
      imageSrc: "/images/thumbnails/a-trip-to-vietnam.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1Rcnb6oEgE/",
      platform: "bilibili",
    },
    {
      id: 12,
      title: "202308 ODP 南太小学支教记录",
      imageSrc: "/images/thumbnails/odp-nantai-2023.jpg",
      videoUrl: "https://www.bilibili.com/video/BV1nm4y1T7Ex/",
      platform: "bilibili",
    },
    {
      id: 13,
      title: "2024/01/21 搬家",
      imageSrc: "/images/thumbnails/moving-2024.jpg",
      videoUrl: "https://www.bilibili.com/video/BV17W421N71v/",
      platform: "bilibili",
    },
  ] satisfies ProjectItem[],
};
